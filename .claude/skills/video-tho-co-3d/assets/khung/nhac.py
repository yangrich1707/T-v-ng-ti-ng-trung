#!/usr/bin/env python3
"""Nhạc mẫu không vướng bản quyền: đàn tranh tổng hợp (Karplus–Strong), trống trầm, nền dây, vang hội trường.
Mỗi chữ trong câu thơ rơi đúng một nốt. Cần numpy.
  python3 nhac.py --dai 27.5 --bpm 96 --cau 2.5,5,7.5,10,13.125,15,18.125,20.625 --vang-tu 12.5 --no 1.55,1.95,2.35 --ra nhac.wav"""
import argparse, wave
import numpy as np
a = argparse.ArgumentParser(); a.add_argument('--dai', type=float, required=True); a.add_argument('--bpm', type=float, default=96)
a.add_argument('--cau', default='', help='giây bắt đầu từng câu thơ; câu dài khác nhau thì ghi giây:số-chữ, ví dụ 13.75:7,17.5:9'); a.add_argument('--so-chu', type=int, default=5); a.add_argument('--vang-tu', type=float, default=1e9, help='từ giây này nhạc thưa và trầm đi'); a.add_argument('--sang-lai', type=float, default=1e9, help='từ giây này nhạc đầy trở lại'); a.add_argument('--im', default='', help='khoảng lặng từ-đến, ví dụ 25-28.7'); a.add_argument('--chuong', default='', help='giây có tiếng chuông'); a.add_argument('--hoi', default='', help='trống hội dồn dần, từ-đến, ví dụ 35-37.5,30.6-32.5'); a.add_argument('--cao-trao', type=float, default=1e9, help='từ giây này trống và đàn dày, mạnh nhất'); a.add_argument('--nuoc', default='', help='giây có tiếng nước vỡ'); a.add_argument('--gio', default='', help='giây có tiếng gió lướt (rồng bay)'); a.add_argument('--thang', default='0,2,4,7,9', help='ngũ cung; điệu Bắc Việt Nam: 0,2,5,7,9')
a.add_argument('--no', default='', help='giây có tiếng pháo hoa'); a.add_argument('--giong', type=float, default=293.66, help='tần số nốt chủ'); a.add_argument('--hat', type=int, default=7); a.add_argument('--ra', default='nhac.wav')
a = a.parse_args(); SR = 44100; R = np.random.default_rng(a.hat); N = int((a.dai + .01) * SR); L = np.zeros(N + SR * 6); Rr = L.copy(); phach = 60 / a.bpm
NGU = [int(x) for x in a.thang.split(',')]; hz = lambda b: a.giong * 2 ** ((NGU[b % 5] + 12 * (b // 5)) / 12)   # ngũ cung
def dan(f, d=2.6, sang=.5):
    n = int(SR * d); p = SR / f; k = int(p); x = R.uniform(-1, 1, k); x = sang * x + (1 - sang) * np.convolve(np.r_[x[-8:], x], np.ones(9) / 9, 'valid')[:k]; y = np.empty(n); y[:k] = x; g = .9965 if f < 500 else .994
    for i in range(k, n, k - 1): m = min(k - 1, n - i); y[i:i + m] = g * .5 * (y[i - k:i - k + m] + (y[i - k - 1:i - k - 1 + m] if i > k else np.r_[y[0], y[:m - 1]]))
    t = np.arange(n) / SR; y *= np.minimum(1, t / .002) * np.minimum(1, (d - t) / .2); q = np.arange(n) + np.sin(2 * np.pi * 5.2 * t) * SR * .00006 * np.minimum(1, t / .5); return np.interp(q, np.arange(n), y)
def dat(y, t, am=1, lech=0.):
    i = int(t * SR); m = min(len(y), len(L) - i)
    if i >= 0 and m > 0: L[i:i + m] += y[:m] * am * (1 - max(0, lech)); Rr[i:i + m] += y[:m] * am * (1 + min(0, lech))
def trong(f=62, d=1.1): t = np.arange(int(SR * d)) / SR; return np.sin(2 * np.pi * (f * t + 26 * (1 - np.exp(-t * 26)) / 26 * 1.6)) * np.exp(-t * 4.6) + R.normal(0, 1, len(t)) * np.exp(-t * 70) * .18
def phao(d=1.8): t = np.arange(int(SR * d)) / SR; n = R.normal(0, 1, len(t)); b = np.convolve(n, np.ones(90) / 90, 'same') * 6; return b * np.exp(-t * 5) * .6 + n * (R.random(len(t)) > .9985) * np.exp(-t * 1.6) * 1.5
CAU = [(float(x.split(':')[0]), int(x.split(':')[1]) if ':' in x else a.so_chu) for x in a.cau.split(',') if x]; IM = [float(x) for x in a.im.split('-')] if a.im else [1e9, 1e9]; vg = lambda t: a.vang_tu - .01 <= t < a.sang_lai - .01; lang = lambda t: IM[0] - .01 <= t < IM[1] - .01
def chuong(f=146.8, d=7): t = np.arange(int(SR * d)) / SR; return sum(k * np.sin(2 * np.pi * f * h * t + h) * np.exp(-t * g) for h, k, g in ((.5, .5, .45), (1, 1, .6), (1.19, .55, .8), (1.5, .4, 1.1), (2, .5, 1.3), (2.74, .3, 2), (3.76, .18, 3))) * np.minimum(1, t / .004)
GD = [[5, 7, 8, 9, 10], [10, 9, 7, 8, 7], [7, 8, 10, 12, 10], [9, 8, 7, 5, 7], [5, 4, 3, 2, 3], [7, 5, 4, 5, 3], [4, 3, 2, 0, 2], [3, 2, 0, 1, 0]]
for c, (t0, so) in enumerate(CAU):
    v = vg(t0)
    for i in range(so): dat(dan(hz((GD[c % 8] + GD[(c + 1) % 8])[i]), 3.2, .35 if v else .6), t0 + i * phach / 2, .5 if v else .6, R.uniform(-.35, .35))
    if not v:
        for i in range(3): dat(dan(hz(GD[c % 8][(i + 2) % 5] + 5), 1.4, .8), t0 + (so + i) * phach / 2, .16, .4)
o = phach * 4; CB = [0, 3, 1, 4]
for b in range(int(a.dai / o) + 1):
    t0 = b * o; v = vg(t0); g = CB[b % 4]
    if t0 > a.dai - 2: break
    if lang(t0): continue
    dat(dan(hz(g) / 2, 4, .3), t0, .45 if v else .6, -.2)
    if not v and b: [dat(dan(hz(g + [0, 2, 4, 5, 4, 2, 4, 2][i]) , 1.5, .4), t0 + i * phach / 2, .15, .5 * (-1) ** i) for i in range(8)]; dat(trong(), t0, .75); dat(trong(70), t0 + phach * 2.5, .32); dat(trong(66), t0 + phach * 3, .4)
    n = int(SR * (o + 1.6)); t = np.arange(n) / SR; e = np.minimum(1, t / 1.1) * np.minimum(1, (n / SR - t) / 1.4); day = sum(np.sin(2 * np.pi * hz(g) / 2 * k * t * (1 + d) + k) / k ** 1.7 for k in (1, 2, 3, 4) for d in (-.0016, .0019)); dat(day * e, t0, .045 if v else .06)
if CAU:   # tiếng lấp lánh lúc sao rơi
    for _ in range(26): dat(dan(hz(int(R.integers(12, 20))), .9, .9), CAU[0][0] + R.uniform(0, phach * 4), R.uniform(.03, .09), R.uniform(-.8, .8))
for x in [float(x) for x in a.chuong.split(',') if x]: dat(chuong(), x, .3)
for x in [float(x) for x in a.no.split(',') if x]: dat(phao(), x + .12, .4, R.uniform(-.5, .5))
R2 = np.random.default_rng(77); so_ = lambda s: [float(x) for x in s.split(',') if x]
def loc(x, f0, f1): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * np.exp(-((np.log(np.maximum(f, 1)) - np.log((f0 * f1) ** .5)) / np.log(f1 / f0) * 1.6) ** 2), len(x))
for d in a.hoi.split(','):
    if not d: continue
    t0, t1 = map(float, d.split('-')); x = t0
    while x < t1 - .03: k = (x - t0) / (t1 - t0); dat(trong(74 + 10 * k, .5), x, .12 + .42 * k * k, .25 * (-1) ** int((x - t0) * 40)); x += phach / 2 if k < .3 else phach / 4 if k < .7 else phach / 8
for x in so_(a.nuoc): t = np.arange(int(SR * 1.6)) / SR; dat(loc(R2.normal(0, 1, len(t)), 700, 5000) * np.minimum(1, t / .01) * np.exp(-t * 3.6) * 1.6, x, .5)
for x in so_(a.gio): t = np.arange(int(SR * 2.4)) / SR; e = np.sin(np.pi * np.clip(t / 2.4, 0, 1)) ** 2; n = R2.normal(0, 1, len(t)); dat((loc(n, 180, 700) * (1 - t / 2.4) + loc(n, 500, 2200) * t / 2.4) * e * 1.5, x, .34, -.3); dat((loc(n, 250, 900)) * e, x + .2, .3, .4)
for b in range(int(a.dai / phach) + 1):
    t0 = b * phach
    if a.cao_trao - .01 <= t0 < a.dai - 2.2:
        if b % 4: dat(trong(68), t0, .5 if b % 2 == 0 else .34)
        g = CB[(b // 4) % 4]; [dat(dan(hz(g + q), 1.8, .75), t0 + i * .018, .17, (i - 1) * .35) for i, q in enumerate((5, 7, 10) if b % 2 == 0 else (7, 9, 12))]
def vang(x, h): n = int(SR * 2.4); t = np.arange(n) / SR; ir = np.random.default_rng(h).normal(0, 1, n) * np.exp(-t * 3.1); ir = np.convolve(ir, np.ones(5) / 5, 'same'); ir /= np.sqrt((ir ** 2).sum()); m = 1 << int(np.ceil(np.log2(len(x) + n))); return x + .26 * np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:len(x)]
y = np.stack([vang(L, 1), vang(Rr, 2)], 1)[:N]; t = np.arange(N) / SR; y *= (np.minimum(1, t / .3) * np.clip((a.dai - t) / 2, 0, 1))[:, None]; y = np.tanh(y / np.percentile(np.abs(y), 99.7) * .8); y *= .89 / np.abs(y).max()
with wave.open(a.ra, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
print('→', a.ra, f'{a.dai}s')
