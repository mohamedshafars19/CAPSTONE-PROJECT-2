// ---------- APP STATE ----------
let movies = [];           // { id, title, year, rating, watched }
let currentFilter = "all"; // 'all', 'watched', 'unwatched'
let editModeId = null;

// DOM elements
const form = document.getElementById('movieForm');
const titleInput = document.getElementById('titleInput');
const yearInput = document.getElementById('yearInput');
const ratingInput = document.getElementById('ratingInput');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const formModeBadge = document.getElementById('formModeBadge');
const moviesContainer = document.getElementById('moviesContainer');
const statsDisplay = document.getElementById('statsDisplay');
const filterBtns = document.querySelectorAll('.filter-btn');

// ----- PERSISTENCE (localStorage) -----
function saveToLocalStorage() {
    localStorage.setItem('movie_watchlist', JSON.stringify(movies));
}

function loadFromLocalStorage() {
    const stored = localStorage.getItem('movie_watchlist');
    if (stored) {
        movies = JSON.parse(stored);
        return true;
    }
    return false;
}

// ----- FETCH MOCK API (simulated) -----
function fetchInitialMovies() {
    return new Promise((resolve) => {
        // Simulate network delay
        setTimeout(() => {
            const mockMovies = [
                { id: 101, title: "Inception", year: 2010, rating: 8.8, watched: false },
                { id: 102, title: "The Matrix", year: 1999, rating: 8.7, watched: true },
                { id: 103, title: "Parasite", year: 2019, rating: 8.6, watched: false },
                { id: 104, title: "Spirited Away", year: 2001, rating: 8.6, watched: false }
            ];
            resolve(mockMovies);
        }, 800);
    });
}

// ----- VALIDATION -----
function validateForm() {
    let isValid = true;
    const title = titleInput.value.trim();
    const year = yearInput.value.trim();
    const rating = ratingInput.value.trim();

    // Title
    if (!title) {
        document.getElementById('titleError').innerText = "Title is required.";
        isValid = false;
    } else {
        document.getElementById('titleError').innerText = "";
    }

    // Year
    if (!year) {
        document.getElementById('yearError').innerText = "Year is required.";
        isValid = false;
    } else {
        const yearNum = parseInt(year);
        if (isNaN(yearNum) || yearNum < 1900 || yearNum > new Date().getFullYear() + 1) {
            document.getElementById('yearError').innerText = "Enter a valid year (1900-2026).";
            isValid = false;
        } else {
            document.getElementById('yearError').innerText = "";
        }
    }

    // Rating (optional, but validate if present)
    if (rating) {
        const ratingNum = parseFloat(rating);
        if (isNaN(ratingNum) || ratingNum < 0 || ratingNum > 10) {
            document.getElementById('ratingError').innerText = "Rating must be between 0 and 10.";
            isValid = false;
        } else {
            document.getElementById('ratingError').innerText = "";
        }
    } else {
        document.getElementById('ratingError').innerText = "";
    }

    return isValid;
}

function resetForm() {
    titleInput.value = "";
    yearInput.value = "";
    ratingInput.value = "";
    document.getElementById('titleError').innerText = "";
    document.getElementById('yearError').innerText = "";
    document.getElementById('ratingError').innerText = "";
}

function exitEditMode() {
    editModeId = null;
    submitBtn.innerHTML = "Add Movie";
    formModeBadge.innerHTML = "ADD MODE";
    cancelEditBtn.style.display = "none";
    resetForm();
}

function populateFormForEdit(movie) {
    titleInput.value = movie.title;
    yearInput.value = movie.year;
    ratingInput.value = movie.rating;
    editModeId = movie.id;
    submitBtn.innerHTML = "Update Movie";
    formModeBadge.innerHTML = "EDIT MODE";
    cancelEditBtn.style.display = "inline-flex";
    // clear errors
    document.getElementById('titleError').innerText = "";
    document.getElementById('yearError').innerText = "";
    document.getElementById('ratingError').innerText = "";
}

// ----- CRUD -----
function addMovie(title, year, rating) {
    const newId = Date.now();
    const newMovie = {
        id: newId,
        title: title.trim(),
        year: parseInt(year),
        rating: rating ? parseFloat(rating) : null,
        watched: false
    };
    movies.push(newMovie);
    saveToLocalStorage();
    renderCurrentView();
}

function updateMovie(id, title, year, rating) {
    const index = movies.findIndex(m => m.id === id);
    if (index !== -1) {
        movies[index].title = title.trim();
        movies[index].year = parseInt(year);
        movies[index].rating = rating ? parseFloat(rating) : null;
        saveToLocalStorage();
        renderCurrentView();
    }
    exitEditMode();
}

function deleteMovie(id) {
    if (confirm("Remove this movie from your watchlist?")) {
        movies = movies.filter(m => m.id !== id);
        saveToLocalStorage();
        if (editModeId === id) exitEditMode();
        renderCurrentView();
    }
}

function toggleWatched(id) {
    const movie = movies.find(m => m.id === id);
    if (movie) {
        movie.watched = !movie.watched;
        saveToLocalStorage();
        renderCurrentView();
    }
}

// ----- FILTER & STATS -----
function getFilteredMovies() {
    if (currentFilter === "all") return [...movies];
    if (currentFilter === "watched") return movies.filter(m => m.watched);
    if (currentFilter === "unwatched") return movies.filter(m => !m.watched);
    return movies;
}

function updateStats() {
    const total = movies.length;
    const unwatched = movies.filter(m => !m.watched).length;
    statsDisplay.innerHTML = `${total} movie${total !== 1 ? 's' : ''} | ${unwatched} unwatched`;
}

// ----- RENDER DYNAMIC UI -----
function renderMovies() {
    const filtered = getFilteredMovies();
    if (filtered.length === 0) {
        moviesContainer.innerHTML = `<div class="empty-state">No movies match the filter. Add some!</div>`;
        updateStats();
        return;
    }

    let cardsHtml = "";
    for (let movie of filtered) {
        const ratingDisplay = movie.rating ? movie.rating.toFixed(1) : "—";
        const watchedClass = movie.watched ? "watched" : "";
        cardsHtml += `
            <div class="movie-card ${watchedClass}" data-id="${movie.id}">
                <div class="card-header">
                    <span class="movie-title">${escapeHtml(movie.title)}</span>
                    <span class="movie-year">(${movie.year})</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span class="rating-badge">⭐ ${ratingDisplay}</span>
                    <span style="font-size:0.7rem;">${movie.watched ? "✓ Watched" : "👀 Unwatched"}</span>
                </div>
                <div class="card-actions">
                    <button class="edit-btn" data-id="${movie.id}">✏️ Edit</button>
                    <button class="delete-btn" data-id="${movie.id}">🗑 Delete</button>
                    <button class="toggle-watched" data-id="${movie.id}">
                        ${movie.watched ? "↩️ Mark Unwatched" : "✔️ Mark Watched"}
                    </button>
                </div>
            </div>
        `;
    }
    moviesContainer.innerHTML = cardsHtml;
    updateStats();

    // attach events
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            const movie = movies.find(m => m.id === id);
            if (movie) populateFormForEdit(movie);
        });
    });
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            deleteMovie(id);
        });
    });
    document.querySelectorAll('.toggle-watched').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            toggleWatched(id);
        });
    });
}

function renderCurrentView() {
    renderMovies();
}

// ----- FORM HANDLER -----
function onFormSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const title = titleInput.value.trim();
    const year = parseInt(yearInput.value.trim());
    const rating = ratingInput.value.trim() ? parseFloat(ratingInput.value.trim()) : null;

    if (editModeId !== null) {
        updateMovie(editModeId, title, year, rating);
    } else {
        addMovie(title, year, rating);
        resetForm();
    }
}

function onCancelEdit() {
    exitEditMode();
    renderCurrentView();
}

// ----- FILTER HANDLERS -----
function initFilters() {
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            currentFilter = btn.dataset.filter;
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderCurrentView();
        });
    });
}

// ----- INITIALIZATION -----
async function init() {
    // Load from localStorage first
    const hasLocalData = loadFromLocalStorage();
    if (!hasLocalData) {
        // No saved data – fetch from mock API
        moviesContainer.innerHTML = `<div class="empty-state">Loading movies from API...</div>`;
        try {
            const initialMovies = await fetchInitialMovies();
            movies = initialMovies;
            saveToLocalStorage();
        } catch (err) {
            console.error("Failed to fetch mock data", err);
            movies = [];
        }
    }
    initFilters();
    form.addEventListener('submit', onFormSubmit);
    cancelEditBtn.addEventListener('click', onCancelEdit);
    renderCurrentView();
}

init();

function escapeHtml(str) {
    return str.replace(/[&<>]/g, function (m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}