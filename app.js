/**
 * SkyCast - Premium Weather App
 * Core logic for fetching and displaying weather data using Open-Meteo API.
 */

const elements = {
    cityInput: document.getElementById('city-input'),
    searchBtn: document.getElementById('search-btn'),
    geoBtn: document.getElementById('geo-btn'),
    cityName: document.getElementById('city-name'),
    date: document.getElementById('current-date'),
    temp: document.getElementById('temperature'),
    conditionText: document.getElementById('condition-text'),
    iconWrapper: document.getElementById('condition-icon-wrapper'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('wind-speed'),
    feelsLike: document.getElementById('feels-like'),
    uvIndex: document.getElementById('uv-index'),
    weatherContent: document.getElementById('weather-content'),
    errorMessage: document.getElementById('error-message'),
    spinner: document.getElementById('spinner')
};

// --- API Configurations ---
const GEO_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

/**
 * Maps WMO Weather interpretation codes to UI icons and labels.
 * https://open-meteo.com/en/docs
 */
const weatherCodeMap = {
    0: { label: 'Clear Sky', icon: 'sun', class: 'clear-sky' },
    1: { label: 'Mainly Clear', icon: 'cloud-sun', class: 'clear-sky' },
    2: { label: 'Partly Cloudy', icon: 'cloud-sun', class: 'cloudy' },
    3: { label: 'Overcast', icon: 'cloud', class: 'cloudy' },
    45: { label: 'Fog', icon: 'cloud-fog', class: 'cloudy' },
    48: { label: 'Depositing Rime Fog', icon: 'cloud-fog', class: 'cloudy' },
    51: { label: 'Light Drizzle', icon: 'cloud-drizzle', class: 'rainy' },
    61: { label: 'Slight Rain', icon: 'cloud-rain', class: 'rainy' },
    71: { label: 'Slight Snowfall', icon: 'snowflake', class: 'snowy' },
    95: { label: 'Thunderstorm', icon: 'cloud-lightning', class: 'rainy' }
    // Add more codes as needed or fallback to 'cloud'
};

function getWeatherMeta(code) {
    return weatherCodeMap[code] || { label: 'Cloudy', icon: 'cloud', class: 'cloudy' };
}

// --- Logic ---

async function fetchWeather(lat, lon, locationName) {
    showLoading();
    try {
        const url = `${WEATHER_API_URL}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index&timezone=auto`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.current) {
            updateUI(data.current, locationName);
        } else {
            throw new Error('No weather data found');
        }
    } catch (err) {
        showError('Could not fetch weather data.');
        console.error(err);
    } finally {
        hideLoading();
    }
}

async function searchCity(query) {
    if (!query) return;
    
    showLoading();
    try {
        const url = `${GEO_API_URL}?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.results && data.results.length > 0) {
            const city = data.results[0];
            const name = `${city.name}${city.country ? ', ' + city.country : ''}`;
            fetchWeather(city.latitude, city.longitude, name);
        } else {
            showError('City not found. Try another search.');
        }
    } catch (err) {
        showError('Search failed. Check your connection.');
        console.error(err);
    } finally {
        // hideLoading called in fetchWeather
    }
}

function updateUI(current, locationName) {
    elements.weatherContent.classList.remove('hidden');
    elements.errorMessage.classList.add('hidden');

    const meta = getWeatherMeta(current.weather_code);

    elements.cityName.textContent = locationName;
    elements.date.textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    elements.temp.textContent = Math.round(current.temperature_2m);
    elements.conditionText.textContent = meta.label;
    elements.humidity.textContent = `${current.relative_humidity_2m}%`;
    elements.windSpeed.textContent = `${current.wind_speed_10m} km/h`;
    elements.feelsLike.textContent = `${Math.round(current.apparent_temperature)}°C`;
    elements.uvIndex.textContent = current.uv_index.toFixed(1);

    // Update Icon
    elements.iconWrapper.innerHTML = `<i data-lucide="${meta.icon}" class="weather-icon-large"></i>`;
    lucide.createIcons();

    // Update Background
    document.body.className = `default-bg ${meta.class}`;
}

// --- Utils ---

function showLoading() {
    elements.spinner.classList.remove('hidden');
    elements.weatherContent.classList.add('hidden');
    elements.errorMessage.classList.add('hidden');
}

function hideLoading() {
    elements.spinner.classList.add('hidden');
}

function showError(msg) {
    elements.spinner.classList.add('hidden');
    elements.weatherContent.classList.add('hidden');
    elements.errorMessage.classList.remove('hidden');
    elements.errorMessage.querySelector('p').textContent = msg;
}

// --- Event Listeners ---

elements.searchBtn.addEventListener('click', () => {
    searchCity(elements.cityInput.value.trim());
});

elements.cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchCity(elements.cityInput.value.trim());
    }
});

elements.geoBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                fetchWeather(pos.coords.latitude, pos.coords.longitude, "Your Location");
            },
            (err) => {
                showError("Location access denied.");
            }
        );
    } else {
        showError("Geolocation not supported.");
    }
});

// Initial Load
window.addEventListener('load', () => {
    // Default to London if user doesn't use geo
    searchCity('London');
});
