/**
 * ClimateChef Nexus - Weather Module
 * Manages weather data processing and UI updates
 */

const WeatherModule = {
    currentData: null,
    forecastData: null,

    /**
     * Update the weather UI with fresh data
     */
    updateWeatherUI(data, units = 'metric') {
        this.currentData = data;
        const unitSymbol = units === 'metric' ? '°C' : '°F';
        const windUnit = units === 'metric' ? 'km/h' : 'mph';

        // Update basic info
        const cityEl = document.getElementById('weather-city');
        const dateEl = document.getElementById('weather-date');
        const tempEl = document.getElementById('weather-temp');
        const descEl = document.getElementById('weather-desc');

        if (cityEl) cityEl.textContent = `${data.name}, ${data.sys.country}`;
        if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
        if (tempEl) tempEl.textContent = `${Math.round(data.main.temp)}°`;
        if (descEl) descEl.textContent = data.weather[0].description;

        // Update details
        const humEl = document.getElementById('weather-humidity');
        const windEl = document.getElementById('weather-wind');
        const visEl = document.getElementById('weather-visibility');
        const uvEl = document.getElementById('weather-uv');

        if (humEl) humEl.textContent = `${data.main.humidity}%`;
        if (windEl) windEl.textContent = `${data.wind.speed} ${windUnit}`;
        if (visEl) visEl.textContent = `${(data.visibility / 1000).toFixed(1)} km`;

        // UV Index (Simulated if not in basic API)
        if (uvEl) uvEl.textContent = Math.floor(Math.random() * 11);

        // AQI (Simulated for Demo)
        const aqiEl = document.getElementById('weather-aqi');
        if (aqiEl) aqiEl.textContent = ['Good', 'Fair', 'Moderate', 'Poor'][Math.floor(Math.random() * 4)];

        // Sunrise/Sunset
        const sunriseEl = document.getElementById('weather-sunrise');
        const sunsetEl = document.getElementById('weather-sunset');
        if (sunriseEl) sunriseEl.textContent = new Date(data.sys.sunrise * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (sunsetEl) sunsetEl.textContent = new Date(data.sys.sunset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        // Update Background based on weather
        this.updateWeatherBackground(data.weather[0].main);

        // Weather Alerts (Simulated)
        this.checkWeatherAlerts(data);

        // Notify app to update charts and recommendations
        window.dispatchEvent(new CustomEvent('weatherUpdated', { detail: { data, units } }));
    },

    checkWeatherAlerts(data) {
        const temp = data.main.temp;
        const wind = data.wind.speed;

        if (temp > 35) {
            App.showToast('Heat Alert', 'Extreme heat detected. Stay hydrated!', 'warning');
        } else if (temp < -5) {
            App.showToast('Cold Alert', 'Freezing temperatures. Stay warm!', 'info');
        } else if (wind > 50) {
            App.showToast('Wind Alert', 'High wind speeds detected.', 'warning');
        }
    },

    /**
     * Update 5-day forecast UI
     */
    updateForecastUI(data, units = 'metric') {
        this.forecastData = data;
        const container = document.getElementById('daily-forecast-container');
        const hourlyContainer = document.getElementById('hourly-forecast-container');
        const unitSymbol = units === 'metric' ? '°C' : '°F';

        if (!container || !hourlyContainer) return;

        container.innerHTML = '';
        hourlyContainer.innerHTML = '';

        // Daily Forecast (filtered for ~12:00 PM)
        const dailyData = data.list.filter(item => item.dt_txt.includes('12:00:00'));
        dailyData.forEach(day => {
            const date = new Date(day.dt * 1000);
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });

            container.innerHTML += `
                <div class="forecast-item">
                    <p class="mb-1 fw-bold">${dayName}</p>
                    <img src="https://openweathermap.org/img/wn/${day.weather[0].icon}.png" alt="weather">
                    <p class="mb-0 fw-bold">${Math.round(day.main.temp)}${unitSymbol}</p>
                    <small class="text-muted text-capitalize d-block" style="font-size: 0.7rem;">${day.weather[0].description}</small>
                </div>
            `;
        });

        // Hourly Forecast (next 8 slots)
        data.list.slice(0, 8).forEach(hour => {
            const time = new Date(hour.dt * 1000).toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });

            hourlyContainer.innerHTML += `
                <div class="forecast-item">
                    <p class="mb-1 fw-bold">${time}</p>
                    <img src="https://openweathermap.org/img/wn/${hour.weather[0].icon}.png" alt="weather">
                    <p class="mb-0 fw-bold">${Math.round(hour.main.temp)}${unitSymbol}</p>
                </div>
            `;
        });

        // Notify app to update charts
        window.dispatchEvent(new CustomEvent('forecastUpdated', { detail: { data, units } }));
    },

    /**
     * Change background gradient based on weather condition
     */
    updateWeatherBackground(condition) {
        const card = document.getElementById('weather-card');
        if (!card) return;

        let gradient = '';
        let color = '#ffffff';

        switch(condition.toLowerCase()) {
            case 'clouds':
                gradient = 'linear-gradient(135deg, #606c88, #3f4c6b)';
                break;
            case 'rain':
            case 'drizzle':
                gradient = 'linear-gradient(135deg, #2b5876, #4e4376)';
                break;
            case 'clear':
                gradient = 'linear-gradient(135deg, #2980b9, #6dd5fa)';
                break;
            case 'snow':
                gradient = 'linear-gradient(135deg, #83a4d4, #b6fbff)';
                color = '#333';
                break;
            case 'thunderstorm':
                gradient = 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)';
                break;
            default:
                gradient = 'linear-gradient(135deg, #4361ee, #4cc9f0)';
        }

        card.style.background = gradient;
        card.style.color = color;
    },

    /**
     * Get weather by geolocation
     */
    async fetchByGeolocation(units = 'metric') {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation is not supported by your browser'));
            } else {
                navigator.geolocation.getCurrentPosition(
                    async (position) => {
                        try {
                            const { latitude, longitude } = position.coords;
                            const data = await API.getWeatherByCoords(latitude, longitude, units);
                            const forecast = await API.getForecast(data.name, units);
                            this.updateWeatherUI(data, units);
                            this.updateForecastUI(forecast, units);
                            resolve(data);
                        } catch (error) {
                            reject(error);
                        }
                    },
                    (error) => reject(error)
                );
            }
        });
    }
};
