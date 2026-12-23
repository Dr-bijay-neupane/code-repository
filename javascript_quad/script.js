let box1 = document.getElementById("box1");
let box2 = document.getElementById("box2");
let box3 = document.getElementById("box3");
let box4 = document.getElementById("box4");

box1.addEventListener("mouseenter", function() {
    box1.style.backgroundColor = "red";
});

box2.addEventListener("mouseenter", function() {
    box2.style.backgroundColor = "blue";
});

box3.addEventListener("mouseenter", function() {
    box3.style.backgroundColor = "green";
});

box4.addEventListener("mouseenter", function() {
    box4.style.backgroundColor = "yellow";
});

let boxes = document.querySelectorAll(".box");

boxes.forEach(function(box) {
    box.addEventListener("mouseleave", function() {
        box.style.backgroundColor = "white";
    });
});