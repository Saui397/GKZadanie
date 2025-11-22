@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo.
echo ========================================
echo   TEST API - TODO Manager
echo   Port: 2300
echo ========================================
echo.

set BASE_URL=http://localhost:2300
set PASSED=0
set FAILED=0

:: Sprawdź czy curl jest dostępny
where curl >nul 2>&1
if errorlevel 1 (
    echo [BŁĄD] curl nie jest dostępny!
    echo Zainstaluj curl lub użyj Windows 10/11 (curl jest wbudowany)
    pause
    exit /b 1
)

:: Sprawdź czy serwer działa
echo [TEST 1/12] Sprawdzanie serwera (GET /health)
echo ----------------------------------------
curl -s -o test_response_1.json -w "HTTP Status: %%{http_code}\n" %BASE_URL%/health
set /p STATUS=<test_response_1.json
type test_response_1.json >nul 2>&1
if exist test_response_1.json (
    for /f "tokens=*" %%a in ('findstr /c:"status" test_response_1.json') do echo Odpowiedź: %%a
)
curl -s -o nul -w "%%{http_code}" %BASE_URL%/health > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 200 (
    echo [WYNIK] ✓ SUKCES - Serwer działa poprawnie
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Serwer nie odpowiada (kod: !HTTP_CODE!)
    echo Uruchom serwer: node server.js
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test GET /tasks
echo [TEST 2/12] Pobieranie listy zadań (GET /tasks)
echo ----------------------------------------
curl -s -o test_response_2.json -w "HTTP Status: %%{http_code}\n" %BASE_URL%/tasks
if exist test_response_2.json (
    echo Odpowiedź:
    type test_response_2.json
)
curl -s -o nul -w "%%{http_code}" %BASE_URL%/tasks > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 200 (
    echo [WYNIK] ✓ SUKCES - Lista zadań pobrana
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Kod odpowiedzi: !HTTP_CODE!
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test POST /tasks
echo [TEST 3/12] Tworzenie zadania (POST /tasks)
echo ----------------------------------------
echo Wysyłane dane: {"title":"Test zadanie","description":"Test","priority":"high"}
curl -s -o test_response_3.json -w "HTTP Status: %%{http_code}\n" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":\"Test zadanie\",\"description\":\"Test\",\"priority\":\"high\"}"
if exist test_response_3.json (
    echo Odpowiedź:
    type test_response_3.json
    :: Wyciągnij ID
    for /f "tokens=2 delims=:," %%a in ('type test_response_3.json ^| findstr /i "\"id\""') do (
        set TASK_ID=%%a
        set TASK_ID=!TASK_ID: =!
        set TASK_ID=!TASK_ID:"=!
    )
)
curl -s -o nul -w "%%{http_code}" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":\"Test zadanie\",\"description\":\"Test\",\"priority\":\"high\"}" > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 201 (
    echo [WYNIK] ✓ SUKCES - Zadanie utworzone (ID: !TASK_ID!)
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Kod odpowiedzi: !HTTP_CODE!
    set TASK_ID=1
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test GET /tasks/stats
echo [TEST 4/12] Pobieranie statystyk (GET /tasks/stats)
echo ----------------------------------------
curl -s -o test_response_4.json -w "HTTP Status: %%{http_code}\n" %BASE_URL%/tasks/stats
if exist test_response_4.json (
    echo Odpowiedź:
    type test_response_4.json
)
curl -s -o nul -w "%%{http_code}" %BASE_URL%/tasks/stats > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 200 (
    echo [WYNIK] ✓ SUKCES - Statystyki pobrane
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Kod odpowiedzi: !HTTP_CODE!
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test GET /tasks?completed=false
echo [TEST 5/12] Filtrowanie zadań (GET /tasks?completed=false)
echo ----------------------------------------
curl -s -o test_response_5.json -w "HTTP Status: %%{http_code}\n" "%BASE_URL%/tasks?completed=false"
if exist test_response_5.json (
    echo Odpowiedź:
    type test_response_5.json
)
curl -s -o nul -w "%%{http_code}" "%BASE_URL%/tasks?completed=false" > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 200 (
    echo [WYNIK] ✓ SUKCES - Filtrowanie działa
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Kod odpowiedzi: !HTTP_CODE!
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test PUT /tasks/:id
echo [TEST 6/12] Aktualizacja zadania (PUT /tasks/!TASK_ID!)
echo ----------------------------------------
echo Wysyłane dane: {"title":"Zaktualizowane","completed":true}
curl -s -o test_response_6.json -w "HTTP Status: %%{http_code}\n" -X PUT %BASE_URL%/tasks/!TASK_ID! -H "Content-Type: application/json" -d "{\"title\":\"Zaktualizowane\",\"completed\":true}"
if exist test_response_6.json (
    echo Odpowiedź:
    type test_response_6.json
)
curl -s -o nul -w "%%{http_code}" -X PUT %BASE_URL%/tasks/!TASK_ID! -H "Content-Type: application/json" -d "{\"title\":\"Zaktualizowane\",\"completed\":true}" > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 200 (
    echo [WYNIK] ✓ SUKCES - Zadanie zaktualizowane
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Kod odpowiedzi: !HTTP_CODE!
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test GET /tasks?completed=true
echo [TEST 7/12] Filtrowanie ukończonych (GET /tasks?completed=true)
echo ----------------------------------------
curl -s -o test_response_7.json -w "HTTP Status: %%{http_code}\n" "%BASE_URL%/tasks?completed=true"
if exist test_response_7.json (
    echo Odpowiedź:
    type test_response_7.json
)
curl -s -o nul -w "%%{http_code}" "%BASE_URL%/tasks?completed=true" > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 200 (
    echo [WYNIK] ✓ SUKCES - Filtrowanie ukończonych działa
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Kod odpowiedzi: !HTTP_CODE!
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test DELETE /tasks/:id
echo [TEST 8/12] Usuwanie zadania (DELETE /tasks/!TASK_ID!)
echo ----------------------------------------
curl -s -o test_response_8.json -w "HTTP Status: %%{http_code}\n" -X DELETE %BASE_URL%/tasks/!TASK_ID!
if exist test_response_8.json (
    echo Odpowiedź:
    type test_response_8.json
)
curl -s -o nul -w "%%{http_code}" -X DELETE %BASE_URL%/tasks/!TASK_ID! > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 200 (
    echo [WYNIK] ✓ SUKCES - Zadanie usunięte
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Kod odpowiedzi: !HTTP_CODE!
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test walidacji - pusty title
echo [TEST 9/12] Walidacja - pusty title (POST /tasks)
echo ----------------------------------------
echo Wysyłane dane: {"title":""}
curl -s -o test_response_9.json -w "HTTP Status: %%{http_code}\n" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":\"\"}"
if exist test_response_9.json (
    echo Odpowiedź:
    type test_response_9.json
)
curl -s -o nul -w "%%{http_code}" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":\"\"}" > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 400 (
    echo [WYNIK] ✓ SUKCES - Walidacja działa (oczekiwany błąd 400)
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Walidacja nie działa (kod: !HTTP_CODE!, powinno być 400)
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test walidacji - null
echo [TEST 10/12] Walidacja - null values (POST /tasks)
echo ----------------------------------------
echo Wysyłane dane: {"title":null}
curl -s -o test_response_10.json -w "HTTP Status: %%{http_code}\n" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":null}"
if exist test_response_10.json (
    echo Odpowiedź:
    type test_response_10.json
)
curl -s -o nul -w "%%{http_code}" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":null}" > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 400 (
    echo [WYNIK] ✓ SUKCES - Walidacja null działa (oczekiwany błąd 400)
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Walidacja null nie działa (kod: !HTTP_CODE!, powinno być 400)
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test 404 - nieistniejące zadanie
echo [TEST 11/12] Test 404 - nieistniejące zadanie (PUT /tasks/99999)
echo ----------------------------------------
echo Wysyłane dane: {"title":"Test"}
curl -s -o test_response_11.json -w "HTTP Status: %%{http_code}\n" -X PUT %BASE_URL%/tasks/99999 -H "Content-Type: application/json" -d "{\"title\":\"Test\"}"
if exist test_response_11.json (
    echo Odpowiedź:
    type test_response_11.json
)
curl -s -o nul -w "%%{http_code}" -X PUT %BASE_URL%/tasks/99999 -H "Content-Type: application/json" -d "{\"title\":\"Test\"}" > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 404 (
    echo [WYNIK] ✓ SUKCES - Obsługa 404 działa (oczekiwany błąd 404)
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Obsługa 404 nie działa (kod: !HTTP_CODE!, powinno być 404)
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:: Test sortowania
echo [TEST 12/12] Test sortowania (GET /tasks?sort=createdAt:desc)
echo ----------------------------------------
curl -s -o test_response_12.json -w "HTTP Status: %%{http_code}\n" "%BASE_URL%/tasks?sort=createdAt:desc"
if exist test_response_12.json (
    echo Odpowiedź:
    type test_response_12.json
)
curl -s -o nul -w "%%{http_code}" "%BASE_URL%/tasks?sort=createdAt:desc" > temp_status.txt 2>nul
set /p HTTP_CODE=<temp_status.txt
if !HTTP_CODE! EQU 200 (
    echo [WYNIK] ✓ SUKCES - Sortowanie działa
    set /a PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Sortowanie nie działa (kod: !HTTP_CODE!)
    set /a FAILED+=1
)
del temp_status.txt 2>nul
echo.

:summary
echo.
echo ========================================
echo   PODSUMOWANIE TESTÓW
echo ========================================
echo   Testy zaliczone:  !PASSED!/12
echo   Testy niezaliczone: !FAILED!/12
echo.

if !FAILED! EQU 0 (
    echo   ✓✓✓ WSZYSTKIE TESTY PRZESZŁY POMYŚLNIE! ✓✓✓
    echo.
) else (
    echo   ✗✗✗ NIEKTÓRE TESTY NIE POWIODŁY SIĘ ✗✗✗
    echo   Sprawdź szczegóły powyżej.
    echo   Upewnij się, że serwer działa: node server.js
    echo.
)

echo Pliki odpowiedzi zostały zapisane jako test_response_*.json
echo Możesz je sprawdzić, aby zobaczyć szczegóły odpowiedzi.
echo.
pause
