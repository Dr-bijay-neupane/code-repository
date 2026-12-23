let loginLink = document.getElementById("loginLink");

let loginForm = document.getElementById("loginForm");

let submitBtn = document.getElementById("submitBtn");


loginLink.addEventListener("click", function() {
    loginForm.style.display = "block";
});


submitBtn.addEventListener("click", function() {
    loginForm.style.display = "none";
});