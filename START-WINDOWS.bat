@echo off
REM Khoi dong ung dung hoc ngoai ngu tren Windows: bam dup file nay.
REM Dung: nhan Ctrl+C trong cua so den (hoac dong cua so).
setlocal
chcp 65001 >nul
title Hoc ngoai ngu - may chu cuc bo (dong cua so nay de dung)
cd /d "%~dp0"
set "PYTHONIOENCODING=utf-8"
set "PY="

REM 1) Trinh khoi chay "py" cua Python.org
py -3 -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >nul 2>nul
if not errorlevel 1 set "PY=py -3"
if defined PY goto run

REM 2) Lenh "python" (bo qua loi tat cua Microsoft Store neu chua cai that)
python -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >nul 2>nul
if not errorlevel 1 set "PY=python"
if defined PY goto run

echo.
echo ================================================================
echo   CHUA TIM THAY PYTHON 3.8 TRO LEN TREN MAY NAY
echo ================================================================
echo   Cach cai - lam mot lan:
echo   1. Mo https://www.python.org/downloads/ va tai ban moi nhat.
echo   2. Khi cai, DANH DAU o "Add python.exe to PATH".
echo   3. Cai xong, bam dup lai file START-WINDOWS.bat.
echo.
echo   Hoac mo Microsoft Store, tim "Python 3.13" va bam Get.
echo ================================================================
echo.
pause
exit /b 1

:run
%PY% "tools\server\server.py" %*
if errorlevel 1 (
  echo.
  echo May chu da dung kem loi - xem thong bao phia tren.
  pause
)
endlocal
