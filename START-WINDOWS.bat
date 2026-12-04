@echo off
REM ==== Ung dung hoc ngoai ngu - BAM DUP FILE NAY DE MO ====
REM Dung: dong cua so nay (hoac nhan Ctrl+C).
setlocal
chcp 65001 >nul
title Hoc ngoai ngu - DANG CHAY (dong cua so nay de dung)
cd /d "%~dp0"
set "PYTHONIOENCODING=utf-8"

if not exist "tools\server\server.py" goto notextracted
if not exist "app\index.html" goto notextracted

call :findpy
if defined PY goto run
goto nopython

:run
%PY% "tools\server\server.py" %*
if errorlevel 1 (
  echo.
  echo May chu da dung kem loi - xem thong bao phia tren.
  pause
)
endlocal
exit /b 0

REM ---------- Tim Python 3.8+ ----------
:findpy
set "PY="
py -3 -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >nul 2>nul
if not errorlevel 1 set "PY=py -3"& goto :eof
python -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >nul 2>nul
if not errorlevel 1 set "PY=python"& goto :eof
if exist "%LocalAppData%\Programs\Python\Launcher\py.exe" set "PY="%LocalAppData%\Programs\Python\Launcher\py.exe" -3"& goto :eof
for /d %%D in ("%LocalAppData%\Programs\Python\Python3*") do if exist "%%D\python.exe" set "PY="%%D\python.exe""
goto :eof

REM ---------- Chua co Python ----------
:nopython
echo.
echo ================================================================
echo   MAY NAY CHUA CO PYTHON - can cai mot lan, mien phi
echo ================================================================
where winget >nul 2>nul
if errorlevel 1 goto manual
echo   Co the cai tu dong ngay bay gio - can Internet, khoang 2-5 phut.
echo.
choice /C YN /M "  Cai Python tu dong? Nhan Y = Co, N = Khong"
if errorlevel 2 goto manual
echo.
echo   Dang cai Python... Neu Windows hoi cho phep, bam Yes.
winget install -e --id Python.Python.3.12 --scope user --accept-package-agreements --accept-source-agreements
call :findpy
if defined PY (
  echo.
  echo   Da cai xong Python. Dang mo ung dung...
  goto run
)
echo.
echo   Da cai xong. Hay DONG cua so nay va BAM DUP LAI START-WINDOWS.bat.
pause
exit /b 1

:manual
echo   Cach cai:
echo   1. Trang tai Python se tu mo. Bam nut "Download Python 3...".
echo   2. Chay file vua tai. O man hinh dau tien, DANH DAU o
echo      "Add python.exe to PATH", roi bam "Install Now".
echo   3. Cai xong, BAM DUP LAI file START-WINDOWS.bat.
echo ================================================================
start "" "https://www.python.org/downloads/windows/"
pause
exit /b 1

REM ---------- Chay tu trong file ZIP ----------
:notextracted
echo.
echo ================================================================
echo   CHUA GIAI NEN THU MUC UNG DUNG
echo ================================================================
echo   Ban dang mo file nay tu ben trong file ZIP.
echo   Hay bam chuot phai vao file ZIP, chon "Extract All..." (Giai nen),
echo   mo thu muc vua giai nen, roi bam dup START-WINDOWS.bat.
echo ================================================================
pause
exit /b 1
