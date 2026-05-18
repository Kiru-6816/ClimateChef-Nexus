/**
 * ClimateChef Nexus - Recipes Module
 * Manages recipe data processing and UI updates
 */

const RecipesModule = {
    currentRecipes: [],
    categories: [],

    /**
     * Render recipe cards to a grid
     */
    renderRecipes(recipes, containerId = 'recipes-grid') {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (containerId === 'recipes-grid' || containerId === 'full-recipes-grid') {
            this.currentRecipes = recipes;
        }

        if (!recipes || recipes.length === 0) {
            container.innerHTML = '<div class="col-12 text-center p-5"><p class="text-muted">No recipes found. Try another search!</p></div>';
            return;
        }

        container.innerHTML = '';
        recipes.forEach(recipe => {
            const escapedName = API.escapeString(recipe.strMeal);
            const card = document.createElement('div');
            card.className = 'col';

            const recipeCard = document.createElement('div');
            recipeCard.className = 'card recipe-card glass-card h-100';

            const imgContainer = document.createElement('div');
            imgContainer.className = 'recipe-img-container';

            const img = document.createElement('img');
            img.src = recipe.strMealThumb;
            img.className = 'recipe-img';
            img.alt = recipe.strMeal;
            img.loading = 'lazy';

            const favBtn = document.createElement('button');
            favBtn.className = 'recipe-fav-btn';
            favBtn.setAttribute('data-id', recipe.idMeal);
            const isFav = typeof FavoritesModule !== 'undefined' && FavoritesModule.isFavoriteRecipe(recipe.idMeal);
            favBtn.innerHTML = `<i class="${isFav ? 'fas' : 'far'} fa-heart"></i>`;

            imgContainer.appendChild(img);
            imgContainer.appendChild(favBtn);

            const cardBody = document.createElement('div');
            cardBody.className = 'card-body';

            const title = document.createElement('h6');
            title.className = 'card-title text-truncate';
            title.textContent = recipe.strMeal;

            const meta = document.createElement('div');
            meta.className = 'd-flex justify-content-between align-items-center';
            meta.innerHTML = `
                <span class="badge bg-primary-subtle text-primary">${recipe.strCategory || 'Meal'}</span>
                <small class="text-muted"><i class="fas fa-clock me-1"></i>${this.simulateCookingTime(recipe.strMeal)}m</small>
            `;

            cardBody.appendChild(title);
            cardBody.appendChild(meta);

            recipeCard.appendChild(imgContainer);
            recipeCard.appendChild(cardBody);
            card.appendChild(recipeCard);

            // Event Listeners instead of onclick
            card.querySelector('.recipe-card').addEventListener('click', () => this.showRecipeDetail(recipe.idMeal));
            card.querySelector('.recipe-fav-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleFavorite(recipe.idMeal, e.currentTarget);
            });

            container.appendChild(card);
        });
    },

    /**
     * Show recipe details in modal
     */
    async showRecipeDetail(id) {
        try {
            const recipe = await API.getRecipeDetails(id);
            if (!recipe) return;

            // Update modal content
            const titleEl = document.getElementById('recipeModalLabel');
            const imgEl = document.getElementById('recipe-modal-img');
            const catEl = document.getElementById('recipe-modal-category');
            const areaEl = document.getElementById('recipe-modal-area');
            const instEl = document.getElementById('recipe-instructions-text');
            const favBtn = document.getElementById('btn-fav-recipe-modal');

            if (titleEl) titleEl.textContent = recipe.strMeal;
            if (imgEl) imgEl.style.backgroundImage = `url(${recipe.strMealThumb})`;
            if (catEl) catEl.textContent = recipe.strCategory;
            if (areaEl) areaEl.textContent = recipe.strArea;
            if (instEl) instEl.textContent = recipe.strInstructions;

            // Fav Button in Modal
            if (favBtn) {
                const isFav = FavoritesModule.isFavoriteRecipe(id);
                favBtn.innerHTML = `<i class="${isFav ? 'fas' : 'far'} fa-heart me-2"></i>Favorite`;
                favBtn.onclick = () => {
                    const nowFav = FavoritesModule.toggleRecipe(id);
                    favBtn.innerHTML = `<i class="${nowFav ? 'fas' : 'far'} fa-heart me-2"></i>Favorite`;
                    // Refresh dashboard grid if needed
                    this.renderRecipes(this.currentRecipes);
                };
            }

            // Time & Difficulty
            const timeEl = document.getElementById('recipe-modal-time');
            const diffEl = document.getElementById('recipe-modal-diff');
            if (timeEl) timeEl.textContent = `${this.simulateCookingTime(recipe.strMeal)}m`;
            if (diffEl) diffEl.textContent = this.simulateDifficulty(recipe.strMeal);

            // Ingredients
            const ingredientsList = document.getElementById('recipe-ingredients-list');
            if (ingredientsList) {
                ingredientsList.innerHTML = '';
                for (let i = 1; i <= 20; i++) {
                    const ingredient = recipe[`strIngredient${i}`];
                    const measure = recipe[`strMeasure${i}`];
                    if (ingredient && ingredient.trim() !== '') {
                        ingredientsList.innerHTML += `
                            <li class="list-group-item bg-transparent d-flex justify-content-between align-items-center">
                                <span>${ingredient}</span>
                                <span class="badge bg-secondary rounded-pill">${measure}</span>
                            </li>
                        `;
                    }
                }
            }

            // Video Link
            const videoContainer = document.getElementById('recipe-video-link');
            if (videoContainer) {
                if (recipe.strYoutube) {
                    const videoId = recipe.strYoutube.split('v=')[1];
                    videoContainer.innerHTML = `
                        <div class="ratio ratio-16x9 mt-3">
                            <iframe src="https://www.youtube.com/embed/${videoId}" title="YouTube video" allowfullscreen></iframe>
                        </div>
                    `;
                } else {
                    videoContainer.innerHTML = '';
                }
            }

            // Simulated Nutrition
            this.renderNutrition(recipe.strMeal);

            // Show Modal
            const modalEl = document.getElementById('recipeModal');
            if (modalEl) {
                const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
                modal.show();
            }

        } catch (error) {
            console.error('Error showing recipe detail:', error);
        }
    },

    /**
     * Weather-to-Meal recommendation system
     */
    async updateWeatherRecommendations(weatherData) {
        const recContainer = document.getElementById('ai-rec-content');
        if (!recContainer) return;

        const temp = weatherData.main.temp;
        const condition = weatherData.weather[0].main.toLowerCase();

        let query = 'Soup'; // Default
        let message = '';

        if (temp < 10) {
            query = 'Soup';
            message = "It's freezing outside! How about a warm soup to heat things up?";
        } else if (temp > 25) {
            query = 'Salad';
            message = "It's quite hot! A fresh salad would be perfect for today.";
        } else if (condition.includes('rain')) {
            query = 'Pasta';
            message = "Rainy days call for some comforting pasta.";
        } else {
            query = 'Chicken';
            message = "Perfect weather for a classic chicken dish!";
        }

        try {
            const recipes = await API.getRecipesByIngredient(query);
            if (recipes && recipes.length > 0) {
                const pick = recipes[Math.floor(Math.random() * Math.min(recipes.length, 5))];

                recContainer.innerHTML = `
                    <p class="mb-3">${message}</p>
                    <div class="card recommendation-item bg-transparent border-0" style="cursor: pointer;">
                        <img src="${pick.strMealThumb}" class="rounded-3 mb-2 w-100" style="height: 120px; object-fit: cover;">
                        <h6 class="mb-0 text-truncate">${pick.strMeal}</h6>
                        <small class="text-primary">Recommended for you</small>
                    </div>
                `;

                recContainer.querySelector('.recommendation-item').onclick = () => this.showRecipeDetail(pick.idMeal);
            }
        } catch (error) {
            recContainer.innerHTML = '<p class="text-muted">Couldn\'t load recommendations right now.</p>';
        }
    },

    simulateCookingTime(name) {
        return (name.length % 30) + 15;
    },

    simulateDifficulty(name) {
        const diffs = ['Easy', 'Medium', 'Hard'];
        return diffs[name.length % 3];
    },

    /**
     * Render simulated nutrition bars based on recipe metadata
     */
    renderNutrition(recipeName) {
        const container = document.getElementById('nutrition-bars');
        if (!container) return;

        // Dynamic simulation based on name length to provide variety
        const seed = recipeName ? recipeName.length : 10;
        const nutrients = [
            { name: 'Protein', val: (seed * 7) % 40 + 10, color: 'primary' },
            { name: 'Carbs', val: (seed * 13) % 60 + 20, color: 'success' },
            { name: 'Fat', val: (seed * 3) % 30 + 5, color: 'warning' },
            { name: 'Fiber', val: (seed * 5) % 20 + 2, color: 'info' }
        ];

        container.innerHTML = nutrients.map(n => `
            <div class="mb-3">
                <div class="d-flex justify-content-between mb-1">
                    <small>${n.name}</small>
                    <small>${n.val}%</small>
                </div>
                <div class="progress" style="height: 6px; background-color: rgba(128,128,128,0.1);">
                    <div class="progress-bar bg-${n.color}" role="progressbar" style="width: ${n.val}%"></div>
                </div>
            </div>
        `).join('');
    },

    toggleFavorite(id, btn) {
        if (typeof FavoritesModule !== 'undefined') {
            const isFav = FavoritesModule.toggleRecipe(id);
            const icon = btn.querySelector('i');
            if (isFav) {
                icon.classList.replace('far', 'fas');
            } else {
                icon.classList.replace('fas', 'far');
            }
        }
    }
};
