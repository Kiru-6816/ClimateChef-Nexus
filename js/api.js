/**
 * ClimateChef Nexus - API Service Module
 * Handles all communication with OpenWeatherMap and TheMealDB
 */

const API_CONFIG = {
    /**
     * API KEYS
     * For production: Use environment variables or a backend proxy to secure keys.
     * The key below is for demonstration purposes.
     */
    WEATHER_KEY: '8401314915a133d59648600d81b89793',
    WEATHER_BASE: 'https://api.openweathermap.org/data/2.5',
    MEAL_BASE: 'https://www.themealdb.com/api/json/v1/1',
};

const API = {
    /**
     * Fetch current weather by city name
     */
    async getCurrentWeather(city, units = 'metric') {
        return this._fetchWithHandling(`${API_CONFIG.WEATHER_BASE}/weather?q=${encodeURIComponent(city)}&units=${units}&appid=${API_CONFIG.WEATHER_KEY}`);
    },

    /**
     * Fetch 5-day forecast by city name
     */
    async getForecast(city, units = 'metric') {
        return this._fetchWithHandling(`${API_CONFIG.WEATHER_BASE}/forecast?q=${encodeURIComponent(city)}&units=${units}&appid=${API_CONFIG.WEATHER_KEY}`);
    },

    /**
     * Fetch weather by coordinates (Geolocation)
     */
    async getWeatherByCoords(lat, lon, units = 'metric') {
        return this._fetchWithHandling(`${API_CONFIG.WEATHER_BASE}/weather?lat=${lat}&lon=${lon}&units=${units}&appid=${API_CONFIG.WEATHER_KEY}`);
    },

    /**
     * Fetch recipes by ingredient
     */
    async getRecipesByIngredient(ingredient) {
        const data = await this._fetchWithHandling(`${API_CONFIG.MEAL_BASE}/filter.php?i=${encodeURIComponent(ingredient)}`);
        return data.meals || [];
    },

    /**
     * Fetch recipes by category
     */
    async getRecipesByCategory(category) {
        const data = await this._fetchWithHandling(`${API_CONFIG.MEAL_BASE}/filter.php?c=${encodeURIComponent(category)}`);
        return data.meals || [];
    },

    /**
     * Fetch recipe details by ID
     */
    async getRecipeDetails(id) {
        const data = await this._fetchWithHandling(`${API_CONFIG.MEAL_BASE}/lookup.php?i=${id}`);
        return data.meals ? data.meals[0] : null;
    },

    /**
     * Fetch random recipes
     */
    async getRandomRecipes(count = 8) {
        try {
            const promises = Array.from({ length: count }, () =>
                fetch(`${API_CONFIG.MEAL_BASE}/random.php`).then(res => res.json())
            );
            const results = await Promise.all(promises);
            return results.map(r => r.meals ? r.meals[0] : null).filter(m => m !== null);
        } catch (error) {
            console.error('Random Meal API Error:', error);
            return [];
        }
    },

    /**
     * Fetch meal categories
     */
    async getCategories() {
        const data = await this._fetchWithHandling(`${API_CONFIG.MEAL_BASE}/categories.php`);
        return data.categories || [];
    },

    /**
     * Internal fetch handler with error handling
     */
    async _fetchWithHandling(url) {
        try {
            const response = await fetch(url);

            if (response.status === 429) {
                throw new Error('API rate limit reached. Please try again later.');
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `API Request failed with status ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Error:', error.message);
            throw error;
        }
    },

    /**
     * Utility to escape HTML and handle quotes in strings for attributes
     */
    escapeString(str) {
        if (!str) return '';
        return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
    }
};
