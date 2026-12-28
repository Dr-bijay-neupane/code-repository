// HERITAGE VAULT — AJAX archive, Local Storage collections, Session Storage visit state and jQuery motion.
let products = [],
  cart = JSON.parse(localStorage.getItem("heritageCart") || "[]"),
  favorites = JSON.parse(localStorage.getItem("heritageFavorites") || "[]"),
  museum = JSON.parse(localStorage.getItem("heritageMuseum") || "[]");
let era = "all",
  savedOnly = false,
  showAll = false,
  modalProduct = null,
  quizScore = 0,
  quizAnswer = null,
  detectiveAnswer = null,
  mystery = null;
const $id = (id) => document.getElementById(id);
const search = $id("search");
const escapeHTML = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const money = (value) => "Rs. " + Number(value).toLocaleString();
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
function toast(message) {
  $("#toast")
    .stop(true, true)
    .text(message)
    .fadeIn(150)
    .delay(1500)
    .fadeOut(250);
}
function loadArchive() {
  const xhr = new XMLHttpRequest();
  xhr.open("GET", "product.json", true);
  xhr.onload = () => {
    if (xhr.status >= 200 && xhr.status < 300) {
      try {
        products = JSON.parse(xhr.responseText);
        $id("loading").style.display = "none";
        initArchive();
      } catch (e) {
        $id("loading").textContent = "The archive data could not be read.";
      }
    } else
      $id("loading").textContent = "Archive unavailable. Refresh to try again.";
  };
  xhr.onerror = () =>
    ($id("loading").textContent = "Network error. Check your connection.");
  xhr.send();
}
function initArchive() {
  $id("archiveCount").textContent = products.length + " OBJECTS";
  search.value = sessionStorage.getItem("heritageSearch") || "";
  buildEraFilters();
  buildTimeline();
  renderCollection(search.value);
  renderCart();
  renderMuseum();
  initDetective();
  initMystery();
  nextQuestion();
  $id("favoriteCount").textContent = favorites.length;
}
function buildEraFilters() {
  const eras = [...new Set(products.map((p) => p.era))];
  $id("eraFilters").innerHTML =
    '<button class="era-chip active" data-era="all">Everything <span>↗</span></button>' +
    eras
      .map(
        (item) =>
          '<button class="era-chip" data-era="' +
          escapeHTML(item) +
          '">' +
          escapeHTML(item) +
          " <span>↗</span></button>",
      )
      .join("");
  $id("eraFilters").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-era]");
    if (!btn) return;
    era = btn.dataset.era;
    $id("eraFilters")
      .querySelectorAll("button")
      .forEach((b) => b.classList.toggle("active", b === btn));
    renderCollection(search.value);
  });
}
function renderCollection(term = "") {
  let list = products.filter(
    (p) =>
      (p.name + " " + p.era + " " + p.category + " " + p.description)
        .toLowerCase()
        .includes(term.toLowerCase()) &&
      (era === "all" || p.era === era) &&
      (!savedOnly || favorites.includes(p.id)),
  );
  const sort = $id("sortProducts").value;
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  const isDefault = !term && !savedOnly && era === "all" && !showAll;
  if (isDefault) list = list.slice(0, 8);
  $id("resultLabel").textContent = savedOnly
    ? "YOUR SAVED OBJECTS"
    : era !== "all"
      ? era.toUpperCase() + " COLLECTION"
      : term
        ? "SEARCH RESULTS"
        : "SHOWING " + (isDefault ? "FEATURED" : "ALL") + " OBJECTS";
  $id("showAll").style.display = isDefault ? "block" : "none";
  $id("showAll").textContent = "VIEW ALL " + products.length + " OBJECTS ↓";
  $id("productList").innerHTML = list.length
    ? list
        .map(
          (p, i) =>
            '<article class="object-card" data-id="' +
            p.id +
            '"><div class="object-image"><img src="' +
            escapeHTML(p.image) +
            '" alt="' +
            escapeHTML(p.name) +
            '" loading="lazy"><span class="object-index">OBJECT / ' +
            String(products.indexOf(p) + 1).padStart(2, "0") +
            '</span><button class="save-object ' +
            (favorites.includes(p.id) ? "saved" : "") +
            '" data-save="' +
            p.id +
            '" aria-label="Save item">' +
            (favorites.includes(p.id) ? "♥" : "♡") +
            '</button></div><div class="object-info"><div class="object-meta"><span>' +
            escapeHTML(p.category).toUpperCase() +
            "</span><span>" +
            escapeHTML(p.era).toUpperCase() +
            "</span></div><h3>" +
            escapeHTML(p.name) +
            "</h3><p>" +
            escapeHTML(p.description) +
            '</p><div class="object-foot"><strong>' +
            money(p.price) +
            '</strong><button data-story="' +
            p.id +
            '">OPEN OBJECT ↗</button></div><button class="card-museum-add" data-museum-add="' +
            p.id +
            '">＋ ADD TO MY MUSEUM</button></div></article>',
        )
        .join("")
    : '<p class="no-results">Nothing in this cabinet matches that search. Try another clue.</p>';
  $("#productList .object-card").each(function (i) {
    $(this).css("animation-delay", i * 45 + "ms");
  });
}
$id("productList").addEventListener("click", (event) => {
  const saveBtn = event.target.closest("[data-save]");
  if (saveBtn) {
    event.stopPropagation();
    toggleFavorite(Number(saveBtn.dataset.save));
    return;
  }
  const museumBtn = event.target.closest("[data-museum-add]");
  if (museumBtn) {
    event.stopPropagation();
    addMuseum(Number(museumBtn.dataset.museumAdd));
    return;
  }
  const story = event.target.closest("[data-story]");
  const card = event.target.closest(".object-card");
  if (story || card)
    openStory(Number((story || card).dataset.story || card.dataset.id));
});
function toggleFavorite(id) {
  favorites = favorites.includes(id)
    ? favorites.filter((x) => x !== id)
    : [...favorites, id];
  save("heritageFavorites", favorites);
  $id("favoriteCount").textContent = favorites.length;
  renderCollection(search.value);
  toast(
    favorites.includes(id)
      ? "Saved to your field notes"
      : "Removed from saved objects",
  );
}
$id("favoritesToggle").addEventListener("click", () => {
  savedOnly = !savedOnly;
  $id("favoritesToggle").classList.toggle("active", savedOnly);
  $id("favoritesToggle").innerHTML =
    (savedOnly ? "↩ ALL OBJECTS" : "♡ SAVED") +
    " <span>" +
    favorites.length +
    "</span>";
  renderCollection(search.value);
});
$id("sortProducts").addEventListener("change", () =>
  renderCollection(search.value),
);
$id("showAll").addEventListener("click", () => {
  showAll = true;
  renderCollection(search.value);
  $id("showAll").style.display = "none";
});
search.addEventListener("input", () => {
  sessionStorage.setItem("heritageSearch", search.value);
  renderCollection(search.value);
  showSuggestions(search.value);
});
$id("clearSearch").addEventListener("click", () => {
  search.value = "";
  sessionStorage.removeItem("heritageSearch");
  $("#suggestions").fadeOut(100);
  renderCollection("");
});
function showSuggestions(term) {
  const box = $id("suggestions");
  if (!term) {
    $(box).stop(true, true).fadeOut(100);
    return;
  }
  const matches = products
    .filter((p) =>
      (p.name + " " + p.era + " " + p.category)
        .toLowerCase()
        .includes(term.toLowerCase()),
    )
    .slice(0, 5);
  box.innerHTML =
    matches
      .map(
        (p) =>
          '<div class="suggestion" data-suggest="' +
          p.id +
          '">' +
          escapeHTML(p.name) +
          " <small>· " +
          escapeHTML(p.era) +
          "</small></div>",
      )
      .join("") || '<div class="suggestion">No matching object</div>';
  $(box).stop(true, true).fadeIn(120);
}
$id("suggestions").addEventListener("click", (event) => {
  const row = event.target.closest("[data-suggest]");
  if (!row) return;
  const p = products.find((x) => x.id === Number(row.dataset.suggest));
  search.value = p.name;
  sessionStorage.setItem("heritageSearch", p.name);
  $("#suggestions").fadeOut(100);
  renderCollection(p.name);
});
document.addEventListener("click", (event) => {
  if (!event.target.closest(".search-field")) $("#suggestions").fadeOut(100);
});
function openStory(id) {
  modalProduct = products.find((p) => p.id === id);
  if (!modalProduct) return;
  $id("modalImage").src = modalProduct.image;
  $id("modalImage").alt = modalProduct.name;
  $id("modalEra").textContent =
    modalProduct.era + " · " + modalProduct.category;
  $id("modalTitle").textContent = modalProduct.name;
  $id("modalDescription").textContent =
    modalProduct.description +
    " This decorative collectible is inspired by historical design; it is not an authenticated original.";
  $id("modalPrice").textContent = money(modalProduct.price);
  $("#artifactModal")
    .css("display", "flex")
    .hide()
    .fadeIn(180)
    .attr("aria-hidden", "false");
}
function closeStory() {
  $("#artifactModal").fadeOut(130).attr("aria-hidden", "true");
}
$id("closeModal").addEventListener("click", closeStory);
$id("artifactModal").addEventListener("click", (e) => {
  if (e.target === $id("artifactModal")) closeStory();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeStory();
});
$id("modalAdd").addEventListener("click", () => {
  if (modalProduct) addCart(modalProduct.id);
  closeStory();
});
function addCart(id) {
  const p = products.find((x) => x.id === id);
  if (!p) return;
  const existing = cart.find((x) => x.id === id);
  if (existing) existing.quantity++;
  else cart.push({ ...p, quantity: 1 });
  save("heritageCart", cart);
  renderCart();
  toast(p.name + " added to your bag");
}
function renderCart() {
  const count = cart.reduce((n, p) => n + p.quantity, 0),
    total = cart.reduce((n, p) => n + p.price * p.quantity, 0);
  $id("cartCount").textContent = count;
  $id("cartItems").innerHTML = cart.length
    ? cart
        .map(
          (p) =>
            '<div class="bag-item"><span>' +
            escapeHTML(p.name) +
            " × " +
            p.quantity +
            "</span><span>" +
            money(p.price * p.quantity) +
            ' <button data-remove-cart="' +
            p.id +
            '">REMOVE</button></span></div>',
        )
        .join("")
    : '<p class="bag-empty">Your bag is empty.</p>';
  $id("total").textContent = money(total);
}
$id("cartItems").addEventListener("click", (e) => {
  const b = e.target.closest("[data-remove-cart]");
  if (!b) return;
  cart = cart.filter((p) => p.id !== Number(b.dataset.removeCart));
  save("heritageCart", cart);
  renderCart();
});
$id("clearCart").addEventListener("click", () => {
  cart = [];
  save("heritageCart", cart);
  renderCart();
  toast("Collection bag cleared");
});
$id("openBag").addEventListener("click", () =>
  $id("collectionBag").scrollIntoView({ behavior: "smooth" }),
);
$id("randomPick").addEventListener("click", () => {
  if (!products.length) return;
  const p = products[Math.floor(Math.random() * products.length)];
  openStory(p.id);
});
function buildTimeline() {
  const eras = [...new Set(products.map((p) => p.era))];
  $id("timelineTrack").innerHTML = eras
    .map(
      (e, i) =>
        '<button class="timeline-point ' +
        (!i ? "active" : "") +
        '" data-period="' +
        escapeHTML(e) +
        '"><strong>' +
        String(i + 1).padStart(2, "0") +
        "</strong><span>" +
        escapeHTML(e) +
        "</span></button>",
    )
    .join("");
  $id("timelineTrack").addEventListener("click", (e) => {
    const b = e.target.closest("[data-period]");
    if (!b) return;
    $id("timelineTrack")
      .querySelectorAll("button")
      .forEach((x) => x.classList.toggle("active", x === b));
    const items = products.filter((p) => p.era === b.dataset.period);
    $id("timelineDetail").querySelector("h3").textContent = b.dataset.period;
    $id("timelineDetail").querySelector("p").textContent =
      items.length + " object(s) from this period are waiting in the archive.";
    $id("timelineExplore").dataset.era = b.dataset.period;
  });
}
$id("timelineExplore").addEventListener("click", () => {
  const chosen = $id("timelineExplore").dataset.era;
  if (!chosen) return;
  era = chosen;
  $id("eraFilters")
    .querySelectorAll("button")
    .forEach((b) => b.classList.toggle("active", b.dataset.era === era));
  renderCollection(search.value);
  $id("collection").scrollIntoView({ behavior: "smooth" });
});
function initDetective() {
  newDetective();
}
function newDetective() {
  if (!products.length) return;
  detectiveAnswer = products[Math.floor(Math.random() * products.length)];
  let options = [detectiveAnswer];
  while (options.length < Math.min(4, products.length)) {
    const p = products[Math.floor(Math.random() * products.length)];
    if (!options.some((x) => x.id === p.id)) options.push(p);
  }
  options.sort(() => Math.random() - 0.5);
  $id("detectiveClue").textContent =
    "Clue: " + detectiveAnswer.description + " Which object am I looking for?";
  $id("detectiveOptions").innerHTML = options
    .map(
      (p) =>
        '<button data-answer="' +
        p.id +
        '">' +
        escapeHTML(p.name) +
        "</button>",
    )
    .join("");
  $id("detectiveFeedback").textContent = "";
}
$id("detectiveOptions").addEventListener("click", (e) => {
  const b = e.target.closest("[data-answer]");
  if (!b || !detectiveAnswer) return;
  $id("detectiveOptions")
    .querySelectorAll("button")
    .forEach((x) => {
      x.disabled = true;
      if (Number(x.dataset.answer) === detectiveAnswer.id)
        x.classList.add("correct");
    });
  if (Number(b.dataset.answer) === detectiveAnswer.id) {
    $id("detectiveFeedback").textContent =
      "Correct — you identified " + detectiveAnswer.name + ".";
  } else {
    $id("detectiveFeedback").textContent =
      "Not quite. The object was " + detectiveAnswer.name + ".";
    b.classList.add("wrong");
  }
});
$id("newMystery").addEventListener("click", newDetective);
function nextQuestion() {
  if (!products.length) return;
  const p = products[Math.floor(Math.random() * products.length)];
  quizAnswer = p.era;
  $id("quizQuestion").textContent =
    'Which period is associated with "' + p.name + '"?';
  const eras = [...new Set(products.map((x) => x.era))],
    options = [quizAnswer];
  while (options.length < Math.min(4, eras.length)) {
    const x = eras[Math.floor(Math.random() * eras.length)];
    if (!options.includes(x)) options.push(x);
  }
  options.sort(() => Math.random() - 0.5);
  $id("quizAnswers").innerHTML = options
    .map(
      (x) =>
        '<button data-quiz="' +
        escapeHTML(x) +
        '">' +
        escapeHTML(x) +
        "</button>",
    )
    .join("");
  $id("quizFeedback").textContent = "";
}
$id("quizAnswers").addEventListener("click", (e) => {
  const b = e.target.closest("[data-quiz]");
  if (!b || b.disabled) return;
  $id("quizAnswers")
    .querySelectorAll("button")
    .forEach((x) => {
      x.disabled = true;
      if (x.dataset.quiz === quizAnswer) x.classList.add("correct");
    });
  if (b.dataset.quiz === quizAnswer) {
    quizScore++;
    $id("quizFeedback").textContent = "That's right. Nicely observed.";
  } else {
    b.classList.add("wrong");
    $id("quizFeedback").textContent = "The answer was " + quizAnswer + ".";
  }
  $id("quizScore").textContent = quizScore + " CORRECT";
});
$id("nextQuiz").addEventListener("click", nextQuestion);
function initMystery() {
  const id = sessionStorage.getItem("vaultMysteryId");
  mystery = products.find((p) => p.id === Number(id));
  if (!mystery) {
    mystery = products[Math.floor(Math.random() * products.length)];
    sessionStorage.setItem("vaultMysteryId", mystery.id);
    sessionStorage.removeItem("vaultMysteryOpen");
  }
  if (sessionStorage.getItem("vaultMysteryOpen") === "yes")
    revealMystery(false);
}
function revealMystery(animate = true) {
  if (!mystery) return;
  $id("mysteryContent").innerHTML =
    "<span>✳</span><strong>" +
    escapeHTML(mystery.name) +
    "</strong><small>" +
    escapeHTML(mystery.era) +
    "</small>";
  $id("revealMystery").textContent = "THE SEAL IS BROKEN ✓";
  sessionStorage.setItem("vaultMysteryOpen", "yes");
  if (animate) $("#mysteryContent").hide().fadeIn(300);
}
$id("revealMystery").addEventListener("click", () => revealMystery(true));
function renderMuseum() {
  const name = localStorage.getItem("heritageMuseumName") || "";
  $id("museumName").value = name;
  $id("museumCount").textContent = museum.length + " OBJECTS COLLECTED";
  $id("museumProgress").style.width =
    Math.min(100, (museum.length / 12) * 100) + "%";
  const items = museum
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);
  $id("museumItems").innerHTML = items.length
    ? items
        .map(
          (p) =>
            '<article class="museum-item"><img src="' +
            escapeHTML(p.image) +
            '" alt="' +
            escapeHTML(p.name) +
            '"><strong>' +
            escapeHTML(p.name) +
            "</strong><small>" +
            escapeHTML(p.era) +
            '</small><button class="museum-remove" data-remove-museum="' +
            p.id +
            '">REMOVE ×</button></article>',
        )
        .join("")
    : '<div class="museum-empty"><span>＋</span><p>Your display is waiting.</p><small>Add objects from the archive to begin.</small></div>';
}
function addMuseum(id) {
  if (museum.includes(id)) {
    toast("Already in your display case");
    return;
  }
  museum.push(id);
  save("heritageMuseum", museum);
  renderMuseum();
  toast("Object added to your museum");
}

$id("museumItems").addEventListener("click", (e) => {
  const b = e.target.closest("[data-remove-museum]");
  if (!b) return;
  museum = museum.filter((id) => id !== Number(b.dataset.removeMuseum));
  save("heritageMuseum", museum);
  renderMuseum();
});
$id("museumName").addEventListener("input", (e) =>
  localStorage.setItem("heritageMuseumName", e.target.value),
);
$id("menuToggle").addEventListener("click", () =>
  $id("mainNav")?.classList.toggle("open"),
);
loadArchive();
