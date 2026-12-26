// Selecting HTML Elements

let loginLink = document.getElementById("loginLink");

let heroLogin = document.getElementById("heroLogin");

let loginOverlay = document.getElementById("loginOverlay");

let closeBtn = document.getElementById("closeBtn");

let loginForm = document.getElementById("loginForm");

let message = document.getElementById("message");


// Open Login Form

function openLogin() {

    loginOverlay.classList.add("active");

    loginOverlay.setAttribute("aria-hidden", "false");

    document.getElementById("username").focus();

}


// Close Login Form

function closeLogin() {

    loginOverlay.classList.remove("active");

    loginOverlay.setAttribute("aria-hidden", "true");

    loginForm.reset();

    message.textContent = "";

}


// Open From Navigation

loginLink.addEventListener("click", openLogin);


// Open From Get Started Button

heroLogin.addEventListener("click", openLogin);


// Close From Close Button

closeBtn.addEventListener("click", closeLogin);


// Close When Clicking Outside

loginOverlay.addEventListener("click", function(event) {

    if (event.target === loginOverlay) {

        closeLogin();

    }

});


// Close With Escape Key

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape" &&
        loginOverlay.classList.contains("active")) {

        closeLogin();

    }

});


// Login Form Submission
loginForm.addEventListener("submit", function(event) {

    event.preventDefault();

    let username = document.getElementById("username").value;

    message.textContent = "Welcome, " + username + "!";

    closeLogin();

});