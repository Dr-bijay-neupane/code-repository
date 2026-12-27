// HERITAGE VAULT
// AJAX loads the archive, Local Storage remembers the bag,
// Session Storage remembers this tab's curator note and search.

// Use a new key so the old electronics-shop cart is not mixed with this collection.
let products = [];
let cart = JSON.parse(localStorage.getItem("heritageCart")) || [];

const search = document.getElementById("search");
const suggestions = document.getElementById("suggestions");
const note = document.getElementById("curatorNote");

// AJAX: load product information from the separate JSON file.
let xhr = new XMLHttpRequest();
xhr.open("GET", "product.json", true);

xhr.onload = function () {
    if (xhr.status === 200) {
        products = JSON.parse(xhr.responseText);
        document.getElementById("loading").style.display = "none";

        displayProducts(products.slice(0, 8));
        displayCart();
        updateStorageStatus();

        // Restore this tab's previous search and curator note.
        search.value = sessionStorage.getItem("heritageSearch") || "";
        note.value = sessionStorage.getItem("curatorNote") || "";

        if (search.value) {
            filterProducts(search.value);
        }
    } else {
        document.getElementById("loading").innerText = "The archive could not be loaded. Please refresh.";
    }
};

xhr.onerror = function () {
    document.getElementById("loading").innerText = "Network error. Please check your connection.";
};

xhr.send();


// Display archive cards with a jQuery fade animation.
function displayProducts(items) {
    let list = document.getElementById("productList");
    list.innerHTML = "";

    if (items.length === 0) {
        list.innerHTML = "<p class='no-results'>No pieces found. Try another keyword.</p>";
        $("#productList").hide().fadeIn(250);
        return;
    }

    items.forEach(product => {
        list.innerHTML += `
            <article class="product">
                <div class="image-wrap">
                    <img class="product-image" src="${product.image}" alt="${product.name}" loading="lazy">
                    <span class="era-tag">${product.era}</span>
                </div>
                <p class="item-category">${product.category}</p>
                <h3>${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-bottom">
                    <strong class="price">Rs. ${product.price.toLocaleString()}</strong>
                    <button onclick="addToCart(${product.id})">Add to bag +</button>
                </div>
            </article>
        `;
    });

    $("#productList").hide().fadeIn(300);
}


// AJAX live search: fetch the JSON archive again while typing.
search.addEventListener("input", function () {
    let word = search.value.trim();
    sessionStorage.setItem("heritageSearch", word);

    if (word === "") {
        $("#suggestions").stop(true, true).fadeOut(100);
        document.getElementById("productHeading").innerText = "Featured collection";
        displayProducts(products.slice(0, 8));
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


// Show matching archive entries under the search field.
function showSuggestions(matches) {
    suggestions.innerHTML = "";

    if (matches.length === 0) {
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
                filterProducts(product.name);
            };

            suggestions.appendChild(item);
        });
    }

    $("#suggestions").stop(true, true).fadeIn(150);
}


// Filter the loaded archive.
function filterProducts(word) {
    let result = products.filter(product =>
        (product.name + " " + product.era + " " + product.category + " " + product.description)
            .toLowerCase().includes(word.toLowerCase())
    );

    document.getElementById("productHeading").innerText =
        word ? "Search results" : "Featured collection";

    displayProducts(word ? result : products.slice(0, 8));
}


// Search button.
document.getElementById("searchButton").addEventListener("click", function () {
    $("#suggestions").stop(true, true).fadeOut(100);
    filterProducts(search.value.trim());
});

// Hide suggestions when clicking outside the search box.
document.addEventListener("click", function (event) {
    if (!event.target.closest(".search-box")) {
        $("#suggestions").stop(true, true).fadeOut(100);
    }
});


// LOCAL STORAGE: save the collection bag between visits.
function addToCart(id) {
    let product = products.find(item => item.id === id);
    if (!product) return;

    let existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    localStorage.setItem("heritageCart", JSON.stringify(cart));
    displayCart();
    updateStorageStatus();
    showToast(product.name + " added to your bag!");
}

function displayCart() {
    let cartItems = document.getElementById("cartItems");
    let count = 0;
    let total = 0;

    cartItems.innerHTML = "";

    if (cart.length === 0) {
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
    updateStorageStatus();
    showToast("Your collection bag has been cleared.");
}

function updateStorageStatus() {
    let count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById("localStatus").innerText =
        count + " item(s) saved in this browser.";
}


// SESSION STORAGE: save the curator note only for this tab session.
note.addEventListener("input", function () {
    sessionStorage.setItem("curatorNote", note.value);
    document.getElementById("sessionStatus").innerText =
        note.value ? "✓ Your note is saved for this tab session." : "Your note is empty.";
});


// Small jQuery toast notification.
function showToast(message) {
    $("#toast").stop(true, true).text(message).fadeIn(180).delay(1400).fadeOut(250);
}