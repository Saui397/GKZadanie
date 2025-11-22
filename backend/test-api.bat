@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo Test API - TODO Manager
echo Port: 2300
echo ========================================
echo.

set BASE_URL=http://localhost:2300
set TEST_PASSED=0
set TEST_FAILED=0
set TASK_ID=

echo Sprawdzanie czy serwer działa...
echo.

:: Test 1: GET /health
echo ========================================
echo [TEST 1/12] GET /health
echo ========================================
curl -s -o health_response.json -w "%%{http_code}" %BASE_URL%/health > health_status.txt
set /p HEALTH_STATUS=<health_status.txt
set HEALTH_STATUS=!HEALTH_STATUS: =!
set HEALTH_STATUS=!HEALTH_STATUS:
=!
echo HTTP Status: !HEALTH_STATUS!
echo.
echo Odpowiedź serwera:
type health_response.json
echo.
if "!HEALTH_STATUS!"=="200" (
    echo [WYNIK] ✓ SUKCES - Status: OK (200)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!HEALTH_STATUS!)
    echo [UWAGA] Serwer może nie działać. Uruchom: node server.js
    echo [UWAGA] Kontynuowanie testów mimo błędu...
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 2: GET /tasks
echo ========================================
echo [TEST 2/12] GET /tasks
echo ========================================
curl -s -o tasks_get.json -w "%%{http_code}" %BASE_URL%/tasks > tasks_get_status.txt
set /p TASKS_GET_STATUS=<tasks_get_status.txt
set TASKS_GET_STATUS=!TASKS_GET_STATUS: =!
set TASKS_GET_STATUS=!TASKS_GET_STATUS:
=!
echo HTTP Status: !TASKS_GET_STATUS!
echo.
echo Odpowiedź serwera:
type tasks_get.json
echo.
if "!TASKS_GET_STATUS!"=="200" (
    echo [WYNIK] ✓ SUKCES - Status: OK (200)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!TASKS_GET_STATUS!)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 3: POST /tasks (tworzenie zadania)
echo ========================================
echo [TEST 3/12] POST /tasks
echo ========================================
echo Wysyłane dane: {"title":"Test zadanie","description":"Opis testowy","priority":"high"}
curl -s -o task_create.json -w "%%{http_code}" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":\"Test zadanie\",\"description\":\"Opis testowy\",\"priority\":\"high\"}" > task_create_status.txt
set /p TASK_CREATE_STATUS=<task_create_status.txt
set TASK_CREATE_STATUS=!TASK_CREATE_STATUS: =!
set TASK_CREATE_STATUS=!TASK_CREATE_STATUS:
=!
echo HTTP Status: !TASK_CREATE_STATUS!
echo.
echo Odpowiedź serwera:
type task_create.json
echo.
if "!TASK_CREATE_STATUS!"=="201" (
    echo [WYNIK] ✓ SUKCES - Status: OK (201)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!TASK_CREATE_STATUS!)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 4: GET /tasks (z zadaniem)
echo ========================================
echo [TEST 4/12] GET /tasks (z utworzonym zadaniem)
echo ========================================
curl -s -o tasks_get2.json -w "%%{http_code}" %BASE_URL%/tasks > tasks_get2_status.txt
set /p TASKS_GET2_STATUS=<tasks_get2_status.txt
set TASKS_GET2_STATUS=!TASKS_GET2_STATUS: =!
set TASKS_GET2_STATUS=!TASKS_GET2_STATUS:
=!
echo HTTP Status: !TASKS_GET2_STATUS!
echo.
echo Odpowiedź serwera:
type tasks_get2.json
echo.
if "!TASKS_GET2_STATUS!"=="200" (
    echo [WYNIK] ✓ SUKCES - Status: OK (200)
    :: Wyciągnij najwyższe ID z listy zadań (będzie to ID nowo utworzonego zadania)
    set TASK_ID=0
    for /f "tokens=*" %%a in ('type tasks_get2.json ^| findstr "\"id\""') do (
        for /f "tokens=2 delims=:," %%b in ("%%a") do (
            set TEMP_ID=%%b
            set TEMP_ID=!TEMP_ID: =!
            set TEMP_ID=!TEMP_ID:"=!
            set TEMP_ID=!TEMP_ID:,=!
            set TEMP_ID=!TEMP_ID:}=!
            if !TEMP_ID! GTR !TASK_ID! set TASK_ID=!TEMP_ID!
        )
    )
    if !TASK_ID! GTR 0 (
        echo Znalezione ID zadania do testów: !TASK_ID!
    ) else (
        set TASK_ID=99999
    )
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!TASKS_GET2_STATUS!)
    set /a TEST_FAILED+=1
    set TASK_ID=99999
)
echo.
echo.

:: Test 5: GET /tasks?completed=false
echo ========================================
echo [TEST 5/12] GET /tasks?completed=false
echo ========================================
curl -s -o tasks_filter.json -w "%%{http_code}" "%BASE_URL%/tasks?completed=false" > tasks_filter_status.txt
set /p TASKS_FILTER_STATUS=<tasks_filter_status.txt
set TASKS_FILTER_STATUS=!TASKS_FILTER_STATUS: =!
set TASKS_FILTER_STATUS=!TASKS_FILTER_STATUS:
=!
echo HTTP Status: !TASKS_FILTER_STATUS!
echo.
echo Odpowiedź serwera:
type tasks_filter.json
echo.
if "!TASKS_FILTER_STATUS!"=="200" (
    echo [WYNIK] ✓ SUKCES - Status: OK (200)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!TASKS_FILTER_STATUS!)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 6: GET /tasks/stats
echo ========================================
echo [TEST 6/12] GET /tasks/stats
echo ========================================
curl -s -o tasks_stats.json -w "%%{http_code}" %BASE_URL%/tasks/stats > tasks_stats_status.txt
set /p TASKS_STATS_STATUS=<tasks_stats_status.txt
set TASKS_STATS_STATUS=!TASKS_STATS_STATUS: =!
set TASKS_STATS_STATUS=!TASKS_STATS_STATUS:
=!
echo HTTP Status: !TASKS_STATS_STATUS!
echo.
echo Odpowiedź serwera:
type tasks_stats.json
echo.
if "!TASKS_STATS_STATUS!"=="200" (
    echo [WYNIK] ✓ SUKCES - Status: OK (200)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!TASKS_STATS_STATUS!)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 7: PUT /tasks/:id (aktualizacja)
echo ========================================
echo [TEST 7/12] PUT /tasks/!TASK_ID!
echo ========================================
echo Wysyłane dane: {"title":"Zaktualizowane zadanie","completed":true}
curl -s -o task_update.json -w "%%{http_code}" -X PUT %BASE_URL%/tasks/!TASK_ID! -H "Content-Type: application/json" -d "{\"title\":\"Zaktualizowane zadanie\",\"completed\":true}" > task_update_status.txt
set /p TASK_UPDATE_STATUS=<task_update_status.txt
set TASK_UPDATE_STATUS=!TASK_UPDATE_STATUS: =!
set TASK_UPDATE_STATUS=!TASK_UPDATE_STATUS:
=!
echo HTTP Status: !TASK_UPDATE_STATUS!
echo.
echo Odpowiedź serwera:
type task_update.json
echo.
if "!TASK_UPDATE_STATUS!"=="200" (
    echo [WYNIK] ✓ SUKCES - Status: OK (200)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!TASK_UPDATE_STATUS!)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 8: GET /tasks?completed=true
echo ========================================
echo [TEST 8/12] GET /tasks?completed=true
echo ========================================
curl -s -o tasks_completed.json -w "%%{http_code}" "%BASE_URL%/tasks?completed=true" > tasks_completed_status.txt
set /p TASKS_COMPLETED_STATUS=<tasks_completed_status.txt
set TASKS_COMPLETED_STATUS=!TASKS_COMPLETED_STATUS: =!
set TASKS_COMPLETED_STATUS=!TASKS_COMPLETED_STATUS:
=!
echo HTTP Status: !TASKS_COMPLETED_STATUS!
echo.
echo Odpowiedź serwera:
type tasks_completed.json
echo.
if "!TASKS_COMPLETED_STATUS!"=="200" (
    echo [WYNIK] ✓ SUKCES - Status: OK (200)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!TASKS_COMPLETED_STATUS!)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 9: DELETE /tasks/:id
echo ========================================
echo [TEST 9/12] DELETE /tasks/!TASK_ID!
echo ========================================
curl -s -o task_delete.json -w "%%{http_code}" -X DELETE %BASE_URL%/tasks/!TASK_ID! > task_delete_status.txt
set /p TASK_DELETE_STATUS=<task_delete_status.txt
set TASK_DELETE_STATUS=!TASK_DELETE_STATUS: =!
set TASK_DELETE_STATUS=!TASK_DELETE_STATUS:
=!
echo HTTP Status: !TASK_DELETE_STATUS!
echo.
echo Odpowiedź serwera:
type task_delete.json
echo.
if "!TASK_DELETE_STATUS!"=="200" (
    echo [WYNIK] ✓ SUKCES - Status: OK (200)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Status: FAILED (!TASK_DELETE_STATUS!)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 10: Walidacja - POST z pustym title
echo ========================================
echo [TEST 10/12] POST /tasks (walidacja - pusty title)
echo ========================================
echo Wysyłane dane: {"title":""}
curl -s -o task_validation.json -w "%%{http_code}" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":\"\"}" > task_validation_status.txt
set /p TASK_VALIDATION_STATUS=<task_validation_status.txt
set TASK_VALIDATION_STATUS=!TASK_VALIDATION_STATUS: =!
set TASK_VALIDATION_STATUS=!TASK_VALIDATION_STATUS:
=!
echo HTTP Status: !TASK_VALIDATION_STATUS!
echo.
echo Odpowiedź serwera:
type task_validation.json
echo.
if "!TASK_VALIDATION_STATUS!"=="400" (
    echo [WYNIK] ✓ SUKCES - Walidacja działa (oczekiwany błąd 400)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Walidacja nie działa (kod: !TASK_VALIDATION_STATUS!, powinno być 400)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 11: Walidacja - PUT z nieistniejącym ID
echo ========================================
echo [TEST 11/12] PUT /tasks/99999 (walidacja - nieistniejące ID)
echo ========================================
echo Wysyłane dane: {"title":"Test"}
curl -s -o task_notfound.json -w "%%{http_code}" -X PUT %BASE_URL%/tasks/99999 -H "Content-Type: application/json" -d "{\"title\":\"Test\"}" > task_notfound_status.txt
set /p TASK_NOTFOUND_STATUS=<task_notfound_status.txt
set TASK_NOTFOUND_STATUS=!TASK_NOTFOUND_STATUS: =!
set TASK_NOTFOUND_STATUS=!TASK_NOTFOUND_STATUS:
=!
echo HTTP Status: !TASK_NOTFOUND_STATUS!
echo.
echo Odpowiedź serwera:
type task_notfound.json
echo.
if "!TASK_NOTFOUND_STATUS!"=="404" (
    echo [WYNIK] ✓ SUKCES - Obsługa 404 działa (oczekiwany błąd 404)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Obsługa 404 nie działa (kod: !TASK_NOTFOUND_STATUS!, powinno być 404)
    set /a TEST_FAILED+=1
)
echo.
echo.

:: Test 12: Walidacja - null values
echo ========================================
echo [TEST 12/12] POST /tasks (walidacja - null values)
echo ========================================
echo Wysyłane dane: {"title":null}
curl -s -o task_null.json -w "%%{http_code}" -X POST %BASE_URL%/tasks -H "Content-Type: application/json" -d "{\"title\":null}" > task_null_status.txt
set /p TASK_NULL_STATUS=<task_null_status.txt
set TASK_NULL_STATUS=!TASK_NULL_STATUS: =!
set TASK_NULL_STATUS=!TASK_NULL_STATUS:
=!
echo HTTP Status: !TASK_NULL_STATUS!
echo.
echo Odpowiedź serwera:
type task_null.json
echo.
if "!TASK_NULL_STATUS!"=="400" (
    echo [WYNIK] ✓ SUKCES - Walidacja null działa (oczekiwany błąd 400)
    set /a TEST_PASSED+=1
) else (
    echo [WYNIK] ✗ BŁĄD - Walidacja null nie działa (kod: !TASK_NULL_STATUS!, powinno być 400)
    set /a TEST_FAILED+=1
)
echo.
echo.

:end
echo ========================================
echo PODSUMOWANIE TESTÓW
echo ========================================
echo Testy zaliczone: !TEST_PASSED!/12
echo Testy niezaliczone: !TEST_FAILED!/12
echo.

if !TEST_FAILED! EQU 0 (
    echo ✓✓✓ WSZYSTKIE TESTY PRZESZŁY POMYŚLNIE! ✓✓✓
    echo.
) else (
    echo ✗✗✗ NIEKTÓRE TESTY NIE POWIODŁY SIĘ ✗✗✗
    echo Sprawdź szczegóły powyżej.
    echo.
)

echo Wszystkie odpowiedzi zostały zapisane w plikach JSON.
echo Możesz je sprawdzić, aby zobaczyć szczegóły.
echo.
pause
