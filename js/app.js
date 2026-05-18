/**
 * ClimateChef Nexus - Main Application Controller
 * Orchestrates all modules and handles global events
 */

const App = {
    units: 'metric',
    currentCity: 'London',
    isDarkMode: true,

    async init() {
        console.log('ClimateChef Nexus Initializing...');
        this.setupEventListeners();
        this.loadPreferences();

        try {
            await this.handleSearch(this.currentCity);
            await this.loadInitialRecipes();

            setTimeout(() => {
                const loader = document.getElementById('loading-screen');
                if (loader) loader.classList.add('fade-out');
            }, 1000);

        } catch (error) {
            this.showToast('Initialization Error', 'Could not load initial data.', 'danger');
            const loader = document.getElementById('loading-screen');
            if (loader) loader.classList.add('fade-out');
        }
    },

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const sectionId = link.getAttribute('data-section');
                this.switchSection(sectionId);

                document.querySelectorAll('.sidebar-nav .nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            });
        });

        // Search Form & Suggestions
        const searchInput = document.getElementById('global-search-input');
        const searchForm = document.getElementById('global-search-form');
        const suggestionsBox = document.getElementById('search-suggestions');

        if (searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const query = searchInput ? searchInput.value.trim() : '';
                if (query) {
                    this.handleSearch(query);
                    if (suggestionsBox) suggestionsBox.classList.add('d-none');
                }
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const val = e.target.value.trim();
                if (val.length > 1) {
                    this.showSearchSuggestions(val);
                } else {
                    if (suggestionsBox) suggestionsBox.classList.add('d-none');
                }
            });

            // Hide suggestions on blur (delayed to allow clicks)
            searchInput.addEventListener('blur', () => {
                setTimeout(() => {
                    if (suggestionsBox) suggestionsBox.classList.add('d-none');
                }, 200);
            });
        }

        // Unit Toggles
        const unitC = document.getElementById('unit-c');
        const unitF = document.getElementById('unit-f');
        if (unitC) unitC.addEventListener('click', () => this.switchUnits('metric'));
        if (unitF) unitF.addEventListener('click', () => this.switchUnits('imperial'));

        // Theme Toggle
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) themeBtn.addEventListener('click', () => this.toggleTheme());

        // Mobile Sidebar Toggle
        const sidebarToggle = document.getElementById('sidebar-toggle');
        const sidebar = document.getElementById('sidebar');
        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('active');
            });

            // Close sidebar when clicking a link on mobile
            document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
                link.addEventListener('click', () => {
                    if (window.innerWidth < 992) {
                        sidebar.classList.remove('active');
                    }
                });
            });
        }

        // Geolocation Button
        const geoBtn = document.getElementById('btn-geolocation');
        if (geoBtn) {
            geoBtn.addEventListener('click', () => {
                this.showToast('Geolocation', 'Fetching your local weather...', 'info');
                WeatherModule.fetchByGeolocation(this.units)
                    .then(data => {
                        this.currentCity = data.name;
                        this.showToast('Success', `Weather for ${data.name} loaded.`, 'success');
                    })
                    .catch(err => this.showToast('Location Error', 'Could not access your location.', 'warning'));
            });
        }

        // Voice Search Simulation
        const voiceBtn = document.getElementById('btn-voice-search');
        if (voiceBtn) {
            voiceBtn.addEventListener('click', () => {
                this.showToast('Voice Search', 'Listening... (Simulation)', 'info');
                setTimeout(() => {
                    this.showToast('Voice Search', 'Voice recognition is a simulation for this demo.', 'secondary');
                }, 2000);
            });
        }

        // Category Select
        const catSelect = document.getElementById('category-select');
        if (catSelect) {
            catSelect.addEventListener('change', (e) => {
                if (e.target.value) this.loadRecipesByCategory(e.target.value);
            });
        }

        window.addEventListener('weatherUpdated', (e) => {
            RecipesModule.updateWeatherRecommendations(e.detail.data);
        });

        window.addEventListener('forecastUpdated', (e) => {
            ChartsModule.init(e.detail.data);
        });
    },

    /**
     * Show search suggestions for cities and ingredients
     */
    async showSearchSuggestions(query) {
        const suggestionsBox = document.getElementById('search-suggestions');
        if (!suggestionsBox) return;

        // Simplified suggestions: Recent searches + a few static defaults or API-based if possible
        const recent = FavoritesModule.getFavorites(FavoritesModule.keys.RECENT);
        const filtered = recent.filter(q => q.toLowerCase().includes(query.toLowerCase()));

        // Add a few recipe-based suggestions
        const ingredients = ['Chicken', 'Beef', 'Pasta', 'Soup', 'Salad'];
        const ingredientMatches = ingredients.filter(i => i.toLowerCase().includes(query.toLowerCase()));

        const allSuggestions = [...new Set([...filtered, ...ingredientMatches])].slice(0, 5);

        if (allSuggestions.length > 0) {
            suggestionsBox.innerHTML = allSuggestions.map(s => `
                <div class="suggestion-item p-2 border-bottom" style="cursor: pointer;">
                    <i class="fas fa-search me-2 opacity-50"></i>${s}
                </div>
            `).join('');
            suggestionsBox.classList.remove('d-none');

            suggestionsBox.querySelectorAll('.suggestion-item').forEach((item, index) => {
                item.onclick = () => {
                    const selected = allSuggestions[index];
                    document.getElementById('global-search-input').value = selected;
                    this.handleSearch(selected);
                    suggestionsBox.classList.add('d-none');
                };
            });
        } else {
            suggestionsBox.classList.add('d-none');
        }
    },

    async handleSearch(query) {
        try {
            const searchInput = document.getElementById('global-search-input');
            if (searchInput) {
                searchInput.value = query;
                searchInput.blur();
            }

            const weatherData = await API.getCurrentWeather(query, this.units);
            const forecastData = await API.getForecast(query, this.units);

            this.currentCity = weatherData.name;
            WeatherModule.updateWeatherUI(weatherData, this.units);
            WeatherModule.updateForecastUI(forecastData, this.units);

            FavoritesModule.addRecentSearch(this.currentCity);

            const recipes = await API.getRecipesByIngredient(query);
            if (recipes && recipes.length > 0) {
                RecipesModule.renderRecipes(recipes);
                this.showToast('Nexus Search', `Found weather for ${weatherData.name} and ${recipes.length} recipes for "${query}".`, 'primary');
            } else {
                this.showToast('Nexus Search', `Weather for ${weatherData.name} updated.`, 'primary');
            }

        } catch (error) {
            try {
                const recipes = await API.getRecipesByIngredient(query);
                if (recipes && recipes.length > 0) {
                    RecipesModule.renderRecipes(recipes);
                    this.switchSection('recipes');
                    this.showToast('Recipe Search', `Found ${recipes.length} recipes for "${query}".`, 'primary');
                } else {
                    throw new Error('Nothing found.');
                }
            } catch (innerError) {
                this.showToast('Search Failed', 'Could not find city or ingredient.', 'danger');
            }
        }
    },

    async loadInitialRecipes() {
        const categories = await API.getCategories();
        const select = document.getElementById('category-select');
        if (select) {
            select.innerHTML = '<option value="">All Categories</option>' +
                categories.map(c => `<option value="${c.strCategory}">${c.strCategory}</option>`).join('');
        }

        const randomRecipes = await API.getRandomRecipes(8);
        RecipesModule.renderRecipes(randomRecipes);
    },

    async loadRecipesByCategory(cat) {
        this.showToast('Category', `Loading ${cat} recipes...`, 'info');
        const recipes = await API.getRecipesByCategory(cat);
        RecipesModule.renderRecipes(recipes);
        this.switchSection('dashboard');
    },

    switchSection(sectionId) {
        document.querySelectorAll('.content-section').forEach(s => {
            s.classList.add('d-none');
            s.classList.remove('active');
        });
        const target = document.getElementById(`${sectionId}-section`);
        if (target) {
            target.classList.remove('d-none');
            // Force a reflow to re-trigger animations
            void target.offsetWidth;
            target.classList.add('active');
        }

        if (sectionId === 'favorites') {
            FavoritesModule.renderFavoritesUI();
        } else if (sectionId === 'recipes') {
            this.loadRecipesSection();
        }
    },

    async loadRecipesSection() {
        const recipes = await API.getRandomRecipes(12);
        RecipesModule.renderRecipes(recipes, 'full-recipes-grid');
    },

    switchUnits(unit) {
        if (this.units === unit) return;
        this.units = unit;

        const unitC = document.getElementById('unit-c');
        const unitF = document.getElementById('unit-f');

        if (unitC) {
            unitC.classList.toggle('active', unit === 'metric');
            unitC.classList.toggle('btn-primary', unit === 'metric');
            unitC.classList.toggle('btn-outline-secondary', unit !== 'metric');
        }

        if (unitF) {
            unitF.classList.toggle('active', unit === 'imperial');
            unitF.classList.toggle('btn-primary', unit === 'imperial');
            unitF.classList.toggle('btn-outline-secondary', unit !== 'imperial');
        }

        this.handleSearch(this.currentCity);
    },

    toggleTheme() {
        this.isDarkMode = !this.isDarkMode;
        const theme = this.isDarkMode ? 'dark' : 'light';
        document.documentElement.setAttribute('data-bs-theme', theme);

        const btn = document.getElementById('theme-toggle');
        if (btn) {
            const icon = btn.querySelector('i');
            const text = btn.querySelector('span');
            if (this.isDarkMode) {
                if (icon) icon.className = 'fas fa-moon me-3';
                if (text) text.textContent = 'Dark Mode';
            } else {
                if (icon) icon.className = 'fas fa-sun me-3';
                if (text) text.textContent = 'Light Mode';
            }
        }
    },

    loadPreferences() {
        const favUnits = localStorage.getItem(FavoritesModule.keys.UNITS);
        if (favUnits) this.switchUnits(favUnits);

        FavoritesModule.renderRecentSearches();
    },

    showToast(title, body, type = 'primary') {
        const toastEl = document.getElementById('app-toast');
        if (!toastEl) return;

        const titleEl = document.getElementById('toast-title');
        const bodyEl = document.getElementById('toast-body');
        const iconEl = document.getElementById('toast-icon');

        if (titleEl) titleEl.textContent = title;
        if (bodyEl) bodyEl.textContent = body;

        const icons = {
            success: 'fa-check-circle',
            danger: 'fa-exclamation-triangle',
            warning: 'fa-exclamation-circle',
            info: 'fa-info-circle',
            primary: 'fa-bell'
        };
        if (iconEl) iconEl.className = `fas ${icons[type] || icons.primary} me-2`;

        toastEl.className = `toast glass-toast border-${type}`;

        const toast = new bootstrap.Toast(toastEl);
        toast.show();
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
