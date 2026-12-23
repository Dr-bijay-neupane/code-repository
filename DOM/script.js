let element = document.createElement("H1");

element.className = "Title";

element.appendChild(document.createTextNode("Hello"));

document.querySelector(".main").appendChild(element);


// Creating container div
let elementContainerdiv = document.createElement("div");

elementContainerdiv.className = "container";

document.querySelector(".main").appendChild(elementContainerdiv);


// Creating H2 heading
let elementHeadingH2 = document.createElement("H2");

elementHeadingH2.appendChild(document.createTextNode("Login Form"));

document.querySelector(".container").appendChild(elementHeadingH2);


// Creating username label
let label_user = document.createElement("LABEL");

label_user.appendChild(document.createTextNode("Username"));

document.querySelector(".container").appendChild(label_user);


document.querySelector(".container").appendChild(document.createElement("br"));

// Creating username input
let input_user = document.createElement("input");

input_user.type = "text";

document.querySelector(".container").appendChild(input_user);

document.querySelector(".container").appendChild(document.createElement("br"));


let label_password = document.createElement("LABEL");

label_password.appendChild(document.createTextNode("Password"));

document.querySelector(".container").appendChild(label_password);




let input_password = document.createElement("input");

input_password.type = "password";

document.querySelector(".container").appendChild(input_password);


// Creating button
var x = document.createElement("BUTTON");

x.appendChild(document.createTextNode("Login"));

document.querySelector(".container").appendChild(x);


let text = document.querySelector(".text");
text.innerText = "hehe";