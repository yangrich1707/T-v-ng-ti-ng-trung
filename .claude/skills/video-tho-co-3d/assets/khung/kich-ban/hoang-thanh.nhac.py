#!/usr/bin/env python3
"""Nhạc phim Hoàng thành Thăng Long: 55 giây, 96 BPM, 22 ô × 2,5 giây. Giai điệu tự soạn: chủ đề "rồng lên" vọt quãng bốn rồi quãng năm (A D E A).
  python3 kich-ban/hoang-thanh.nhac.py nhac.wav [--rieng]
Đường đi: Rê thứ (sông Hồng) → Rê trưởng (chữ Thăng Long, Đoan Môn) → trượt xuống theo từng tầng đất → Rê thứ hơi Nam (1882, 1886) → lặng → Rê trưởng (rồng bay) → Mi trưởng (pháo hoa, kết).
Mốc hình: 0 rồng vọt · 5 chữ THĂNG LONG · 12,5 đèn bật · 15 / 16,875 / 18,4375 đổi hoa văn · 23,125 kính vỡ · 24,06 + 0,625k qua từng triều · 27,5 đại bác, 28,44 và 29,375 trúng tường · 35 đá nứt · 36,875 mắt mở · 37,5 rồng bay · 42,5 pháo hoa · 47,5 pháo sen · 48,75 bốn chữ 昇龍皇城 · 50 kết."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from dan import Ban, dan_bau, phao, gio, nuoc, am_tram, hut, vun, dai_bac, nut_da
b = Ban(55, 96, hat=11); p = b.p; O = 4 * p; o = lambda k, ph=0.: k * O + ph * p
b.be('tranh', 'Koto', 1.3, -.25, .30); b.be('tranh2', 'Koto', 1.0, .35, .35); b.be('lam', 'Dulcimer', .9, .3, .35); b.be('sao', 'Flute', .62, .12, .42, som=.02); b.be('nhi', 'Violin', 1.0, -.15, .42, som=.03); b.be('tieu', 'Shakuhachi', .62, .05, .6)
b.be('day', 'Strings', .62, -.1, .35, som=.045); b.be('day2', 'SlowStrings', .6, .15, .4, som=.08); b.be('run', 'Tremolo', 1.2, 0, .35, som=.03); b.be('giat', 'Pizzicato', .55, .2, .3); b.be('tram', 'Contrabass', .7, 0, .2); b.be('cello', 'Cello', .62, .15, .3, som=.03)
b.be('ken', 'Horn', .72, -.2, .42, som=.03); b.be('ken2', 'Trombone', .5, .2, .35, som=.025); b.be('ken3', 'Trumpet', .55, .1, .4, som=.015); b.be('tuba', 'Tuba', .55, 0, .25, som=.03); b.be('ca', 'Choir', .74, 0, .5, som=.07); b.be('chuong', 'Bells', .5, .2, .5); b.be('linh', 'Glockenspiel', .6, .35, .5); b.be('hac', 'Harp', 1.2, -.35, .4)
b.be('trong', 'Taiko', 1.0, 0, .28); b.be('trong2', 'Tom', 1.9, .25, .3); b.be('dinh', 'Timpani', .8, -.1, .3); b.be('bo', 48, .8, .05, .35, trong=True)
CHUM, CHUM2, LA, CAI = 49, 57, 52, 35; RE, MI = (0, 2, 4, 7, 9), (2, 4, 6, 9, 11); RET = (0, 3, 5, 7, 10)   # ngũ cung Rê trưởng, Mi trưởng, Rê thứ
def no(t, v=110, chum=True):
    b.not_('trong', t, 41, 1.2, v, 0); b.not_('trong', t, 48, 1, v - 12, 0); b.not_('bo', t, CAI, 1, v, 0); b.tieng(am_tram(), t, .32 * v / 110, 0, .1)
    if chum: b.not_('bo', t, CHUM, 3, v - 14, 0)
def vuot(t0, t1, a, z, ten='tranh', v0=46, v1=92, thang=RE):
    ns = [n for n in range(min(a, z), max(a, z) + 1) if (n - 62) % 12 in thang]; ns = ns if z > a else ns[::-1]; m = len(ns) - 1
    for i, n in enumerate(ns): b.not_(ten, t0 + (t1 - t0) * (i / m) ** .85, n, .5, v0 + (v1 - v0) * i / m, .002)
def hoaam(k, ph, dai, nen, tren, v=78, ten=('day', 'day2')):
    t = o(k, ph); b.hop(ten[0], t, tren, dai * p * .99, v); b.hop(ten[1], t, [n - 12 for n in tren[:2]], dai * p * .99, v - 6); b.not_('tram', t, nen, dai * p * .97, v + 4); b.not_('cello', t, nen + 12, dai * p * .97, v - 2)
MAU = [118, 0, 62, 74, 98, 66, 0, 80, 108, 0, 66, 84, 100, 70, 86, 96]
def hoi(k, tang=0, tu=0, den=16):
    for j in range(tu, den):
        if MAU[j]: b.not_('trong', o(k) + j * p / 4, 41 if j in (0, 8) else 45 if j in (4, 12) else 50, .5, MAU[j] + tang, .004)
        b.not_('trong2', o(k) + j * p / 4, 57 if j % 4 == 0 else 64, .15, 50 + 22 * (j % 4 == 0) + tang, .004)
    b.not_('bo', o(k), CAI, 1, 108); b.not_('bo', o(k, 2), CAI, 1, 98)
# ---- Chủ đề "rồng lên" trên Rê: A3 D E | A . B A || F# E F# A E || A3 D E A B D || B A F# E D ----
T1 = [(57, .5), (62, .5), (64, .5), (69, 1.5), (71, .5), (69, .5)]; T2 = [(66, 1), (64, .5), (66, .5), (69, 1), (64, 1)]
T3 = [(57, .5), (62, .5), (64, .5), (69, 1), (71, .5), (74, 1)]; T4 = [(71, .5), (69, .5), (66, .5), (64, .5), (62, 2)]
def hat(t, cau, ds, noi=.96):   # nhiều bè cùng hát một câu: ds = [(bè, dịch nửa cung, lực)]
    for ten, dich, v in ds: b.cc(ten, t - .02, 11, 122); b.cau(ten, t, cau, v, noi, dich)

# ---- Ô 0–1: sông Hồng 1010, Rê thứ. Cú đánh và tiếng nước ngay khung đầu ----
no(0, 124); b.tieng(nuoc(2.4), 0, .55, .25, .35); b.tieng(nuoc(1.6), .32, .3, -.3, .4); b.not_('bo', 0, CHUM2, 3, 104, 0)
b.hop('tuba', 0, [38, 33], 1.15, 116); b.hop('ken2', 0, [38, 45, 50], 1.1, 114); b.hop('ca', 0, [62, 65, 69, 74], 1.2, 104); b.cc('ca', 0, 11, 118)
b.cau('ken', .0, [(50, .5), (57, .5), (62, 1), (65, .5), (67, .5), (69, 1)], 116, .96); b.cau('ken3', .625, [(62, 1), (65, .5), (67, .5), (69, 1)], 98, .96); b.cc('ken', 0, 11, 124)
b.cau('ken', 2.5, [(69, 1), (72, .5), (69, .5), (67, .5), (69, 1.5)], 110, .97); b.cau('nhi', 2.5, [(69, 1), (72, .5), (69, .5), (67, .5), (69, 1.5)], 88, .97, 12)
for j in range(32):   # đàn dây chạy móc kép, hòa âm Rê thứ → Si giáng → Đô
    t = j * p / 4; nen = 50 if j < 16 else 46 if j < 24 else 48; n = [0, 7, 12, 7][j % 4] + nen; b.not_('giat', t, n, .2, 92 if j % 4 == 0 else 68, .003); b.not_('cello', t, n, .14, 84 if j % 4 == 0 else 60, .003)
    b.not_('trong', t, 41 if j % 8 == 0 else 45 if j % 8 == 6 else 50, .4, (104 if j % 8 == 0 else 84 if j % 8 == 6 else 50 + 12 * (j % 2)) - 4, .004)
hoaam(0, 2, 2, 38, [62, 65, 69], 84); hoaam(1, 0, 2, 34, [62, 65, 70], 84); hoaam(1, 2, 2, 36, [64, 67, 72], 90); b.hop('ca', 2.5, [65, 70, 74], 1.22, 92); b.hop('ca', 3.75, [67, 72, 76], 1.2, 104); b.to('ca', 3.7, 4.95, 96, 127); b.to('day', 3.75, 4.95, 90, 127)
vuot(.9, 1.85, 62, 93, 'hac', 60, 96, RET); vuot(4.3, 5, 57, 91, 'hac', 60, 112, RET); vuot(4.45, 5, 50, 86, 'tranh', 60, 108, RET); b.tieng(hut(1.2), 3.8, .2, 0, .1)
for j in range(14): b.not_('dinh', 4.375 + j * p / 14, 45, .15, 56 + j * 5, .002)
# ---- Ô 2: chữ THĂNG LONG, sáng bừng sang Rê trưởng. Ba tiếng đánh theo ba dòng chữ ----
no(5, 127); b.not_('bo', 5, CHUM2, 3, 112, 0); b.not_('bo', 5, LA, 3, 92, 0); b.not_('chuong', 5, 74, 3, 104); b.tieng(am_tram(3, 37), 5, .42, 0, .2); no(5.3125, 104, False); no(5.9375, 96, False)
hat(5, T1, [('ken', 0, 122), ('ken3', 0, 108), ('day', 12, 100), ('nhi', 12, 92), ('sao', 12, 94)]); hoaam(2, 0, 2, 38, [62, 66, 69], 96); hoaam(2, 2, 2, 43, [62, 67, 71], 96)
b.hop('ken2', 5, [38, 50, 57], 1.2, 110); b.hop('ken2', 6.25, [43, 50, 59], 1.15, 106); b.not_('tuba', 5, 38, 1.2, 112); b.not_('tuba', 6.25, 43, 1.15, 108); b.hop('ca', 5, [62, 66, 69, 74], 1.22, 112); b.hop('ca', 6.25, [62, 67, 71, 74], 1.2, 112); b.cc('ca', 4.99, 11, 124)
for j, n in enumerate([74, 78, 81, 86, 79, 83, 86, 90]): b.not_('linh', 5 + j * p / 2, n, .8, 74)
for j in (6, 8, 10, 11, 12, 13, 14, 15): b.not_('trong', 5 + j * p / 4, 45 if j % 4 == 0 else 50, .4, 78 + j * 2, .004)
b.tieng(hut(.9), 6.6, .2, 0, .1); b.tieng(gio(1.2, 300, 4000, .8), 6.5, .5, 0, .2)
# ---- Ô 3–4: nghìn năm sau. Đàn bầu hát chủ đề bên lá cờ, đàn tranh rải ----
b.not_('chuong', 7.5, 69, 3, 70); b.tieng(dan_bau([(0, 69, 1), (.3125, 74, .6), (.625, 76, .8), (.94, 81, 1), (1.875, 83, .5), (2.19, 81, .7), (2.5, 78, .9), (3.1, 76, .5), (3.44, 78, .6), (3.75, 81, .9)], 1.1), 7.5, .20, 0, .5)
for (k, ph, nen, tr), v in zip(((3, 0, 43, [62, 66, 71]), (3, 2, 45, [61, 64, 69]), (4, 0, 47, [62, 66, 69]), (4, 2, 45, [62, 64, 69])), (52, 54, 58, 70)): hoaam(k, ph, 2, nen, tr, v)
b.cc('day', 7.49, 11, 84); b.to('day', 10.2, 12.45, 84, 127); b.to('day2', 10.2, 12.45, 90, 124)
for j, n in enumerate([55, 62, 66, 71, 74, 71, 66, 62, 57, 64, 69, 73, 76, 73, 69, 64, 59, 66, 69, 74, 78, 74, 69, 66, 57, 64, 69, 74, 76, 78, 81, 83]): b.not_('tranh', 7.5 + j * p / 4, n, 1.1, (80 if j % 4 == 0 else 58) + (j > 23) * (j - 23) * 4, .005)
for j in range(8): b.not_('trong', 7.5 + j * p, 41 if j % 2 == 0 else 45, .8, 58 + j * 3)
for j in range(20): b.not_('dinh', 11.25 + j * p / 10, 45, .15, 34 + j * 4, .002)
b.hop('ca', 11.25, [62, 64, 69], 1.22, 88); b.to('ca', 11.25, 12.45, 40, 124); b.tieng(hut(1.2), 11.3, .17, 0, .1); vuot(11.9, 12.5, 57, 93, 'hac', 50, 108)
# ---- Ô 5–7: đèn bật, trình chiếu. Nhịp múa: trống, đàn tranh, nhị và sáo hát trọn chủ đề ----
no(12.5, 122); b.not_('chuong', 12.5, 74, 3, 92); HA = [[(0, 38, [62, 66, 69]), (2, 43, [62, 67, 71])], [(0, 47, [62, 66, 71]), (2, 45, [61, 64, 69])], [(0, 38, [62, 66, 69]), (2, 43, [62, 67, 71])]]
for i, (k, cau) in enumerate(((5, T1), (6, T2), (7, T3))):
    hat(o(k), cau, [('nhi', 12, 96 + i * 4), ('sao', 12, 92 + i * 4), ('tranh', 12, 104)] + ([('ken', 0, 92 + i * 6)] if i else [])); [hoaam(k, ph, 2, nen, tr, 74 + i * 6) for ph, nen, tr in HA[i]]
    for j in range(16):
        nen, tr = HA[i][j // 8][1:]; b.not_('lam', o(k) + j * p / 4, ([tr[0], tr[1], tr[2], tr[1]][j % 4]) + 12, .35, 74 if j % 4 == 0 else 54, .003); b.not_('giat', o(k) + j * p / 4, nen + [12, 24, 19, 24][j % 4], .2, 86 if j % 4 == 0 else 60, .003)
        v = [112, 0, 48, 70, 94, 0, 76, 50, 104, 0, 82, 54, 96, 58, 78, 88][j]; v and b.not_('trong', o(k) + j * p / 4, 41 if j in (0, 8) else 45 if j in (4, 12) else 50, .5, v + i * 4, .004); b.not_('trong2', o(k) + j * p / 4, 57 if j % 4 == 0 else 64, .15, 40 + 18 * (j % 4 == 0) + i * 6, .004)
    b.not_('bo', o(k), CAI, 1, 98 + i * 4); b.not_('bo', o(k, 2), CAI, 1, 90 + i * 4)
b.cc('sao', 12.48, 11, 120)
for t, n in ((15, 78), (16.875, 81), (18.4375, 86)): b.not_('bo', t, CHUM if t < 18 else CHUM2, 2.2, 88, 0); b.not_('chuong', t, n - 12, 2, 82); vuot(t - .3, t, n - 17, n, 'hac', 56, 100); vuot(t, t + .55, n + 7, n - 12, 'linh', 70, 46); b.tieng(hut(.7), t - .7, .09, 0, .1)   # mỗi lần đổi hoa văn: chũm choẹ, chuông, vuốt dây
b.cc('ca', 17.49, 11, 96); b.hop('ca', 17.5, [62, 66, 69], 1.22, 88); b.hop('ca', 18.75, [62, 67, 71, 74], 1.22, 98); b.hop('ken2', 17.5, [38, 50, 57], 1.2, 84); b.hop('ken2', 18.75, [43, 50, 59], 1.2, 88)
# ---- Ô 8: vòm cổng của vua. Thưa lại, tiếng vọng, rồi nín thở trên mặt kính ----
b.not_('bo', 20, LA, 3, 70); hat(20, [(71, .5), (69, .5), (66, .5), (64, .5), (62, 1.6)], [('tieu', 0, 78)]); b.hop('ca', 20, [59, 62, 67], 1.24, 84); b.hop('ca', 21.25, [57, 61, 64], 1.3, 76); b.to('ca', 21.2, 22.6, 96, 40); hoaam(8, 0, 2, 43, [59, 62, 67], 62); hoaam(8, 2, 2, 45, [57, 61, 64], 56); b.to('day', 21.3, 22.6, 100, 46)
for j, v in enumerate([92, 0, 0, 60, 76, 0, 56, 0, 84, 0, 0, 54]):
    if v: b.not_('trong', 20 + j * p / 4 * 1.0, 38 if j % 8 == 0 else 45, 1, v)
b.hop('run', 22.5, [69, 73, 76], .6, 56); b.to('run', 22.5, 23.1, 30, 110, 1.6); b.not_('linh', 22.5, 93, 1, 56); b.not_('linh', 22.8125, 88, 1, 50); b.tieng(hut(.7), 22.41, .16, 0, .1)
# ---- Ô 9–10: kính vỡ, rơi. Mỗi triều một cú trống, cả dàn tụt dần: Rê, Đô, Si giáng, La, Sol ----
no(23.125, 120); b.tieng(vun(90, 1.7), 23.125, .55, .1, .35); b.tieng(vun(50, 1.3, 3000, 11000, .06), 23.2, .35, -.4, .35); b.tieng(gio(4.6, 160, 1800, .75), 23.1, .5, 0, .3)
ROI = [(24.0625, 50, [62, 65, 69]), (24.6875, 48, [60, 64, 67]), (25.3125, 46, [58, 62, 65]), (25.9375, 45, [57, 60, 64]), (26.5625, 43, [55, 58, 62])]
for i, (t, nen, tr) in enumerate(ROI):
    b.not_('trong', t, 41 - (i > 2) * 3, 1, 108 + i * 3, 0); b.not_('bo', t, CAI, 1, 106, 0); b.tieng(am_tram(1.2, 52 - i * 4), t, .34, 0, .15); b.tieng(gio(.7, 300, 3600, .5), t - .35, .5, (-1) ** i * .5, .15); b.not_('chuong', t, nen + 24, 1.5, 88); b.hop('ken2', t, [nen, tr[0], tr[1]], .6, 92 + i * 3); b.hop('ca', t, tr, .62, 96); b.not_('tuba', t, nen - 12 if nen > 45 else nen, .6, 100); b.cc('ca', t - .01, 11, 116)
    for j in range(8): b.not_('lam', t + j * p / 8, tr[2 - j % 3] + 24 - 12 * (j > 3), .2, 80 - j * 3, .002); b.not_('cello', t + j * p / 8, [nen + 12, nen + 7, nen, nen + 7][j % 4], .1, 84, .002)
b.to('run', 26.5, 27.15, 40, 127); b.hop('run', 26.5625, [58, 61, 64], .6, 90); b.tieng(hut(.75), 26.4, .2, 0, .1)
# ---- Ô 11–12: 1882. Lặng một nhịp rồi đại bác; hai phát trúng tường; tro bụi ----
b.tieng(dai_bac(), 27.5, .46, 0, .45); b.tieng(gio(.95, 500, 5200, .95), 27.5, .6, -.3, .1)
for i, t in enumerate((28.4375, 29.375)): b.tieng(dai_bac(2.6), t, .46, -.35, .4); b.tieng(vun(60, 1.7, 180, 1500, .035), t + .06, .8, -.35, .3); no(t, 118); b.hop('ken2', t, [38, 39, 45], .85, 116); b.hop('ken', t, [50, 56, 57], .8, 104); b.hop('tuba', t, [33, 38], .9, 112)
for j in range(24): b.not_('trong', 27.55 + j * .0375, 41 + j % 3, .1, 40 + j * 3, .002)
b.hop('run', 28.4375, [57, 58, 62], .9, 84); b.cc('run', 28.4, 11, 110); b.hop('run', 29.375, [57, 62, 65], 1.3, 84); b.to('run', 29.4, 30.6, 120, 20)
NAM = [(0, 74, 1), (.47, 72, .5), (.78, 69, .9), (1.4, 67, .5), (1.72, 69, .7), (2.03, 65, .5)]; b.tieng(dan_bau(NAM, .9), 30.3, .22, .1, .6); b.hop('day2', 30.3, [50, 57, 62], 2.3, 46); b.to('day2', 30.2, 32.6, 76, 50); b.tieng(gio(4, 130, 700, .4), 29.9, .26, .3, .5)
# ---- Ô 13–14: 1886. Điện tan; tiêu một mình; nhịp tim; đá nứt dày dần; lặng trước khi bay ----
b.tieng(gio(4.5, 160, 900, .35), 32.3, .22, -.3, .5); b.cau('tieu', 32.8125, [(69, 1), (72, .5), (69, .5), (67, .5), (65, .5), (62, 1.5)], 70, .98); b.to('tieu', 32.8, 33.5, 60, 112); b.to('tieu', 34.3, 35.5, 104, 24); b.nhan('tieu', 32.8125, .25, -1, 0)
b.hop('ca', 32.6, [50, 57, 62], 2.3, 56); b.to('ca', 32.6, 34.9, 50, 78); b.hop('day2', 32.6, [46, 53, 62], 1.2, 44); b.hop('day2', 33.8, [45, 52, 61], 1.2, 46); vuot(33.15, 34.5, 93, 62, 'linh', 62, 40, RET); vuot(33.2, 34.6, 86, 50, 'hac', 50, 34, RET)
for q, t in enumerate((32.8, 34.05, 35.0, 35.9, 36.5)): b.not_('trong', t, 38, 1, 52 + q * 8); b.not_('trong', t + .2, 38, 1, 40 + q * 8)
b.tieng(nut_da(2.35), 35.0, .55, .1, .3); b.hop('run', 35, [57, 62, 64], 2.2, 60); b.to('run', 35, 37.15, 20, 127, 1.7); b.hop('ca', 35, [57, 62, 64, 69], 2.2, 80); b.to('ca', 35, 37.15, 30, 122, 1.6); b.not_('tram', 35, 33, 2.2, 84); b.not_('cello', 35, 45, 2.2, 80); b.to('cello', 35, 37.15, 30, 124)
b.not_('bo', 36.875, LA, 2, 92, 0); b.tieng(am_tram(1.2, 42), 36.875, .3, 0, .2); b.not_('chuong', 36.875, 69, 1.5, 84)
for j in range(20): b.not_('dinh', 35.9 + j * .0625, 45, .1, 30 + j * 4.4, .002)
b.tieng(hut(1.1), 36.15, .2, 0, .1)
# ---- Ô 15–16: rồng bay lên lần nữa. Toàn dàn Rê trưởng, trống hội ----
no(37.5, 127); b.not_('bo', 37.5, CHUM2, 3, 112, 0); b.not_('bo', 37.5, LA, 3, 96, 0); b.tieng(am_tram(3, 38), 37.5, .5, 0, .2); b.tieng(vun(80, 1.6, 200, 1800, .035), 37.5, .7, 0, .3); b.tieng(phao(2.4, .2), 37.5, .5, 0, .4); b.not_('chuong', 37.5, 74, 3, 108)
def day_du(k, dich, cau, ha, v=100):   # một ô toàn dàn; ha = [(phách, dài, trầm, hợp âm)]
    hat(o(k), cau, [('ken', dich, v + 20), ('ken3', dich, v + 8), ('day', 12 + dich, v + 4), ('nhi', 12 + dich, v - 6), ('sao', 12 + dich, v - 4)])
    for ph, d, nen, tr in ha: nen += dich; tr = [n + dich for n in tr]; hoaam(k, ph, d, nen, tr, v - 6); b.hop('ken2', o(k, ph), [nen, tr[0], tr[1]], d * p * .95, v + 6); b.not_('tuba', o(k, ph), nen, d * p * .95, v + 10); b.hop('ca', o(k, ph), [*tr, tr[0] + 12], d * p * .98, v + 8); b.cc('ca', o(k, ph) - .01, 11, 124)
    for j in range(16): nen, tr = [(x[2] + dich, [n + dich for n in x[3]]) for x in ha if x[0] <= j / 4][-1]; b.not_('lam', o(k) + j * p / 4, tr[[0, 1, 2, 1][j % 4]] + 12, .3, 76 if j % 4 == 0 else 58, .003); b.not_('giat', o(k) + j * p / 4, nen + [0, 12, 7, 12][j % 4] + (12 if nen < 40 else 0), .2, 92 if j % 4 == 0 else 66, .003)
H1, H2, H3, H4 = [(0, 2, 38, [62, 66, 69]), (2, 2, 43, [62, 67, 71])], [(0, 2, 47, [62, 66, 71]), (2, 2, 45, [61, 64, 69])], [(0, 2, 38, [62, 66, 69]), (2, 2, 43, [62, 67, 71])], [(0, 1, 43, [62, 67, 71]), (1, 1, 45, [61, 64, 69]), (2, 2, 38, [62, 66, 69])]
day_du(15, 0, T1, H1); day_du(16, 0, T2, H2); hoi(15); hoi(16, 4); vuot(38.35, 38.75, 62, 93, 'hac', 60, 110); b.not_('bo', 38.75, CHUM, 2.4, 92); vuot(38.75, 40, 69, 93, 'linh', 52, 76); vuot(39.7, 40, 69, 90, 'tranh', 60, 104)
# nâng giọng: La trưởng → Si trưởng → Mi trưởng
b.hop('ken2', 41.875, [47, 54, 63], .6, 110); b.hop('ken', 41.875, [59, 63, 66], .6, 112); b.hop('ca', 41.875, [63, 66, 71, 75], .6, 112); b.tieng(hut(1.2), 41.3, .19, 0, .1); vuot(41.9, 42.5, 64, 95, 'hac', 64, 114, MI); vuot(41.95, 42.5, 52, 88, 'tranh', 64, 112, MI)
for j in range(16): b.not_('dinh', 41.875 + j * p / 16, 47, .15, 60 + j * 4, .002)
# ---- Ô 17–19: pháo hoa, Mi trưởng; 47,5 pháo sen; bốn chữ bốn tiếng chuông ----
for t in (42.5, 45, 47.5): no(t, 127); b.not_('bo', t, CHUM2, 3, 110, 0); b.not_('chuong', t, 76, 3, 104); b.tieng(am_tram(3, 41), t, .42, 0, .2)
day_du(17, 2, T1, H1, 102); day_du(18, 2, T2, H2, 104); day_du(19, 2, T3, H3, 106); hoi(17, 4); hoi(18, 6); hoi(19, 8)
for k in (17, 18, 19): vuot(o(k) + .05, o(k) + .8, 88, 64, 'linh', 72, 44, MI); vuot(o(k + 1) - .5, o(k + 1), 64, 95, 'hac', 60, 112, MI); vuot(o(k + 1) - .35, o(k + 1), 64, 88, 'tranh', 60, 108, MI); b.tieng(hut(1.0), o(k + 1) - 1.0, .15, 0, .1)
for i, n in enumerate([71, 76, 78, 83]): t = 48.75 + i * .3125; b.not_('chuong', t, n, 2.5, 98); b.not_('linh', t, n + 12, 1, 92); b.not_('tranh', t, n, 1.6, 118); b.not_('tranh2', t, n - 12, 1.6, 104)
for j in range(14): b.not_('dinh', 49.375 + j * p / 14, 47, .15, 64 + j * 4, .002)
# ---- Ô 20–21: hợp âm kết, rồi chủ đề vọng lại một lần bằng đàn bầu ----
no(50, 127); b.not_('bo', 50, CHUM2, 3, 114, 0); b.not_('bo', 50, LA, 3, 98, 0); b.not_('dinh', 50, 40, 2, 118); b.not_('chuong', 50, 76, 3, 110); b.tieng(am_tram(3.2, 41), 50, .46, 0, .2)
hoaam(20, 0, 5.6, 40, [64, 68, 71], 100); b.hop('day', 50, [76, 80, 83, 88], 3.3, 100); b.to('day', 51.2, 53.4, 122, 30); b.to('day2', 51.2, 53.6, 122, 30); b.hop('ken', 50, [64, 68, 71], 2.3, 118); b.hop('ken3', 50, [76, 71], 2.1, 106); b.hop('ken2', 50, [40, 52, 59], 2.3, 108); b.not_('tuba', 50, 40, 2.3, 110); b.hop('ca', 50, [64, 68, 71, 76, 80], 3.3, 114); b.to('ca', 51.2, 53.4, 124, 36); b.to('ken', 51, 52.3, 120, 50); b.to('ken2', 51, 52.3, 120, 50)
b.hop('tranh', 50, [64, 71, 76, 80, 83, 88], 2.6, 106, .035); b.not_('nhi', 50, 88, 2.4, 92); b.not_('sao', 50, 88, 2.3, 88)
for t, n, v in ((50.625, 41, 96), (50.9375, 45, 76), (51.25, 41, 106), (52.5, 41, 84)): b.not_('trong', t, n, 1.2, v)
b.tieng(dan_bau([(0, 71, 1), (.3125, 76, .5), (.625, 78, .7), (.94, 83, 1)], 1.6), 51.5625, .26, 0, .6); b.hop('hac', 52.5, [52, 59, 64, 71, 76, 83, 88], 2, 70, .05); b.not_('linh', 52.5, 95, 1, 58); b.not_('chuong', 52.5, 64, 3, 60)
# ---- Tiếng pháo hoa, nhỏ hơn nhạc ----
for i in range(30): t = 42.56 + i * .3125 + .05 * (i % 3); b.tieng(phao(2.2, .7), t, .15 + .09 * ((i * 7) % 3), ((i * 5) % 9 - 4) / 5, .5)
for t, g in ((42.55, .42), (45.05, .44), (47.55, .46), (50.05, .42), (5.02, .3), (51.3, .25), (52.55, .22)): b.tieng(phao(2.6, .4), t, g, 0, .5)
b.tong = [(0, 0), (4.9, 0), (7.3, 0), (8, 5), (11.5, 3.5), (12.5, 1.5), (19.9, 1), (20.2, 4), (22.5, 4), (23.1, 0), (27.2, 0), (29.5, 0), (30.6, 6), (35, 6), (36.9, 2.5), (37.4, 0)]
b.xuat(sys.argv[1] if len(sys.argv) > 1 else 'nhac.wav', -14)
if '--rieng' in sys.argv:
    print('bè'.ljust(8), *[f'{k:>4}' for k in range(22)])
    for ten, y in b.rieng.items(): print(ten.ljust(8), *[f'{20 * np.log10(np.sqrt((y[int(k * O * 44100):int((k + 1) * O * 44100)] ** 2).mean()) + 1e-6):4.0f}' for k in range(22)])
