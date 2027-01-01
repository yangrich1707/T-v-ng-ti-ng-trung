#!/usr/bin/env bash
# KIỂM TRA VIDEO: bảng ảnh 2 khung/giây + tìm khung nhảy (máy quay xuyên vật, vật bật tắt đột ngột).
#   bash kiem-tra.sh phim.mp4   → phim-bang.jpg và danh sách giây cần xem lại
set -e; f="$1"; b="${f%.*}"; n=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f" | python3 -c "import sys,math;print(math.ceil(float(sys.stdin.read())*2/7))")
ffmpeg -v error -y -i "$f" -vf "fps=2,scale=340:-2,tile=7x$n" -frames:v 1 "$b-bang.jpg" &
ffmpeg -v error -i "$f" -vf "fps=10,scale=480:-2,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - | sed -n 's/.*YAVG=//p' | python3 -c "
import sys
v=[float(x) for x in sys.stdin]; x=[]
for i in range(3,len(v)-1):
    q=v[max(0,i-5):i]+v[i+1:i+6]; m=sum(q)/len(q)
    if v[i]>2.2*m and v[i]>4: x.append(f'{i/10:.1f}s (gấp {v[i]/m:.1f} lần xung quanh)')
print('Khung nhảy cần xem lại:', ', '.join(x) or 'không có')"
wait; echo "→ $b-bang.jpg"
