// Load products using AJAX
let products = [];
let cart = JSON.parse(localStorage.getItem("cart")) || [];

let xhr = new XMLHttpRequest();
xhr.open("GET", "product.json", true);

xhr.onload = function () {
    if (xhr.status === 200) {
        products = JSON.parse(xhr.responseText);
        document.getElementById("loading").style.display = "none";

        // Show popular products before the user searches
        displayProducts(products.slice(0, 8));
        displayCart();

        // Restore the previous search in this tab
        search.value = sessionStorage.getItem("search") || "";
        if (search.value) {
            filterProducts(search.value);
        }
    } else {
        document.getElementById("loading").innerText = "Could not load products.";
    }
};

xhr.onerror = function () {
    document.getElementById("loading").innerText = "Network error. Please try again.";
};

xhr.send();


// Display product cards
function displayProducts(items) {
    let list = document.getElementById("productList");
    list.innerHTML = "";

    if (items.length === 0) {
        list.innerHTML = "<p>No products found. Try another search.</p>";
        $("#productList").hide().fadeIn(250);
        return;
    }

    items.forEach(product => {
        list.innerHTML += `
            <div class="product">
                <img class="product-image" src="${product.image}" alt="${product.name}">
                <h3>${product.name}</h3>
                <p>Rs. ${product.price.toLocaleString()}</p>
                <button onclick="addToCart(${product.id})">Add to Cart</button>
            </div>
        `;
    });

    // jQuery fade-in animation for product cards
    $("#productList").hide().fadeIn(250);
}


// AJAX live search recommendations
const search = document.getElementById("search");
const suggestions = document.getElementById("suggestions");

search.addEventListener("input", function () {
    let word = search.value.trim();
    sessionStorage.setItem("search", word);

    if (word === "") {
        $("#suggestions").stop(true, true).fadeOut(100);
        displayProducts(products.slice(0, 8));
        document.getElementById("productHeading").innerText = "Popular products";
        return;
    }

    // Make a new AJAX request while the user types
    let request = new XMLHttpRequest();
    request.open("GET", "product.json", true);

    request.onload = function () {
        if (request.status === 200) {
            let allProducts = JSON.parse(request.responseText);

            let matches = allProducts.filter(product =>
                product.name.toLowerCase().includes(word.toLowerCase())
            );

            showSuggestions(matches);
        }
    };

    request.send();
});


// Show matching names below the search box
function showSuggestions(matches) {
    suggestions.innerHTML = "";

    if (matches.length === 0) {
        suggestions.innerHTML = '<div class="suggestion">No matching products</div>';
        $("#suggestions").stop(true, true).fadeIn(150);
        return;
    }

    matches.forEach(product => {
        let item = document.createElement("div");
        item.className = "suggestion";
        item.textContent = product.name;

        item.onclick = function () {
            search.value = product.name;
            sessionStorage.setItem("search", product.name);
            suggestions.style.display = "none";
            filterProducts(product.name);
        };

        suggestions.appendChild(item);
    });

    suggestions.style.display = "block";
}


// Filter products shown on the page
function filterProducts(word) {
    if (word === "") {
        document.getElementById("productHeading").innerText = "Popular products";
        displayProducts(products.slice(0, 8));
        return;
    }

    let result = products.filter(product =>
        product.name.toLowerCase().includes(word.toLowerCase())
    );

    document.getElementById("productHeading").innerText = "Search results";
    displayProducts(result);
}


// Search button
document.getElementById("searchButton").addEventListener("click", function () {
    suggestions.style.display = "none";
    filterProducts(search.value.trim());
});


// Hide suggestions when clicking elsewhere
document.addEventListener("click", function (event) {
    if (!event.target.closest(".search-box")) {
        suggestions.style.display = "none";
    }
});


// LOCAL STORAGE: Shopping cart
function addToCart(id) {
    let product = products.find(item => item.id === id);
    let existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    localStorage.setItem("cart", JSON.stringify(cart));
    displayCart();
}

function displayCart() {
    let cartItems = document.getElementById("cartItems");
    let count = 0;
    let total = 0;

    cartItems.innerHTML = "";

    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Your cart is empty. Add something you like!</p>';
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
    localStorage.removeItem("cart");
    displayCart();
}


// SESSION STORAGE: Delivery note
const note = document.getElementById("deliveryNote");
note.value = sessionStorage.getItem("note") || "";

note.addEventListener("input", function () {
    sessionStorage.setItem("note", note.value);
});
