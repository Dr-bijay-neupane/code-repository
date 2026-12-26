
// =====================================
// AJAX: LOAD PRODUCTS FROM JSON FILE
// =====================================

let products = [];

let xhr = new XMLHttpRequest();

xhr.open("GET", "products.json", true);

xhr.onload = function() {

    if (xhr.status === 200) {

        // Convert JSON data into JavaScript objects
        products = JSON.parse(xhr.responseText);

        // Hide loading message
        document.getElementById("loading").style.display = "none";

        // Display products
        displayProducts(products);

        // Display previously saved cart
        displayCart();

    } else {

        document.getElementById("loading").innerText =
            "Unable to load products!";

    }

};

xhr.onerror = function() {

    document.getElementById("loading").innerText =
        "Network error!";

};

xhr.send();


// =====================================
// DISPLAY PRODUCTS
// =====================================

function displayProducts(items) {

    let productList = document.getElementById("productList");

    productList.innerHTML = "";

    if (items.length === 0) {

        productList.innerHTML = "<p>No products found!</p>";

        return;
    }

    items.forEach(product => {

        productList.innerHTML += `
            <div class="product">

                <div class="emoji">${product.emoji}</div>

                <h3>${product.name}</h3>

                <p>Rs. ${product.price}</p>

                <button onclick="addToCart(${product.id})">
                    Add to Cart
                </button>

            </div>
        `;

    });

}


// =====================================
// LOCAL STORAGE: SHOPPING CART
// =====================================

// Retrieve saved cart from local storage

let cart = JSON.parse(localStorage.getItem("cart")) || [];


// Add products to cart

function addToCart(id) {

    let product = products.find(p => p.id === id);

    if (!product) return;

    let existing = cart.find(item => item.id === id);

    if (existing) {

        existing.quantity++;

    } else {

        cart.push({...product, quantity: 1});

    }

    // Save cart in local storage

    localStorage.setItem("cart", JSON.stringify(cart));

    displayCart();

}


// Display cart items

function displayCart() {

    let cartItems = document.getElementById("cartItems");

    let count = 0;

    let total = 0;

    cartItems.innerHTML = "";

    cart.forEach(item => {

        count += item.quantity;

        total += item.price * item.quantity;

        cartItems.innerHTML += `
            <div class="cart-item">

                <span>
                    ${item.name} x ${item.quantity}
                </span>

                <span>
                    Rs. ${item.price * item.quantity}
                </span>

            </div>
        `;

    });

    document.getElementById("cartCount").innerText = count;

    document.getElementById("total").innerText =
        "Total: Rs. " + total;

}


// Clear shopping cart

function clearCart() {

    cart = [];

    localStorage.removeItem("cart");

    displayCart();

}


// =====================================
// SESSION STORAGE: SEARCH AND NOTES
// =====================================

const search = document.getElementById("search");

const note = document.getElementById("deliveryNote");


// Restore previously entered data

search.value = sessionStorage.getItem("search") || "";

note.value = sessionStorage.getItem("note") || "";


// Save search text while typing

search.addEventListener("input", function() {

    sessionStorage.setItem("search", search.value);

    // Filter products

    let result = products.filter(p =>
        p.name.toLowerCase().includes(search.value.toLowerCase())
    );

    displayProducts(result);

});


// Save delivery note while typing

note.addEventListener("input", function() {

    sessionStorage.setItem("note", note.value);

});
