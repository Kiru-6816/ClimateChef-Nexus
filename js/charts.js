/**
 * ClimateChef Nexus - Charts Module
 * Manages data visualization using Chart.js
 */

const ChartsModule = {
    tempChart: null,
    weatherPieChart: null,
    humidityCloudChart: null,
    windChart: null,

    /**
     * Initialize or update all charts
     */
    init(forecastData) {
        if (!forecastData) return;
        this.renderTempChart(forecastData);
        this.renderWeatherPieChart(forecastData);
        this.renderHumidityCloudChart(forecastData);
        this.renderWindChart(forecastData);
    },

    /**
     * Temperature Trend Line Chart
     */
    renderTempChart(data) {
        const ctx = document.getElementById('tempChart');
        if (!ctx) return;

        const labels = data.list.slice(0, 8).map(item => {
            return new Date(item.dt * 1000).toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
        });
        const temps = data.list.slice(0, 8).map(item => Math.round(item.main.temp));

        if (this.tempChart) this.tempChart.destroy();

        this.tempChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Temperature',
                    data: temps,
                    borderColor: '#4361ee',
                    backgroundColor: 'rgba(67, 97, 238, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#4361ee',
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { grid: { display: false } },
                    x: { grid: { display: false } }
                }
            }
        });
    },

    /**
     * Weather Condition Pie Chart
     */
    renderWeatherPieChart(data) {
        const ctx = document.getElementById('weatherPieChart');
        if (!ctx) return;

        const conditions = {};
        data.list.forEach(item => {
            const main = item.weather[0].main;
            conditions[main] = (conditions[main] || 0) + 1;
        });

        if (this.weatherPieChart) this.weatherPieChart.destroy();

        this.weatherPieChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(conditions),
                datasets: [{
                    data: Object.values(conditions),
                    backgroundColor: ['#4361ee', '#4cc9f0', '#4caf50', '#ff9800', '#f44336'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });
    },

    /**
     * Humidity vs Cloudiness Bar Chart
     */
    renderHumidityCloudChart(data) {
        const ctx = document.getElementById('humidityCloudChart');
        if (!ctx) return;

        const recent = data.list.slice(0, 6);
        const labels = recent.map(item => new Date(item.dt * 1000).toLocaleTimeString('en-US', { hour: 'numeric' }));
        const humidity = recent.map(item => item.main.humidity);
        const clouds = recent.map(item => item.clouds.all);

        if (this.humidityCloudChart) this.humidityCloudChart.destroy();

        this.humidityCloudChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    { label: 'Humidity %', data: humidity, backgroundColor: 'rgba(67, 97, 238, 0.6)' },
                    { label: 'Clouds %', data: clouds, backgroundColor: 'rgba(76, 201, 240, 0.6)' }
                ]
            },
            options: {
                responsive: true,
                scales: { y: { beginAtZero: true, max: 100 } }
            }
        });
    },

    /**
     * Wind Speed Trend Line Chart
     */
    renderWindChart(data) {
        const ctx = document.getElementById('windChart');
        if (!ctx) return;

        const labels = data.list.slice(0, 12).map(item => new Date(item.dt * 1000).toLocaleTimeString('en-US', { hour: 'numeric' }));
        const windSpeeds = data.list.slice(0, 12).map(item => item.wind.speed);

        if (this.windChart) this.windChart.destroy();

        this.windChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Wind Speed',
                    data: windSpeeds,
                    borderColor: '#4caf50',
                    borderWidth: 2,
                    tension: 0.1,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } }
            }
        });
    }
};
