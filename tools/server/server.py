#!/usr/bin/env python3
"""Máy chủ cục bộ cho ứng dụng học ngoại ngữ.

- Chỉ dùng thư viện chuẩn của Python (3.8 trở lên), chạy giống nhau trên Windows và macOS.
- Phục vụ thư mục gốc dự án tại http://localhost:8790 (ứng dụng mới: /app/, trang cũ: /).
- Chỉ nghe trên máy này (127.0.0.1 và ::1), không mở ra mạng ngoài.
- Có API nhỏ để ghi file sao lưu ra ổ đĩa, NGOÀI thư mục mã nguồn:
    mặc định  <Documents>/HocNgoaiNgu-DuLieu  (đổi bằng biến môi trường HOCNGOAINGU_DATA)
  API không có lệnh xóa; không bao giờ ghi đè bản sao lưu "đầy đủ".

Chạy:  python3 tools/server/server.py            (tự mở trình duyệt)
       python3 tools/server/server.py --no-browser
Dừng:  nhấn Ctrl+C trong cửa sổ này (hoặc đóng cửa sổ).
"""
import datetime
import errno
import http.server
import json
import os
import platform
import re
import socket
import subprocess
import sys
import threading
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path

APP_ID = "hocngoaingu-local"
SERVER_VERSION = "1"
HOST = "localhost"
PORT = 8790
ROOT = Path(__file__).resolve().parents[2]          # thư mục gốc dự án (không phụ thuộc thư mục đang đứng)
APP_URL = "http://%s:%d/app/" % (HOST, PORT)
MAX_BODY = 1024 * 1024 * 1024                         # 1 GB (bản sao lưu kèm ghi âm có thể lớn)
KINDS = ("tu-dong", "day-du")                         # thư mục con của nơi lưu dữ liệu
ALLOWED_HOSTS = {"localhost:%d" % PORT, "127.0.0.1:%d" % PORT, "[::1]:%d" % PORT}
NAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.json$")

# Kiểu MIME đặt cứng: trên Windows, registry có thể khai .js là text/plain → trình duyệt chặn ES module.
TYPES = {
    ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
    ".ico": "image/x-icon", ".webp": "image/webp", ".gif": "image/gif",
    ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8",
    ".srt": "text/plain; charset=utf-8", ".vtt": "text/vtt; charset=utf-8",
    ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav", ".ogg": "audio/ogg", ".webm": "audio/webm",
    ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
}


def say(msg=""):
    try:
        print(msg, flush=True)
    except UnicodeEncodeError:  # cửa sổ dòng lệnh không hiển thị được tiếng Việt có dấu
        print(msg.encode("ascii", "replace").decode(), flush=True)


def data_dir():
    env = os.environ.get("HOCNGOAINGU_DATA")
    if env:
        return Path(env).expanduser().resolve()
    home = Path.home()
    docs = home / "Documents"
    return (docs if docs.is_dir() else home) / "HocNgoaiNgu-DuLieu"


DATA = data_dir()
sys.path.insert(0, str(Path(__file__).resolve().parent))
from media import Media  # noqa: E402  (video trên máy + tạo phụ đề tự động)
MEDIA = Media(DATA)


def ensure_data_dir():
    for k in KINDS:
        (DATA / k).mkdir(parents=True, exist_ok=True)
    readme = DATA / "DOC-TRUOC.txt"
    if not readme.exists():
        readme.write_text(
            "Thư mục này chứa bản sao lưu dữ liệu học tập (tạo bởi ứng dụng học ngoại ngữ chạy trên máy).\n"
            "- tu-dong/ : bản tự động, mỗi ngày một file (cập nhật trong ngày).\n"
            "- day-du/  : bản đầy đủ bạn bấm tạo (có thể kèm ghi âm). Không bao giờ bị ghi đè.\n"
            "Chuyển sang máy khác: chép một file .json sang thư mục cùng tên ở máy kia,\n"
            "rồi mở ứng dụng → Cài đặt → Sao lưu trên ổ đĩa → Khôi phục (chọn Gộp).\n"
            "Không đưa thư mục này lên GitHub: nó chứa dữ liệu và giọng nói cá nhân.\n",
            encoding="utf-8")


def counts_of(obj):
    stores = obj.get("stores") or {}
    return {k: len(v) for k, v in stores.items() if isinstance(v, list)}


def read_counts(path):
    try:
        with open(str(path), "r", encoding="utf-8") as f:
            obj = json.load(f)
        c = obj.get("counts")
        return c if isinstance(c, dict) else counts_of(obj)
    except Exception:
        return None


def atomic_write(path, data):
    tmp = path.with_name(path.name + ".tmp")
    with open(str(tmp), "wb") as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    os.replace(str(tmp), str(path))


def unique_path(folder, stem):
    p = folder / (stem + ".json")
    i = 2
    while p.exists():
        p = folder / ("%s-%d.json" % (stem, i))
        i += 1
    return p


def regressed(old, new):
    """Bản mới có ít bản ghi hơn hẳn bản cũ trong ngày → có thể trình duyệt vừa bị xóa dữ liệu."""
    if not old:
        return False
    for k in ("reviewLog", "progress", "userItems"):
        if (new.get(k) or 0) < (old.get(k) or 0):
            return True
    return False


def list_backups():
    out = []
    for k in KINDS:
        folder = DATA / k
        if not folder.is_dir():
            continue
        for p in folder.iterdir():
            if p.is_file() and NAME_RE.match(p.name):
                st = p.stat()
                out.append({"kind": k, "name": p.name, "size": st.st_size, "mtime": int(st.st_mtime * 1000)})
    out.sort(key=lambda r: r["mtime"], reverse=True)
    return out


def open_folder(path):
    s = platform.system()
    if s == "Windows":
        os.startfile(str(path))  # noqa: S606 — mở Explorer tại thư mục dữ liệu
    elif s == "Darwin":
        subprocess.Popen(["open", str(path)])
    else:
        subprocess.Popen(["xdg-open", str(path)])


def find_chrome():
    s = platform.system()
    if s == "Windows":
        for env in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
            base = os.environ.get(env)
            if base:
                p = Path(base) / "Google" / "Chrome" / "Application" / "chrome.exe"
                if p.is_file():
                    return [str(p)]
    elif s == "Darwin":
        for p in (Path("/Applications/Google Chrome.app"), Path.home() / "Applications" / "Google Chrome.app"):
            if p.is_dir():
                return ["open", "-a", str(p)]
    return None


def open_browser(url):
    """Ưu tiên Chrome (luôn cùng một trình duyệt = luôn cùng một kho dữ liệu); không có thì dùng trình duyệt mặc định."""
    if os.environ.get("HOCNGOAINGU_BROWSER", "").lower() != "default":
        cmd = find_chrome()
        if cmd:
            try:
                subprocess.Popen(cmd + [url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return "Google Chrome"
            except OSError:
                pass
    try:
        if platform.system() == "Darwin":
            subprocess.Popen(["open", url])
        elif not webbrowser.open(url):
            return None
        return "trình duyệt mặc định"
    except Exception:
        return None


class Handler(http.server.SimpleHTTPRequestHandler):
    server_version = "HocNgoaiNgu/" + SERVER_VERSION

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    # ---- tiện ích ----
    def log_message(self, fmt, *args):  # chỉ ghi lỗi, không in từng yêu cầu
        if len(args) > 1 and str(args[1])[:1] in ("4", "5") and str(args[1]) != "404":
            say("  [lỗi] " + (fmt % args))

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        # YouTube cần biết trang nhúng ở đâu (thiếu Referer → lỗi phát video)
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        super().end_headers()

    def guess_type(self, path):
        return TYPES.get(os.path.splitext(str(path))[1].lower(), "application/octet-stream")

    def host_ok(self):
        return (self.headers.get("Host") or "").lower() in ALLOWED_HOSTS

    def origin_ok(self):
        o = self.headers.get("Origin")
        return o is None or o.lower() in {"http://" + h for h in ALLOWED_HOSTS}

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def api_path(self):
        p = urllib.parse.urlparse(self.path)
        return p.path, urllib.parse.parse_qs(p.query)

    # ---- GET ----
    def do_GET(self):
        if not self.host_ok():
            return self.send_error(403, "Host not allowed")
        path, _ = self.api_path()
        if path.startswith("/api/"):
            return self.api_get(path)
        if path.startswith("/media/"):
            return self.serve_media(urllib.parse.unquote(path[len("/media/"):]))
        # không phục vụ file/thư mục ẩn (.git, .claude, ...)
        if any(part.startswith(".") for part in urllib.parse.unquote(path).split("/") if part):
            return self.send_error(404)
        return super().do_GET()

    def do_HEAD(self):
        if not self.host_ok():
            return self.send_error(403, "Host not allowed")
        path, _ = self.api_path()
        if path.startswith("/media/"):
            return self.serve_media(urllib.parse.unquote(path[len("/media/"):]))
        return super().do_HEAD()

    def api_get(self, path):
        if path == "/api/status":
            return self.send_json(200, {
                "app": APP_ID, "version": SERVER_VERSION, "dataDir": str(DATA),
                "os": platform.system(), "python": platform.python_version(),
            })
        if path == "/api/media":
            return self.send_json(200, {"files": MEDIA.list()})
        if path == "/api/asr":
            return self.send_json(200, MEDIA.asr_status())
        m = re.match(r"^/api/transcribe/([^/]+)/(zh|en)$", path)
        if m:
            return self.send_json(200, MEDIA.job_status(urllib.parse.unquote(m.group(1)), m.group(2)))
        if path == "/api/backups":
            return self.send_json(200, {"dataDir": str(DATA), "files": list_backups()})
        m = re.match(r"^/api/backups/([a-z-]+)/([^/]+)$", path)
        if m and m.group(1) in KINDS and NAME_RE.match(urllib.parse.unquote(m.group(2))):
            f = DATA / m.group(1) / urllib.parse.unquote(m.group(2))
            if not f.is_file():
                return self.send_json(404, {"error": "Không có file này"})
            data = f.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return None
        return self.send_json(404, {"error": "Không có API này"})

    def serve_media(self, mid):
        f = MEDIA.file_path(mid)
        if not f:
            return self.send_error(404, "Không có file")
        size = f.stat().st_size
        start, end, code = 0, size - 1, 200
        m = re.match(r"^bytes=(\d*)-(\d*)$", (self.headers.get("Range") or "").strip())
        if m and (m.group(1) or m.group(2)):
            if m.group(1):
                start = int(m.group(1))
                end = min(int(m.group(2)), size - 1) if m.group(2) else size - 1
            else:
                start = max(0, size - int(m.group(2)))
            if start > end or start >= size:
                self.send_response(416)
                self.send_header("Content-Range", "bytes */%d" % size)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return None
            code = 206
        self.send_response(code)
        self.send_header("Content-Type", MEDIA.content_type(mid))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        if code == 206:
            self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
        self.end_headers()
        if self.command == "HEAD":
            return None
        try:
            with open(str(f), "rb") as fh:
                fh.seek(start)
                left = end - start + 1
                while left > 0:
                    chunk = fh.read(min(256 * 1024, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
            pass
        return None

    def read_json(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > 1024 * 1024:
            return None
        try:
            return json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return None

    # ---- POST ----
    def do_POST(self):
        if not self.host_ok() or not self.origin_ok():
            return self.send_json(403, {"error": "Chỉ nhận yêu cầu từ chính ứng dụng trên máy này"})
        path, q = self.api_path()
        if path == "/api/media":
            try:
                n = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                n = 0
            try:
                meta = MEDIA.save_upload(self.rfile, n, urllib.parse.unquote(self.headers.get("X-Filename") or ""))
                return self.send_json(200, meta)
            except ValueError as e:
                self.close_connection = True
                return self.send_json(400, {"error": str(e)})
            except OSError as e:
                self.close_connection = True
                return self.send_json(500, {"error": "Không ghi được file: %s" % e})
        if path == "/api/asr/install":
            MEDIA.start_install()
            return self.send_json(200, MEDIA.asr_status())
        if path == "/api/transcribe":
            body = self.read_json() or {}
            try:
                MEDIA.start_job(str(body.get("id", "")), str(body.get("lang", "zh")), str(body.get("model", "small")))
                return self.send_json(200, MEDIA.job_status(str(body.get("id", "")), str(body.get("lang", "zh"))))
            except ValueError as e:
                return self.send_json(400, {"error": str(e)})
        if path == "/api/open-folder":
            try:
                ensure_data_dir()
                open_folder(DATA)
                return self.send_json(200, {"ok": True})
            except Exception as e:
                return self.send_json(500, {"error": str(e)})
        m = re.match(r"^/api/backups/([a-z-]+)$", path)
        if not m or m.group(1) not in KINDS:
            return self.send_json(404, {"error": "Không có API này"})
        if "application/json" not in (self.headers.get("Content-Type") or ""):
            return self.send_json(415, {"error": "Cần Content-Type: application/json"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > MAX_BODY:
            return self.send_json(413, {"error": "Kích thước không hợp lệ"})
        raw = self.rfile.read(n)
        try:
            obj = json.loads(raw.decode("utf-8"))
        except Exception:
            return self.send_json(400, {"error": "Không phải JSON hợp lệ"})
        if not isinstance(obj, dict) or obj.get("format") != "hocngoaingu-backup" or not isinstance(obj.get("stores"), dict):
            return self.send_json(400, {"error": "Không phải bản sao lưu của ứng dụng"})

        ensure_data_dir()
        kind = m.group(1)
        folder = DATA / kind
        now = datetime.datetime.now()
        new_counts = counts_of(obj)
        note = None
        if kind == "tu-dong":
            # mỗi ngày một file; chỉ cập nhật khi bản mới không bị "hụt" dữ liệu so với bản đã có
            target = folder / ("tu-dong-%s.json" % now.strftime("%Y-%m-%d"))
            if target.exists() and regressed(read_counts(target), new_counts):
                target = unique_path(folder, "tu-dong-%s-CANH-BAO-it-du-lieu-hon" % now.strftime("%Y-%m-%d_%H%M%S"))
                note = "Bản mới có ít dữ liệu hơn bản đã lưu hôm nay → đã lưu riêng, giữ nguyên bản cũ."
        else:
            suffix = "-co-ghi-am" if obj.get("withRecordings") else ""
            target = unique_path(folder, "day-du-%s%s" % (now.strftime("%Y-%m-%d_%H%M%S"), suffix))
        try:
            atomic_write(target, raw)
        except OSError as e:
            return self.send_json(500, {"error": "Không ghi được file: %s" % e})
        return self.send_json(200, {"ok": True, "kind": kind, "name": target.name, "size": len(raw),
                                    "path": str(target), "note": note})


class Server4(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = sys.platform != "win32"  # trên Windows, reuse cho phép 2 tiến trình chiếm cùng cổng


class Server6(Server4):
    address_family = socket.AF_INET6


def ours_running():
    try:
        with urllib.request.urlopen("http://127.0.0.1:%d/api/status" % PORT, timeout=2) as r:
            return json.loads(r.read().decode("utf-8")).get("app") == APP_ID
    except Exception:
        return False


def main():
    no_browser = "--no-browser" in sys.argv
    if sys.version_info < (3, 8):
        say("Cần Python 3.8 trở lên (đang dùng %s)." % platform.python_version())
        return 1
    if not (ROOT / "app" / "index.html").is_file():
        say("Không thấy app/index.html — hãy chạy file này từ trong thư mục dự án.")
        return 1
    try:
        srv = Server4(("127.0.0.1", PORT), Handler)
    except OSError as e:
        if e.errno in (errno.EADDRINUSE, getattr(errno, "WSAEADDRINUSE", -1), 10048) or "in use" in str(e).lower():
            if ours_running():
                say("Ứng dụng ĐANG CHẠY sẵn trong một cửa sổ khác — không mở thêm máy chủ.")
                say("Đang mở trình duyệt: " + APP_URL)
                if not no_browser:
                    open_browser(APP_URL)
                return 0
            say("LỖI: cổng %d đang bị chương trình khác dùng." % PORT)
            say("Ứng dụng phải dùng đúng cổng này (đổi cổng = trình duyệt coi là trang khác, không thấy dữ liệu cũ).")
            say("Hãy tắt chương trình đang dùng cổng %d hoặc khởi động lại máy, rồi chạy lại." % PORT)
            return 2
        say("LỖI khởi động máy chủ: %s" % e)
        return 2
    servers = [srv]
    try:  # "localhost" có thể trỏ tới ::1 (IPv6) — nghe cả ở đó nếu máy hỗ trợ
        servers.append(Server6(("::1", PORT), Handler))
    except OSError:
        pass
    try:
        ensure_data_dir()
        data_note = str(DATA)
    except OSError as e:
        data_note = "%s (CHƯA tạo được: %s — sao lưu ra ổ đĩa sẽ không chạy)" % (DATA, e)

    for s in servers[1:]:
        threading.Thread(target=s.serve_forever, daemon=True).start()
    line = "=" * 64
    say(line)
    say("  ỨNG DỤNG HỌC NGOẠI NGỮ — ĐANG CHẠY")
    say("  Mở trong trình duyệt:  " + APP_URL)
    say("  Trang cũ:              http://%s:%d/" % (HOST, PORT))
    say("  Thư mục sao lưu:       " + data_note)
    say("  Python %s · %s" % (platform.python_version(), platform.system()))
    say(line)
    say("  ĐỂ DỪNG: nhấn Ctrl+C trong cửa sổ này (hoặc đóng cửa sổ).")
    say("  Dừng máy chủ KHÔNG làm mất dữ liệu học tập.")
    say("  Giữ cửa sổ này mở trong lúc học.")
    say(line)
    if not no_browser:
        def _open():
            used = open_browser(APP_URL)
            say("  Đã mở bằng %s." % used if used else "  Không tự mở được trình duyệt — hãy mở " + APP_URL + " bằng tay.")
        threading.Timer(0.6, _open).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        for s in servers:
            try:
                s.shutdown() if s is not srv else None
                s.server_close()
            except Exception:
                pass
    say("")
    say("Đã dừng máy chủ an toàn. Dữ liệu vẫn còn trong trình duyệt và trong " + str(DATA))
    return 0


if __name__ == "__main__":
    sys.exit(main())
