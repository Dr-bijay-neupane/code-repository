// HERITAGE VAULT
// AJAX loads the JSON archive. Local Storage remembers the bag and saved pieces.
// Session Storage remembers the search for this browser tab. jQuery adds animations.

let products = [];
let cart = JSON.parse(localStorage.getItem("heritageCart")) || [];
let favorites = JSON.parse(localStorage.getItem("heritageFavorites")) || [];
let selectedEra = "all";
let showFavorites = false;
let currentModalProduct = null;

const search = document.getElementById("search");
const suggestions = document.getElementById("suggestions");
const productHeading = document.getElementById("productHeading");

// Load the product archive using AJAX.
let xhr = new XMLHttpRequest();
xhr.open("GET", "product.json", true);
xhr.onload = function () {
    if (xhr.status === 200) {
        products = JSON.parse(xhr.responseText);
        document.getElementById("loading").style.display = "none";
        buildEraFilters();
        displayCart();
        updateFavoriteCount();
        search.value = sessionStorage.getItem("heritageSearch") || "";
        renderCollection(search.value);
    } else {
        document.getElementById("loading").innerText = "The archive could not be loaded. Please refresh.";
    }
};
xhr.onerror = function () {
    document.getElementById("loading").innerText = "Network error. Please check your connection.";
};
xhr.send();

function buildEraFilters() {
    let eras = [...new Set(products.map(product => product.era))];
    let container = document.getElementById("eraFilters");
    eras.forEach(era => {
        let button = document.createElement("button");
        button.className = "era-filter";
        button.dataset.era = era;
        button.textContent = era;
        container.appendChild(button);
    });

    container.addEventListener("click", function(event) {
        let button = event.target.closest(".era-filter");
        if (!button) return;
        selectedEra = button.dataset.era;
        container.querySelectorAll(".era-filter").forEach(item => item.classList.remove("active"));
        button.classList.add("active");
        renderCollection(search.value.trim());
    });
}

// Render products and animate the cards with jQuery.
function displayProducts(items) {
    let list = document.getElementById("productList");
    list.innerHTML = "";

    if (items.length === 0) {
        list.innerHTML = "<p class='no-results'>No pieces found in this part of the archive.</p>";
        $("#productList").hide().fadeIn(250);
        return;
    }

    items.forEach(product => {
        let isSaved = favorites.includes(product.id);
        list.innerHTML += `
            <article class="product">
                <div class="image-wrap">
                    <img class="product-image" src="${product.image}" alt="${product.name}" loading="lazy">
                    <span class="era-tag">${product.era}</span>
                    <button class="favorite-button ${isSaved ? "saved" : ""}" onclick="toggleFavorite(${product.id})" aria-label="Save ${product.name}">${isSaved ? "♥" : "♡"}</button>
                </div>
                <p class="item-category">${product.category}</p>
                <h3>${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-bottom">
                    <strong class="price">Rs. ${product.price.toLocaleString()}</strong>
                    <button onclick="addToCart(${product.id})">Add to bag +</button>
                </div>
                <button class="quick-view" onclick="openArtifact(${product.id})">Discover its story ↗</button>
            </article>
        `;
    });
    $("#productList").hide().fadeIn(280);
}

// Search suggestions are requested from the JSON file using AJAX.
search.addEventListener("input", function () {
    let word = search.value.trim();
    sessionStorage.setItem("heritageSearch", word);

    if (!word) {
        $("#suggestions").stop(true, true).fadeOut(100);
        renderCollection("");
        return;
    }

    let request = new XMLHttpRequest();
    request.open("GET", "product.json", true);
    request.onload = function () {
        if (request.status === 200) {
            let allProducts = JSON.parse(request.responseText);
            let matches = allProducts.filter(product =>
                (product.name + " " + product.era + " " + product.category + " " + product.description)
                    .toLowerCase().includes(word.toLowerCase())
            );
            showSuggestions(matches);
        }
    };
    request.send();
});

function showSuggestions(matches) {
    suggestions.innerHTML = "";
    if (!matches.length) {
        suggestions.innerHTML = '<div class="suggestion">No matching pieces</div>';
    } else {
        matches.slice(0, 6).forEach(product => {
            let item = document.createElement("div");
            item.className = "suggestion";
            item.textContent = product.name + " · " + product.era;
            item.onclick = function () {
                search.value = product.name;
                sessionStorage.setItem("heritageSearch", product.name);
                $("#suggestions").stop(true, true).fadeOut(120);
                renderCollection(product.name);
            };
            suggestions.appendChild(item);
        });
    }
    $("#suggestions").stop(true, true).fadeIn(150);
}

function renderCollection(word = "") {
    let result = products.filter(product => {
        let matchesSearch = (product.name + " " + product.era + " " + product.category + " " + product.description)
            .toLowerCase().includes(word.toLowerCase());
        let matchesEra = selectedEra === "all" || product.era === selectedEra;
        let matchesFavorites = !showFavorites || favorites.includes(product.id);
        return matchesSearch && matchesEra && matchesFavorites;
    });

    if (!word && selectedEra === "all" && !showFavorites) {
        result = result.slice(0, 8);
        productHeading.innerText = "Featured collection";
    } else if (showFavorites) {
        productHeading.innerText = "Your saved discoveries";
    } else if (selectedEra !== "all") {
        productHeading.innerText = selectedEra + " collection";
    } else {
        productHeading.innerText = "Search results";
    }

    let sort = document.getElementById("sortProducts").value;
    if (sort === "low") result.sort((a,b) => a.price - b.price);
    if (sort === "high") result.sort((a,b) => b.price - a.price);
    if (sort === "name") result.sort((a,b) => a.name.localeCompare(b.name));
    displayProducts(result);
}

document.getElementById("searchButton").addEventListener("click", function () {
    $("#suggestions").stop(true, true).fadeOut(100);
    renderCollection(search.value.trim());
});

document.getElementById("sortProducts").addEventListener("change", () => renderCollection(search.value.trim()));

document.getElementById("favoritesToggle").addEventListener("click", function () {
    showFavorites = !showFavorites;
    this.classList.toggle("selected", showFavorites);
    this.innerHTML = (showFavorites ? "↩ All pieces " : "♡ Saved pieces ") + '<span id="favoriteCount">' + favorites.length + '</span>';
    renderCollection(search.value.trim());
});

document.addEventListener("click", function(event) {
    if (!event.target.closest(".search-box")) $("#suggestions").stop(true, true).fadeOut(100);
});

// Save and remove favorites using Local Storage.
function toggleFavorite(id) {
    if (favorites.includes(id)) {
        favorites = favorites.filter(item => item !== id);
        showToast("Removed from saved discoveries.");
    } else {
        favorites.push(id);
        showToast("Saved to your discoveries!");
    }
    localStorage.setItem("heritageFavorites", JSON.stringify(favorites));
    updateFavoriteCount();
    renderCollection(search.value.trim());
}

function updateFavoriteCount() {
    let count = document.getElementById("favoriteCount");
    if (count) count.innerText = favorites.length;
}

// Open a story card for each history-inspired collectible.
function openArtifact(id) {
    currentModalProduct = products.find(item => item.id === id);
    if (!currentModalProduct) return;
    document.getElementById("modalImage").src = currentModalProduct.image;
    document.getElementById("modalImage").alt = currentModalProduct.name;
    document.getElementById("modalEra").innerText = currentModalProduct.era + " · " + currentModalProduct.category;
    document.getElementById("modalTitle").innerText = currentModalProduct.name;
    document.getElementById("modalDescription").innerText = currentModalProduct.description + " This collectible is inspired by historical design and is intended as a decorative keepsake.";
    document.getElementById("modalPrice").innerText = "Rs. " + currentModalProduct.price.toLocaleString();
    $("#artifactModal").stop(true, true).fadeIn(180).attr("aria-hidden", "false");
}

function closeArtifact() {
    $("#artifactModal").stop(true, true).fadeOut(150).attr("aria-hidden", "true");
}
document.getElementById("closeModal").addEventListener("click", closeArtifact);
document.getElementById("artifactModal").addEventListener("click", function(event) {
    if (event.target === this) closeArtifact();
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeArtifact();
});
document.getElementById("modalAdd").addEventListener("click", function() {
    if (currentModalProduct) addToCart(currentModalProduct.id);
    closeArtifact();
});

// Local Storage keeps the collection bag between visits.
function addToCart(id) {
    let product = products.find(item => item.id === id);
    if (!product) return;
    let existing = cart.find(item => item.id === id);
    if (existing) existing.quantity++;
    else cart.push({ ...product, quantity: 1 });

    localStorage.setItem("heritageCart", JSON.stringify(cart));
    displayCart();
    showToast(product.name + " added to your bag!");
}

function displayCart() {
    let cartItems = document.getElementById("cartItems");
    let count = 0;
    let total = 0;
    cartItems.innerHTML = "";

    if (!cart.length) {
        cartItems.innerHTML = '<p class="empty-cart">Your bag is empty. Add a piece that catches your eye.</p>';
    }
    cart.forEach(item => {
        count += item.quantity;
        total += item.price * item.quantity;
        cartItems.innerHTML += `
            <div class="cart-item">
                <span>${item.name} × ${item.quantity}</span>
                <strong>Rs. ${(item.price * item.quantity).toLocaleString()}</strong>
            </div>
        `;
    });
    document.getElementById("cartCount").innerText = count;
    document.getElementById("total").innerText = "Total: Rs. " + total.toLocaleString();
}

function clearCart() {
    cart = [];
    localStorage.removeItem("heritageCart");
    displayCart();
    showToast("Your collection bag has been cleared.");
}

// jQuery toast notification.
function showToast(message) {
    $("#toast").stop(true, true).text(message).fadeIn(180).delay(1400).fadeOut(250);
}
