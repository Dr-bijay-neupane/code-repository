// MAIN DATA: this array receives all artifact records after product.json loads.
let items = [];
const log = []; // Internal request diagnostics

// ---------- Storage helpers ----------
// Read saved JSON safely. If a key is missing or invalid, use its fallback value.
const read = (store, key, fallback) => {
  try {
    return JSON.parse(store.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
// Convert a JavaScript value to JSON before saving it in browser storage.
const write = (store, key, value) => {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    log.push("Storage unavailable: " + key);
    return false;
  }
};
let favs = read(localStorage, "favs", []);
let bag = read(localStorage, "bag", []);
if (!Array.isArray(favs)) favs = [];
if (!Array.isArray(bag)) bag = [];

// ---------- AJAX 1: load our JSON file ----------
// AJAX: request artifact data without reloading the webpage.
$.getJSON("product.json")
  .done((data) => {
    items = data;
    log.push("GET product.json: " + data.length + " artifacts");
    start();
  })
  .fail(() => {
    items = BACKUP;
    log.push(
      "product.json was blocked, so the backup in data.js was used. Use Live Server to demonstrate AJAX.",
    );
    start();
  });

// ---------- AJAX 2: fetch each real photograph from Wikipedia ----------
// Cache photo requests so the same artifact photo is not downloaded repeatedly.
const photos = {};
// Try Wikipedia's summary API first; use Wikimedia Commons if no thumbnail is available.
function loadPhoto(item) {
  if (!photos[item.id]) {
    const url =
      "https://en.wikipedia.org/api/rest_v1/page/summary/" +
      encodeURIComponent(item.wiki);
    photos[item.id] = $.getJSON(url).then(
      (d) => {
        log.push("GET " + item.wiki);
        return d.thumbnail
          ? d.thumbnail.source.replace(/\/\d+px-/, "/500px-")
          : searchPhoto(item);
      },
      () => searchPhoto(item),
    );
  }
  return photos[item.id];
}
// Backup: search Wikimedia Commons when an article has no photograph
// Fallback AJAX request: search Wikimedia Commons for an artifact image.
function searchPhoto(item) {
  return $.getJSON("https://commons.wikimedia.org/w/api.php", {
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrnamespace: 6,
    gsrlimit: 1,
    gsrsearch:
      "filetype:bitmap " +
      item.wiki +
      " camera".repeat(item.category === "Cameras"),
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: 500,
  }).then((d) => {
    log.push("GET Commons: " + item.name);
    const pages = d.query && d.query.pages ? Object.values(d.query.pages) : [];
    return pages[0]?.imageinfo?.[0]?.thumburl || "";
  });
}
// Return the HTML for an image. data-id lets fill() match it to its artifact.
function img(item) {
  return `<img class="photo" data-id="${item.id}" alt="${$("<div>").text(item.name).html()}" loading="lazy">`;
}
// Find images that do not have a src yet, fetch their photos, then display them.
function fill() {
  $("img[data-id]:not([src])").each(function () {
    const el = $(this),
      item = items.find((i) => i.id === el.data("id"));
    if (!item) {
      el.replaceWith("<p>Photograph unavailable.</p>");
      return;
    }
    loadPhoto(item)
      .then((src) => {
        if (!src) {
          el.replaceWith("<p>Photograph unavailable.</p>");
          return;
        }
        el.one("error", () => el.replaceWith("<p>Photograph unavailable.</p>"));
        el.hide().attr("src", src).fadeIn(500);
      })
      .catch(() => el.replaceWith("<p>Photograph unavailable.</p>"));
  });
}

// STARTUP: prepare filters, restore session settings, build featured content, and render sections.
function start() {
  [...new Set(items.map((i) => i.category))].forEach((c) =>
    $("#category").append(`<option>${c}</option>`),
  );
  // Session storage: filters survive a refresh, but not closing the tab
  const f = read(sessionStorage, "filters", {});
  $("#search").val(f.search || "");
  $("#category").val(f.category || "");
  $("#era").val(f.era || "");
  $("#sort").val(f.sort || "id");
  const feature = items.find((i) => i.name === "Rosetta Stone");
  // Interactive hero: explore the three writing systems found on the Rosetta Stone.
  $("#featured").html(`
    ${img(feature)}
    <figcaption>${feature.name} <span>· ${feature.period}</span></figcaption>
    <div class="stone-explorer" aria-label="Explore the Rosetta Stone inscriptions">
      <p class="explorer-label">THREE SCRIPTS · ONE DECREE</p>
      <div class="script-tabs" role="group" aria-label="Choose an inscription">
        <button type="button" data-script="hieroglyphic" aria-pressed="true">Hieroglyphic</button>
        <button type="button" data-script="demotic" aria-pressed="false">Demotic</button>
        <button type="button" data-script="greek" aria-pressed="false">Ancient Greek</button>
      </div>
      <p id="scriptNote" aria-live="polite">Formal picture-sign writing used for important religious and royal texts.</p>
      <button type="button" class="stone-more" data-stone-open>Explore the artifact <span>↗</span></button>
    </div>`);
  const scriptNotes = {
    hieroglyphic:
      "Formal picture-sign writing used for important religious and royal texts.",
    demotic:
      "A quicker, everyday Egyptian script used in documents and administration.",
    greek:
      "Ancient Greek, readable to many scholars, helped unlock the meaning of the other two scripts.",
  };
  $("#featured [data-script]").on("click", function () {
    const script = $(this).data("script");
    $("#featured [data-script]").attr("aria-pressed", false);
    $(this).attr("aria-pressed", true);
    $("#scriptNote").text(scriptNotes[script]);
  });
  $("#featured [data-stone-open]").on("click", () => openItem(feature.id));
  $("#rareList").html(
    ["Antikythera mechanism", "Lion Capital of Ashoka", "Diamond Sutra"]
      .map((n) => {
        const i = items.find((x) => x.name === n);
        return `<button data-view="${i.id}">${img(i)}<h3>${i.name}</h3><p>${i.description}</p></button>`;
      })
      .join(""),
  );
  render();
  counts();
  quiz();
  timeline("");
}

// ---------- Search, filters and sorting work together ----------
// COLLECTION RENDERING: apply search + filters + sorting, then rebuild the gallery.
function render() {
  const f = {
    search: $("#search").val(),
    category: $("#category").val(),
    era: $("#era").val(),
    sort: $("#sort").val(),
  };
  write(sessionStorage, "filters", f);
  const q = f.search.toLowerCase();
  // Keep only artifacts that match the search text, category, and historical era.
  const list = items.filter(
    (i) =>
      (i.name + i.origin + i.story).toLowerCase().includes(q) &&
      (!f.category || i.category === f.category) &&
      (!f.era || i.era === f.era),
  );
  // Sort the filtered artifacts according to the selected option.
  list.sort((a, b) =>
    f.sort === "name"
      ? a.name.localeCompare(b.name)
      : f.sort === "significance"
        ? b.significance - a.significance
        : f.sort === "year"
          ? a.year - b.year
          : a.id - b.id,
  );
  $("#status").text(
    list.length
      ? list.length + " artifacts on display"
      : "Nothing matches. Try another word or choose all periods.",
  );
  $("#gallery").html(list.map(card).join(""));
  fill();
}
// Create the Favourite and Add to bag buttons for one artifact.
function buttons(i) {
  return `<div class="actions">
    <button data-fav="${i.id}" aria-pressed="${favs.includes(i.id)}">${favs.includes(i.id) ? "Favourited" : "Favourite"}</button>
    <button data-bag="${i.id}" aria-pressed="${bag.includes(i.id)}">${bag.includes(i.id) ? "In bag" : "Add to bag"}</button></div>`;
}
// Build one collection card by combining its details, image, and action buttons.
function card(i) {
  return `<article class="piece"><button data-view="${i.id}">${img(i)}<h3>${i.name}</h3><p>${i.period}, ${i.origin}</p></button>${buttons(i)}</article>`;
}
// Update the small number indicators beside the saved-items and bag controls.
function counts() {
  $("#favCount").text(favs.length);
  $("#bagCount").text(bag.length);
}

// ---------- Modal ----------
// Put supplied HTML inside the dialog and open it if it is currently closed.
function show(html) {
  $("#modalBody").html(html);
  const m = $("#modal")[0];
  if (!m.open) m.showModal();
  fill();
}
// Open one artifact's full story and record that it was viewed in this tab session.
function openItem(id) {
  const i = items.find((x) => x.id === id);
  const seen = read(sessionStorage, "viewed", []);
  if (!seen.includes(id)) write(sessionStorage, "viewed", [...seen, id]);
  show(`${img(i)}<h2>${i.name}</h2><p>${i.category}. ${i.period}. ${i.origin}.</p>
    <p>Historical significance: ${i.significance} out of 5 (curator's estimate)</p><p><strong>${i.description}</strong></p><p>${i.story}</p>${buttons(i)}`);
}
// Show all artifacts whose IDs are in the selected saved list.
function openList(title, ids) {
  show(
    `<h2>${title}</h2>` +
      (ids.length
        ? items
            .filter((i) => ids.includes(i.id))
            .map(card)
            .join("")
        : "<p>Nothing saved yet. Add an artifact from the collection.</p>"),
  );
}

// ---------- Events (jQuery) ----------
// EVENT DELEGATION: these handlers also work for buttons created later by render().
$(document).on("click", "[data-view]", function () {
  openItem(Number($(this).data("view")));
});
// Toggle an artifact in favourites or the bag, save the updated list, and refresh its buttons.
$(document).on("click", "[data-fav], [data-bag]", function () {
  const isFav = this.hasAttribute("data-fav");
  const id = +(this.dataset.fav || this.dataset.bag);
  let list = isFav ? favs : bag;
  list = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  if (isFav) favs = list;
  else bag = list;
  write(localStorage, isFav ? "favs" : "bag", list);
  const on = list.includes(id);
  $(isFav ? `[data-fav="${id}"]` : `[data-bag="${id}"]`)
    .attr("aria-pressed", on)
    .text(
      isFav ? (on ? "Favourited" : "Favourite") : on ? "In bag" : "Add to bag",
    );
  counts();
});
// Open the user's saved artifacts or bag in the dialog.
$("[data-open]").on("click", function () {
  const w = $(this).data("open");
  openList(
    w === "saved" ? "My museum" : "Collection bag",
    w === "saved" ? favs : bag,
  );
});
$("#close").on("click", () => $("#modal")[0].close());
$("#modal").on("click", function (event) {
  if (event.target === this) this.close();
});
$("#search").on("input", render);
$("#category, #era, #sort").on("change", render);
$("#menu").on("click", function () {
  $(this).attr("aria-expanded", $("nav").toggleClass("open").hasClass("open"));
});
$("nav").on("click", "a, button", () => $("nav").removeClass("open"));
// Pick a random artifact and reveal it in the mystery-discovery area.
$("#reveal").on("click", () => {
  if (!items.length) return;
  const i = items[Math.floor(Math.random() * items.length)];
  $("#mysteryOut")
    .hide()
    .html(
      `<button data-view="${i.id}">${img(i)}<h3>${i.name}</h3><p>Read its story</p></button>`,
    )
    .slideDown(600);
  fill();
});
// Gentle parallax on the featured photograph
$(window).on("scroll", () => {
  if (
    innerWidth > 900 &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    $("#featured img").css(
      "object-position",
      "50% " + Math.max(35, 50 - scrollY / 35) + "%",
    );
});

// ---------- Quiz (fresh randomized round each time) ----------
// QUIZ DATA: each question stores [question text, answer choices, correct answer index].
const questionBank = [
  [
    "Which object helped scholars understand Egyptian hieroglyphs?",
    ["Rosetta Stone", "Magna Carta", "Fra Mauro map", "Book of Kells"],
    0,
  ],
  [
    "Which map is famous for introducing the name America?",
    ["Fra Mauro map", "Waldseemüller map", "Ptolemy map", "Hereford map"],
    1,
  ],
  [
    "Which ancient device used gears to model astronomical movements?",
    ["Astrolabe", "Abacus", "Antikythera mechanism", "Sundial"],
    2,
  ],
  [
    "Which printed work is dated to 868 CE?",
    ["Book of Kells", "Diamond Sutra", "Magna Carta", "Codex Sinaiticus"],
    1,
  ],
  [
    "Where was the Lion Capital of Ashoka originally raised?",
    ["Sarnath", "Rome", "Dunhuang", "Cremona"],
    0,
  ],
  [
    "Which object was made by Antonio Stradivari?",
    ["Lyres of Ur", "Leica I", "Messiah Stradivarius", "Kodak Brownie"],
    2,
  ],
  [
    "What was the main material of the famous Rosetta Stone?",
    ["Papyrus", "Granite-like stone", "Vellum", "Bronze"],
    1,
  ],
  [
    "Which camera helped make photography more accessible around 1900?",
    ["Leica I", "Kodak Brownie", "Polaroid SX-70", "Daguerreotype"],
    1,
  ],
  [
    "What was the Roman denarius primarily known as?",
    ["A silver coin", "A world map", "A musical instrument", "A writing tool"],
    0,
  ],
  [
    "Which ancient objects are among the oldest known stringed instruments?",
    ["Lyres of Ur", "Pocket watches", "Astrolabes", "Croeseid coins"],
    0,
  ],
  [
    "What was the Magna Carta associated with?",
    [
      "Limiting royal power",
      "Naming America",
      "Printing the first dated book",
      "Measuring latitude",
    ],
    0,
  ],
  [
    "What could an astrolabe help an astronomer determine?",
    [
      "Latitude",
      "The age of a coin",
      "The weight of a book",
      "The depth of a shipwreck",
    ],
    0,
  ],
];
const QUESTIONS_PER_ROUND = 4;
// Return a shuffled copy; the original question bank remains unchanged.
function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
// Choose four random questions and avoid repeating the exact previous round.
function newQuizRound(previous = []) {
  let round = shuffled(questionBank.map((_, i) => i)).slice(
    0,
    QUESTIONS_PER_ROUND,
  );
  if (round.every((i) => previous.includes(i)) && round.length) {
    const replacement = shuffled(
      questionBank.map((_, i) => i).filter((i) => !round.includes(i)),
    )[0];
    round[round.length - 1] = replacement;
    round = shuffled(round);
  }
  return { n: 0, score: 0, picks: [], round };
}
// Draw the current quiz question, or show the score and answer review when finished.
function quiz(message = "") {
  let state = read(sessionStorage, "quiz", null);
  if (
    !state ||
    !Array.isArray(state.round) ||
    state.round.length !== QUESTIONS_PER_ROUND
  ) {
    state = newQuizRound(read(sessionStorage, "lastQuizRound", []));
    write(sessionStorage, "quiz", state);
  }
  const roundQuestions = state.round.map((index) => questionBank[index]);
  const q = roundQuestions[state.n];
  $("#quizBox").html(
    `<p role="status">${message}</p><p>ROUND ${state.n < QUESTIONS_PER_ROUND ? state.n + 1 : QUESTIONS_PER_ROUND} OF ${QUESTIONS_PER_ROUND} · SCORE ${state.score}</p>` +
      (q
        ? `<h3>${q[0]}</h3>` +
          q[1]
            .map((a, k) => `<button data-answer="${k}">${a}</button>`)
            .join("")
        : `<h3>You scored ${state.score} out of ${QUESTIONS_PER_ROUND}</h3>` +
          roundQuestions
            .map(([text, options, correct], n) => {
              const pick = (state.picks || [])[n];
              return `<div class="review"><strong>${text}</strong><br>Your answer: ${options[pick] ?? "not recorded"} (${pick === correct ? "right" : "wrong"})<br>Correct answer: ${options[correct]}</div>`;
            })
            .join("") +
          '<button id="again">Play a new round</button>'),
  );
}
// When an answer is clicked, update score/progress and save the quiz state in sessionStorage.
$("#quizBox").on("click", "[data-answer]", function () {
  const state = read(sessionStorage, "quiz", null);
  if (!state || state.n >= QUESTIONS_PER_ROUND) return;
  const q = questionBank[state.round[state.n]];
  const picked = Number($(this).data("answer"));
  const right = picked === q[2];
  const next = {
    ...state,
    n: state.n + 1,
    score: state.score + Number(right),
    picks: [...(state.picks || []), picked],
  };
  write(sessionStorage, "quiz", next);
  quiz(right ? "Correct." : "Not quite. The answer was " + q[1][q[2]] + ".");
});
// Start a fresh round and remember which question set was used last time.
$("#quizBox").on("click", "#again", () => {
  const previous = read(sessionStorage, "quiz", {});
  write(sessionStorage, "lastQuizRound", previous.round || []);
  write(sessionStorage, "quiz", newQuizRound(previous.round || []));
  quiz();
});

// ---------- Timeline: every artifact in date order ----------
// TIMELINE: sort artifacts by year and draw them along the horizontal timeline.
function timeline(era) {
  const list = items
    .filter((i) => !era || i.era === era)
    .sort((a, b) => a.year - b.year);
  $("#rail")
    .html(
      list
        .map(
          (
            i,
          ) => `<li><time>${i.year < 0 ? -i.year + " BCE" : i.year + " CE"}</time>
    <button data-view="${i.id}">${img(i)}<strong>${i.name}</strong></button></li>`,
        )
        .join(""),
    )
    .scrollLeft(0);
  fill();
}
// Era buttons filter the timeline and update which era button is selected.
$("[data-time]").on("click", function () {
  $("[data-time]").attr("aria-pressed", false);
  $(this).attr("aria-pressed", true);
  timeline($(this).data("time"));
});
// Move the horizontal timeline left or right with a smooth animation.
$("[data-move]").on("click", function () {
  const rail = $("#rail");
  rail
    .stop()
    .animate(
      {
        scrollLeft:
          rail.scrollLeft() + $(this).data("move") * rail.width() * 0.8,
      },
      500,
    );
});
