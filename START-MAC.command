#!/bin/bash
# ==== Ứng dụng học ngoại ngữ — BẤM ĐÚP FILE NÀY ĐỂ MỞ ====
# Dừng: đóng cửa sổ Terminal này (hoặc nhấn Control+C).
cd "$(dirname "$0")" || exit 1
printf '\033]0;Học ngoại ngữ — ĐANG CHẠY (đóng cửa sổ này để dừng)\007'

pause_exit() { echo; read -r -n 1 -p "Nhấn phím bất kỳ để đóng cửa sổ..."; echo; exit "${1:-1}"; }

if [ ! -f tools/server/server.py ] || [ ! -f app/index.html ]; then
  echo "Không thấy đủ file ứng dụng cạnh START-MAC.command."
  echo "Hãy giải nén toàn bộ file ZIP rồi bấm đúp START-MAC.command trong thư mục đã giải nén."
  pause_exit 1
fi

find_py() {
  for c in /opt/homebrew/bin/python3 /usr/local/bin/python3 /Library/Frameworks/Python.framework/Versions/Current/bin/python3 python3; do
    if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' >/dev/null 2>&1; then
      echo "$c"; return 0
    fi
  done
  return 1
}

PY="$(find_py)"
if [ -z "$PY" ]; then
  echo
  echo "================================================================"
  echo "  MÁY NÀY CHƯA CÓ PYTHON — cần cài một lần, miễn phí"
  echo "================================================================"
  echo "  macOS sẽ hiện hộp thoại cài “Command Line Developer Tools”:"
  echo "    bấm Cài đặt (Install) → Đồng ý → chờ vài phút."
  echo "  Cài xong, BẤM ĐÚP LẠI file START-MAC.command."
  echo
  echo "  Nếu không thấy hộp thoại: trang tải Python vừa được mở —"
  echo "    tải bản macOS, cài như ứng dụng thường, rồi bấm đúp lại file này."
  echo "================================================================"
  xcode-select --install >/dev/null 2>&1 || open "https://www.python.org/downloads/macos/"
  pause_exit 1
fi

"$PY" tools/server/server.py "$@"
code=$?
if [ $code -ne 0 ]; then
  echo
  echo "Máy chủ đã dừng kèm lỗi — xem thông báo phía trên."
  pause_exit $code
fi
exit 0
