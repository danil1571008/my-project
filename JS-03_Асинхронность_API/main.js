
const WEATHER_CODES = {
  0: 'Ясно',
  1: 'Преимущественно ясно', 2: 'Переменная облачность', 3: 'Пасмурно',
  45: 'Туман', 48: 'Изморозь',
  51: 'Слабая морось', 53: 'Морось', 55: 'Сильная морось',
  56: 'Ледяная морось', 57: 'Сильная ледяная морось',
  61: 'Слабый дождь', 63: 'Дождь', 65: 'Сильный дождь',
  66: 'Ледяной дождь', 67: 'Сильный ледяной дождь',
  71: 'Слабый снег', 73: 'Снег', 75: 'Сильный снег', 77: 'Снежные зёрна',
  80: 'Ливень', 81: 'Сильный ливень', 82: 'Очень сильный ливень',
  85: 'Снежный ливень', 86: 'Сильный снежный ливень',
  95: 'Гроза', 96: 'Гроза с градом', 99: 'Сильная гроза с градом'
};


const els = {
  form:        document.getElementById('searchForm'),
  input:       document.getElementById('cityInput'),
  searchBtn:   document.getElementById('searchBtn'),
  loading:     document.getElementById('loading'),
  errorBox:    document.getElementById('errorBox'),
  cityList:    document.getElementById('cityList'),
  weatherCard: document.getElementById('weatherCard'),
  cityName:    document.getElementById('cityName'),
  cityMeta:    document.getElementById('cityMeta'),
  currentTemp: document.getElementById('currentTemp'),
  currentDesc: document.getElementById('currentDesc'),
  wind:        document.getElementById('wind'),
  humidity:    document.getElementById('humidity'),
  coords:      document.getElementById('coords'),
  tz:          document.getElementById('tz'),
  forecast:    document.getElementById('forecast')
};


function showLoading() {
  els.loading.classList.remove('d-none');
  els.errorBox.classList.add('d-none');
  els.searchBtn.disabled = true;
}
function hideLoading() {
  els.loading.classList.add('d-none');
  els.searchBtn.disabled = false;
}
function showError(msg) {
  els.errorBox.textContent = msg;
  els.errorBox.classList.remove('d-none');
}
function clearError() {
  els.errorBox.classList.add('d-none');
  els.errorBox.textContent = '';
}


async function fetchJson(url, { timeoutMs = 10000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return await res.json();          
  } finally {
    clearTimeout(timer);
  }
}

async function searchCities(name) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', name);
  url.searchParams.set('count', '8');
  url.searchParams.set('language', 'ru');
  url.searchParams.set('format', 'json');

  const data = await fetchJson(url.toString());

  if (!data || !Array.isArray(data.results) || data.results.length === 0) {
    return [];
  }
  return data.results.map(c => ({
    id: c.id,
    name: c.name,
    country: c.country || '',
    admin1: c.admin1 || '',
    latitude: c.latitude,
    longitude: c.longitude,
    timezone: c.timezone || 'auto'
  }));
}


async function fetchWeather(lat, lon) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', lat);
  url.searchParams.set('longitude', lon);
  url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code');
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min');
  url.searchParams.set('forecast_days', '5');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('wind_speed_unit', 'ms');

  const data = await fetchJson(url.toString());

  if (!data.current || !data.daily) {
    throw new Error('Некорректный ответ API погоды');
  }
  return data;
}

function renderCityChips(cities, activeId) {
  els.cityList.innerHTML = '';
  cities.forEach(city => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'btn btn-sm ' + (city.id === activeId ? 'btn-primary' : 'btn-outline-secondary');
    const place = [city.name, city.admin1, city.country].filter(Boolean).join(', ');
    chip.textContent = place;
    chip.addEventListener('click', () => selectCity(city, cities));
    els.cityList.appendChild(chip);
  });
}

function renderWeather(city, data) {
  const place = [city.name, city.admin1, city.country].filter(Boolean).join(', ');
  els.cityName.textContent = place;
  els.cityMeta.textContent =
    `${data.timezone || city.timezone} • обновлено ${new Date().toLocaleTimeString('ru-RU')}`;

  els.currentTemp.textContent = `${Math.round(data.current.temperature_2m)}°C`;
  els.currentDesc.textContent = WEATHER_CODES[data.current.weather_code] ?? '—';

  els.wind.textContent     = `${data.current.wind_speed_10m} м/с`;
  els.humidity.textContent = `${data.current.relative_humidity_2m} %`;
  els.coords.textContent   = `${city.latitude.toFixed(2)}, ${city.longitude.toFixed(2)}`;
  els.tz.textContent       = data.timezone || city.timezone || '—';

  els.forecast.innerHTML = '';
  const days = data.daily.time || [];
  days.forEach((iso, i) => {
    const date = new Date(iso);
    const dateStr = date.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });
    const code = data.daily.weather_code[i];
    const desc = WEATHER_CODES[code] ?? '—';
    const tMax = Math.round(data.daily.temperature_2m_max[i]);
    const tMin = Math.round(data.daily.temperature_2m_min[i]);

    const col = document.createElement('div');
    col.className = 'col';
    col.innerHTML = `
      <div class="border rounded p-2 text-center h-100">
        <div class="small fw-semibold">${dateStr}</div>
        <div class="small text-muted mb-1">${desc}</div>
        <div><span class="fw-bold text-primary">${tMax}°</span>
             <span class="text-secondary small">/ ${tMin}°</span></div>
      </div>`;
    els.forecast.appendChild(col);
  });

  els.weatherCard.classList.remove('d-none');
}

let currentCities = [];
let currentRequestToken = 0;   

async function selectCity(city, cities) {
  const token = ++currentRequestToken;

  renderCityChips(cities || currentCities, city.id);
  showLoading();
  clearError();
  try {
    const data = await fetchWeather(city.latitude, city.longitude);
    if (token !== currentRequestToken) return;   
    renderWeather(city, data);
  } catch (err) {
    if (token !== currentRequestToken) return;
    console.error(err);
    showError(
      err.name === 'AbortError'
        ? 'Превышено время ожидания ответа сервера.'
        : `Не удалось получить погоду: ${err.message}`
    );
  } finally {
    if (token === currentRequestToken) hideLoading();
  }
}

async function handleSearch(e) {
  e.preventDefault();
  const query = els.input.value.trim();
  if (!query) return;

  const token = ++currentRequestToken;
  currentCities = [];
  els.cityList.innerHTML = '';
  els.weatherCard.classList.add('d-none');
  clearError();
  showLoading();

  try {
    const cities = await searchCities(query);
    if (token !== currentRequestToken) return;

    if (cities.length === 0) {
      showError(`Город «${query}» не найден. Проверьте написание.`);
      return;
    }
    currentCities = cities;
    renderCityChips(cities, cities[0].id);
    hideLoading();                
    await selectCity(cities[0], cities);
  } catch (err) {
    if (token !== currentRequestToken) return;
    console.error(err);
    showError(`Ошибка поиска города: ${err.message}`);
  } finally {
    if (token === currentRequestToken) hideLoading();
  }
}

els.form.addEventListener('submit', handleSearch);