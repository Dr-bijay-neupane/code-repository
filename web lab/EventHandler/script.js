
// Selecting HTML elements

const bin = document.getElementById("myBin");
const binChange = document.getElementById("myBinChange");

const input = document.getElementById("myInput");
const button = document.getElementById("myButton");
const result = document.getElementById("result");


// Change background colour

bin.addEventListener("click", function() {

    document.body.style.backgroundColor = "lightblue";

    console.log("Button was clicked");

});


// Revert background colour

binChange.addEventListener("click", function() {

    document.body.style.backgroundColor = "white";

});


// Send button

button.addEventListener("click", function() {

    result.innerText = input.value;

});


// Press Enter to send

input.addEventListener("keydown", function(e) {

    if (e.key === "Enter") {

        result.innerText = input.value;

    }

});


// Magic button

const btn = document.getElementById("magicBtn");

const messages = [
    "Too Slow! 😈",
    "Over Here! 👋",
    "Missed Me! 💨",
    "Almost! 🤏",
    "Try Again! 😂"
];


btn.addEventListener("click", function() {

    const randomIndex = Math.floor(Math.random() * messages.length);

    console.log(randomIndex);

    btn.innerText = messages[randomIndex];

    btn.style.backgroundColor = getRandomColor();

});


// Random colour function

function getRandomColor() {

    const colors = ["#ff4757", "#2ed573", "#1e90ff", "#ffa502"];

    return colors[Math.floor(Math.random() * colors.length)];

}
