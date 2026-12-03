#!/usr/bin/env python3
"""Việt hóa video tiếng Trung: nhận dạng lời → (Claude dịch) → lồng tiếng + phụ đề → MP4.

Các lệnh con:
  probe       Thông tin video/âm thanh.
  transcribe  Nhận dạng lời tiếng Trung bằng faster-whisper → work/segments.json
  separate    Tách giọng khỏi nhạc nền bằng Demucs (nếu có) → work/bg.wav
  build       Từ work/vi.json: tạo giọng đọc, khớp thời gian, trộn âm, xuất SRT + MP4.

Bước dịch không nằm trong script: Claude đọc segments.json và viết vi.json.
"""
import argparse
import asyncio
import json
import math
import os
import re
import shutil
import subprocess
import sys

SR = 48000
VOICE = "vi-VN-HoaiMyNeural"  # giọng nữ miền Bắc của Microsoft Edge TTS


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        sys.exit(f"Lỗi khi chạy: {' '.join(cmd)}\n{r.stderr[-2000:]}")
    return r.stdout


def probe(video):
    info = json.loads(run(["ffprobe", "-v", "error", "-print_format", "json",
                           "-show_format", "-show_streams", video]))
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    return {
        "duration": float(info["format"]["duration"]),
        "width": v and v["width"], "height": v and v["height"],
        "fps": v and v.get("avg_frame_rate"),
        "vcodec": v and v["codec_name"],
        "has_audio": a is not None,
        "acodec": a and a["codec_name"],
        "channels": a and a.get("channels"),
    }


# ---------------------------------------------------------------- transcribe
def cmd_transcribe(a):
    from faster_whisper import WhisperModel
    os.makedirs(a.work, exist_ok=True)
    wav = os.path.join(a.work, "speech16k.wav")
    run(["ffmpeg", "-y", "-v", "error", "-i", a.vocals or a.video, "-ac", "1", "-ar", "16000", wav])
    model = WhisperModel(a.model, device="auto", compute_type="auto")
    segs, info = model.transcribe(
        wav, language=a.language, vad_filter=True, beam_size=5,
        word_timestamps=True, condition_on_previous_text=False,
        initial_prompt="以下是普通话的句子，请加上标点符号。" if (a.language or "zh") == "zh" else None)
    out = []
    for i, s in enumerate(segs, 1):
        unclear = (s.avg_logprob < -1.0 or s.no_speech_prob > 0.6 or s.compression_ratio > 2.4)
        out.append({"id": i, "start": round(s.start, 2), "end": round(s.end, 2),
                    "zh": s.text.strip(), "unclear": unclear,
                    "avg_logprob": round(s.avg_logprob, 2),
                    "no_speech_prob": round(s.no_speech_prob, 2)})
        print(f"[{s.start:7.2f}-{s.end:7.2f}]{' (?)' if unclear else ''} {s.text.strip()}", flush=True)
    res = {"video": os.path.abspath(a.video), "language": info.language,
           "language_probability": round(info.language_probability, 3),
           "media": probe(a.video), "segments": out}
    with open(os.path.join(a.work, "segments.json"), "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print(f"\nNgôn ngữ: {info.language} ({info.language_probability:.0%}), {len(out)} đoạn, "
          f"{sum(x['unclear'] for x in out)} đoạn nghe không rõ → {a.work}/segments.json")


# ---------------------------------------------------------------- separate
def cmd_separate(a):
    os.makedirs(a.work, exist_ok=True)
    if shutil.which("demucs") is None:
        sys.exit("Chưa có Demucs (pip3 install demucs). Không tách được nhạc nền: "
                 "bản lồng tiếng sẽ không có nhạc nền/hiệu ứng.")
    src = os.path.join(a.work, "orig.wav")
    run(["ffmpeg", "-y", "-v", "error", "-i", a.video, "-vn", "-ac", "2", "-ar", "44100", src])
    sep = os.path.join(a.work, "demucs")
    run(["demucs", "--two-stems=vocals", "-n", a.model, "-o", sep, src])
    base = os.path.join(sep, a.model, "orig")
    shutil.copy(os.path.join(base, "no_vocals.wav"), os.path.join(a.work, "bg.wav"))
    shutil.copy(os.path.join(base, "vocals.wav"), os.path.join(a.work, "vocals.wav"))
    print(f"Đã tách: {a.work}/bg.wav (nhạc nền + hiệu ứng), {a.work}/vocals.wav (giọng nói)")


# ---------------------------------------------------------------- TTS
def pct(x):
    return f"{'+' if x >= 0 else ''}{int(round(x))}%"


async def tts_edge(text, path, rate):
    import edge_tts
    # aiohttp không tự đọc biến môi trường proxy → truyền vào nếu có
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    await edge_tts.Communicate(text, VOICE, rate=pct(rate), proxy=proxy).save(path)


def tts_fake(text, path, rate):
    # Chỉ để chạy thử khi không có mạng: tiếng bíp dài ~ độ dài câu.
    dur = max(0.4, len(text) * 0.075 / (1 + rate / 100))
    run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
         f"sine=frequency=440:duration={dur:.2f}", "-ar", str(SR), path])


def load_pcm(path):
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1",
                          "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def trim_silence(x, thr=0.01):
    import numpy as np
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x
    pad = int(0.03 * SR)
    return x[max(0, idx[0] - pad): idx[-1] + pad]


def atempo(x, factor, tmp):
    import numpy as np
    if factor <= 1.001:
        return x
    src, dst = tmp + "_in.wav", tmp + "_out.wav"
    _write_wav(src, x)
    run(["ffmpeg", "-y", "-v", "error", "-i", src, "-filter:a", f"atempo={factor:.3f}", dst])
    return load_pcm(dst)


def _write_wav(path, x):
    import numpy as np
    p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1",
                        "-i", "pipe:0", path], input=x.astype(np.float32).tobytes(),
                       capture_output=True)
    if p.returncode:
        sys.exit(p.stderr.decode()[-1000:])


# ---------------------------------------------------------------- subtitles
def ts(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def wrap2(text, width):
    """Chia thành tối đa 2 dòng cân đối; trả về list các 'khối' (mỗi khối ≤ 2 dòng)."""
    words = text.split()
    lines, cur = [], ""
    for w in words:
        if cur and len(cur) + 1 + len(w) > width:
            lines.append(cur)
            cur = w
        else:
            cur = f"{cur} {w}".strip()
    if cur:
        lines.append(cur)
    blocks = [lines[i:i + 2] for i in range(0, len(lines), 2)]
    out = []
    for b in blocks:
        if len(b) == 2:  # cân lại 2 dòng cho đều
            ws = " ".join(b).split()
            best = min(range(1, len(ws)), key=lambda k: abs(len(" ".join(ws[:k])) - len(" ".join(ws[k:]))))
            b = [" ".join(ws[:best]), " ".join(ws[best:])]
        out.append("\n".join(b))
    return out


def split_sentences(text):
    parts = re.split(r"(?<=[.!?…;:,])\s+", text.strip())
    return [p for p in parts if p]


def make_cues(lines, width):
    cues = []
    for ln in lines:
        text = ln.get("sub") or ln["vi"]
        start, end = ln["_vstart"], ln["_vend"]
        # chia theo câu trước, rồi theo độ dài
        blocks = []
        for sent in split_sentences(text):
            blocks += wrap2(sent, width)
        merged = []
        for b in blocks:  # gộp khối ngắn liền nhau nếu vẫn ≤ 2 dòng
            if merged and len(merged[-1].replace("\n", " ")) + len(b) + 1 <= width * 2 \
                    and "\n" not in merged[-1] and "\n" not in b:
                cand = wrap2(merged[-1] + " " + b, width)
                if len(cand) == 1:
                    merged[-1] = cand[0]
                    continue
            merged.append(b)
        total = sum(len(b) for b in merged) or 1
        t = start
        for b in merged:
            d = (end - start) * len(b) / total
            cues.append((t, t + d, b))
            t += d
    return cues


def write_srt(cues, path):
    with open(path, "w", encoding="utf-8") as f:
        for i, (s, e, txt) in enumerate(cues, 1):
            f.write(f"{i}\n{ts(s)} --> {ts(e)}\n{txt}\n\n")


# ---------------------------------------------------------------- build
def cmd_build(a):
    import numpy as np
    script = json.load(open(a.script, encoding="utf-8"))
    lines = [l for l in (script["lines"] if isinstance(script, dict) else script) if l.get("vi", "").strip()]
    lines.sort(key=lambda l: l["start"])
    media = probe(a.video)
    dur = media["duration"]
    os.makedirs(a.work, exist_ok=True)
    clipdir = os.path.join(a.work, "tts")
    os.makedirs(clipdir, exist_ok=True)
    tts = tts_fake if a.fake_tts else (lambda t, p, r: asyncio.run(tts_edge(t, p, r)))

    voice = np.zeros(int(math.ceil(dur * SR)) + SR, dtype=np.float32)
    report, cursor = [], 0.0
    for i, ln in enumerate(lines):
        nxt = lines[i + 1]["start"] if i + 1 < len(lines) else dur
        start = max(ln["start"], cursor)
        slot = max(0.3, min(nxt, dur) - start - 0.05)
        path = os.path.join(clipdir, f"{ln.get('id', i + 1):04}.mp3")
        rate = a.rate
        tts(ln["vi"], path, rate)
        x = trim_silence(load_pcm(path))
        need = len(x) / SR / slot
        if need > 1.0 and rate < a.max_rate:  # đọc lại nhanh hơn bằng TTS (tự nhiên hơn atempo)
            rate = min(a.max_rate, (1 + rate / 100) * need * 100 - 100 + 2)
            tts(ln["vi"], path, rate)
            x = trim_silence(load_pcm(path))
            need = len(x) / SR / slot
        tempo = 1.0
        if need > 1.0:
            tempo = min(a.max_tempo, need)
            x = atempo(x, tempo, os.path.join(clipdir, "tmp"))
        d = len(x) / SR
        over = d - slot
        s = int(start * SR)
        if s + len(x) > len(voice):
            voice = np.concatenate([voice, np.zeros(s + len(x) - len(voice), np.float32)])
        voice[s:s + len(x)] += x
        ln["_vstart"], ln["_vend"] = start, start + d
        cursor = start + d + 0.08  # không cho câu sau chồng lên câu trước
        report.append({"id": ln.get("id", i + 1), "start": round(start, 2), "slot": round(slot, 2),
                       "speech": round(d, 2), "rate": pct(rate), "atempo": round(tempo, 2),
                       "overflow": round(over, 2) if over > 0.05 else 0,
                       "shift": round(start - ln["start"], 2)})
    # câu đẩy lùi quá xa → báo để rút gọn bản dịch
    bad = [r for r in report if r["overflow"] > 0 or r["shift"] > 0.5]
    voice = voice[:int(dur * SR)]
    peak = float(np.max(np.abs(voice))) or 1.0
    voice *= min(1.0, 0.95 / peak)
    vwav = os.path.join(a.work, "voice_vi.wav")
    _write_wav(vwav, voice)

    # phụ đề
    base = os.path.splitext(a.out)[0]
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    srt = base + ".srt"
    write_srt(make_cues(lines, a.sub_width), srt)

    # trộn âm: nhạc nền (đã tách giọng) + giọng Việt, nén nền khi có lời
    bg = a.bg or (os.path.join(a.work, "bg.wav") if os.path.exists(os.path.join(a.work, "bg.wav")) else None)
    dub = base + ".m4a"
    if bg:
        fc = (f"[1:a]aresample={SR},aformat=channel_layouts=stereo,volume={a.bg_gain}[bg];"
              f"[0:a]aresample={SR},aformat=channel_layouts=stereo,asplit=2[v][sc];"
              f"[bg][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[duck];"
              f"[duck][v]amix=inputs=2:normalize=0:duration=first,"
              f"loudnorm=I=-16:TP=-1.5:LRA=11[out]")
        run(["ffmpeg", "-y", "-v", "error", "-i", vwav, "-i", bg, "-filter_complex", fc,
             "-map", "[out]", "-ar", str(SR), "-c:a", "aac", "-b:a", "192k", dub])
    else:
        run(["ffmpeg", "-y", "-v", "error", "-i", vwav, "-af",
             f"aresample={SR},aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11",
             "-ar", str(SR), "-c:a", "aac", "-b:a", "192k", dub])

    # ghép video
    if a.soft_subs:
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", a.video, "-i", dub, "-i", srt,
               "-map", "0:v:0", "-map", "1:a:0", "-map", "2:0", "-c:v", "copy", "-c:a", "copy",
               "-c:s", "mov_text", "-metadata:s:s:0", "language=vie", "-shortest", a.out]
    else:
        esc = srt.replace("\\", "/").replace(":", r"\:").replace("'", r"\'")
        style = (f"FontName={a.font},FontSize={a.font_size},PrimaryColour=&H00FFFFFF,"
                 f"OutlineColour=&H00000000,BackColour=&H80000000,BorderStyle=1,Outline=1.6,"
                 f"Shadow=0.8,Alignment=2,MarginV={a.margin_v}")
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", a.video, "-i", dub,
               "-vf", f"subtitles='{esc}':charenc=UTF-8:force_style='{style}'",
               "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-crf", str(a.crf),
               "-preset", a.preset, "-pix_fmt", "yuv420p", "-c:a", "copy",
               "-movflags", "+faststart", a.out]
    run(cmd)
    with open(os.path.join(a.work, "build_report.json"), "w", encoding="utf-8") as f:
        json.dump({"lines": report, "needs_shortening": bad, "background": bg}, f,
                  ensure_ascii=False, indent=1)
    out = probe(a.out)
    print(f"Xong: {a.out}  ({out['width']}x{out['height']}, {out['duration']:.1f}s; gốc "
          f"{media['width']}x{media['height']}, {dur:.1f}s)")
    print(f"Phụ đề: {srt}\nÂm thanh lồng tiếng: {dub}")
    print(f"Nhạc nền: {'giữ (đã tách giọng)' if bg else 'KHÔNG có — chưa tách được giọng khỏi nhạc nền'}")
    if bad:
        print(f"\n{len(bad)} câu quá dài so với khoảng thời gian (bị tràn/đẩy lùi) — nên rút gọn rồi build lại:")
        for r in bad:
            print(f"  id {r['id']}: cần {r['speech']}s, có {r['slot']}s, lệch {r['shift']}s")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)

    s = sp.add_parser("probe"); s.add_argument("video")
    s.set_defaults(fn=lambda a: print(json.dumps(probe(a.video), indent=1)))

    s = sp.add_parser("transcribe"); s.add_argument("video"); s.add_argument("--work", default="work")
    s.add_argument("--model", default="large-v3", help="tiny/base/small/medium/large-v3")
    s.add_argument("--language", default=None, help="zh, yue… (mặc định: tự nhận diện)")
    s.add_argument("--vocals", help="dùng file giọng đã tách (work/vocals.wav) để nhận dạng chính xác hơn")
    s.set_defaults(fn=cmd_transcribe)

    s = sp.add_parser("separate"); s.add_argument("video"); s.add_argument("--work", default="work")
    s.add_argument("--model", default="htdemucs"); s.set_defaults(fn=cmd_separate)

    s = sp.add_parser("build"); s.add_argument("video"); s.add_argument("script", help="vi.json")
    s.add_argument("--out", required=True); s.add_argument("--work", default="work")
    s.add_argument("--bg", help="file nhạc nền đã tách giọng (mặc định work/bg.wav nếu có)")
    s.add_argument("--bg-gain", type=float, default=0.9)
    s.add_argument("--rate", type=float, default=0, help="tốc độ đọc cơ bản, %%")
    s.add_argument("--max-rate", type=float, default=25, help="tốc độ TTS tối đa khi phải đọc nhanh, %%")
    s.add_argument("--max-tempo", type=float, default=1.12, help="atempo tối đa sau TTS")
    s.add_argument("--sub-width", type=int, default=42, help="số ký tự tối đa mỗi dòng phụ đề")
    s.add_argument("--font", default="Noto Sans"); s.add_argument("--font-size", type=int, default=18)
    s.add_argument("--margin-v", type=int, default=22)
    s.add_argument("--crf", type=int, default=18); s.add_argument("--preset", default="medium")
    s.add_argument("--soft-subs", action="store_true", help="nhúng SRT thay vì đè lên hình (không mã hóa lại hình)")
    s.add_argument("--fake-tts", action="store_true", help="chạy thử không cần mạng (tiếng bíp)")
    s.set_defaults(fn=cmd_build)

    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
