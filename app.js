class Task {
    constructor(title, description = '', executor = '', priority = 'medium', deadline = null, category = '', tags = [], pinned = false, estimatedTime = '', notes = '') {
        this.id = Date.now().toString() + Math.random().toString(36).substring(2, 11);
        this.title = title;
        this.description = description;
        this.executor = executor;
        this.priority = priority;
        this.deadline = deadline;
        this.category = category;
        this.tags = Array.isArray(tags) ? tags : (tags ? [tags] : []);
        this.pinned = pinned || false;
        this.estimatedTime = estimatedTime || '';
        this.notes = notes || '';
        this.completed = false;
        this.archived = false;
        this.createdAt = new Date().toISOString();
        this.modifiedAt = new Date().toISOString();
        this.completedAt = null;
    }
}

const TodoApp = {
    tasks: [],
    currentFilter: 'all',
    currentSearch: '',
    currentSort: 'date-desc',
    currentPriorityFilter: 'all',
    currentCategoryFilter: 'all',
    editingTaskId: null,
    deleteTaskId: null,
    selectedTasks: new Set(),

    init() {
        this.loadTasks();
        this.initMaterialize();
        this.bindEvents();
        this.renderTasks();
        this.updateCounter();
        this.updateStatistics();
    },

    initMaterialize() {
        const datePickerOptions = {
            format: 'yyyy-mm-dd',
            autoClose: true,
            firstDay: 1,
            i18n: {
                cancel: 'Anuluj',
                clear: 'Wyczyść',
                done: 'OK',
                months: ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'],
                monthsShort: ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'],
                weekdays: ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'],
                weekdaysShort: ['Nie', 'Pon', 'Wto', 'Śro', 'Czw', 'Pią', 'Sob']
            }
        };
        const datepickerElements = document.querySelectorAll('.datepicker');
        if (datepickerElements.length > 0) {
            M.Datepicker.init(datepickerElements, datePickerOptions);
        }

        const selectElements = document.querySelectorAll('select');
        if (selectElements.length > 0) {
            M.FormSelect.init(selectElements);
        }

        const tabsElements = document.querySelectorAll('.tabs');
        if (tabsElements.length > 0) {
            M.Tabs.init(tabsElements);
        }

        const modalElements = document.querySelectorAll('.modal');
        if (modalElements.length > 0) {
            M.Modal.init(modalElements);
        }

        const collapsibleElements = document.querySelectorAll('.collapsible');
        if (collapsibleElements.length > 0) {
            M.Collapsible.init(collapsibleElements);
        }

        const dropdownElements = document.querySelectorAll('.dropdown-trigger');
        if (dropdownElements.length > 0) {
            M.Dropdown.init(dropdownElements, {
                alignment: 'right',
                constrainWidth: false
            });
        }
    },

    bindEvents() {
        const taskForm = document.getElementById('task-form');
        if (taskForm) {
            taskForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSubmit();
            });
        }

        const cancelBtn = document.getElementById('cancel-btn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                this.cancelEdit();
            });
        }

        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const filterBtn = e.target.closest('.filter-btn');
                if (filterBtn) {
                    this.currentFilter = filterBtn.dataset.filter;
                    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                    filterBtn.classList.add('active');
                    this.renderTasks();
                }
            });
        });

        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.currentSearch = e.target.value.toLowerCase();
                this.renderTasks();
            });
        }

        const sortSelect = document.getElementById('sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.currentSort = e.target.value;
                this.renderTasks();
            });
        }

        const priorityFilter = document.getElementById('priority-filter');
        if (priorityFilter) {
            priorityFilter.addEventListener('change', (e) => {
                this.currentPriorityFilter = e.target.value;
                this.renderTasks();
            });
        }

        const categoryFilter = document.getElementById('category-filter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', (e) => {
                this.currentCategoryFilter = e.target.value;
                this.renderTasks();
            });
        }

        const exportBtn = document.getElementById('export-btn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                this.showExportMenu();
            });
        }

        const importBtn = document.getElementById('import-btn');
        const importFile = document.getElementById('import-file');
        if (importBtn && importFile) {
            importBtn.addEventListener('click', () => {
                importFile.click();
            });

            importFile.addEventListener('change', (e) => {
                this.importFromJSON(e.target.files[0]);
            });
        }

        const confirmDelete = document.getElementById('confirm-delete');
        if (confirmDelete) {
            confirmDelete.addEventListener('click', () => {
                this.confirmDelete();
            });
        }

        const clearCompletedBtn = document.getElementById('clear-completed-btn');
        if (clearCompletedBtn) {
            clearCompletedBtn.addEventListener('click', () => {
                this.clearCompleted();
            });
        }

        const selectAllBtn = document.getElementById('select-all-btn');
        if (selectAllBtn) {
            selectAllBtn.addEventListener('click', () => {
                this.toggleSelectAll();
            });
        }

        const bulkCompleteBtn = document.getElementById('bulk-complete-btn');
        if (bulkCompleteBtn) {
            bulkCompleteBtn.addEventListener('click', () => {
                this.bulkComplete();
            });
        }

        const bulkDeleteBtn = document.getElementById('bulk-delete-btn');
        if (bulkDeleteBtn) {
            bulkDeleteBtn.addEventListener('click', () => {
                this.bulkDelete();
            });
        }

        const printBtn = document.getElementById('print-btn');
        if (printBtn) {
            printBtn.addEventListener('click', () => {
                this.printTasks();
            });
        }
    },

    loadTasks() {
        try {
            const stored = localStorage.getItem('todoTasks');
            if (stored) {
                this.tasks = JSON.parse(stored);
                this.tasks.forEach(task => {
                    if (!task.tags) task.tags = [];
                    if (task.pinned === undefined) task.pinned = false;
                    if (!task.estimatedTime) task.estimatedTime = '';
                    if (!task.notes) task.notes = '';
                    if (!task.archived) task.archived = false;
                });
            } else {
                this.tasks = [];
            }
        } catch (error) {
            console.error('Błąd podczas ładowania zadań:', error);
            this.tasks = [];
            this.showToast('Błąd podczas ładowania zadań', 'error');
        }
    },

    saveTasks() {
        try {
            localStorage.setItem('todoTasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Błąd podczas zapisywania zadań:', error);
            this.showToast('Błąd podczas zapisywania zadań', 'error');
        }
    },

    handleSubmit() {
        const titleInput = document.getElementById('task-title');
        if (!titleInput) return;
        
        const title = titleInput.value.trim();
        
        if (!title) {
            this.showToast('Tytuł zadania jest wymagany', 'error');
            return;
        }

        const tagsInput = document.getElementById('task-tags');
        const tags = tagsInput ? tagsInput.value.split(',').map(t => t.trim()).filter(t => t) : [];

        if (this.editingTaskId) {
            this.updateTask(this.editingTaskId, {
                title: title,
                description: document.getElementById('task-description').value.trim(),
                executor: document.getElementById('task-executor').value.trim(),
                priority: document.getElementById('task-priority').value,
                deadline: document.getElementById('task-deadline').value || null,
                category: document.getElementById('task-category').value.trim(),
                tags: tags,
                estimatedTime: document.getElementById('task-estimated-time').value.trim(),
                notes: document.getElementById('task-notes').value.trim(),
                pinned: document.getElementById('task-pinned') ? document.getElementById('task-pinned').checked : false,
                modifiedAt: new Date().toISOString()
            });
        } else {
            const task = new Task(
                title,
                document.getElementById('task-description').value.trim(),
                document.getElementById('task-executor').value.trim(),
                document.getElementById('task-priority').value,
                document.getElementById('task-deadline').value || null,
                document.getElementById('task-category').value.trim(),
                tags,
                document.getElementById('task-pinned') ? document.getElementById('task-pinned').checked : false,
                document.getElementById('task-estimated-time').value.trim(),
                document.getElementById('task-notes').value.trim()
            );
            this.addTask(task);
        }

        this.resetForm();
    },

    addTask(task) {
        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.updateCounter();
        this.updateStatistics();
        this.showToast('Zadanie zostało dodane', 'success');
    },

    updateTask(taskId, updates) {
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            this.tasks[taskIndex] = { ...this.tasks[taskIndex], ...updates };
            this.saveTasks();
            this.renderTasks();
            this.updateCounter();
            this.updateStatistics();
            this.showToast('Zadanie zostało zaktualizowane', 'success');
        }
    },

    deleteTask(taskId) {
        const taskCard = document.querySelector(`[data-task-id="${taskId}"]`);
        if (taskCard) {
            taskCard.classList.add('removing');
            setTimeout(() => {
                this.tasks = this.tasks.filter(t => t.id !== taskId);
                this.saveTasks();
                this.renderTasks();
                this.updateCounter();
                this.updateStatistics();
                this.showToast('Zadanie zostało usunięte', 'success');
            }, 300);
        } else {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.saveTasks();
            this.renderTasks();
            this.updateCounter();
            this.updateStatistics();
            this.showToast('Zadanie zostało usunięte', 'success');
        }
    },

    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            task.modifiedAt = new Date().toISOString();
            this.saveTasks();
            this.renderTasks();
            this.updateCounter();
            this.updateStatistics();
            const message = task.completed ? 'Zadanie oznaczone jako zakończone' : 'Zadanie przywrócone';
            this.showToast(message, 'success');
        }
    },

    togglePin(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.pinned = !task.pinned;
            task.modifiedAt = new Date().toISOString();
            this.saveTasks();
            this.renderTasks();
            this.showToast(task.pinned ? 'Zadanie przypięte' : 'Zadanie odpięte', 'success');
        }
    },

    duplicateTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            const newTask = new Task(
                task.title + ' (kopia)',
                task.description,
                task.executor,
                task.priority,
                task.deadline,
                task.category,
                [...task.tags],
                false,
                task.estimatedTime,
                task.notes
            );
            this.addTask(newTask);
        }
    },

    archiveTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.archived = true;
            task.modifiedAt = new Date().toISOString();
            this.saveTasks();
            this.renderTasks();
            this.updateCounter();
            this.updateStatistics();
            this.showToast('Zadanie zarchiwizowane', 'success');
        }
    },

    startEdit(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            this.editingTaskId = taskId;
            
            const titleInput = document.getElementById('task-title');
            const descInput = document.getElementById('task-description');
            const executorInput = document.getElementById('task-executor');
            const prioritySelect = document.getElementById('task-priority');
            const deadlineInput = document.getElementById('task-deadline');
            const categoryInput = document.getElementById('task-category');
            const tagsInput = document.getElementById('task-tags');
            const estimatedTimeInput = document.getElementById('task-estimated-time');
            const notesInput = document.getElementById('task-notes');
            const pinnedInput = document.getElementById('task-pinned');
            
            if (titleInput) titleInput.value = task.title;
            if (descInput) descInput.value = task.description || '';
            if (executorInput) executorInput.value = task.executor || '';
            if (prioritySelect) prioritySelect.value = task.priority;
            if (deadlineInput) deadlineInput.value = task.deadline || '';
            if (categoryInput) categoryInput.value = task.category || '';
            if (tagsInput) tagsInput.value = Array.isArray(task.tags) ? task.tags.join(', ') : '';
            if (estimatedTimeInput) estimatedTimeInput.value = task.estimatedTime || '';
            if (notesInput) notesInput.value = task.notes || '';
            if (pinnedInput) pinnedInput.checked = task.pinned || false;
            
            const formTitle = document.getElementById('form-title');
            const submitBtn = document.getElementById('submit-btn');
            const cancelBtn = document.getElementById('cancel-btn');
            
            if (formTitle) formTitle.textContent = 'Edytuj zadanie';
            if (submitBtn) submitBtn.innerHTML = '<i class="material-icons left">save</i>Zapisz zmiany';
            if (cancelBtn) cancelBtn.style.display = 'inline-block';
            
            const taskFormElement = document.getElementById('task-form');
            if (taskFormElement) {
                taskFormElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            
            if (prioritySelect) {
                M.FormSelect.init(prioritySelect);
            }
            if (deadlineInput && task.deadline) {
                const datepickerInstance = M.Datepicker.getInstance(deadlineInput);
                if (datepickerInstance) {
                    datepickerInstance.setDate(new Date(task.deadline));
                } else {
                    M.Datepicker.init(deadlineInput, {
                        format: 'yyyy-mm-dd',
                        autoClose: true,
                        firstDay: 1
                    });
                    const newInstance = M.Datepicker.getInstance(deadlineInput);
                    if (newInstance) {
                        newInstance.setDate(new Date(task.deadline));
                    }
                }
            }
        }
    },

    cancelEdit() {
        this.editingTaskId = null;
        this.resetForm();
    },

    resetForm() {
        const taskForm = document.getElementById('task-form');
        if (taskForm) {
            taskForm.reset();
        }
        
        this.editingTaskId = null;
        
        const formTitle = document.getElementById('form-title');
        const submitBtn = document.getElementById('submit-btn');
        const cancelBtn = document.getElementById('cancel-btn');
        
        if (formTitle) formTitle.textContent = 'Dodaj nowe zadanie';
        if (submitBtn) submitBtn.innerHTML = '<i class="material-icons left">add</i>Dodaj zadanie';
        if (cancelBtn) cancelBtn.style.display = 'none';
        
        const prioritySelect = document.getElementById('task-priority');
        if (prioritySelect) {
            M.FormSelect.init(prioritySelect);
        }
        
        const deadlineInput = document.getElementById('task-deadline');
        if (deadlineInput) {
            const datepickerInstance = M.Datepicker.getInstance(deadlineInput);
            if (datepickerInstance) {
                datepickerInstance.setDate(null);
            }
            deadlineInput.value = '';
        }

        const pinnedInput = document.getElementById('task-pinned');
        if (pinnedInput) {
            pinnedInput.checked = false;
        }
    },

    getFilteredTasks() {
        let filtered = [...this.tasks];

        if (this.currentFilter === 'active') {
            filtered = filtered.filter(t => !t.completed && !t.archived);
        } else if (this.currentFilter === 'completed') {
            filtered = filtered.filter(t => t.completed && !t.archived);
        } else if (this.currentFilter === 'archived') {
            filtered = filtered.filter(t => t.archived);
        } else {
            filtered = filtered.filter(t => !t.archived);
        }

        if (this.currentPriorityFilter !== 'all') {
            filtered = filtered.filter(t => t.priority === this.currentPriorityFilter);
        }

        if (this.currentCategoryFilter !== 'all') {
            filtered = filtered.filter(t => t.category === this.currentCategoryFilter);
        }

        if (this.currentSearch) {
            filtered = filtered.filter(t => {
                const title = (t.title || '').toLowerCase();
                const description = (t.description || '').toLowerCase();
                const executor = (t.executor || '').toLowerCase();
                const category = (t.category || '').toLowerCase();
                const tags = (t.tags || []).join(' ').toLowerCase();
                const notes = (t.notes || '').toLowerCase();
                const search = this.currentSearch.toLowerCase();
                
                return title.includes(search) ||
                       description.includes(search) ||
                       executor.includes(search) ||
                       category.includes(search) ||
                       tags.includes(search) ||
                       notes.includes(search);
            });
        }

        filtered.sort((a, b) => {
            if (a.pinned && !b.pinned) return -1;
            if (!a.pinned && b.pinned) return 1;

            switch (this.currentSort) {
                case 'date-desc':
                    return new Date(b.createdAt) - new Date(a.createdAt);
                case 'date-asc':
                    return new Date(a.createdAt) - new Date(b.createdAt);
                case 'priority-desc':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
                case 'priority-asc':
                    const priorityOrderAsc = { high: 3, medium: 2, low: 1 };
                    return (priorityOrderAsc[a.priority] || 0) - (priorityOrderAsc[b.priority] || 0);
                case 'deadline-asc':
                    if (!a.deadline && !b.deadline) return 0;
                    if (!a.deadline) return 1;
                    if (!b.deadline) return -1;
                    return new Date(a.deadline) - new Date(b.deadline);
                case 'deadline-desc':
                    if (!a.deadline && !b.deadline) return 0;
                    if (!a.deadline) return 1;
                    if (!b.deadline) return -1;
                    return new Date(b.deadline) - new Date(a.deadline);
                case 'executor':
                    return (a.executor || '').localeCompare(b.executor || '');
                case 'title':
                    return (a.title || '').localeCompare(b.title || '');
                default:
                    return 0;
            }
        });

        return filtered;
    },

    renderTasks() {
        const container = document.getElementById('tasks-container');
        const emptyMessage = document.getElementById('empty-message');
        
        if (!container) return;
        
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            container.innerHTML = '';
            if (emptyMessage) {
                emptyMessage.style.display = 'block';
            }
            return;
        }

        if (emptyMessage) {
            emptyMessage.style.display = 'none';
        }
        container.innerHTML = filteredTasks.map(task => this.renderTask(task)).join('');
        
        filteredTasks.forEach(task => {
            const taskId = task.id;
            
            const checkbox = container.querySelector(`[data-task-id="${taskId}"] .task-checkbox`);
            if (checkbox) {
                checkbox.addEventListener('change', () => {
                    this.toggleTask(taskId);
                });
            }

            const selectCheckbox = container.querySelector(`[data-task-id="${taskId}"] .select-task-checkbox`);
            if (selectCheckbox) {
                selectCheckbox.addEventListener('change', (e) => {
                    if (e.target.checked) {
                        this.selectedTasks.add(taskId);
                    } else {
                        this.selectedTasks.delete(taskId);
                    }
                    this.updateBulkActions();
                });
            }

            const editBtn = container.querySelector(`[data-task-id="${taskId}"] .edit-btn`);
            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    this.startEdit(taskId);
                });
            }

            const deleteBtn = container.querySelector(`[data-task-id="${taskId}"] .delete-btn`);
            if (deleteBtn) {
                deleteBtn.addEventListener('click', () => {
                    this.deleteTaskId = taskId;
                    const modal = M.Modal.getInstance(document.getElementById('delete-modal'));
                    if (modal) {
                        modal.open();
                    }
                });
            }

            const pinBtn = container.querySelector(`[data-task-id="${taskId}"] .pin-btn`);
            if (pinBtn) {
                pinBtn.addEventListener('click', () => {
                    this.togglePin(taskId);
                });
            }

            const duplicateBtn = container.querySelector(`[data-task-id="${taskId}"] .duplicate-btn`);
            if (duplicateBtn) {
                duplicateBtn.addEventListener('click', () => {
                    this.duplicateTask(taskId);
                });
            }

            const archiveBtn = container.querySelector(`[data-task-id="${taskId}"] .archive-btn`);
            if (archiveBtn) {
                archiveBtn.addEventListener('click', () => {
                    this.archiveTask(taskId);
                });
            }
        });
    },

    renderTask(task) {
        const isOverdue = task.deadline && new Date(task.deadline) < new Date() && !task.completed;
        const completedClass = task.completed ? 'task-completed' : '';
        const overdueClass = isOverdue ? 'task-overdue' : '';
        const priorityClass = `priority-${task.priority}`;
        const pinnedClass = task.pinned ? 'task-pinned' : '';
        
        const priorityLabels = {
            low: 'Niski',
            medium: 'Średni',
            high: 'Wysoki'
        };

        const deadlineHtml = task.deadline ? this.renderDeadline(task.deadline, isOverdue) : '';
        const tagsHtml = task.tags && task.tags.length > 0 ? 
            task.tags.map(tag => `<span class="tag-badge">${this.escapeHtml(tag)}</span>`).join('') : '';
        const estimatedTimeHtml = task.estimatedTime ? 
            `<div class="task-info-item"><i class="material-icons">schedule</i><span>Szacowany czas: ${this.escapeHtml(task.estimatedTime)}</span></div>` : '';
        const notesHtml = task.notes ? 
            `<div class="task-notes"><i class="material-icons">note</i><span>${this.escapeHtml(task.notes)}</span></div>` : '';

        return `
            <div class="card task-card ${completedClass} ${overdueClass} ${pinnedClass}" data-task-id="${task.id}">
                <div class="card-content">
                    <div class="task-header">
                        <div class="task-checkbox-container">
                            <label>
                                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                                <span class="task-title">${this.escapeHtml(task.title)}</span>
                            </label>
                        </div>
                        ${task.pinned ? '<i class="material-icons pin-icon">push_pin</i>' : ''}
                    </div>
                    ${task.description ? `<p class="task-description">${this.escapeHtml(task.description)}</p>` : ''}
                    ${notesHtml}
                    ${tagsHtml ? `<div class="task-tags">${tagsHtml}</div>` : ''}
                    <div class="task-info">
                        ${task.executor ? `
                            <div class="task-info-item">
                                <i class="material-icons">person</i>
                                <span>${this.escapeHtml(task.executor)}</span>
                            </div>
                        ` : ''}
                        <div class="task-info-item">
                            <i class="material-icons">flag</i>
                            <span class="priority-badge ${priorityClass}">${priorityLabels[task.priority] || task.priority}</span>
                        </div>
                        ${deadlineHtml}
                        ${task.category ? `
                            <div class="task-info-item">
                                <i class="material-icons">label</i>
                                <span class="category-badge">${this.escapeHtml(task.category)}</span>
                            </div>
                        ` : ''}
                        ${estimatedTimeHtml}
                        <div class="task-info-item">
                            <i class="material-icons">access_time</i>
                            <span>Utworzono: ${this.formatDate(task.createdAt)}</span>
                        </div>
                        ${task.completed && task.completedAt ? `
                            <div class="task-info-item">
                                <i class="material-icons">check_circle</i>
                                <span>Zakończono: ${this.formatDate(task.completedAt)}</span>
                            </div>
                        ` : ''}
                    </div>
                    <div class="task-actions">
                        <label class="select-task-label">
                            <input type="checkbox" class="select-task-checkbox">
                            <span>Zaznacz</span>
                        </label>
                        <button class="btn waves-effect waves-light blue darken-2 edit-btn">
                            <i class="material-icons left">edit</i>Edytuj
                        </button>
                        <button class="btn waves-effect waves-light orange darken-2 pin-btn">
                            <i class="material-icons left">${task.pinned ? 'push_pin' : 'push_pin'}</i>${task.pinned ? 'Odepnij' : 'Przypnij'}
                        </button>
                        <button class="btn waves-effect waves-light teal darken-2 duplicate-btn">
                            <i class="material-icons left">content_copy</i>Duplikuj
                        </button>
                        <button class="btn waves-effect waves-light grey darken-2 archive-btn">
                            <i class="material-icons left">archive</i>Archiwizuj
                        </button>
                        <button class="btn waves-effect waves-light red darken-2 delete-btn">
                            <i class="material-icons left">delete</i>Usuń
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    renderDeadline(deadline, isOverdue) {
        const deadlineDate = new Date(deadline);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const deadlineDateOnly = new Date(deadlineDate);
        deadlineDateOnly.setHours(0, 0, 0, 0);
        
        const diffTime = deadlineDateOnly - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        let deadlineClass = 'deadline-normal';
        let deadlineText = this.formatDate(deadline);
        
        if (isOverdue) {
            deadlineClass = 'deadline-urgent';
            deadlineText = `Przeterminowane (${this.formatDate(deadline)})`;
        } else if (diffDays === 0) {
            deadlineClass = 'deadline-urgent';
            deadlineText = `Dziś (${this.formatDate(deadline)})`;
        } else if (diffDays === 1) {
            deadlineClass = 'deadline-warning';
            deadlineText = `Jutro (${this.formatDate(deadline)})`;
        } else if (diffDays > 0 && diffDays <= 3) {
            deadlineClass = 'deadline-warning';
            deadlineText = `Za ${diffDays} dni (${this.formatDate(deadline)})`;
        }

        return `
            <div class="task-info-item">
                <i class="material-icons">event</i>
                <span class="deadline-text ${deadlineClass}">${deadlineText}</span>
            </div>
        `;
    },

    formatDate(dateString) {
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('pl-PL', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch (error) {
            return dateString;
        }
    },

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    updateCounter() {
        const activeCount = this.tasks.filter(t => !t.completed && !t.archived).length;
        const completedCount = this.tasks.filter(t => t.completed && !t.archived).length;
        const totalCount = this.tasks.filter(t => !t.archived).length;
        
        const activeCountElement = document.getElementById('active-count');
        const completedCountElement = document.getElementById('completed-count');
        const totalCountElement = document.getElementById('total-count');
        
        if (activeCountElement) {
            activeCountElement.textContent = activeCount;
        }
        if (completedCountElement) {
            completedCountElement.textContent = completedCount;
        }
        if (totalCountElement) {
            totalCountElement.textContent = totalCount;
        }
    },

    updateStatistics() {
        const stats = {
            total: this.tasks.filter(t => !t.archived).length,
            active: this.tasks.filter(t => !t.completed && !t.archived).length,
            completed: this.tasks.filter(t => t.completed && !t.archived).length,
            archived: this.tasks.filter(t => t.archived).length,
            high: this.tasks.filter(t => t.priority === 'high' && !t.archived).length,
            medium: this.tasks.filter(t => t.priority === 'medium' && !t.archived).length,
            low: this.tasks.filter(t => t.priority === 'low' && !t.archived).length,
            overdue: this.tasks.filter(t => t.deadline && new Date(t.deadline) < new Date() && !t.completed && !t.archived).length,
            pinned: this.tasks.filter(t => t.pinned && !t.archived).length
        };

        const statsContainer = document.getElementById('statistics-content');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <div class="stat-item">
                    <span class="stat-label">Wszystkie:</span>
                    <span class="stat-value">${stats.total}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Aktywne:</span>
                    <span class="stat-value">${stats.active}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Zakończone:</span>
                    <span class="stat-value">${stats.completed}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Zarchiwizowane:</span>
                    <span class="stat-value">${stats.archived}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Wysoki priorytet:</span>
                    <span class="stat-value priority-high">${stats.high}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Średni priorytet:</span>
                    <span class="stat-value priority-medium">${stats.medium}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Niski priorytet:</span>
                    <span class="stat-value priority-low">${stats.low}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Przeterminowane:</span>
                    <span class="stat-value deadline-urgent">${stats.overdue}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Przypięte:</span>
                    <span class="stat-value">${stats.pinned}</span>
                </div>
            `;
        }

        this.updateCategoryFilter();
        this.updatePriorityFilter();
    },

    updateCategoryFilter() {
        const categories = [...new Set(this.tasks.filter(t => t.category && !t.archived).map(t => t.category))];
        const categoryFilter = document.getElementById('category-filter');
        if (categoryFilter) {
            const currentValue = categoryFilter.value;
            categoryFilter.innerHTML = '<option value="all">Wszystkie kategorie</option>' +
                categories.map(cat => `<option value="${this.escapeHtml(cat)}">${this.escapeHtml(cat)}</option>`).join('');
            categoryFilter.value = currentValue || 'all';
            M.FormSelect.init(categoryFilter);
        }
    },

    updatePriorityFilter() {
        const priorityFilter = document.getElementById('priority-filter');
        if (priorityFilter) {
            const currentValue = priorityFilter.value;
            M.FormSelect.init(priorityFilter);
            if (currentValue) {
                priorityFilter.value = currentValue;
            }
        }
    },

    showToast(message, type = 'info') {
        if (typeof M === 'undefined' || !M.toast) {
            console.log(`Toast (${type}): ${message}`);
            return;
        }

        M.toast({
            html: message,
            classes: 'rounded',
            displayLength: 3000,
            inDuration: 300,
            outDuration: 300
        });
    },

    confirmDelete() {
        if (this.deleteTaskId) {
            this.deleteTask(this.deleteTaskId);
            this.deleteTaskId = null;
            const modal = M.Modal.getInstance(document.getElementById('delete-modal'));
            if (modal) {
                modal.close();
            }
        }
    },

    clearCompleted() {
        const completedCount = this.tasks.filter(t => t.completed && !t.archived).length;
        if (completedCount === 0) {
            this.showToast('Brak zakończonych zadań do usunięcia', 'info');
            return;
        }
        
        if (confirm(`Czy na pewno chcesz usunąć ${completedCount} zakończonych zadań?`)) {
            this.tasks = this.tasks.filter(t => !(t.completed && !t.archived));
            this.saveTasks();
            this.renderTasks();
            this.updateCounter();
            this.updateStatistics();
            this.showToast(`Usunięto ${completedCount} zakończonych zadań`, 'success');
        }
    },

    toggleSelectAll() {
        const filteredTasks = this.getFilteredTasks();
        const allSelected = filteredTasks.every(t => this.selectedTasks.has(t.id));
        
        if (allSelected) {
            filteredTasks.forEach(t => this.selectedTasks.delete(t.id));
        } else {
            filteredTasks.forEach(t => this.selectedTasks.add(t.id));
        }
        
        this.renderTasks();
        this.updateBulkActions();
    },

    updateBulkActions() {
        const bulkActions = document.getElementById('bulk-actions');
        if (bulkActions) {
            if (this.selectedTasks.size > 0) {
                bulkActions.style.display = 'block';
                document.getElementById('selected-count').textContent = this.selectedTasks.size;
            } else {
                bulkActions.style.display = 'none';
            }
        }
    },

    bulkComplete() {
        if (this.selectedTasks.size === 0) return;
        
        this.selectedTasks.forEach(taskId => {
            const task = this.tasks.find(t => t.id === taskId);
            if (task && !task.completed) {
                task.completed = true;
                task.completedAt = new Date().toISOString();
                task.modifiedAt = new Date().toISOString();
            }
        });
        
        this.selectedTasks.clear();
        this.saveTasks();
        this.renderTasks();
        this.updateCounter();
        this.updateStatistics();
        this.updateBulkActions();
        this.showToast('Zaznaczone zadania zostały zakończone', 'success');
    },

    bulkDelete() {
        if (this.selectedTasks.size === 0) return;
        
        if (confirm(`Czy na pewno chcesz usunąć ${this.selectedTasks.size} zadań?`)) {
            this.tasks = this.tasks.filter(t => !this.selectedTasks.has(t.id));
            this.selectedTasks.clear();
            this.saveTasks();
            this.renderTasks();
            this.updateCounter();
            this.updateStatistics();
            this.updateBulkActions();
            this.showToast('Zaznaczone zadania zostały usunięte', 'success');
        }
    },

    showExportMenu() {
        const exportBtn = document.getElementById('export-btn');
        if (exportBtn) {
            const instance = M.Dropdown.getInstance(exportBtn);
            if (instance) {
                instance.open();
            }
        }
    },

    exportToJSON() {
        try {
            const dataStr = JSON.stringify(this.tasks, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `todo-tasks-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            this.showToast('Zadania zostały wyeksportowane do JSON', 'success');
        } catch (error) {
            console.error('Błąd podczas eksportu:', error);
            this.showToast('Błąd podczas eksportu zadań', 'error');
        }
    },

    exportToCSV() {
        try {
            const headers = ['Tytuł', 'Opis', 'Wykonawca', 'Priorytet', 'Deadline', 'Kategoria', 'Tagi', 'Przypięte', 'Szacowany czas', 'Notatki', 'Zakończone', 'Data utworzenia', 'Data modyfikacji'];
            const rows = this.tasks.map(task => [
                task.title || '',
                task.description || '',
                task.executor || '',
                task.priority || '',
                task.deadline || '',
                task.category || '',
                (task.tags || []).join('; ') || '',
                task.pinned ? 'Tak' : 'Nie',
                task.estimatedTime || '',
                task.notes || '',
                task.completed ? 'Tak' : 'Nie',
                task.createdAt || '',
                task.modifiedAt || ''
            ]);

            const csvContent = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\n');
            const dataBlob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `todo-tasks-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            this.showToast('Zadania zostały wyeksportowane do CSV', 'success');
        } catch (error) {
            console.error('Błąd podczas eksportu:', error);
            this.showToast('Błąd podczas eksportu do CSV', 'error');
        }
    },

    exportToTXT() {
        try {
            const filteredTasks = this.getFilteredTasks();
            let txtContent = 'LISTA ZADAŃ\n';
            txtContent += '='.repeat(50) + '\n\n';
            
            filteredTasks.forEach((task, index) => {
                txtContent += `${index + 1}. ${task.title}\n`;
                if (task.description) txtContent += `   Opis: ${task.description}\n`;
                if (task.executor) txtContent += `   Wykonawca: ${task.executor}\n`;
                txtContent += `   Priorytet: ${task.priority}\n`;
                if (task.deadline) txtContent += `   Deadline: ${this.formatDate(task.deadline)}\n`;
                if (task.category) txtContent += `   Kategoria: ${task.category}\n`;
                if (task.tags && task.tags.length > 0) txtContent += `   Tagi: ${task.tags.join(', ')}\n`;
                if (task.estimatedTime) txtContent += `   Szacowany czas: ${task.estimatedTime}\n`;
                if (task.notes) txtContent += `   Notatki: ${task.notes}\n`;
                txtContent += `   Status: ${task.completed ? 'Zakończone' : 'Aktywne'}\n`;
                txtContent += `   Utworzono: ${this.formatDate(task.createdAt)}\n`;
                txtContent += '\n' + '-'.repeat(50) + '\n\n';
            });

            const dataBlob = new Blob([txtContent], { type: 'text/plain' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `todo-tasks-${new Date().toISOString().split('T')[0]}.txt`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            this.showToast('Zadania zostały wyeksportowane do TXT', 'success');
        } catch (error) {
            console.error('Błąd podczas eksportu:', error);
            this.showToast('Błąd podczas eksportu do TXT', 'error');
        }
    },

    importFromJSON(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedTasks = JSON.parse(e.target.result);
                if (Array.isArray(importedTasks)) {
                    const validTasks = importedTasks.filter(task => 
                        task.id && task.title && task.createdAt
                    );
                    
                    if (validTasks.length > 0) {
                        const existingIds = new Set(this.tasks.map(t => t.id));
                        const newTasks = validTasks.filter(t => !existingIds.has(t.id));
                        this.tasks = [...this.tasks, ...newTasks];
                        this.saveTasks();
                        this.renderTasks();
                        this.updateCounter();
                        this.updateStatistics();
                        this.showToast(`Zaimportowano ${newTasks.length} zadań`, 'success');
                    } else {
                        this.showToast('Plik JSON nie zawiera poprawnych zadań', 'error');
                    }
                } else {
                    this.showToast('Nieprawidłowy format pliku JSON', 'error');
                }
            } catch (error) {
                console.error('Błąd podczas importu:', error);
                this.showToast('Błąd podczas importu pliku JSON', 'error');
            }
        };
        reader.onerror = () => {
            this.showToast('Błąd podczas odczytu pliku', 'error');
        };
        reader.readAsText(file);
        
        const importFile = document.getElementById('import-file');
        if (importFile) {
            importFile.value = '';
        }
    },

    printTasks() {
        const filteredTasks = this.getFilteredTasks();
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>Lista zadań</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; }
                        h1 { color: #1976d2; }
                        .task { margin-bottom: 20px; padding: 10px; border: 1px solid #ddd; }
                        .task-title { font-weight: bold; font-size: 18px; }
                        .task-info { margin-top: 10px; color: #666; }
                        .priority-high { color: #f44336; }
                        .priority-medium { color: #ff9800; }
                        .priority-low { color: #4caf50; }
                    </style>
                </head>
                <body>
                    <h1>Lista zadań</h1>
                    ${filteredTasks.map((task, index) => `
                        <div class="task">
                            <div class="task-title">${index + 1}. ${this.escapeHtml(task.title)}</div>
                            ${task.description ? `<div>${this.escapeHtml(task.description)}</div>` : ''}
                            <div class="task-info">
                                ${task.executor ? `Wykonawca: ${this.escapeHtml(task.executor)}<br>` : ''}
                                Priorytet: <span class="priority-${task.priority}">${task.priority}</span><br>
                                ${task.deadline ? `Deadline: ${this.formatDate(task.deadline)}<br>` : ''}
                                ${task.category ? `Kategoria: ${this.escapeHtml(task.category)}<br>` : ''}
                                Status: ${task.completed ? 'Zakończone' : 'Aktywne'}
                            </div>
                        </div>
                    `).join('')}
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.print();
    }
};

document.addEventListener('DOMContentLoaded', () => {
    TodoApp.init();
});
