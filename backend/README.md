# TODO API - REST API Menadżera Zadań

REST API do zarządzania zadaniami (TODO) zbudowane w Node.js i Express. Dane są przechowywane w pliku JSON.

## Wymagania

- Node.js (wersja 14 lub nowsza)
- npm

## Szybkie uruchomienie (Windows)

**Najprostszy sposób:**
1. Kliknij dwukrotnie na plik `START.bat` w folderze `backend/`
2. Skrypt automatycznie:
   - Sprawdzi czy Node.js jest zainstalowany
   - Zainstaluje zależności (jeśli potrzeba)
   - Uruchomi serwer

Serwer uruchomi się na porcie **2300**: `http://localhost:2300`

---

## Instalacja ręczna

1. Przejdź do folderu projektu:
```bash
cd backend
```

2. Zainstaluj zależności:
```bash
npm install
```

## Uruchomienie ręczne

```bash
node server.js
```

Lub użyj npm:
```bash
npm start
```

Serwer uruchomi się na porcie **2300**: `http://localhost:2300`

## Testowanie

Aby przetestować poprawność działania API, użyj skryptu testowego:

**Windows:**
```bash
# Prosty test (zalecany)
test-api-simple.bat

# Szczegółowy test z zapisywaniem odpowiedzi
test-api.bat
```

Skrypty testują wszystkie endpointy i walidacje. **Pamiętaj, aby najpierw uruchomić serwer** (`node server.js`) w osobnym oknie terminala.

## Endpointy API

### GET /health

Sprawdza status serwera.

**Odpowiedź:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Przykład:**
```bash
curl http://localhost:2300/health
```

---

### GET /tasks

Zwraca listę wszystkich zadań z możliwością filtrowania i sortowania.

**Query Parameters (opcjonalne):**
- `completed` - Filtruj po statusie: `true` lub `false`
- `sort` - Sortuj po polu: `createdAt:asc`, `createdAt:desc`, `title:asc`, `title:desc`

**Odpowiedź:**
```json
[
  {
    "id": 1,
    "title": "Przykładowe zadanie",
    "description": "Opis zadania",
    "completed": false,
    "priority": "medium",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

**Przykłady:**
```bash
# Wszystkie zadania
curl http://localhost:2300/tasks

# Tylko ukończone zadania
curl http://localhost:2300/tasks?completed=true

# Tylko nieukończone zadania
curl http://localhost:2300/tasks?completed=false

# Sortuj po dacie utworzenia (od najnowszych)
curl http://localhost:2300/tasks?sort=createdAt:desc
```

---

### POST /tasks

Tworzy nowe zadanie.

**Request Body:**
```json
{
  "title": "Nowe zadanie",
  "description": "Opis zadania (opcjonalne)",
  "priority": "high"
}
```

**Priority:** `low`, `medium` (domyślnie), `high`

**Odpowiedź (201):**
```json
{
  "id": 1,
  "title": "Nowe zadanie",
  "description": "Opis zadania",
  "completed": false,
  "priority": "high",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

**Przykład:**
```bash
curl -X POST http://localhost:2300/tasks \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Nowe zadanie\",\"description\":\"Opis zadania\",\"priority\":\"high\"}"
```

**Błędy:**
- `400` - Jeśli `title` jest pusty lub nie został podany
- `400` - Jeśli jakakolwiek wartość jest `null`
- `400` - Jeśli `priority` ma nieprawidłową wartość

---

### PUT /tasks/:id

Aktualizuje istniejące zadanie.

**Request Body (wszystkie pola opcjonalne):**
```json
{
  "title": "Zaktualizowany tytuł",
  "description": "Zaktualizowany opis",
  "completed": true,
  "priority": "low"
}
```

**Odpowiedź:**
```json
{
  "id": 1,
  "title": "Zaktualizowany tytuł",
  "description": "Zaktualizowany opis",
  "completed": true,
  "priority": "low",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T11:00:00.000Z"
}
```

**Przykład:**
```bash
curl -X PUT http://localhost:2300/tasks/1 \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Zaktualizowany tytuł\",\"completed\":true,\"priority\":\"low\"}"
```

**Błędy:**
- `404` - Jeśli zadanie o podanym ID nie istnieje
- `400` - Jeśli `title` jest pusty (gdy jest podany)
- `400` - Jeśli jakakolwiek wartość jest `null`
- `400` - Jeśli `priority` ma nieprawidłową wartość

---

### DELETE /tasks/:id

Usuwa zadanie o podanym ID.

**Odpowiedź:**
```json
{
  "message": "Task deleted successfully",
  "id": 1
}
```

**Przykład:**
```bash
curl -X DELETE http://localhost:2300/tasks/1
```

**Błędy:**
- `404` - Jeśli zadanie o podanym ID nie istnieje

---

### GET /tasks/stats

Zwraca statystyki zadań.

**Odpowiedź:**
```json
{
  "total": 10,
  "completed": 3,
  "pending": 7,
  "priority": {
    "low": 2,
    "medium": 5,
    "high": 3
  }
}
```

**Przykład:**
```bash
curl http://localhost:2300/tasks/stats
```

---

## Obsługa błędów

API zwraca standardowe kody statusu HTTP:

- `200` - Sukces
- `201` - Utworzono
- `400` - Błąd walidacji
- `404` - Nie znaleziono
- `500` - Błąd serwera

Format odpowiedzi błędu:
```json
{
  "error": "Error type",
  "message": "Error message",
  "id": 123  // (opcjonalne, dla błędów związanych z konkretnym zadaniem)
}
```

## Struktura danych zadania

```json
{
  "id": 1,
  "title": "Tytuł zadania",
  "description": "Opis zadania",
  "completed": false,
  "priority": "medium",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T11:00:00.000Z"  // (tylko po aktualizacji)
}
```

**Pola:**
- `id` - Unikalny identyfikator (automatycznie generowany)
- `title` - Tytuł zadania (wymagany, nie może być pusty ani null)
- `description` - Opis zadania (opcjonalny, domyślnie pusty string)
- `completed` - Status ukończenia (domyślnie false)
- `priority` - Priorytet: `low`, `medium`, `high` (domyślnie `medium`)
- `createdAt` - Data utworzenia (automatycznie)
- `updatedAt` - Data ostatniej aktualizacji (tylko po aktualizacji)

## Funkcje

- ✅ Automatyczne tworzenie pliku `tasks.json` jeśli nie istnieje
- ✅ Walidacja danych wejściowych (wartości nie mogą być null)
- ✅ Logowanie wszystkich requestów w konsoli
- ✅ Obsługa błędów (400, 404, 500)
- ✅ Automatyczne generowanie ID zadań
- ✅ Timestampy dla operacji (createdAt, updatedAt)
- ✅ Filtrowanie zadań po statusie ukończenia
- ✅ Sortowanie zadań po różnych polach
- ✅ Priorytety zadań (low, medium, high)
- ✅ Statystyki zadań (GET /tasks/stats)

## Pliki projektu

- `server.js` - Główny plik serwera
- `tasks.json` - Plik z danymi zadań (tworzony automatycznie)
- `package.json` - Konfiguracja projektu i zależności
- `.gitignore` - Pliki ignorowane przez Git

