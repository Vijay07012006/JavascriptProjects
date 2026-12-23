'use strict';

let requestId = 0;

function weatherImage(code) {
    if ([0, 1].includes(code)) return ['clear.png', 'Clear sky'];
    if ([2, 3].includes(code)) return ['clouds.png', 'Cloudy'];
    if ([45, 48].includes(code)) return ['mist.png', 'Foggy'];
    if ([51, 53, 55, 56, 57].includes(code)) return ['drizzle.png', 'Drizzle'];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ['snow.png', 'Snow'];
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return ['rain.png', 'Rain or thunderstorms'];
    throw new Error('invalid response');
}

async function fetchJson(endpoint, parameters) {
    const query = new URLSearchParams(parameters);
    const response = await fetch(endpoint + '?' + query, {
        signal: AbortSignal.timeout(10000),
        credentials: 'omit',
        referrerPolicy: 'no-referrer'
    });
    if (!response.ok) throw new Error('weather service unavailable');
    return response.json();
}

async function ch() {
    const id = ++requestId;
    const cityName = document.getElementById('city').value.trim();
    const status = document.getElementById('status');
    const fields = ['cn', 'temp', 'windspeed', 'humidity'];
    for (const field of fields) document.getElementById(field).textContent = '';
    const image = document.getElementById('img-data');
    image.hidden = true;
    if (!cityName || cityName.length > 100) {
        status.textContent = 'Enter a city name (1–100 characters).';
        return;
    }

    status.textContent = 'Loading current weather…';
    try {
        const matches = await fetchJson('https://geocoding-api.open-meteo.com/v1/search', {
            name: cityName, count: '1', language: 'en', format: 'json'
        });
        if (id !== requestId) return;
        if (!matches || typeof matches !== 'object') throw new Error('invalid response');
        if (matches.results === undefined || (Array.isArray(matches.results) && !matches.results.length)) {
            status.textContent = 'City not found. Try a different spelling.';
            return;
        }
        const place = Array.isArray(matches.results) && matches.results[0];
        if (!place || typeof place.name !== 'string' || !place.name.trim() ||
            !Number.isFinite(place.latitude) || Math.abs(place.latitude) > 90 ||
            !Number.isFinite(place.longitude) || Math.abs(place.longitude) > 180) {
            throw new Error('invalid response');
        }
        const forecast = await fetchJson('https://api.open-meteo.com/v1/forecast', {
            latitude: String(place.latitude), longitude: String(place.longitude),
            current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
            temperature_unit: 'celsius', wind_speed_unit: 'kmh'
        });
        if (id !== requestId) return;
        const current = forecast && forecast.current;
        if (!current || !Number.isFinite(current.temperature_2m) ||
            !Number.isFinite(current.relative_humidity_2m) || current.relative_humidity_2m < 0 ||
            current.relative_humidity_2m > 100 || !Number.isFinite(current.wind_speed_10m) ||
            current.wind_speed_10m < 0 || !Number.isInteger(current.weather_code)) {
            throw new Error('invalid response');
        }
        const [filename, description] = weatherImage(current.weather_code);
        const displayName = [place.name, place.admin1, place.country]
            .filter(value => typeof value === 'string' && value.trim()).join(', ');
        document.getElementById('cn').textContent = displayName;
        document.getElementById('temp').textContent = current.temperature_2m + ' °C';
        document.getElementById('windspeed').textContent = 'Wind: ' + current.wind_speed_10m + ' km/h';
        document.getElementById('humidity').textContent = 'Humidity: ' + current.relative_humidity_2m + ' %';
        image.src = './images/' + filename;
        image.alt = description;
        image.hidden = false;
        status.textContent = description;
    } catch {
        if (id === requestId) {
            status.textContent = 'Weather is unavailable right now. Please try again later.';
        }
    }
}

document.getElementById('weather-form').addEventListener('submit', event => {
    event.preventDefault();
    void ch();
});
