let tasks = []
let currentFilter = 'all'

const taskInput = document.getElementById('task-input')
const addTaskBtn = document.getElementById('add-task')
const taskList = document.getElementById('task-list')
const emptyState = document.getElementById('empty-state')
const filterBtns = document.querySelectorAll('.filter-btn')
const clearCompletedBtn = document.getElementById('clear-completed')
const themeToggle = document.getElementById('theme-toggle')
const appMessage = document.getElementById('app-message')
const quoteText = document.getElementById('quote-text')
const quoteAuthor = document.getElementById('quote-author')

function showMessage(message) {
    appMessage.textContent = message
    window.setTimeout(() => {
        if (appMessage.textContent === message) appMessage.textContent = ''
    }, 2600)
}

function loadTasks() {
    try {
        const saved = JSON.parse(localStorage.getItem('planner-tasks') || '[]')
        tasks = Array.isArray(saved) ? saved.filter(task => task && Number.isFinite(task.id) && typeof task.text === 'string' && typeof task.completed === 'boolean') : []
    } catch {
        tasks = []
    }
}

function saveTasks() {
    try {
        localStorage.setItem('planner-tasks', JSON.stringify(tasks))
    } catch {
        showMessage('Не удалось сохранить задачи в этом браузере.')
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('planner-theme')
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark')
        themeToggle.querySelector('.theme-icon').textContent = '☀️'
    }
}

function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
    if (isDark) {
        document.documentElement.removeAttribute('data-theme')
        localStorage.setItem('planner-theme', 'light')
        themeToggle.querySelector('.theme-icon').textContent = '🌙'
    } else {
        document.documentElement.setAttribute('data-theme', 'dark')
        localStorage.setItem('planner-theme', 'dark')
        themeToggle.querySelector('.theme-icon').textContent = '☀️'
    }
}

function addTask() {
    const text = taskInput.value.trim()
    if (!text) {
        showMessage('Сначала напишите задачу.')
        taskInput.focus()
        return
    }
    tasks.unshift({ id: Date.now(), text, completed: false })
    taskInput.value = ''
    saveTasks()
    renderTasks()
    taskInput.focus()
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id)
    saveTasks()
    renderTasks()
}

function toggleTask(id) {
    const task = tasks.find(item => item.id === id)
    if (!task) return
    task.completed = !task.completed
    saveTasks()
    renderTasks()
}

function clearCompleted() {
    const completedCount = tasks.filter(task => task.completed).length
    if (!completedCount) {
        showMessage('Выполненных задач пока нет.')
        return
    }
    tasks = tasks.filter(task => !task.completed)
    saveTasks()
    renderTasks()
}

function filterTasks() {
    if (currentFilter === 'active') return tasks.filter(task => !task.completed)
    if (currentFilter === 'completed') return tasks.filter(task => task.completed)
    return tasks
}

function updateStats() {
    const completed = tasks.filter(task => task.completed).length
    document.getElementById('total-tasks').textContent = tasks.length
    document.getElementById('completed-tasks').textContent = completed
    document.getElementById('remaining-tasks').textContent = tasks.length - completed
}

function renderTasks() {
    const filteredTasks = filterTasks()
    taskList.replaceChildren()
    emptyState.classList.toggle('show', filteredTasks.length === 0)
    const message = tasks.length === 0 ? 'Здесь пока пусто. Добавьте свою первую задачу!' : 'В этом списке пока ничего нет.'
    emptyState.querySelector('.empty-text').textContent = message

    filteredTasks.forEach(task => {
        const item = document.createElement('li')
        item.className = `task-item${task.completed ? ' completed' : ''}`

        const checkbox = document.createElement('button')
        checkbox.type = 'button'
        checkbox.className = 'task-checkbox'
        checkbox.dataset.id = task.id
        checkbox.setAttribute('aria-label', task.completed ? `Вернуть задачу «${task.text}» в активные` : `Отметить задачу «${task.text}» выполненной`)
        checkbox.setAttribute('aria-pressed', String(task.completed))

        const text = document.createElement('span')
        text.className = 'task-text'
        text.textContent = task.text

        const remove = document.createElement('button')
        remove.type = 'button'
        remove.className = 'delete-button'
        remove.dataset.id = task.id
        remove.setAttribute('aria-label', `Удалить задачу «${task.text}»`)
        remove.textContent = '×'

        item.append(checkbox, text, remove)
        taskList.append(item)
    })
    updateStats()
}

async function loadQuote() {
    const button = document.getElementById('refresh-quote')
    button.disabled = true
    button.textContent = 'Загружаю…'
    try {
        const response = await fetch('https://dummyjson.com/quotes/random')
        if (!response.ok) throw new Error('API недоступно')
        const quote = await response.json()
        quoteText.textContent = `«${quote.quote}»`
        quoteAuthor.textContent = `— ${quote.author}`
    } catch {
        quoteText.textContent = 'Небольшой шаг каждый день ведёт к большой цели.'
        quoteAuthor.textContent = '— Мой Планер'
        showMessage('Цитату загрузить не удалось. Остальные функции работают.')
    } finally {
        button.disabled = false
        button.textContent = 'Новая мысль ↻'
    }
}

addTaskBtn.addEventListener('click', addTask)
taskInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') addTask()
})

taskList.addEventListener('click', event => {
    const checkbox = event.target.closest('.task-checkbox')
    const remove = event.target.closest('.delete-button')
    if (checkbox) toggleTask(Number(checkbox.dataset.id))
    if (remove) deleteTask(Number(remove.dataset.id))
})

filterBtns.forEach(button => {
    button.setAttribute('aria-pressed', String(button.classList.contains('active')))
    button.addEventListener('click', () => {
        filterBtns.forEach(item => {
            item.classList.remove('active')
            item.setAttribute('aria-pressed', 'false')
        })
        button.classList.add('active')
        button.setAttribute('aria-pressed', 'true')
        currentFilter = button.dataset.filter
        renderTasks()
    })
})

clearCompletedBtn.addEventListener('click', clearCompleted)
themeToggle.addEventListener('click', toggleTheme)
document.getElementById('refresh-quote').addEventListener('click', loadQuote)
document.getElementById('today-label').textContent = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

loadTasks()
loadTheme()
renderTasks()
loadQuote()

