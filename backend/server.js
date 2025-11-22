const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 2300;
const TASKS_FILE = path.join(__dirname, 'tasks.json');

// Middleware
app.use(express.json());

// Middleware do logowania requestów
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// Funkcje pomocnicze
async function readTasks() {
  try {
    const data = await fs.readFile(TASKS_FILE, 'utf8');
    let tasks = JSON.parse(data);
    
    // Walidacja czy tasks jest tablicą
    if (!Array.isArray(tasks)) {
      throw new Error('Invalid data format: tasks must be an array');
    }
    
    // Normalizacja zadań - upewnij się, że wszystkie mają priorytet (kompatybilność wsteczna)
    let needsUpdate = false;
    tasks = tasks.map(task => {
      if (!task.priority) {
        needsUpdate = true;
        return { ...task, priority: 'medium' };
      }
      return task;
    });
    
    // Zapisz znormalizowane dane jeśli były zmiany
    if (needsUpdate && tasks.length > 0) {
      await writeTasks(tasks);
    }
    
    return tasks;
  } catch (error) {
    if (error.code === 'ENOENT') {
      // Plik nie istnieje, tworzymy pustą tablicę
      await writeTasks([]);
      return [];
    }
    if (error instanceof SyntaxError) {
      // Błąd parsowania JSON - plik jest uszkodzony
      console.error('Invalid JSON in tasks file, creating new file');
      await writeTasks([]);
      return [];
    }
    throw error;
  }
}

async function writeTasks(tasks) {
  try {
    await fs.writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing tasks file:', error);
    throw error;
  }
}

// GET / - Informacje o API (HTML)
app.get('/', (req, res) => {
  const html = `
<!DOCTYPE html>
<html lang="pl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TODO API - Menadżer Zadań</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #333;
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            max-width: 900px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            padding: 40px;
        }
        h1 {
            color: #667eea;
            margin-bottom: 10px;
            font-size: 2.5em;
        }
        .subtitle {
            color: #666;
            margin-bottom: 30px;
            font-size: 1.1em;
        }
        .status {
            display: inline-block;
            background: #10b981;
            color: white;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 0.9em;
            margin-bottom: 30px;
        }
        .endpoints {
            margin-top: 30px;
        }
        .endpoint-group {
            margin-bottom: 25px;
        }
        .endpoint-group h3 {
            color: #667eea;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 2px solid #e5e7eb;
        }
        .endpoint {
            background: #f9fafb;
            padding: 15px;
            margin-bottom: 10px;
            border-radius: 8px;
            border-left: 4px solid #667eea;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .method {
            display: inline-block;
            padding: 4px 10px;
            border-radius: 4px;
            font-weight: bold;
            font-size: 0.85em;
            margin-right: 10px;
        }
        .method.get { background: #10b981; color: white; }
        .method.post { background: #3b82f6; color: white; }
        .method.put { background: #f59e0b; color: white; }
        .method.delete { background: #ef4444; color: white; }
        .path {
            font-family: 'Courier New', monospace;
            color: #1f2937;
            font-weight: 500;
        }
        .description {
            color: #6b7280;
            font-size: 0.9em;
            margin-top: 5px;
        }
        .info {
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 8px;
            padding: 15px;
            margin-top: 30px;
            color: #1e40af;
        }
        .info strong {
            display: block;
            margin-bottom: 5px;
        }
        a {
            color: #667eea;
            text-decoration: none;
        }
        a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📋 TODO API</h1>
        <p class="subtitle">Menadżer Zadań - REST API</p>
        <span class="status">● Działa</span>
        
        <div class="endpoints">
            <div class="endpoint-group">
                <h3>Podstawowe endpointy</h3>
                <div class="endpoint">
                    <div>
                        <span class="method get">GET</span>
                        <span class="path">/health</span>
                        <div class="description">Sprawdź status serwera</div>
                    </div>
                </div>
                <div class="endpoint">
                    <div>
                        <span class="method get">GET</span>
                        <span class="path">/tasks</span>
                        <div class="description">Pobierz wszystkie zadania</div>
                    </div>
                </div>
                <div class="endpoint">
                    <div>
                        <span class="method post">POST</span>
                        <span class="path">/tasks</span>
                        <div class="description">Utwórz nowe zadanie</div>
                    </div>
                </div>
                <div class="endpoint">
                    <div>
                        <span class="method get">GET</span>
                        <span class="path">/tasks/stats</span>
                        <div class="description">Pobierz statystyki zadań</div>
                    </div>
                </div>
            </div>
            
            <div class="endpoint-group">
                <h3>Operacje na zadaniach</h3>
                <div class="endpoint">
                    <div>
                        <span class="method put">PUT</span>
                        <span class="path">/tasks/:id</span>
                        <div class="description">Aktualizuj zadanie</div>
                    </div>
                </div>
                <div class="endpoint">
                    <div>
                        <span class="method delete">DELETE</span>
                        <span class="path">/tasks/:id</span>
                        <div class="description">Usuń zadanie</div>
                    </div>
                </div>
            </div>
            
            <div class="endpoint-group">
                <h3>Filtrowanie i sortowanie</h3>
                <div class="endpoint">
                    <div>
                        <span class="method get">GET</span>
                        <span class="path">/tasks?completed=true</span>
                        <div class="description">Filtruj po statusie ukończenia</div>
                    </div>
                </div>
                <div class="endpoint">
                    <div>
                        <span class="method get">GET</span>
                        <span class="path">/tasks?sort=createdAt:desc</span>
                        <div class="description">Sortuj zadania</div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="info">
            <strong>💡 Informacje:</strong>
            <p>Port: <strong>${PORT}</strong></p>
            <p>Wersja: <strong>1.0.0</strong></p>
            <p>Dokumentacja: Zobacz <a href="https://github.com" target="_blank">README.md</a> dla szczegółów</p>
        </div>
    </div>
</body>
</html>
  `;
  res.send(html);
});

// GET /api - Informacje o API (JSON dla programistów)
app.get('/api', (req, res) => {
  res.json({
    name: 'TODO API - Menadżer Zadań',
    version: '1.0.0',
    status: 'running',
    port: PORT,
    endpoints: {
      health: 'GET /health',
      getAllTasks: 'GET /tasks',
      getTask: 'GET /tasks/:id',
      createTask: 'POST /tasks',
      updateTask: 'PUT /tasks/:id',
      deleteTask: 'DELETE /tasks/:id',
      getStats: 'GET /tasks/stats',
      filterTasks: 'GET /tasks?completed=true|false',
      sortTasks: 'GET /tasks?sort=field:asc|desc'
    },
    documentation: 'Zobacz README.md dla szczegółowej dokumentacji',
    timestamp: new Date().toISOString()
  });
});

// GET /health
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString()
  });
});

// GET /tasks
app.get('/tasks', async (req, res) => {
  try {
    let tasks = await readTasks();
    const { completed, sort } = req.query;

    // Filtrowanie po completed
    if (completed !== undefined) {
      const isCompleted = completed === 'true';
      tasks = tasks.filter(t => t.completed === isCompleted);
    }

    // Sortowanie
    if (sort) {
      const [field, order] = sort.split(':');
      const sortOrder = order === 'desc' ? -1 : 1;
      const validFields = ['id', 'title', 'createdAt', 'updatedAt', 'priority', 'completed'];
      
      if (!validFields.includes(field)) {
        return res.status(400).json({
          error: 'Validation error',
          message: `Invalid sort field. Valid fields: ${validFields.join(', ')}`
        });
      }
      
      tasks.sort((a, b) => {
        const aVal = a[field];
        const bVal = b[field];
        
        // Obsługa undefined/null
        if (aVal === undefined || aVal === null) return 1;
        if (bVal === undefined || bVal === null) return -1;
        
        if (aVal < bVal) return -1 * sortOrder;
        if (aVal > bVal) return 1 * sortOrder;
        return 0;
      });
    }

    res.json(tasks);
  } catch (error) {
    console.error('Error reading tasks:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to read tasks'
    });
  }
});

// POST /tasks
app.post('/tasks', async (req, res) => {
  try {
    const { title, description, priority } = req.body;

    // Walidacja null - sprawdzamy tylko pola, które są podane
    if ((title !== undefined && title === null) || 
        (description !== undefined && description === null) || 
        (priority !== undefined && priority === null)) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Values cannot be null'
      });
    }

    // Walidacja title
    if (!title || title.trim() === '') {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Title is required and cannot be empty'
      });
    }

    // Walidacja priority jeśli podane
    const validPriorities = ['low', 'medium', 'high'];
    if (priority !== undefined && !validPriorities.includes(priority)) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Priority must be one of: low, medium, high'
      });
    }

    const tasks = await readTasks();

    // Znajdź następny wolny ID - optymalizacja dla dużych tablic
    const maxId = tasks.length > 0 
      ? tasks.reduce((max, task) => Math.max(max, task.id || 0), 0)
      : 0;
    const newId = maxId + 1;

    const newTask = {
      id: newId,
      title: title.trim(),
      description: description ? description.trim() : '',
      completed: false,
      priority: priority || 'medium',
      createdAt: new Date().toISOString()
    };

    tasks.push(newTask);
    await writeTasks(tasks);

    res.status(201).json(newTask);
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create task'
    });
  }
});

// PUT /tasks/:id
app.put('/tasks/:id', async (req, res) => {
  try {
    const taskId = Number(req.params.id);
    const { title, description, completed, priority } = req.body;

    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Invalid task ID - must be a positive integer'
      });
    }

    // Walidacja null - sprawdzamy tylko pola, które są podane
    if ((title !== undefined && title === null) || 
        (description !== undefined && description === null) || 
        (completed !== undefined && completed === null) || 
        (priority !== undefined && priority === null)) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Values cannot be null'
      });
    }

    // Walidacja title jeśli jest podany
    if (title !== undefined && title.trim() === '') {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Title cannot be empty'
      });
    }

    // Walidacja priority jeśli podane
    const validPriorities = ['low', 'medium', 'high'];
    if (priority !== undefined && !validPriorities.includes(priority)) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Priority must be one of: low, medium, high'
      });
    }

    const tasks = await readTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);

    if (taskIndex === -1) {
      return res.status(404).json({
        error: 'Task not found',
        id: taskId
      });
    }

    // Aktualizuj zadanie
    if (title !== undefined) {
      tasks[taskIndex].title = title.trim();
    }
    if (description !== undefined) {
      tasks[taskIndex].description = description.trim();
    }
    if (completed !== undefined) {
      tasks[taskIndex].completed = Boolean(completed);
    }
    if (priority !== undefined) {
      tasks[taskIndex].priority = priority;
    }
    tasks[taskIndex].updatedAt = new Date().toISOString();

    await writeTasks(tasks);

    res.json(tasks[taskIndex]);
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update task'
    });
  }
});

// GET /tasks/stats
app.get('/tasks/stats', async (req, res) => {
  try {
    const tasks = await readTasks();
    const total = tasks.length;
    
    // Optymalizacja: jeden przejazd zamiast wielu filtrów
    let completed = 0;
    const priorityStats = { low: 0, medium: 0, high: 0 };
    
    for (const task of tasks) {
      if (task.completed) completed++;
      const priority = task.priority || 'medium';
      if (priorityStats.hasOwnProperty(priority)) {
        priorityStats[priority]++;
      }
    }
    
    const pending = total - completed;

    res.json({
      total,
      completed,
      pending,
      priority: priorityStats
    });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get statistics'
    });
  }
});

// DELETE /tasks/:id
app.delete('/tasks/:id', async (req, res) => {
  try {
    const taskId = Number(req.params.id);

    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Invalid task ID - must be a positive integer'
      });
    }

    const tasks = await readTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);

    if (taskIndex === -1) {
      return res.status(404).json({
        error: 'Task not found',
        id: taskId
      });
    }

    tasks.splice(taskIndex, 1);
    await writeTasks(tasks);

    res.json({
      message: 'Task deleted successfully',
      id: taskId
    });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete task'
    });
  }
});

// Obsługa błędów dla nieznanych endpointów
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// Start serwera
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`Tasks file: ${TASKS_FILE}`);
});

