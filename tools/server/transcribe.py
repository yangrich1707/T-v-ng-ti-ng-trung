#!/usr/bin/env python3
"""Tạo phụ đề tự động (nhận dạng giọng nói) cho MỘT file video/âm thanh trên máy — chạy hoàn toàn offline sau khi đã có mô hình.

Được máy chủ (server.py) gọi bằng Python của bộ nhận dạng (thư mục .bo-nhan-dang trong nơi lưu dữ liệu):
  python transcribe.py --in VIDEO --out SRT --status STATUS.json --lang zh --model small --models DIR
Ghi tiến độ ra STATUS.json: {"stage": "model"|"run"|"done"|"error", "pct": 0..100, "msg": "..."}
"""
import argparse
import json
import os
import sys
import time


def write_status(path, **kw):
    kw["at"] = time.time()
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(kw, f, ensure_ascii=False)
    os.replace(tmp, path)


def srt_time(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return "%02d:%02d:%02d,%03d" % (h, m, s, ms)


ZH_PUNCT = str.maketrans({",": "，", "?": "？", "!": "！", ":": "：", ";": "；"})


def tidy(text, lang, t2s):
    text = " ".join(text.split()).strip()
    if lang == "zh":
        if t2s:
            text = t2s(text)
        text = text.translate(ZH_PUNCT).replace(" ", "")
    return text


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--status", required=True)
    ap.add_argument("--lang", default="zh", choices=["zh", "en"])
    ap.add_argument("--model", default="small")
    ap.add_argument("--models", default=None)
    a = ap.parse_args()
    try:
        write_status(a.status, stage="model", pct=0, msg="Đang nạp mô hình nhận dạng (lần đầu sẽ tải về, có thể mất vài phút)…")
        import av  # noqa: E402
        _open = av.open

        def _compat_open(*args, **kw):  # faster-whisper mới gọi tham số mà một số bản av không có
            kw.pop("metadata_errors", None)
            return _open(*args, **kw)
        av.open = _compat_open
        from faster_whisper import WhisperModel
        t2s = None
        if a.lang == "zh":
            try:
                import opencc
                t2s = opencc.OpenCC("t2s").convert
            except Exception:
                t2s = None
        model = WhisperModel(a.model, device="cpu", compute_type="int8", download_root=a.models)
        write_status(a.status, stage="run", pct=0, msg="Đang nghe và chép lời…")
        prompt = "以下是普通话的句子，使用简体中文。" if a.lang == "zh" else None
        segments, info = model.transcribe(a.src, language=a.lang, vad_filter=True, initial_prompt=prompt, beam_size=5)
        dur = max(info.duration or 0, 0.001)
        out, n, last = [], 0, 0.0
        for s in segments:
            text = tidy(s.text, a.lang, t2s)
            if not text:
                continue
            n += 1
            out.append("%d\n%s --> %s\n%s\n" % (n, srt_time(s.start), srt_time(max(s.end, s.start + 0.3)), text))
            if time.time() - last > 1:
                last = time.time()
                write_status(a.status, stage="run", pct=min(99, round(s.end / dur * 100)), msg="Đang nghe và chép lời… %d câu" % n)
        tmp = a.out + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write("\n".join(out))
        os.replace(tmp, a.out)
        write_status(a.status, stage="done", pct=100, msg="Xong: %d câu" % n, lines=n, duration=info.duration)
        return 0
    except Exception as e:  # báo lỗi dễ hiểu cho giao diện
        write_status(a.status, stage="error", pct=0, msg="Lỗi nhận dạng: %s" % e)
        return 1


if __name__ == "__main__":
    sys.exit(main())
