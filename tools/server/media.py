"""Video/âm thanh trên máy + tạo phụ đề tự động (dùng bởi server.py).

- File được chép vào <nơi lưu dữ liệu>/video/ (ngoài thư mục mã nguồn), tên do máy chủ đặt.
- Bộ nhận dạng giọng nói (faster-whisper) cài một lần vào <nơi lưu dữ liệu>/.bo-nhan-dang/ — không đụng tới Python của máy.
- Chỉ xử lý file người dùng tự chọn trên máy. Không tải gì từ YouTube.
"""
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

MEDIA_TYPES = {
    ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".mkv": "video/x-matroska",
    ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".wav": "audio/wav", ".ogg": "audio/ogg", ".flac": "audio/flac",
}
MAX_MEDIA = 8 * 1024 ** 3
ID_RE = re.compile(r"^f-[a-z0-9]{6,24}\.[a-z0-9]{2,5}$")
MODELS = ("base", "small", "medium")
PKGS = ["faster-whisper>=1.0,<2", "opencc-python-reimplemented"]
HERE = Path(__file__).resolve().parent


def _tail(text, n=6):
    lines = [l for l in text.replace("\r", "\n").split("\n") if l.strip()]
    return "\n".join(lines[-n:])


class Media:
    def __init__(self, data_dir):
        self.dir = Path(data_dir) / "video"
        self.engine = Path(data_dir) / ".bo-nhan-dang"
        self.install = {"state": "idle", "msg": ""}
        self.jobs = {}          # id → Popen
        self.lock = threading.Lock()

    # ---------- File ----------
    def file_path(self, mid):
        if not ID_RE.match(mid or ""):
            return None
        p = self.dir / mid
        return p if p.is_file() else None

    def content_type(self, mid):
        return MEDIA_TYPES.get(os.path.splitext(mid)[1].lower(), "application/octet-stream")

    def save_upload(self, rfile, length, orig):
        ext = os.path.splitext(orig or "")[1].lower()
        if ext not in MEDIA_TYPES:
            raise ValueError("Định dạng chưa hỗ trợ (%s). Dùng: %s" % (ext or "?", ", ".join(sorted(MEDIA_TYPES))))
        if length <= 0 or length > MAX_MEDIA:
            raise ValueError("Kích thước file không hợp lệ (tối đa 8 GB)")
        self.dir.mkdir(parents=True, exist_ok=True)
        mid = "f-%s%s%s" % (format(int(time.time()), "x"), secrets.token_hex(3), ext)
        dst = self.dir / mid
        tmp = dst.with_name(mid + ".part")
        left = length
        with open(str(tmp), "wb") as f:
            while left > 0:
                chunk = rfile.read(min(1024 * 1024, left))
                if not chunk:
                    break
                f.write(chunk)
                left -= len(chunk)
        if left:
            tmp.unlink()
            raise ValueError("Tải lên bị ngắt giữa chừng")
        os.replace(str(tmp), str(dst))
        meta = {"id": mid, "name": orig, "size": length, "at": int(time.time() * 1000)}
        (self.dir / (mid + ".json")).write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
        return meta

    def list(self):
        out = []
        if self.dir.is_dir():
            for p in self.dir.glob("f-*.json"):
                try:
                    m = json.loads(p.read_text(encoding="utf-8"))
                    if self.file_path(m.get("id", "")):
                        out.append(m)
                except Exception:
                    pass
        return sorted(out, key=lambda m: m.get("at", 0), reverse=True)

    # ---------- Bộ nhận dạng ----------
    def py(self):
        v = self.engine / "venv"
        return v / ("Scripts/python.exe" if os.name == "nt" else "bin/python")

    def ready(self):
        return (self.engine / "OK").is_file() and self.py().is_file()

    def asr_status(self):
        models = []
        mdir = self.engine / "models"
        if mdir.is_dir():
            for m in MODELS:
                if any(mdir.glob("models--Systran--faster-whisper-%s" % m)):
                    models.append(m)
        busy = [k for k, p in self.jobs.items() if p.poll() is None]
        return {"ready": self.ready(), "install": self.install, "models": models, "busy": busy}

    def start_install(self):
        with self.lock:
            if self.install["state"] == "running":
                return
            self.install = {"state": "running", "msg": "Bắt đầu cài…"}
        threading.Thread(target=self._install, daemon=True).start()

    def _run(self, cmd, msg):
        self.install["msg"] = msg
        r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        if r.returncode != 0:
            raise RuntimeError("%s\n%s" % (msg, _tail(r.stdout or "")))

    def _install(self):
        try:
            self.engine.mkdir(parents=True, exist_ok=True)
            if not self.py().is_file():
                self._run([sys.executable, "-m", "venv", str(self.engine / "venv")], "Tạo môi trường riêng cho bộ nhận dạng…")
            py = str(self.py())
            self._run([py, "-m", "pip", "install", "--disable-pip-version-check", "-q", "--upgrade", "pip"], "Cập nhật pip…")
            self._run([py, "-m", "pip", "install", "--disable-pip-version-check", "-q"] + PKGS,
                      "Đang tải và cài bộ nhận dạng giọng nói (khoảng 100–300 MB, vài phút)…")
            self._run([py, "-c", "import faster_whisper, opencc"], "Kiểm tra cài đặt…")
            (self.engine / "OK").write_text(time.strftime("%Y-%m-%d %H:%M:%S"), encoding="utf-8")
            self.install = {"state": "done", "msg": "Đã cài xong bộ nhận dạng."}
        except Exception as e:
            self.install = {"state": "error", "msg": "Cài không thành công: %s\nKiểm tra kết nối Internet rồi thử lại." % e}

    # ---------- Tạo phụ đề ----------
    def _paths(self, mid, lang):
        return self.dir / ("%s.%s.status.json" % (mid, lang)), self.dir / ("%s.%s.srt" % (mid, lang))

    def start_job(self, mid, lang, model):
        src = self.file_path(mid)
        if not src:
            raise ValueError("Không thấy file video trên máy này")
        if lang not in ("zh", "en"):
            raise ValueError("Ngôn ngữ không hợp lệ")
        if model not in MODELS:
            raise ValueError("Mô hình không hợp lệ")
        if not self.ready():
            raise ValueError("Chưa cài bộ nhận dạng")
        with self.lock:
            for k, p in self.jobs.items():
                if p.poll() is None:
                    if k == mid + ":" + lang:
                        return
                    raise ValueError("Đang tạo phụ đề cho một video khác — chờ xong rồi thử lại")
            status, out = self._paths(mid, lang)
            status.write_text(json.dumps({"stage": "start", "pct": 0, "msg": "Đang khởi động…", "at": time.time()}), encoding="utf-8")
            env = dict(os.environ, HF_HUB_DISABLE_TELEMETRY="1", HF_HUB_DISABLE_PROGRESS_BARS="1", PYTHONIOENCODING="utf-8")
            cmd = [str(self.py()), str(HERE / "transcribe.py"), "--in", str(src), "--out", str(out), "--status", str(status),
                   "--lang", lang, "--model", model, "--models", str(self.engine / "models")]
            log = open(str(self.dir / ("%s.%s.log" % (mid, lang))), "w", encoding="utf-8")
            self.jobs[mid + ":" + lang] = subprocess.Popen(cmd, stdout=log, stderr=subprocess.STDOUT)

    def job_status(self, mid, lang):
        if not ID_RE.match(mid or "") or lang not in ("zh", "en"):
            return {"stage": "none"}
        status, out = self._paths(mid, lang)
        if not status.is_file():
            return {"stage": "none"}
        try:
            st = json.loads(status.read_text(encoding="utf-8"))
        except Exception:
            st = {"stage": "run", "pct": 0, "msg": "Đang xử lý…"}
        p = self.jobs.get(mid + ":" + lang)
        if st.get("stage") in ("start", "model", "run") and (p is None or p.poll() is not None):
            logf = self.dir / ("%s.%s.log" % (mid, lang))
            tail = _tail(logf.read_text(encoding="utf-8", errors="replace")) if logf.is_file() else ""
            st = {"stage": "error", "pct": 0, "msg": "Quá trình tạo phụ đề đã dừng giữa chừng. " + tail[-400:]}
        if st.get("stage") == "done" and out.is_file():
            st["srt"] = out.read_text(encoding="utf-8")
        return st
