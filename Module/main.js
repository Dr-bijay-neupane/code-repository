import getFinalTotal, { calculateTax, shipping } from "./calculations.js";

const btn = document.getElementById("calcBtn");
const priceInput = document.getElementById("priceInput");
const resultBox = document.getElementById("resultBox");
const taxDisplay = document.getElementById("taxDisplay");
const shippingDisplay = document.getElementById("shippingDisplay");
const totalDisplay = document.getElementById("totalDisplay");
const errorMessage = document.getElementById("errorMessage");

btn.addEventListener("click", () => {
    const price = Number(priceInput.value);

    if (priceInput.value.trim() === "" || !Number.isFinite(price) || price <= 0) {
        errorMessage.textContent = "Please enter a price greater than 0.";
        resultBox.classList.add("hidden");
        priceInput.focus();
        return;
    }

    const taxAmount = calculateTax(price);
    const finalTotal = getFinalTotal(price);

    errorMessage.textContent = "";
    taxDisplay.textContent = "$" + taxAmount.toFixed(2);
    shippingDisplay.textContent = "$" + shipping.toFixed(2);
    totalDisplay.textContent = "$" + finalTotal.toFixed(2);
    resultBox.classList.remove("hidden");
});

priceInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") btn.click();
});