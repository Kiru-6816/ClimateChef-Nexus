/**
 * ClimateChef Nexus - Favorites & Storage Module
 * Handles local storage for favorite cities, recipes, and recent searches
 */

const FavoritesModule = {
    keys: {
        CITIES: 'ccn_fav_cities',
        RECIPES: 'ccn_fav_recipes',
        RECENT: 'ccn_recent_searches',
        UNITS: 'ccn_units'
    },

    /**
     * Toggle a city in favorites
     */
    toggleCity(cityName) {
        let cities = this.getFavorites(this.keys.CITIES);
        const index = cities.indexOf(cityName);

        if (index === -1) {
            cities.push(cityName);
            this._save(this.keys.CITIES, cities);
            return true; // Added
        } else {
            cities.splice(index, 1);
            this._save(this.keys.CITIES, cities);
            return false; // Removed
        }
    },

    /**
     * Toggle a recipe in favorites
     */
    toggleRecipe(recipeId) {
        let recipes = this.getFavorites(this.keys.RECIPES);
        const index = recipes.indexOf(recipeId);

        if (index === -1) {
            recipes.push(recipeId);
            this._save(this.keys.RECIPES, recipes);
            return true; // Added
        } else {
            recipes.splice(index, 1);
            this._save(this.keys.RECIPES, recipes);
            return false; // Removed
        }
    },

    isFavoriteRecipe(id) {
        return this.getFavorites(this.keys.RECIPES).includes(id);
    },

    /**
     * Add to recent searches (Max 5)
     */
    addRecentSearch(query) {
        let recent = this.getFavorites(this.keys.RECENT);
        recent = recent.filter(q => q.toLowerCase() !== query.toLowerCase());
        recent.unshift(query);
        if (recent.length > 5) recent.pop();
        this._save(this.keys.RECENT, recent);
        this.renderRecentSearches();
    },

    getFavorites(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    },

    _save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
        // Dispatch event for UI updates
        window.dispatchEvent(new CustomEvent('favoritesUpdated', { detail: { key } }));
    },

    /**
     * Render recent searches list
     */
    renderRecentSearches() {
        const container = document.getElementById('recent-searches-list');
        if (!container) return;

        const recent = this.getFavorites(this.keys.RECENT);
        if (recent.length === 0) {
            container.innerHTML = '<li class="list-group-item bg-transparent text-muted small">No recent searches</li>';
            return;
        }

        container.innerHTML = '';
        recent.forEach(query => {
            const li = document.createElement('li');
            li.className = 'list-group-item bg-transparent d-flex justify-content-between align-items-center';
            li.style.cursor = 'pointer';
            li.innerHTML = `
                <span><i class="fas fa-history me-2 opacity-50"></i>${query}</span>
                <i class="fas fa-chevron-right small opacity-50"></i>
            `;
            li.onclick = () => App.handleSearch(query);
            container.appendChild(li);
        });
    },

    /**
     * Render Favorites Section
     */
    async renderFavoritesUI() {
        const cityGrid = document.getElementById('fav-cities-grid');
        const recipeGrid = document.getElementById('fav-recipes-grid');

        // Cities
        const cities = this.getFavorites(this.keys.CITIES);
        if (cityGrid) {
            cityGrid.innerHTML = '';
            if (cities.length === 0) {
                cityGrid.innerHTML = '<p class="text-muted">No favorite cities yet.</p>';
            } else {
                cities.forEach(city => {
                    const col = document.createElement('div');
                    col.className = 'col-md-3';
                    col.innerHTML = `
                        <div class="card glass-card p-3 d-flex flex-row justify-content-between align-items-center" style="cursor: pointer;">
                            <span class="fw-bold">${city}</span>
                            <button class="btn btn-sm text-danger remove-fav-city">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    `;
                    col.querySelector('.card').onclick = () => App.handleSearch(city);
                    col.querySelector('.remove-fav-city').onclick = (e) => {
                        e.stopPropagation();
                        this.toggleCity(city);
                        this.renderFavoritesUI();
                    };
                    cityGrid.appendChild(col);
                });
            }
        }

        // Recipes
        const recipeIds = this.getFavorites(this.keys.RECIPES);
        if (recipeGrid) {
            recipeGrid.innerHTML = '';
            if (recipeIds.length === 0) {
                recipeGrid.innerHTML = '<p class="text-muted">No favorite recipes yet.</p>';
            } else {
                for (const id of recipeIds) {
                    try {
                        const recipe = await API.getRecipeDetails(id);
                        if (recipe) {
                            const col = document.createElement('div');
                            col.className = 'col-md-3';
                            col.innerHTML = `
                                <div class="card recipe-card glass-card h-100" style="cursor: pointer;">
                                    <div class="recipe-img-container">
                                        <img src="${recipe.strMealThumb}" class="recipe-img" alt="${recipe.strMeal}">
                                    </div>
                                    <div class="card-body">
                                        <h6 class="card-title text-truncate">${recipe.strMeal}</h6>
                                    </div>
                                </div>
                            `;
                            col.querySelector('.card').onclick = () => RecipesModule.showRecipeDetail(id);
                            recipeGrid.appendChild(col);
                        }
                    } catch (e) {}
                }
            }
        }
    }
};
