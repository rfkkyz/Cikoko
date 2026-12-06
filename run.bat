@echo off
title Ciko Server Launcher
echo ========================================================
echo          MENJALANKAN SISTEM CIKOKO COLLECTION           
echo ========================================================
echo.

cd /d "%~dp0"

set "XAMPP_DIR="
if exist "%~d0\xampp\htdocs" set "XAMPP_DIR=%~d0\xampp"
if not defined XAMPP_DIR if exist "D:\xampp\htdocs" set "XAMPP_DIR=D:\xampp"
if not defined XAMPP_DIR if exist "C:\xampp\htdocs" set "XAMPP_DIR=C:\xampp"
if not defined XAMPP_DIR (
    echo       Error: folder XAMPP tidak ditemukan di C:\xampp maupun D:\xampp.
    pause
    exit /b 1
)

echo Menyiapkan halaman login admin dan API di %XAMPP_DIR%\htdocs\cikoko-api...
if not exist "%XAMPP_DIR%\htdocs\cikoko-api\admin" mkdir "%XAMPP_DIR%\htdocs\cikoko-api\admin"
xcopy /Y /I /Q "%~dp0backend\admin\*" "%XAMPP_DIR%\htdocs\cikoko-api\admin\" >NUL
if errorlevel 1 echo       Peringatan: halaman admin gagal disalin ke XAMPP.
copy /Y "%~dp0frontend\public\logo.png" "%XAMPP_DIR%\htdocs\cikoko-api\admin\logo.png" >NUL
if errorlevel 1 echo       Peringatan: logo admin gagal disalin ke XAMPP.
xcopy /Y /Q "%~dp0backend\api\*.php" "%XAMPP_DIR%\htdocs\cikoko-api\" >NUL
if errorlevel 1 echo       Peringatan: file API admin gagal disalin ke XAMPP.
if not exist "%XAMPP_DIR%\htdocs\cikoko-api\uploads" mkdir "%XAMPP_DIR%\htdocs\cikoko-api\uploads"
copy /Y "%~dp0backend\api\uploads\.htaccess" "%XAMPP_DIR%\htdocs\cikoko-api\uploads\.htaccess" >NUL

echo [1/4] Memeriksa MySQL Database...
tasklist /FI "IMAGENAME eq mysqld.exe" 2>NUL | find /I /N "mysqld.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo       MySQL sudah berjalan.
) else (
    echo       Memulai MySQL Server...
    start "" "%XAMPP_DIR%\mysql\bin\mysqld.exe" --defaults-file="%XAMPP_DIR%\mysql\bin\my.ini" --standalone
)

echo [2/4] Memeriksa Apache Web Server...
tasklist /FI "IMAGENAME eq httpd.exe" 2>NUL | find /I /N "httpd.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo       Apache sudah berjalan.
) else (
    echo       Memulai Apache Server...
    start "" "%XAMPP_DIR%\apache\bin\httpd.exe"
)

echo [3/4] Tunnel Publik (localhost.run / Cloudflare)...
echo       Tunnel publik akan dijalankan otomatis oleh Vite Dev Server.

echo [4/4] Memulai Frontend Vite Dev Server...
echo.
cd /d "%~dp0frontend"

where node >NUL 2>&1
if errorlevel 1 (
    echo       Error: Node.js tidak ditemukan. Install Node.js, lalu jalankan lagi run.bat.
    pause
    exit /b 1
)

if not exist "node_modules\.bin\vite.cmd" (
    echo       Menginstal dependency frontend...
    npm ci
    if errorlevel 1 (
        echo       Error: npm ci gagal. Jalankan "npm ci" secara manual untuk melihat detailnya.
        pause
        exit /b 1
    )
)

echo       Memastikan port 5173 tersedia...
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":5173 .*LISTENING"') do (
    taskkill /PID %%P /T /F >NUL 2>&1
)

npm run dev
