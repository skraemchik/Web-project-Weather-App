const geoUrl = 'https://geocoding-api.open-meteo.com/v1/search'
const weatherUrl = 'https://api.open-meteo.com/v1/forecast'
const regions = [
  { name: 'Бишкек', latitude: 42.8746, longitude: 74.5698 },
  { name: 'Ош', latitude: 40.5283, longitude: 72.7985 },
  { name: 'Джалал-Абад', latitude: 40.9333, longitude: 73.0 },
  { name: 'Каракол', latitude: 42.4907, longitude: 78.3936 },
  { name: 'Нарын', latitude: 41.4287, longitude: 75.9911 },
  { name: 'Талас', latitude: 42.5228, longitude: 72.2427 },
  { name: 'Баткен', latitude: 40.0626, longitude: 70.8194 },
  { name: 'Чолпон-Ата', latitude: 42.6494, longitude: 77.0823 }
]

const codes = {
  0: ['Ясно', '☀️'], 1: ['Преимущественно ясно', '🌤️'], 2: ['Переменная облачность', '⛅'], 3: ['Облачно', '☁️'],
  45: ['Туман', '🌫️'], 48: ['Изморозь', '🌫️'], 51: ['Морось', '🌦️'], 53: ['Морось', '🌦️'], 55: ['Сильная морось', '🌧️'],
  56: ['Ледяная морось', '🌧️'], 57: ['Ледяная морось', '🌧️'], 61: ['Небольшой дождь', '🌦️'], 63: ['Дождь', '🌧️'], 65: ['Сильный дождь', '🌧️'],
  66: ['Ледяной дождь', '🌧️'], 67: ['Ледяной дождь', '🌧️'], 71: ['Небольшой снег', '🌨️'], 73: ['Снег', '❄️'], 75: ['Сильный снег', '❄️'],
  77: ['Снежная крупа', '🌨️'], 80: ['Ливень', '🌦️'], 81: ['Ливень', '🌧️'], 82: ['Сильный ливень', '⛈️'], 85: ['Снегопад', '🌨️'], 86: ['Сильный снегопад', '❄️'],
  95: ['Гроза', '⛈️'], 96: ['Гроза с градом', '⛈️'], 99: ['Сильная гроза с градом', '⛈️']
}

let fahrenheit = false
let searchSequence = 0
const $ = id => document.getElementById(id)

function displayTemp(celsius) {
  const value = fahrenheit ? celsius * 9 / 5 + 32 : celsius
  return `${Math.round(value)}°`
}

function dayName(date, index) {
  if (index === 0) return 'Сегодня'
  if (index === 1) return 'Завтра'
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(new Date(`${date}T12:00:00`))
}

function getAdvice(code, temperature) {
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ['🧥', 'Снег идёт — наденьте тёплую куртку.']
  if ([51, 53, 55, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return ['☂️', 'Возможен дождь — захватите зонт.']
  if (temperature >= 25 && [0, 1, 2].includes(code)) return ['🏖️', 'Солнечно и тепло — футболка, шорты и пляжное настроение!']
  if (temperature < 8) return ['🧣', 'Прохладно — пригодятся куртка и шарф.']
  if ([0, 1].includes(code)) return ['👕', 'Солнечно — выбирайте лёгкую одежду и гуляйте.']
  return ['🧥', 'Возьмите лёгкую куртку: облака могут задержаться.']
}

function setWeatherVisual(code) {
  const snowy = [71, 73, 75, 77, 85, 86].includes(code)
  document.body.classList.toggle('snowy', snowy)
  $('artWeather').textContent = snowy ? 'Снег за окном' : (codes[code]?.[0] || 'Погода сегодня')
}

async function loadForecast(latitude, longitude) {
  const params = new URLSearchParams({
    latitude, longitude, current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max', timezone: 'auto', forecast_days: '5'
  })
  const response = await fetch(`${weatherUrl}?${params}`)
  if (!response.ok) throw new Error('Не удалось получить прогноз')
  return response.json()
}

function renderCurrent(data) {
  const current = data.current
  const code = current.weather_code
  const [label] = codes[code] || ['Погода меняется', '☁️']
  const [icon, advice] = getAdvice(code, current.temperature_2m)
  $('currentTemp').textContent = displayTemp(current.temperature_2m).replace('°', '')
  $('unitMark').textContent = fahrenheit ? '°F' : '°C'
  $('conditionText').textContent = label
  $('humidity').textContent = `${current.relative_humidity_2m}%`
  $('wind').textContent = `${Math.round(current.wind_speed_10m)} км/ч`
  $('rain').textContent = `${current.precipitation} мм`
  $('outfitIcon').textContent = icon
  $('outfitText').textContent = advice
  $('tipIcon').textContent = icon
  $('tipText').textContent = advice
  $('updatedAt').textContent = `Обновлено ${new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`
  setWeatherVisual(code)
}

function renderDays(daily) {
  $('forecastList').innerHTML = daily.time.map((date, index) => {
    const code = daily.weather_code[index]
    const [label, icon] = codes[code] || ['Переменная погода', '☁️']
    return `<article class="day-card"><div class="day-top"><span class="day-name">${dayName(date, index)}</span><span class="day-date">${new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(new Date(`${date}T12:00:00`))}</span></div><span class="day-icon">${icon}</span><span class="day-desc">${label}</span><div class="day-temps"><span>${displayTemp(daily.temperature_2m_max[index])}</span><span>${displayTemp(daily.temperature_2m_min[index])}</span></div></article>`
  }).join('')
}

async function findCity(name) {
  const params = new URLSearchParams({ name, count: 1, language: 'ru', format: 'json' })
  const response = await fetch(`${geoUrl}?${params}`)
  if (!response.ok) throw new Error('Не удалось найти город')
  const data = await response.json()
  if (!data.results?.length) throw new Error('Город не найден. Попробуйте другое название.')
  return data.results[0]
}

async function showCity(name, coordinates) {
  const currentRequest = ++searchSequence
  $('forecastList').innerHTML = '<div class="loading">Получаем прогноз…</div>'
  $('locationName').textContent = `${name}, Кыргызстан`
  try {
    const data = await loadForecast(coordinates.latitude, coordinates.longitude)
    if (currentRequest !== searchSequence) return
    renderCurrent(data)
    renderDays(data.daily)
  } catch (error) {
    if (currentRequest === searchSequence) showToast(error.message || 'Проверьте подключение к интернету')
  }
}

function showToast(message) {
  const toast = $('toast')
  toast.textContent = message
  toast.classList.add('show')
  setTimeout(() => toast.classList.remove('show'), 2800)
}

async function loadRegions() {
  const grid = $('regionGrid')
  grid.innerHTML = regions.map((city, index) => `<button class="region-card" data-region="${index}"><span class="region-title">${city.name}<span>↗</span></span><span class="region-bottom"><span class="region-weather">Загружаем…</span><span class="region-data"><i>·</i><b>—</b></span></span></button>`).join('')
  const results = await Promise.allSettled(regions.map(city => loadForecast(city.latitude, city.longitude)))
  results.forEach((result, index) => {
    const card = grid.querySelector(`[data-region="${index}"]`)
    if (result.status !== 'fulfilled') {
      card.querySelector('.region-weather').textContent = 'Нет данных'
      return
    }
    const current = result.value.current
    const [label, icon] = codes[current.weather_code] || ['Облачно', '☁️']
    card.querySelector('.region-weather').textContent = label
    card.querySelector('.region-data i').textContent = icon
    card.querySelector('.region-data b').textContent = displayTemp(current.temperature_2m)
  })
}

$('searchForm').addEventListener('submit', async event => {
  event.preventDefault()
  const query = $('cityInput').value.trim()
  if (!query) return
  $('locationName').textContent = 'Ищем город…'
  try {
    const place = await findCity(query)
    $('locationName').textContent = `${place.name}${place.country ? `, ${place.country}` : ''}`
    await showCity(place.name, place)
  } catch (error) {
    $('locationName').textContent = 'Бишкек, Кыргызстан'
    showToast(error.message || 'Проверьте подключение к интернету')
  }
})

$('unitToggle').addEventListener('click', () => {
  fahrenheit = !fahrenheit
  $('unitToggle').innerHTML = fahrenheit ? '<span>°C</span><span class="selected">°F</span>' : '<span class="selected">°C</span><span>°F</span>'
  loadRegions()
  const city = regions.find(item => item.name === $('cityInput').value) || regions[0]
  showCity($('locationName').textContent.split(',')[0], city)
})

$('themeToggle').addEventListener('click', () => {
  document.body.classList.toggle('dark')
  const dark = document.body.classList.contains('dark')
  $('themeToggle').textContent = dark ? '☀' : '☾'
  localStorage.setItem('aua-theme', dark ? 'dark' : 'light')
})

$('menuToggle').addEventListener('click', () => document.querySelector('.nav').classList.toggle('open'))
$('regionGrid').addEventListener('click', event => {
  const card = event.target.closest('[data-region]')
  if (!card) return
  const city = regions[Number(card.dataset.region)]
  $('cityInput').value = city.name
  showCity(city.name, city)
  window.scrollTo({ top: 0, behavior: 'smooth' })
})

if (localStorage.getItem('aua-theme') === 'dark') {
  document.body.classList.add('dark')
  $('themeToggle').textContent = '☀'
}

showCity('Бишкек', regions[0])
loadRegions()

