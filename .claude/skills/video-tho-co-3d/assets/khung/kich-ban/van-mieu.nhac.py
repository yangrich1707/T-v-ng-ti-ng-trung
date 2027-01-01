#!/usr/bin/env python3
"""Nhạc phim Văn Miếu: 47,5 giây, 96 BPM, 19 ô × 2,5 giây. Giai điệu tự soạn, ngũ cung Bắc trên Rê (D E F♯ A B); đoạn "nguyên khí suy" chuyển sang hơi Nam (D F G A C).
  python3 kich-ban/van-mieu.nhac.py nhac.wav
Mốc hình (giây phim): 1,25 mắt rồng mở · 2,5 lá cờ · 5 sà xuống cổng · 17,5 và 20,625 hai câu văn bia · 22,5–25 pháo hoa theo phách · 25,6 tắt đèn · 31,25 đèn sáng lại · 33,44 cá quẫy nước · 35 rồng ra · 40 pháo sen · 41,875 chữ 文廟國子監 · 45 hợp âm kết."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from dan import Ban, dan_bau, phao, gio, nuoc, am_tram, hut
b = Ban(47.5, 96); p = b.p; O = 4 * p; o = lambda k, ph=0.: k * O + ph * p   # o(ô, phách)
B2, D3, E3, Fs3, G3, A3, B3, D4, E4, Fs4, G4, A4, B4, D5, E5, Fs5, A5, B5, D6, E6, Fs6, A6 = 47, 50, 52, 54, 55, 57, 59, 62, 64, 66, 67, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93
b.be('tranh', 'Koto', 1.3, -.25, .30); b.be('tranh2', 'Koto', 1.0, .35, .35); b.be('lam', 'Dulcimer', .9, .3, .35); b.be('sao', 'Flute', .62, .12, .42, som=.02); b.be('nhi', 'Violin', 1.0, -.15, .42, som=.03)
b.be('day', 'Strings', .62, -.1, .35, som=.045); b.be('day2', 'SlowStrings', .6, .15, .4, som=.08); b.be('run', 'Tremolo', 1.3, 0, .35, som=.03); b.be('giat', 'Pizzicato', .55, .2, .3); b.be('tram', 'Contrabass', .7, 0, .2); b.be('cello', 'Cello', .55, .15, .3, som=.03)
b.be('ken', 'Horn', .72, -.2, .42, som=.03); b.be('ken2', 'Trombone', .5, .2, .35, som=.025); b.be('ken3', 'Trumpet', .55, .1, .4, som=.015); b.be('tuba', 'Tuba', .55, 0, .25, som=.03); b.be('ca', 'Choir', .72, 0, .5, som=.07); b.be('chuong', 'Bells', .5, .2, .5); b.be('linh', 'Glockenspiel', .6, .35, .5); b.be('hac', 'Harp', 1.2, -.35, .4)
b.be('trong', 'Taiko', 1.0, 0, .28); b.be('trong2', 'Tom', 1.9, .25, .3); b.be('dinh', 'Timpani', .8, -.1, .3); b.be('bo', 48, .8, .05, .35, trong=True)   # bộ gõ dàn nhạc: 35 trống cái, 49/57 chũm choẹ, 52 thanh la
CHUM, CHUM2, LA, CAI = 49, 57, 52, 35
def no(t, v=110, chum=True):   # cú đánh toàn dàn
    b.not_('trong', t, 41, 1.2, v, 0); b.not_('trong', t, 48, 1, v - 12, 0); b.not_('bo', t, CAI, 1, v, 0); b.tieng(am_tram(), t, .34 * v / 110, 0, .1)
    if chum: b.not_('bo', t, CHUM, 3, v - 14, 0)
def vuot(t0, t1, a, z, ten='tranh', v0=46, v1=92, thang=(0, 2, 4, 7, 9)):   # vuốt dây ngũ cung từ nốt a tới z, chạm đích đúng t1
    ns = [n for n in range(min(a, z), max(a, z) + 1) if (n - 62) % 12 in thang]; ns = ns if z > a else ns[::-1]; m = len(ns) - 1
    for i, n in enumerate(ns): b.not_(ten, t0 + (t1 - t0) * (i / m) ** .85, n, .5, v0 + (v1 - v0) * i / m, .002)
def dan(t, ns, v=92, phach=.5, quang8=True, ten='tranh'):   # đàn tranh: nốt chính, song thanh quãng tám, láy trước phách mạnh
    for i, n in enumerate(ns):
        if n is None: continue
        b.not_(ten, t + i * phach * p, n, 1.5, v + (6 if i % 2 == 0 else -4))
        if quang8: b.not_(ten, t + i * phach * p + .012, n - 12, 1.4, v - 26)
def hoaam(k, ph, dai, nen, tren, v=78, ten=('day', 'day2')):   # hợp âm dàn dây + trầm
    t = o(k, ph); b.hop(ten[0], t, tren, dai * p * .99, v); b.hop(ten[1], t, [n - 12 for n in tren[:2]], dai * p * .99, v - 6); b.not_('tram', t, nen, dai * p * .97, v + 4); b.not_('cello', t, nen + 12, dai * p * .97, v - 2)

# ---- Ô 0: mở màn. Cú đánh ngay khung đầu, trống dồn, hẫng nửa phách trước khi mắt mở ----
no(.0, 118); b.hop('tuba', 0, [38 - 12 + 12, 45 - 12], 1.15, 112); b.hop('ken2', 0, [D3, A3 - 12, D3 - 12], 1.1, 112); b.hop('ken', 0, [D4, A3], 1.05, 104); b.nhan('ken2', 0, .25, -1, 0)
b.hop('run', 0, [D4, A4, D5], 1.02, 84); b.to('run', 0, 1.0, 60, 120)
for i in range(10): b.not_('trong', .3125 + i * .078125, 45 + (i % 2) * 3, .2, 50 + i * 6, .002)
b.tieng(gio(1.5, 200, 2600, .55), 0, .5, -.5, .1); b.tieng(gio(1.3, 260, 3200, .6), .15, .42, .5, .1); b.tieng(hut(.8), .28, .12, 0, .1)
no(1.25, 122); b.hop('tuba', 1.25, [33, 26 + 12], 1.0, 120); b.hop('ken2', 1.25, [45, 52, 57], .95, 118); b.hop('ken', 1.25, [A3, E4], .95, 110); b.not_('bo', 1.25, LA, 2.5, 96, 0); b.not_('chuong', 1.25, 57, 2, 84)
b.tieng(dan_bau([(0, 69, 1), (.42, 74, 0), (.9, 76, 0)], 1.0), 1.27, .3, .1, .5)   # tiếng đàn bầu vút lên khi mắt mở
b.hop('run', 1.5625, [E4, A4, 73, E5], .93, 60); b.to('run', 1.5625, 2.48, 38, 127, 1.6); b.hop('ca', 1.5625, [A4, 73], .9, 84); b.to('ca', 1.5625, 2.45, 30, 120, 1.5)
for i in range(16): b.not_('dinh', 1.5625 + i * .0578, 45, .2, 34 + i * 5, .002)
b.tieng(hut(1.2), 1.3, .2, 0, .15); vuot(2.02, 2.47, A4, A6, 'hac', 50, 100)

# ---- Chủ đề: A B | D  F♯ | E  D B  A B ----
CD1, CD2 = [(A4, 1.5), (B4, .5), (D5, 1), (Fs5, 1)], [(E5, 1.5), (D5, .5), (B4, 1), (A4, .5), (B4, .5)]
# ---- Ô 1–2: lá cờ, toàn dàn; sà xuống cổng ----
no(o(1), 124); b.not_('bo', o(1), CHUM2, 3, 104, 0); b.not_('chuong', o(1), D5, 3, 96)
for ten, dich, v in (('ken', 0, 112), ('ken3', 0, 92), ('day', 12, 96), ('nhi', 12, 84), ('sao', 12, 88)): b.cc(ten, o(1) - .01, 11, 120); b.cau(ten, o(1), CD1, v, .97, dich); b.cau(ten, o(2), CD2, v - 4, .97, dich)
hoaam(1, 0, 4, 38, [D4, Fs4, A4], 92); b.hop('ken2', o(1), [D3, A3, Fs3], 2.4, 92); b.not_('tuba', o(1), 38, 2.3, 96); b.hop('ca', o(1), [D4, Fs4, A4, D5], 2.45, 98); b.cc('ca', o(1) - .01, 11, 112)
hoaam(2, 0, 2, 35, [B3, D4, Fs4], 88); hoaam(2, 2, 2, 43, [B3, D4, G4], 88); b.hop('ken2', o(2), [B2, Fs3, D4], 1.2, 86); b.hop('ken2', o(2, 2), [43, D3, B3], 1.2, 86); b.hop('ca', o(2), [B3, D4, Fs4], 1.22, 92); b.hop('ca', o(2, 2), [B3, D4, G4], 1.22, 90); b.to('ca', o(2, 2), o(3), 110, 50)
for k in (1, 2):
    for i, (n, v) in enumerate([(41, 108), (None, 0), (48, 70), (48, 78), (43, 96), (None, 0), (48, 74), (45, 82)]):
        if n: b.not_('trong', o(k) + i * p / 2, n, .6, v)
    dan(o(k), ([D5, A4, D5, Fs5, A5, Fs5, D5, A4], [B4, Fs4, B4, D5, G4 + 12, D5, B4, D5])[k - 1], 84, quang8=False, ten='tranh2')
vuot(o(1, 3), o(2), D4, D6, 'tranh', 56, 104); vuot(o(2, .4), o(2, 2.6), A6, D4, 'linh', 60, 40); vuot(o(2, 2), o(3), A4, A6, 'hac', 50, 92)

# ---- Ô 3–6: bay qua các lớp cổng. Sáo hát, đàn tranh và dây bật nhịp ----
SAO = [[(D5, .5), (E5, .5), (Fs5, 1), (A5, 1.5), (Fs5, .5)], [(E5, .5), (Fs5, .5), (E5, .5), (D5, .5), (B4, 2)], [(D5, .5), (E5, .5), (A5, .75), (B5, .25), (A5, .5), (Fs5, .5), (E5, 1)], [(Fs5, .5), (E5, .5), (D5, 1), (E5, 2)]]
NEN = [[(0, 4, 38, [D4, Fs4, A4])], [(0, 4, 35, [B3, D4, Fs4])], [(0, 2, 43, [B3, D4, G4]), (2, 2, 40, [B3, E4, G4])], [(0, 2, 33, [A3, D4, E4]), (2, 2, 33, [A3, 61, E4])]]
RAI = [[D4, A4, D5, Fs5, D5, A4, Fs5, A4], [B3, Fs4, B4, D5, B4, Fs4, D5, Fs4], [G3, D4, B4, D5, E4, B4, E5, B4], [A3, E4, A4, D5, A3, E4, A4, 73]]
for i in range(4):
    k = 3 + i; b.cc('sao', o(k) - .01, 11, 118); b.cau('sao', o(k), SAO[i], 92 + i * 2, .96, 0 if i < 2 else 0); b.cau('nhi', o(k), SAO[i], 62 + i * 8, .97)
    for (ph, d, nen, tr) in NEN[i]: hoaam(k, ph, d, nen, tr, 60 + i * 5); b.cc('day', o(k) - .01, 11, 92 + i * 6)
    for j, n in enumerate(RAI[i]): b.not_('tranh', o(k) + j * p / 2, n, 1.2, 84 if j % 4 == 0 else 66); b.not_('lam', o(k) + j * p / 2 + p / 4, n + 12, .5, 56)
    for j in range(8): b.hop('giat', o(k) + j * p / 2, [NEN[i][min(len(NEN[i]) - 1, j // 4)][3][0], NEN[i][min(len(NEN[i]) - 1, j // 4)][3][2]], .3, 74 if j % 2 == 0 else 56)
    for j, v in enumerate([92, 0, 40, 52, 78, 0, 46, 58]):
        if v: b.not_('trong', o(k) + j * p / 2, 41 if j == 0 else 43 if j == 4 else 48, .6, v - 8 + i * 5)
    for j in range(16): b.not_('trong2', o(k) + j * p / 4, 62 + (j % 4 == 0) * -5, .15, 30 + i * 5 + 14 * (j % 4 == 0))
    if i: vuot(o(k) - .3, o(k), A4, SAO[i][0][0], 'tranh2', 40, 70)
b.not_('linh', o(3), D6, 1, 70); b.not_('bo', o(3), CHUM, 2, 62); b.not_('bo', o(5), CHUM, 2, 70); b.cau('ken', o(5), [(G3, 2), (B3, 1), (D4, 1)], 74); b.cau('ken', o(6), [(D4, 2), (61, 2)], 76); b.tieng(hut(1.1), o(5) - 1.1, .035)
b.to('ken', o(6, 2), o(7), 110, 30); b.to('day', o(6, 2), o(7), 108, 46); b.to('nhi', o(6, 2), o(7), 110, 30)

# ---- Ô 7–9: văn bia. Lắng lại, mỗi chữ Hán một tiếng đàn; rồi dâng theo pháo hoa ----
CAU1, CAU2 = [Fs5, A5, B5, A5, Fs5, E5, Fs5], [D5, E5, Fs5, A5, B5, A5, Fs5, A5, B5]
dan(17.5, CAU1, 100); dan(20.625, CAU2, 102); b.not_('chuong', 17.5, B3 + 12, 3, 66); b.not_('bo', 17.5, LA, 3, 48)
b.cc('day', 17.49, 11, 58); b.cc('day2', 17.49, 11, 70); hoaam(7, 0, 4, 35, [B3, D4, Fs4], 52); hoaam(8, 0, 4, 43, [B3, D4, A4], 56); b.hop('hac', 17.5, [B2, Fs3, B3, D4], 2, 60, .03); b.hop('hac', 20, [43, D3, B3, D4], 2, 62, .03)
b.cau('sao', o(7, 3.5), [(B4, .5), (A4, 1)], 62); b.cc('sao', o(7, 3.4), 11, 84); b.to('ca', 20, 22.5, 30, 84); b.hop('ca', 20, [B3, D4, G4], 2.48, 76); b.to('day', 20.6, 22.5, 60, 100); b.not_('trong', 17.5, 41, 1, 66); b.not_('trong', 20, 41, 1, 70)
for j in range(4): b.not_('trong', o(8, 2) + j * p / 2, 45, .4, 44 + j * 8)
PH = [(42, [D4, Fs4, A4]), (43, [D4, G4, B4]), (45, [E4, A4, B4]), (45, [E4, A4, 73])]
for j, (nen, tr) in enumerate(PH):
    t = o(9, j); hoaam(9, j, 1, nen, [n + (12 if j > 1 else 0) for n in tr], 84 + j * 7); b.hop('ca', t, tr + [tr[0] + 12], p * .98, 88 + j * 7); b.cc('ca', t - .005, 11, 84 + j * 12); b.cc('day', t - .005, 11, 100 + j * 8); b.hop('ken', t, [tr[1], tr[2]], p * .95, 82 + j * 8); b.cc('ken', t - .005, 11, 100 + j * 8)
    b.not_('trong', t, 41, .8, 90 + j * 8); b.not_('bo', t, CHUM if j % 2 == 0 else CHUM2, 1.6, 66 + j * 8); [b.not_('trong', t + (q + 1) * p / 4, 48, .3, 48 + j * 9 + q * 5) for q in range(3)]; vuot(t - .24, t, tr[0] + 12, tr[2] + 12, 'tranh2', 50, 84)
b.cau('nhi', o(9), [(B5, 1), (D6, 1), (E6, 1), (73 + 12, 1)], 84); b.cc('nhi', o(9) - .01, 11, 116)

# ---- Ô 10–12: nguyên khí suy. Đèn tắt ở 25,6; chỉ còn đàn bầu, hơi Nam; sáo một mình; rồi đèn thắp lại ở 31,25 ----
no(25.0, 104); b.hop('ken2', 25, [38, 45], .58, 92); b.hop('day', 25, [D4, 65, A4], .6, 88); b.cc('day', 25.62, 11, 40); b.tieng(am_tram(3, 38), 25.6, .26, 0, .4); b.tieng(gio(3, 120, 900, .2), 25.55, .34, .2, .4)
NAM = [74, 72, 69, 67, 69, 65, 67, 65, 62]; b.tieng(dan_bau([(i * p / 2, n, [1, .55, .9, .5, .85, .5, .8, .45, .9][i]) for i, n in enumerate(NAM)], .8), 25.625, .2, -.05, .55)
dan(25.625, [62, None, None, None, 57, None, None, None, 50], 58, quang8=False); b.hop('day2', 25.625, [50, 57, 65], 3.1, 44); b.to('day2', 25.6, 28.7, 58, 14)
b.tieng(gio(3.6, 150, 700, .5), 27.2, .2, -.3, .5); b.be('sao1', 'Shakuhachi', .62, .05, .6); b.cau('sao1', 28.4375, [(A4, 1.5), (72, .5), (A4, 1)], 62); b.to('sao1', 28.44, 29.0, 50, 100); b.to('sao1', 29.3, 30.3, 100, 30); b.nhan('sao1', 28.4375, .25, -1, 0)
for q, t in enumerate((28.75, 30.0)): b.not_('trong', t, 38, 1, 46 + q * 6); b.not_('trong', t + .22, 38, 1, 34 + q * 6)   # nhịp tim
b.cau('sao', 30.3125, [(D5, .5), (E5, .5), (Fs5, .5)], 74); b.to('sao', 30.3, 31.25, 60, 110)
vuot(31.0, 31.25, D4, A4, 'hac', 40, 60); vuot(31.25, 32.4, D4, A6, 'hac', 62, 96); vuot(31.35, 32.45, A3, D6, 'tranh', 50, 92); b.not_('linh', 31.25, D6, 1, 70); b.not_('chuong', 31.25, D5, 3, 72); b.hop('ca', 31.25, [D4, Fs4, A4, D5], 2.4, 90); b.to('ca', 31.25, 33.6, 30, 104); b.to('day2', 31.2, 32.5, 50, 110); b.to('day', 31.25, 32.5, 40, 104); hoaam(12, 2, 2, 43, [D4, G4, B4], 74)
for q in range(8): b.not_('linh', 31.3 + q * .15, [A5, B5, D6, E6, D6, Fs6, E6, A6][q], .6, 44 + q * 3)
b.tieng(hut(1.0), 30.25, .035)

# ---- Ô 13: cá lấy đà, quẫy nước 33,44, vọt lên 33,75; lặng một nhịp trước khi hoá rồng ----
hoaam(13, 0, 3.4, 45, [D4, E4, A4], 70); b.to('day', 32.5, 34.6, 84, 127)
for j in range(14): n = [A4, D5, E5, D5][j % 4] + (12 if j > 7 else 0); b.not_('tranh', 32.5 + j * p / 4, n, .5, 62 + j * 3, .003); b.not_('giat', 32.5 + j * p / 4, n - 12, .2, 60 + j * 3, .003)
for j in range(22): t = 32.5 + 2.1 * (1 - (1 - j / 22) ** 1.35); b.not_('dinh', t, 45, .2, 34 + j * 4, .002); b.not_('trong', t, 48 if j % 2 else 45, .25, 38 + j * 3.6, .002)
b.tieng(nuoc(), 33.42, .36, .25, .3); b.cau('ken', 33.75, [(A3, .25), (D4, .25), (A4, .9)], 106); b.cc('ken', 33.7, 11, 118); vuot(33.75, 34.45, A4, A6, 'hac', 70, 104); vuot(33.75, 34.5, D5, E6, 'nhi', 70, 100); b.tieng(hut(1.25), 33.72, .2, 0, .1); b.to('ca', 33.6, 34.65, 90, 120); b.hop('ca', 33.75, [A4, D5, E5], .9, 96)

# ---- Ô 14–15: rồng. Trống hội dồn, kèn đồng hát ----
no(35.0, 127); b.not_('bo', 35, CHUM2, 3, 110, 0); b.not_('bo', 35, LA, 3, 92, 0); b.tieng(am_tram(3, 40), 35, .5, 0, .2); b.tieng(phao(2.4, .2), 35.0, .5, 0, .4)
R1, R2 = [(B4, .75), (D5, .25), (Fs5, 1), (E5, .5), (D5, .5), (E5, .5), (Fs5, .5)], [(A5, 1.5), (Fs5, .5), (E5, .5), (Fs5, .5), (E5, .5), (D5, .5)]
for ten, dich, v in (('ken', 0, 120), ('ken3', 0, 104), ('day', 12, 102), ('nhi', 12, 90), ('sao', 12, 92)): b.cc(ten, 34.98, 11, 124); b.cau(ten, 35, R1, v, .95, dich); b.cau(ten, 37.5, R2, v, .95, dich)
for (k, ph, nen, tr) in ((14, 0, 35, [B3, D4, Fs4]), (14, 2, 43, [B3, D4, G4]), (15, 0, 42, [A3, D4, Fs4]), (15, 2, 45, [A3, 61, E4])): hoaam(k, ph, 2, nen, tr, 92); b.hop('ken2', o(k, ph), [nen + 12 if nen < 42 else nen, tr[0], tr[1]], 1.1, 104); b.not_('tuba', o(k, ph), nen if nen > 36 else nen + 0, 1.1, 108); b.hop('ca', o(k, ph), tr + [tr[0] + 12], 1.22, 104); b.cc('ca', o(k, ph) - .01, 11, 118)
MAU = [118, 0, 62, 74, 98, 66, 0, 80, 108, 0, 66, 84, 100, 70, 86, 96]
def hoi(k, tang=0):   # trống hội mười sáu tiếng một ô
    for j, v in enumerate(MAU):
        if v: b.not_('trong', o(k) + j * p / 4, 41 if j in (0, 8) else 45 if j in (4, 12) else 50, .5, v + tang, .004)
    for j in range(16): b.not_('trong2', o(k) + j * p / 4, 57 if j % 4 == 0 else 64, .15, 50 + 22 * (j % 4 == 0) + tang, .004)
    b.not_('bo', o(k), CAI, 1, 108); b.not_('bo', o(k, 2), CAI, 1, 98)
hoi(14); hoi(15, 4)
for j in range(16): b.not_('lam', 35 + j * p / 2, [B4, D5, Fs5, B5, D5, G4 + 12, B5, D5, D5, Fs5, A5, D6, E5, A5, 85, E5][j], .5, 76); b.not_('giat', 35 + j * p / 2, [35, 47, 35, 47, 43, 55, 43, 55, 42, 54, 42, 54, 45, 57, 45, 57][j], .25, 90)
b.not_('bo', 37.5, CHUM, 2, 92); vuot(37.2, 37.5, D5, A6, 'tranh', 60, 104); vuot(39.3, 40, D4, D6, 'tranh', 60, 110); vuot(39.3, 40, A4, A6, 'hac', 60, 110); b.tieng(hut(1.2), 38.8, .17, 0, .1)
for j in range(12): b.not_('dinh', 39.375 + j * p / 12, 45, .15, 60 + j * 5, .002)

# ---- Ô 16–18: pháo sen, chủ đề toàn dàn quãng tám, năm chữ 文廟國子監 năm tiếng chuông đàn, kết trên Rê trưởng ----
no(40.0, 127); b.not_('bo', 40, CHUM2, 3, 112, 0); b.not_('chuong', 40, D5, 3, 104); b.tieng(am_tram(3, 37), 40, .45, 0, .2)
K1, K2 = [(A4, 1.5), (B4, .5), (D5, 1), (Fs5, .5), (A5, .5)], [(B5, .5), (A5, .5), (D6, 1.5), (B5, .5), (A5, 1)]
for ten, dich, v in (('ken', 0, 122), ('ken3', 0, 110), ('day', 12, 108), ('nhi', 12, 96), ('sao', 12, 96)): b.cc(ten, 39.98, 11, 127); b.cau(ten, 40, K1, v, .98, dich if ten != 'ken3' else 0); b.cau(ten, 42.5, [(n - 12 if ten == 'ken' else n, d) for n, d in K2], v, .98, dich if ten != 'sao' else 0)
for (k, ph, nen, tr) in ((16, 0, 38, [D4, Fs4, A4]), (16, 2, 42, [D4, Fs4, A4]), (17, 0, 43, [D4, G4, B4]), (17, 2, 45, [D4, E4, A4]), (17, 3, 45, [61, E4, A4])): d = 1 if k == 17 and ph else 2; hoaam(k, ph, d, nen, tr, 96); b.hop('ken2', o(k, ph), [nen, tr[0], tr[1]], d * p * .96, 106); b.not_('tuba', o(k, ph), nen, d * p * .95, 110); b.hop('ca', o(k, ph), [*tr, tr[0] + 12], d * p * .98, 110); b.cc('ca', o(k, ph) - .01, 11, 124)
hoi(16, 4); hoi(17, 8)
dan(41.875, [Fs5, A5, B5, A5, D6], 118); [b.not_('chuong', 41.875 + i * p / 2, n - 12, 2, 84) for i, n in enumerate([Fs5, A5, B5, A5, D6])]; [b.not_('linh', 41.875 + i * p / 2, n, 1, 84) for i, n in enumerate([Fs5, A5, B5, A5, D6])]
for j in range(16): b.not_('lam', 40 + j * p / 2, [D5, Fs5, A5, D6, Fs5, A5, D6, A5, G4 + 12, B5, D6, B5, E5, A5, 85, E6][j], .5, 78)
b.not_('bo', 42.5, CHUM, 2, 96); b.tieng(hut(1.1), 43.9, .17, 0, .1); vuot(44.4, 45, D4, D6, 'tranh', 64, 114); vuot(44.4, 45, A4, A6, 'hac', 64, 112)
for j in range(14): b.not_('dinh', 44.375 + j * p / 14, 45, .15, 64 + j * 4, .002)
no(45.0, 127); b.not_('bo', 45, CHUM2, 3, 112, 0); b.not_('bo', 45, LA, 3, 96, 0); b.not_('chuong', 45, D5, 3, 110); b.not_('dinh', 45, 38, 2, 118)
hoaam(18, 0, 3.6, 38, [D4, Fs4, A4], 100); b.hop('day', 45, [D5, Fs5, A5, D6], 2.2, 100); b.hop('ken', 45, [A4, D4, Fs4], 2.2, 118); b.hop('ken3', 45, [D5, A4], 2.1, 108); b.hop('ken2', 45, [D3, A3, 38], 2.2, 108); b.not_('tuba', 45, 38 - 12, 2.2, 110); b.hop('ca', 45, [D4, Fs4, A4, D5, Fs5], 2.3, 114); b.hop('tranh', 45, [D4, A4, D5, Fs5, A5, D6], 2.4, 104, .035); b.not_('nhi', 45, D6, 2.2, 96); b.not_('sao', 45, D6, 2.2, 90)
b.not_('trong', 45.625, 41, 1, 92); b.not_('trong', 45.9375, 45, 1, 72); b.not_('trong', 46.25, 41, 1.2, 104); b.not_('tranh', 46.25, D6, 1, 78); b.not_('linh', 46.25, A6, 1, 60)

# ---- Tiếng động: pháo hoa xa (trễ nửa nhịp như ở ngoài đời), nhỏ hơn nhạc ----
for i, (t, g, l) in enumerate([(3.44, .34, -.5), (3.75, .3, .5), (4.06, .3, .1), (4.375, .26, -.6), (5.0, .24, -.3), (5.63, .2, -.6), (22.5, .34, -.4), (23.13, .36, .3), (23.75, .4, 0), (24.38, .36, -.6), (25.0, .36, .5)] + [(40.625 + j * .29, .2 + .1 * ((j * 7) % 3) / 2, ((j * 5) % 9 - 4) / 5) for j in range(17)]): b.tieng(phao(2.4, .7), t + .06, g, l, .5)
b.tong = [(0, 0), (6.5, 0), (8, 4), (17.5, 5), (21, 4.5), (24.9, 1.5), (25.6, 0), (28, 2.5), (31.25, 4), (33.5, 1.5), (34.9, 0)]
b.xuat(sys.argv[1] if len(sys.argv) > 1 else 'nhac.wav', -14)
if '--rieng' in sys.argv:   # đo từng bè, dB RMS theo ô
    print('bè'.ljust(8), *[f'{k:>4}' for k in range(19)])
    for ten, y in b.rieng.items(): print(ten.ljust(8), *[f'{20 * np.log10(np.sqrt((y[int(k * O * 44100):int((k + 1) * O * 44100)] ** 2).mean()) + 1e-6):4.0f}' for k in range(19)])
