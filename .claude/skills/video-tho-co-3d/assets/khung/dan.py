"""DÀN NHẠC: viết nốt bằng Python, chơi bằng nhạc cụ thu mẫu thật (fluidsynth + soundfont giấy phép MIT/CC0), trộn và làm vang bằng numpy.
Cần: apt-get install -y fluidsynth musescore-general-soundfont-lossless (hoặc fluid-soundfont-gm); pip numpy; ffmpeg.
  from dan import Ban;  b = Ban(dai=47.5, bpm=96)
  b.be('tranh', 'Koto', gain=.9, lech=-.2, vang=.3);  b.not_('tranh', t, 74, d=.6, v=96);  b.xuat('nhac.wav')
Nốt ghi bằng số MIDI (74 = Rê 5), thời gian bằng giây của phim nên khớp thẳng với mốc trong kịch bản."""
import os, struct, subprocess, tempfile, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SR = 44100
# Nhạc cụ Việt không có trong bộ mẫu; dùng họ hàng gần nhất: đàn tranh ≈ koto, tam thập lục ≈ dulcimer, sáo ≈ flute, nhị ≈ violin/fiddle
NHAC_CU = dict(Koto=107, Dulcimer=15, Flute=73, Shakuhachi=77, Violin=40, Cello=42, Fiddle=110, Tremolo=44, Pizzicato=45, Harp=46, Timpani=47, Strings=48, SlowStrings=49, Choir=52, Oohs=53, Trumpet=56, Trombone=57, Tuba=58, Horn=60, Brass=61, Glockenspiel=9, Bells=14, Taiko=116, Tom=117, RevCymbal=119, Contrabass=43, Piccolo=72)
def tim_sf():
    for f in (os.environ.get('SOUNDFONT', ''), '/usr/share/sounds/sf2/MuseScore_General_Full.sf2', '/usr/share/sounds/sf3/MuseScore_General.sf3', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/usr/share/soundfonts/FluidR3_GM.sf2'):
        if f and os.path.exists(f): return f
    raise SystemExit('Chưa có soundfont: apt-get install -y fluidsynth fluid-soundfont-gm')
def _vlq(n):
    b = [n & 127]; n >>= 7
    while n: b.append(n & 127 | 128); n >>= 7
    return bytes(b[::-1])
class Ban:
    def __init__(s, dai, bpm=96, hat=7): s.dai, s.bpm, s.p = dai, bpm, 60 / bpm; s.R = np.random.default_rng(hat); s.ds = {}; s.N = int((dai + 6) * SR); s.them = []; s.tong = [(0, 0)]   # p: một phách; tong: [(giây, dB)] nâng hạ cả dàn theo thời gian
    def be(s, ten, nc, gain=1., lech=0., vang=.3, trong=False, som=0.): s.ds[ten] = dict(nc=nc, gain=gain, lech=lech, vang=vang, trong=trong, som=som, ev=[])   # som: vào sớm mấy giây, bù cho dây/kèn/hợp xướng nhả tiếng chậm
    def _ev(s, ten, t, b, uu=1): s.ds[ten]['ev'].append((max(0, t), uu, b))
    def not_(s, ten, t, n, d=.5, v=90, xo=.006):  # xo: lệch tay người chơi
        t = t + s.R.normal(0, xo) - s.ds[ten]['som']; v = int(np.clip(v + s.R.normal(0, 3), 1, 127)); c = 9 if s.ds[ten]['trong'] else 0
        s._ev(ten, t, bytes([0x90 | c, n, v]), 2); s._ev(ten, t + d, bytes([0x80 | c, n, 0]), 1)
    def hop(s, ten, t, ns, d=1., v=80, rai=0.):
        for i, n in enumerate(ns): s.not_(ten, t + i * rai, n, d - i * rai, v)
    def cau(s, ten, t, ds, v=90, noi=.95, dich=0):  # ds: [(nốt hoặc None, số phách)]
        for n, b in ds:
            if n is not None: s.not_(ten, t, n + dich, b * s.p * noi, v)
            t += b * s.p
        return t
    def cc(s, ten, t, so, v): s._ev(ten, t, bytes([0xB0, so, int(np.clip(v, 0, 127))]), 0)
    def to(s, ten, t0, t1, a, b, cong=1.):  # to dần / nhỏ dần (expression)
        for k in np.linspace(0, 1, max(2, int((t1 - t0) * 24))): s.cc(ten, t0 + (t1 - t0) * k, 11, a + (b - a) * k ** cong)
    def nhan(s, ten, t, d, a, b=0.):  # nhấn dây: trượt cao độ từ a tới b (nửa cung, trong ±2)
        for k in np.linspace(0, 1, 12):
            x = int(np.clip(8192 + (a + (b - a) * (1 - (1 - k) ** 2)) * 4096, 0, 16383)); s._ev(ten, t + d * k, bytes([0xE0, x & 127, x >> 7]), 0)
    def tieng(s, y, t, gain=1., lech=0., vang=.3): s.them.append((np.asarray(y, float), t, gain, lech, vang))   # tiếng tự tổng hợp
    def _midi(s, k, f):
        TPQ = 960; nhip = TPQ * s.bpm / 60; c = 9 if k['trong'] else 0; pc = k['nc'] if isinstance(k['nc'], int) else NHAC_CU[k['nc']]; d = b'\x00\xff\x51\x03' + int(6e7 / s.bpm).to_bytes(3, 'big') + b'\x00' + bytes([0xC0 | c, pc]) + b'\x00' + bytes([0xB0 | c, 7, 110]); cu = 0
        for t, _, b in sorted(k['ev'], key=lambda e: (e[0], e[1])): x = round(t * nhip); d += _vlq(x - cu) + b; cu = x
        d += _vlq(TPQ * 8) + b'\xff\x2f\x00'; open(f, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, TPQ) + b'MTrk' + struct.pack('>I', len(d)) + d)
    def _choi(s, ten, tam):
        k = s.ds[ten]; f = os.path.join(tam, ten); s._midi(k, f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.5', '-r', str(SR), '-O', 'float', '-T', 'wav', '-F', f + '.wav', tim_sf(), f + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f + '.wav', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], check=True, stdout=subprocess.PIPE).stdout; x = np.frombuffer(r, np.float32).reshape(-1, 2).astype(float); y = np.zeros((s.N, 2)); m = min(len(x), s.N); y[:m] = x[:m]; return y
    def tron(s):
        kho = np.zeros((s.N, 2)); uot = np.zeros((s.N, 2)); s.rieng = {}
        with tempfile.TemporaryDirectory() as tam, ThreadPoolExecutor(3) as ex:
            for ten, y in zip(s.ds, ex.map(lambda t: s._choi(t, tam), s.ds)):
                k = s.ds[ten]; y = y * k['gain'] * np.array([min(1, 1 - k['lech']), min(1, 1 + k['lech'])]); s.rieng[ten] = y; kho += y; uot += y * k['vang']
        for y, t, g, l, v in s.them:
            i = int(t * SR); m = min(len(y), s.N - i)
            if m > 0: z = y[:m, None] * g * np.array([min(1, 1 - l), min(1, 1 + l)]); kho[i:i + m] += z; uot[i:i + m] += z * v
        return (kho + s._vang(uot)) * 10 ** (np.interp(np.arange(s.N) / SR, *zip(*s.tong)) / 20)[:, None]
    def _vang(s, x, dai=3.2, tre=.028):  # vang hội trường: đuôi dài, tiếng cao tắt trước
        n = int(SR * dai); t = np.arange(n) / SR; m = 1 << int(np.ceil(np.log2(len(x) + n))); ra = np.zeros_like(x); f = np.fft.rfftfreq(n, 1 / SR)
        for c in (0, 1):
            g = np.random.default_rng(90 + c).normal(0, 1, n); G = np.fft.rfft(g); ir = sum(np.fft.irfft(G * np.exp(-((np.log2(np.maximum(f, 20)) - np.log2(fc)) / 1.1) ** 2), n) * np.exp(-t * q) for fc, q in ((160, 2.4), (600, 2.5), (2000, 3.3), (6000, 6))); ir *= np.minimum(1, t / .012); ir = np.r_[np.zeros(int(tre * SR)), ir][:n]; ir /= np.sqrt((ir ** 2).sum()); ra[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], m) * np.fft.rfft(ir, m), m)[:len(x)]
        return ra
    def xuat(s, f, lufs=-14., mo=.01, tat=1.2):
        y = s.tron()[:int(s.dai * SR)]; t = np.arange(len(y)) / SR; y *= (np.minimum(1, t / mo) * np.clip((s.dai - t) / tat, 0, 1))[:, None]; y -= y.mean(0); y /= np.abs(y).max()
        for _ in range(3):  # đưa về đúng độ to chuẩn mạng xã hội rồi chặn đỉnh êm
            g = 10 ** ((lufs - do_to(y)) / 20); y = chan(y * g, 10 ** (-1.2 / 20))
        ghi(y, f); s.ket = y; print('→', f, f'{s.dai}s', f'{do_to(y):.1f} LUFS, đỉnh {20 * np.log10(np.abs(y).max()):.1f} dB'); return y
def ghi(y, f):
    with wave.open(f, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
def chan(y, tran):  # hạn đỉnh: hạ âm lượng trước 4 ms, thả ra trong 120 ms, không bẻ méo sóng
    d = np.abs(y).max(1); n = int(.004 * SR); k = np.minimum(1, tran / np.maximum(d, 1e-9)); B = 64; m = int(np.ceil(len(k) / B)); kb = np.array([k[i * B:(i + 1) * B].min() for i in range(m)]); w = n // B + 1; kb = np.array([kb[max(0, i - w):i + w + 1].min() for i in range(m)]); tha = np.exp(-B / SR / .12)
    for i in range(1, m): kb[i] = min(kb[i], 1 - (1 - kb[i - 1]) * tha)
    return np.clip(y * np.interp(np.arange(len(k)), (np.arange(m) + .5) * B, kb)[:, None], -tran, tran)
def do_to(y):  # LUFS theo ITU-R BS.1770 (lọc K trong miền tần số, khối 400 ms, hai ngưỡng)
    f = np.fft.rfftfreq(len(y), 1 / SR); z = np.exp(-2j * np.pi * f / SR); w0 = 2 * np.pi * 1681.97 / SR; A = 10 ** (4 / 40); al = np.sin(w0) / (2 * .7072); c = np.cos(w0); q = 2 * np.sqrt(A) * al
    H = A * ((A + 1) + (A - 1) * c + q - 2 * ((A - 1) + (A + 1) * c) * z + ((A + 1) + (A - 1) * c - q) * z ** 2) / ((A + 1) - (A - 1) * c + q + 2 * ((A - 1) - (A + 1) * c) * z + ((A + 1) - (A - 1) * c - q) * z ** 2)
    w0 = 2 * np.pi * 38.135 / SR; al = np.sin(w0) / (2 * .5003); c = np.cos(w0); H = H * ((1 + c) / 2 * (1 - z) ** 2) / (1 + al - 2 * c * z + (1 - al) * z ** 2)
    x = np.stack([np.fft.irfft(np.fft.rfft(y[:, i]) * H, len(y)) for i in (0, 1)], 1); b, h = int(.4 * SR), int(.1 * SR); S = np.cumsum(np.r_[0, (x ** 2).sum(1)]); i = np.arange(0, len(x) - b, h); p = (S[i + b] - S[i]) / b; l = -.691 + 10 * np.log10(p + 1e-12); g = p[l > -70]; r = -.691 + 10 * np.log10(g.mean()) - 10; return -.691 + 10 * np.log10(p[(l > -70) & (l > r)].mean())
# ---------- Tiếng tự tổng hợp ----------
_R = np.random.default_rng(77)
def loc(x, f0, f1): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * np.exp(-((np.log(np.maximum(f, 1)) - np.log((f0 * f1) ** .5)) / np.log(f1 / f0) * 1.6) ** 2), len(x))
def dan_bau(ds, tat=1.15):  # đàn bầu: một dây, tiếng bồi, luyến bằng cần. ds: [(giây từ đầu câu, nốt MIDI, gảy mạnh 0..1 (0 = chỉ luyến))]
    dai = ds[-1][0] + 2.6; n = int(dai * SR); t = np.arange(n) / SR; cao = np.full(n, float(ds[0][1])); manh = np.zeros(n)
    for (t0, no, g), sau in zip(ds, ds[1:] + [(dai, 0, 0)]):
        i, j = int(t0 * SR), int(sau[0] * SR); k = np.arange(n - i) / SR; cu = cao[i - 1] if i else no - 1.5; cao[i:] = no + (cu - no) * np.exp(-k / (.045 if g else .075)); rung = np.minimum(1, np.maximum(0, k - .16) / .3) * .32 * np.sin(2 * np.pi * 5.4 * k); cao[i:] += rung
        if g: manh[i:] = g * np.minimum(1, k / .004) * (.25 * np.exp(-k * 9) + .75 * np.exp(-k * tat))
    pha = 2 * np.pi * np.cumsum(440 * 2 ** ((cao - 69) / 12)) / SR; e = np.minimum(1, (dai - t) / .4); return sum(a * np.sin(h * pha) * manh ** (1 + .28 * (h - 1)) for h, a in ((1, 1), (2, .42), (3, .2), (4, .1), (5, .05))) * e * .5
def phao(d=2.4, xa=.5): t = np.arange(int(SR * d)) / SR; n = _R.normal(0, 1, len(t)); return loc(n, 45, 240) * np.minimum(1, t / .004) * np.exp(-t * 5.5) * 3.2 + loc(n, 400, 2500) * np.exp(-t * 16) * .5 * (1 - xa) + loc(n * (_R.random(len(t)) > .9988), 1500, 9000) * np.minimum(1, np.maximum(0, t - .25) / .25) * np.exp(-t * 1.7) * 6
def gio(d=2.4, f0=180, f1=2200, dinh=.5): t = np.linspace(0, 1, int(SR * d)); e = np.where(t < dinh, t / dinh, (1 - t) / (1 - dinh)) ** 2; n = _R.normal(0, 1, len(t)); return (loc(n, f0, f0 * 4) * (1 - t) + loc(n, f1 / 4, f1) * t) * e * 1.6
def nuoc(d=1.8): t = np.arange(int(SR * d)) / SR; n = _R.normal(0, 1, len(t)); return (loc(n, 600, 5200) * np.minimum(1, t / .012) * np.exp(-t * 3.4) + loc(n, 90, 400) * np.minimum(1, t / .01) * np.exp(-t * 7) * 1.4) * 1.5
def am_tram(d=2.2, f=46): t = np.arange(int(SR * d)) / SR; return np.sin(2 * np.pi * (f * t + 1.5 * (1 - np.exp(-t * 20)))) * np.minimum(1, t / .003) * np.exp(-t * 2.1)
def hut(d=1.2): t = np.linspace(0, 1, int(SR * d)); return loc(_R.normal(0, 1, len(t)), 900, 9000) * t ** 3.2 * np.minimum(1, (1 - t) / .01) * 1.4   # tiếng hút ngược trước cú đánh
def vun(n=70, d=1.6, f0=2200, f1=9000, tat=.09, dau=.35):  # mảnh vỡ: n tiếng "keng" ngắn rơi thưa dần. Kính: 2200–9000 Hz; đá: 180–1400 Hz
    y = np.zeros(int(SR * (d + 1)))
    for _ in range(n):
        i = int(SR * d * _R.random() ** (1 / dau if dau < 1 else dau)); T = tat * (.4 + 1.6 * _R.random()); t = np.arange(int(SR * T * 5)) / SR; f = f0 * (f1 / f0) ** _R.random(); k = np.sin(2 * np.pi * f * t + _R.random() * 6) * np.exp(-t / T) * (.3 + _R.random()); m = min(len(k), len(y) - i); y[i:i + m] += k[:m]
    t = np.arange(len(y)) / SR; return y * .12 + loc(_R.normal(0, 1, len(t)), f0, f1) * np.exp(-t * 22) * .9
def dai_bac(d=3.2):  # đại bác: nổ gần, đuôi vang xa
    t = np.arange(int(SR * d)) / SR; n = _R.normal(0, 1, len(t)); return np.tanh((np.sin(2 * np.pi * (38 * t + 3.2 * (1 - np.exp(-t * 14)))) * np.exp(-t * 2.4) * 1.5 + loc(n, 60, 500) * np.exp(-t * 4.5) * 5 + loc(n, 500, 5000) * np.exp(-t * 26) * 2.2) * np.minimum(1, t / .002))
def nut_da(d=2.3, n=46):  # đá nứt: tiếng "tách" dày dần lên
    y = np.zeros(int(SR * (d + .3)))
    for j in range(n):
        i = int(SR * d * (j / n) ** .55); t = np.arange(int(SR * .05)) / SR; k = loc(_R.normal(0, 1, len(t)), 500 + 900 * _R.random(), 6000) * np.exp(-t * (90 + 160 * _R.random())) * (.25 + .75 * j / n); m = min(len(k), len(y) - i); y[i:i + m] += k[:m]
    return y * 2.2
