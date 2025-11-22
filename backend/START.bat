@echo off
chcp 65001 >nul
echo.
echo ========================================
echo   URUCHAMIANIE TODO API SERVER
echo ========================================
echo.

:: Sprawdź czy Node.js jest zainstalowany
where node >nul 2>&1
if errorlevel 1 (
    echo [BŁĄD] Node.js nie jest zainstalowany!
    echo.
    echo Pobierz i zainstaluj Node.js z: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [INFO] Node.js znaleziony
node --version
echo.

:: Sprawdź czy node_modules istnieje
if not exist "node_modules" (
    echo [INFO] Instalowanie zależności...
    echo.
    call npm install
    if errorlevel 1 (
        echo [BŁĄD] Nie udało się zainstalować zależności!
        pause
        exit /b 1
    )
    echo.
    echo [INFO] Zależności zainstalowane pomyślnie!
    echo.
) else (
    echo [INFO] Zależności już zainstalowane
    echo.
)

echo ========================================
echo   Uruchamianie serwera...
echo   Port: 2300
echo   URL: http://localhost:2300
echo ========================================
echo.
echo Naciśnij Ctrl+C aby zatrzymać serwer
echo.

:: Uruchom serwer
node server.js

pause

