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
        startDetective();
        prepareMystery();
        displayMuseum();
        displayCompare();
        nextQuizQuestion();
        buildSpotlightDots();
        showSpotlight(0, false);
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
                <button class="add-museum" onclick="addToMuseum(${product.id})">＋ Add to museum</button>
                <button class="compare-button" onclick="toggleCompare(${product.id})">⇄ Compare</button>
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


// ---------------- INTERACTIVE MUSEUM FEATURES ----------------
let museumItems = JSON.parse(localStorage.getItem("heritageMuseum")) || [];
let detectiveAnswer = null;
let mysteryProduct = null;
let compareItems = [];
let quizAnswer = null;
let quizScore = 0;

function startDetective() {
    if (!products.length) return;
    detectiveAnswer = products[Math.floor(Math.random() * products.length)];
    let choices = [detectiveAnswer];
    while (choices.length < Math.min(4, products.length)) {
        let candidate = products[Math.floor(Math.random() * products.length)];
        if (!choices.some(item => item.id === candidate.id)) choices.push(candidate);
    }
    choices.sort(() => Math.random() - 0.5);
    document.getElementById("detectiveClue").innerText =
        "Clue: This collectible belongs to " + detectiveAnswer.era +
        " and is part of the " + detectiveAnswer.category + " collection. Which item am I?";
    let options = document.getElementById("detectiveOptions");
    options.innerHTML = "";
    choices.forEach(item => {
        let button = document.createElement("button");
        button.className = "detective-option";
        button.textContent = item.name;
        button.addEventListener("click", function() {
            options.querySelectorAll("button").forEach(choice => choice.disabled = true);
            let feedback = document.getElementById("detectiveFeedback");
            if (item.id === detectiveAnswer.id) {
                feedback.textContent = "Correct! You solved the mystery: " + item.name + ".";
            } else {
                feedback.textContent = "Good try! The answer was " + detectiveAnswer.name + ".";
            }
            $("#detectiveFeedback").hide().fadeIn(250);
        });
        options.appendChild(button);
    });
    document.getElementById("detectiveFeedback").textContent = "";
}
document.getElementById("newMystery").addEventListener("click", startDetective);

// Session Storage keeps the same surprise while this tab session is active.
function prepareMystery() {
    let savedId = sessionStorage.getItem("heritageMysteryId");
    mysteryProduct = products.find(item => item.id === Number(savedId));
    if (!mysteryProduct) {
        mysteryProduct = products[Math.floor(Math.random() * products.length)];
        sessionStorage.setItem("heritageMysteryId", mysteryProduct.id);
        sessionStorage.removeItem("heritageMysteryRevealed");
    }
    if (sessionStorage.getItem("heritageMysteryRevealed") === "yes") {
        showMysteryProduct();
    }
}
function showMysteryProduct() {
    if (!mysteryProduct) return;
    document.getElementById("mysteryContent").innerHTML =
        '<img src="' + mysteryProduct.image + '" alt="' + mysteryProduct.name + '">' +
        '<strong>' + mysteryProduct.name + '</strong>' +
        '<span>' + mysteryProduct.era + ' · Rs. ' + mysteryProduct.price.toLocaleString() + '</span>';
    document.getElementById("revealMystery").textContent = "Discovery revealed";
}
document.getElementById("revealMystery").addEventListener("click", function() {
    sessionStorage.setItem("heritageMysteryRevealed", "yes");
    showMysteryProduct();
    $("#mysteryContent").hide().fadeIn(350);
});

// Personal Museum uses Local Storage and is separate from saved favourites.
function addToMuseum(id) {
    if (museumItems.includes(id)) {
        showToast("This piece is already in your museum.");
        return;
    }
    museumItems.push(id);
    localStorage.setItem("heritageMuseum", JSON.stringify(museumItems));
    displayMuseum();
    showToast("Added to your personal museum!");
}
function removeFromMuseum(id) {
    museumItems = museumItems.filter(item => item !== id);
    localStorage.setItem("heritageMuseum", JSON.stringify(museumItems));
    displayMuseum();
}
function displayMuseum() {
    let container = document.getElementById("museumItems");
    let title = document.getElementById("museumName").value.trim();
    document.getElementById("museumCount").textContent = museumItems.length + (museumItems.length === 1 ? " exhibit" : " exhibits");
    container.innerHTML = "";
    if (!museumItems.length) {
        container.innerHTML = '<p class="empty-cart">Your museum is empty. Add an artifact using “Add to museum”.</p>';
        return;
    }
    museumItems.forEach(id => {
        let item = products.find(product => product.id === id);
        if (!item) return;
        let card = document.createElement("article");
        card.className = "museum-item";
        card.innerHTML = '<img src="' + item.image + '" alt="' + item.name + '">' +
            '<strong>' + item.name + '</strong><span>' + item.era + '</span>' +
            '<button class="museum-remove" type="button">Remove exhibit ×</button>';
        card.querySelector("button").addEventListener("click", () => removeFromMuseum(id));
        container.appendChild(card);
    });
}
document.getElementById("museumName").value = localStorage.getItem("heritageMuseumName") || "";
document.getElementById("museumName").addEventListener("input", function() {
    localStorage.setItem("heritageMuseumName", this.value);
});

// Start the features once the AJAX archive has loaded.


// ---------------- ARCHIVE EXPANSION ----------------
function toggleCompare(id) {
    if (compareItems.includes(id)) compareItems = compareItems.filter(item => item !== id);
    else {
        if (compareItems.length >= 2) { showToast("Compare up to two artifacts at a time."); return; }
        compareItems.push(id);
    }
    displayCompare();
    renderCollection(search.value.trim());
}
function displayCompare() {
    const box = document.getElementById("compareResults");
    box.innerHTML = "";
    if (!compareItems.length) {
        box.innerHTML = '<p class="empty-cart">No artifacts selected yet. Choose Compare on any two product cards.</p>';
        return;
    }
    compareItems.forEach(id => {
        const item = products.find(product => product.id === id);
        if (!item) return;
        const card = document.createElement("article");
        card.className = "compare-card";
        card.innerHTML = '<img src="' + item.image + '" alt="' + item.name + '"><h3>' + item.name + '</h3><p><b>Era:</b> ' + item.era + '<br><b>Category:</b> ' + item.category + '<br><b>Details:</b> ' + item.description + '</p><strong>Rs. ' + item.price.toLocaleString() + '</strong>';
        box.appendChild(card);
    });
}
document.getElementById("clearCompare").addEventListener("click", function() {
    compareItems = [];
    displayCompare();
    renderCollection(search.value.trim());
});
function nextQuizQuestion() {
    if (!products.length) return;
    const product = products[Math.floor(Math.random() * products.length)];
    quizAnswer = product.era;
    document.getElementById("quizQuestion").textContent = 'Which historical era is associated with "' + product.name + '"?';
    const eras = [...new Set(products.map(item => item.era))];
    const options = [quizAnswer];
    while (options.length < Math.min(4, eras.length)) {
        const era = eras[Math.floor(Math.random() * eras.length)];
        if (!options.includes(era)) options.push(era);
    }
    options.sort(() => Math.random() - 0.5);
    const area = document.getElementById("quizAnswers");
    area.innerHTML = "";
    options.forEach(era => {
        const button = document.createElement("button");
        button.className = "quiz-answer";
        button.textContent = era;
        button.addEventListener("click", function() {
            area.querySelectorAll("button").forEach(choice => choice.disabled = true);
            if (era === quizAnswer) {
                this.classList.add("correct");
                quizScore++;
                document.getElementById("quizFeedback").textContent = "Correct! Great historical knowledge.";
            } else {
                this.classList.add("wrong");
                document.getElementById("quizFeedback").textContent = "Not quite. The correct era is " + quizAnswer + ".";
                area.querySelectorAll("button").forEach(choice => { if (choice.textContent === quizAnswer) choice.classList.add("correct"); });
            }
            document.getElementById("quizScore").textContent = "Score: " + quizScore;
            $("#quizFeedback").hide().fadeIn(200);
        });
        area.appendChild(button);
    });
    document.getElementById("quizFeedback").textContent = "";
}
document.getElementById("nextQuiz").addEventListener("click", nextQuizQuestion);

 
// Small interactive navigation details.
const progressBar = document.getElementById("readingProgress");
const topButton = document.getElementById("backToTop");
window.addEventListener("scroll", function(){
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    progressBar.style.width = progress + "%";
    topButton.classList.toggle("visible", window.scrollY > 450);
});
topButton.addEventListener("click", function(){
    $("html, body").stop().animate({scrollTop: 0}, 450);
});


// ---------------- IMMERSIVE CURATOR EXPERIENCE ----------------
let spotlightIndex = 0;
let tourTimer = null;
let tourPlaying = false;

function showSpotlight(index, animate = true) {
    if (!products.length) return;
    spotlightIndex = (index + products.length) % products.length;
    const item = products[spotlightIndex];
    const image = document.getElementById("spotlightImage");
    if (animate) $("#spotlightImage").stop(true, true).fadeTo(120, 0.2, function() {
        image.src = item.image;
        image.alt = item.name;
        $(this).fadeTo(260, 1);
    });
    else { image.src = item.image; image.alt = item.name; }
    document.getElementById("spotlightNumber").textContent =
        String(spotlightIndex + 1).padStart(2, "0") + " / " + String(products.length).padStart(2, "0");
    document.getElementById("spotlightEra").textContent = item.era.toUpperCase() + " · CURATOR'S PICK";
    document.getElementById("spotlightTitle").textContent = item.name;
    document.getElementById("spotlightDescription").textContent = item.description;
    document.getElementById("spotlightCategory").textContent = item.category.toUpperCase();
    document.getElementById("spotlightPrice").textContent = "Rs. " + item.price.toLocaleString();
    document.getElementById("spotlightStory").onclick = () => openArtifact(item.id);
    document.getElementById("spotlightMuseum").onclick = () => addToMuseum(item.id);
    document.querySelectorAll(".spotlight-dot").forEach((dot, i) => dot.classList.toggle("active", i === spotlightIndex));
    document.getElementById("tourProgress").style.width = ((spotlightIndex + 1) / products.length * 100) + "%";
}
function buildSpotlightDots() {
    const dots = document.getElementById("spotlightDots");
    dots.innerHTML = "";
    products.forEach((item, index) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "spotlight-dot";
        dot.setAttribute("aria-label", "Show " + item.name);
        dot.addEventListener("click", () => {
            stopGuidedTour();
            showSpotlight(index);
        });
        dots.appendChild(dot);
    });
}
document.getElementById("spotlightPrev").addEventListener("click", () => { stopGuidedTour(); showSpotlight(spotlightIndex - 1); });
document.getElementById("spotlightNext").addEventListener("click", () => { stopGuidedTour(); showSpotlight(spotlightIndex + 1); });
document.getElementById("spotlightRandom").addEventListener("click", () => {
    stopGuidedTour();
    let next = Math.floor(Math.random() * products.length);
    if (products.length > 1 && next === spotlightIndex) next = (next + 1) % products.length;
    showSpotlight(next);
    showToast("A new artifact has entered the spotlight.");
});
function startGuidedTour() {
    if (!products.length || tourPlaying) return;
    tourPlaying = true;
    document.getElementById("vaultExperience").classList.add("playing");
    document.getElementById("tourStart").textContent = "↻ Restart tour";
    document.getElementById("tourStop").disabled = false;
    document.getElementById("tourStatus").textContent = "Now presenting: " + products[spotlightIndex].name;
    tourTimer = setInterval(() => {
        if (spotlightIndex === products.length - 1) {
            stopGuidedTour();
            document.getElementById("tourStatus").textContent = "Tour complete — you explored every exhibit.";
            showToast("Guided tour complete. Excellent exploring!");
            return;
        }
        showSpotlight(spotlightIndex + 1);
        document.getElementById("tourStatus").textContent = "Now presenting: " + products[spotlightIndex].name;
    }, 3500);
}
function stopGuidedTour() {
    if (tourTimer) clearInterval(tourTimer);
    tourTimer = null;
    tourPlaying = false;
    document.getElementById("vaultExperience").classList.remove("playing");
    document.getElementById("tourStart").textContent = "▶ Start tour";
    document.getElementById("tourStop").disabled = true;
    if (products.length) document.getElementById("tourStatus").textContent = "Tour paused · " + (spotlightIndex + 1) + " of " + products.length + " exhibits";
}
document.getElementById("tourStart").addEventListener("click", function() {
    if (tourPlaying) stopGuidedTour();
    if (spotlightIndex === products.length - 1) showSpotlight(0);
    startGuidedTour();
});
document.getElementById("tourStop").addEventListener("click", stopGuidedTour);
