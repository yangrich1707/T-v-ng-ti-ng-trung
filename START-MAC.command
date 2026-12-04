#!/bin/bash
# Khởi động ứng dụng học ngoại ngữ trên macOS: bấm đúp file này.
# Dừng: nhấn Ctrl+C trong cửa sổ Terminal (hoặc đóng cửa sổ).
cd "$(dirname "$0")" || exit 1

PY=""
for c in /opt/homebrew/bin/python3 /usr/local/bin/python3 python3; do
  if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' >/dev/null 2>&1; then
    PY="$c"; break
  fi
done

if [ -z "$PY" ]; then
  echo
  echo "================================================================"
  echo "  CHƯA TÌM THẤY PYTHON 3.8 TRỞ LÊN TRÊN MÁY NÀY"
  echo "================================================================"
  echo "  Nếu macOS vừa hiện hộp thoại cài “Command Line Developer Tools”:"
  echo "    bấm Cài đặt (Install), chờ xong rồi bấm đúp lại START-MAC.command."
  echo "  Hoặc tải Python từ https://www.python.org/downloads/ (bản macOS),"
  echo "    cài xong rồi bấm đúp lại file này."
  echo "================================================================"
  read -r -n 1 -p "Nhấn phím bất kỳ để đóng..."
  exit 1
fi

"$PY" tools/server/server.py "$@"
code=$?
if [ $code -ne 0 ]; then
  echo
  echo "Máy chủ đã dừng kèm lỗi (mã $code) — xem thông báo phía trên."
  read -r -n 1 -p "Nhấn phím bất kỳ để đóng..."
fi
exit $code
