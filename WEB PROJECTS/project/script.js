let items = [];
const log = []; // AJAX requests, shown in the data panel

// ---------- Storage helpers ----------
const read = (store, key, fallback) => JSON.parse(store.getItem(key)) ?? fallback;
const write = (store, key, value) => store.setItem(key, JSON.stringify(value));
let favs = read(localStorage, 'favs', []);
let bag = read(localStorage, 'bag', []);

// ---------- AJAX 1: load our JSON file ----------
$.getJSON('product.json')
  .done(data => { items = data; log.push('GET product.json: ' + data.length + ' artifacts'); start(); })
  .fail(() => {
    items = BACKUP;
    log.push('product.json was blocked, so the backup in data.js was used. Use Live Server to demonstrate AJAX.');
    start();
  });

// ---------- AJAX 2: fetch each real photograph from Wikipedia ----------
const photos = {};
function loadPhoto(item) {
  if (!photos[item.id]) {
    const url = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(item.wiki);
    photos[item.id] = $.getJSON(url).then(
      d => { log.push('GET ' + item.wiki); return d.thumbnail ? d.thumbnail.source.replace(/\/\d+px-/, '/500px-') : searchPhoto(item); },
      () => searchPhoto(item));
  }
  return photos[item.id];
}
// Backup: search Wikimedia Commons when an article has no photograph
function searchPhoto(item) {
  return $.getJSON('https://commons.wikimedia.org/w/api.php', {
    action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: 6, gsrlimit: 1,
    gsrsearch: 'filetype:bitmap ' + item.wiki + ' camera'.repeat(item.category === 'Cameras'),
    prop: 'imageinfo', iiprop: 'url', iiurlwidth: 500
  }).then(d => { log.push('GET Commons: ' + item.name); return Object.values(d.query.pages)[0].imageinfo[0].thumburl; });
}
function img(item) { return `<img class="photo" data-id="${item.id}" alt="${item.name}">`; }
function fill() {
  $('img[data-id]:not([src])').each(function () {
    const el = $(this), item = items.find(i => i.id === el.data('id'));
    loadPhoto(item).then(src => {
      el.one('error', () => el.replaceWith('<p>Photograph unavailable.</p>'));
      el.hide().attr('src', src).fadeIn(700);
    }, () => el.replaceWith('<p>Photograph unavailable.</p>'));
  });
}

function start() {
  [...new Set(items.map(i => i.category))].forEach(c => $('#category').append(`<option>${c}</option>`));
  // Session storage: filters survive a refresh, but not closing the tab
  const f = read(sessionStorage, 'filters', {});
  $('#search').val(f.search || ''); $('#category').val(f.category || ''); $('#era').val(f.era || ''); $('#sort').val(f.sort || 'id');
  const feature = items.find(i => i.name === 'Rosetta Stone');
  $('#featured').html(img(feature) + `<figcaption>${feature.name}, ${feature.period}</figcaption>`).on('click', () => openItem(feature.id));
  $('#rareList').html(['Antikythera mechanism', 'Lion Capital of Ashoka', 'Diamond Sutra'].map(n => {
    const i = items.find(x => x.name === n);
    return `<button data-view="${i.id}">${img(i)}<h3>${i.name}</h3><p>${i.description}</p></button>`;
  }).join(''));
  render(); counts(); quiz(); timeline('');
}

// ---------- Search, filters and sorting work together ----------
function render() {
  const f = { search: $('#search').val(), category: $('#category').val(), era: $('#era').val(), sort: $('#sort').val() };
  write(sessionStorage, 'filters', f);
  const q = f.search.toLowerCase();
  const list = items.filter(i =>
    (i.name + i.origin + i.story).toLowerCase().includes(q) &&
    (!f.category || i.category === f.category) && (!f.era || i.era === f.era));
  list.sort((a, b) => f.sort === 'name' ? a.name.localeCompare(b.name) : f.sort === 'significance' ? b.significance - a.significance : a[f.sort] - b[f.sort]);
  $('#status').text(list.length ? list.length + ' artifacts on display' : 'Nothing matches. Try another word or choose all periods.');
  $('#gallery').html(list.map(card).join(''));
  fill();
}
function buttons(i) {
  return `<div class="actions">
    <button data-fav="${i.id}" aria-pressed="${favs.includes(i.id)}">${favs.includes(i.id) ? 'Favourited' : 'Favourite'}</button>
    <button data-bag="${i.id}" aria-pressed="${bag.includes(i.id)}">${bag.includes(i.id) ? 'In bag' : 'Add to bag'}</button></div>`;
}
function card(i) {
  return `<article class="piece"><button data-view="${i.id}">${img(i)}<h3>${i.name}</h3><p>${i.period}, ${i.origin}</p></button>${buttons(i)}</article>`;
}
function counts() { $('#favCount').text(favs.length); $('#bagCount').text(bag.length); }

// ---------- Modal ----------
function show(html) { $('#modalBody').html(html); const m = $('#modal')[0]; if (!m.open) m.showModal(); fill(); }
function openItem(id) {
  const i = items.find(x => x.id === id);
  const seen = read(sessionStorage, 'viewed', []);
  if (!seen.includes(id)) write(sessionStorage, 'viewed', [...seen, id]);
  show(`${img(i)}<h2>${i.name}</h2><p>${i.category}. ${i.period}. ${i.origin}.</p>
    <p>Historical significance: ${i.significance} out of 5 (curator's estimate)</p><p><strong>${i.description}</strong></p><p>${i.story}</p>${buttons(i)}`);
}
function openList(title, ids) {
  show(`<h2>${title}</h2>` + (ids.length ? items.filter(i => ids.includes(i.id)).map(card).join('') : '<p>Nothing saved yet. Add an artifact from the collection.</p>'));
}
function ledger() {
  const dump = s => Object.keys(s).map(k => k + ' = ' + s.getItem(k)).join('\n') || '(empty)';
  show(`<h2>How data is stored</h2><h3>Local storage (stays after closing)</h3><pre>${dump(localStorage)}</pre>
    <h3>Session storage (cleared with the tab)</h3><pre>${dump(sessionStorage)}</pre><h3>AJAX requests</h3><pre>${log.join('\n')}</pre>`);
}

// ---------- Events (jQuery) ----------
$(document).on('click', '[data-view]', function () { openItem($(this).data('view')); });
$(document).on('click', '[data-fav], [data-bag]', function () {
  const isFav = this.hasAttribute('data-fav');
  const id = +(this.dataset.fav || this.dataset.bag);
  let list = isFav ? favs : bag;
  list = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
  if (isFav) favs = list; else bag = list;
  write(localStorage, isFav ? 'favs' : 'bag', list);
  const on = list.includes(id);
  $(isFav ? `[data-fav="${id}"]` : `[data-bag="${id}"]`).attr('aria-pressed', on).text(isFav ? (on ? 'Favourited' : 'Favourite') : (on ? 'In bag' : 'Add to bag'));
  counts();
});
$('[data-open]').on('click', function () {
  const w = $(this).data('open');
  if (w === 'ledger') ledger(); else openList(w === 'saved' ? 'My museum' : 'Collection bag', w === 'saved' ? favs : bag);
});
$('#close').on('click', () => $('#modal')[0].close());
$('#search').on('input', render);
$('#category, #era, #sort').on('change', render);
$('#menu').on('click', function () { $(this).attr('aria-expanded', $('nav').toggleClass('open').hasClass('open')); });
$('nav').on('click', 'a, button', () => $('nav').removeClass('open'));
$('#reveal').on('click', () => {
  if (!items.length) return;
  const i = items[Math.floor(Math.random() * items.length)];
  $('#mysteryOut').hide().html(`<button data-view="${i.id}">${img(i)}<h3>${i.name}</h3><p>Read its story</p></button>`).slideDown(600);
  fill();
});
// Gentle parallax on the featured photograph
$(window).on('scroll', () => { if (innerWidth > 650 && !matchMedia('(prefers-reduced-motion: reduce)').matches) $('#featured img').css('object-position', '50% ' + (50 - scrollY / 20) + '%'); });

// ---------- Quiz: a fresh set of questions for each play ----------
// Each round selects four questions from this larger question bank.
const questions = [
  ['Which object helped decode hieroglyphs?', ['Magna Carta', 'Rosetta Stone', 'Fra Mauro map'], 1],
  ['Which map first used the name America?', ['Waldseemüller map', 'Fra Mauro map', 'Diamond Sutra'], 0],
  ['What was found in a shipwreck?', ['Venus de Milo', 'Lyres of Ur', 'Antikythera mechanism'], 2],
  ['Which camera sold for one dollar?', ['Leica I', 'Kodak Brownie', 'Astrolabe'], 1],
  ['What was an astrolabe mainly used to do?', ['Measure the position of stars', 'Print books', 'Weigh coins'], 0],
  ['Which material was commonly used for ancient Egyptian writing?', ['Papyrus', 'Plastic', 'Silk'], 0],
  ['What is the Magna Carta best known for?', ['Limiting the king’s power', 'Mapping the oceans', 'Inventing the calendar'], 0],
  ['Which ancient civilisation built the Colosseum?', ['Romans', 'Maya', 'Persians'], 0],
  ['What was the primary purpose of a sundial?', ['Tell time using the Sun', 'Navigate underground', 'Store water'], 0],
  ['The Antikythera mechanism is associated with which civilisation?', ['Ancient Greek', 'Ancient Chinese', 'Aztec'], 0],
  ['Which invention helped make books more widely available in Europe?', ['Movable-type printing press', 'Steam locomotive', 'Telescope'], 0],
  ['What was a sextant used for?', ['Navigation', 'Cooking', 'Weaving'], 0]
];

function makeQuizRound() {
  const previous = read(sessionStorage, 'lastQuizRound', []);
  let round = [];
  // Avoid giving the exact same four questions twice in a row.
  do {
    round = [...questions.keys()].sort(() => Math.random() - 0.5).slice(0, 4);
  } while (round.length === previous.length && round.every((value, index) => value === previous[index]));
  write(sessionStorage, 'lastQuizRound', round);
  return round;
}

function quiz(message = '') {
  let s = read(sessionStorage, 'quiz', null);
  if (!s) {
    s = { n: 0, score: 0, picks: [], round: makeQuizRound() };
    write(sessionStorage, 'quiz', s);
  }
  const roundQuestions = s.round.map(index => questions[index]);
  const q = roundQuestions[s.n];
  $('#quizBox').html(`<p role="status">${message}</p>` + (q
    ? `<p>Question ${s.n + 1} of ${roundQuestions.length}</p><h3>${q[0]}</h3>` + q[1].map((a, k) => `<button data-answer="${k}">${a}</button>`).join('')
    : `<h3>You scored ${s.score} out of ${roundQuestions.length}</h3>` + roundQuestions.map(([text, options, correct], n) => {
      const pick = s.picks[n];
      return `<div class="review"><strong>${text}</strong><br>Your answer: ${options[pick] ?? 'not recorded'} (${pick === correct ? 'right' : 'wrong'})<br>Correct answer: ${options[correct]}</div>`;
    }).join('') + '<button id="again">Play again</button>'));
}
$('#quizBox').on('click', '[data-answer]', function () {
  const s = read(sessionStorage, 'quiz', null);
  if (!s) return;
  const q = questions[s.round[s.n]], answer = Number($(this).data('answer'));
  const right = answer === q[2];
  s.n++;
  s.score += Number(right);
  s.picks.push(answer);
  write(sessionStorage, 'quiz', s);
  quiz(right ? 'Correct.' : 'Not quite. The answer was ' + q[1][q[2]] + '.');
});
$('#quizBox').on('click', '#again', () => {
  sessionStorage.removeItem('quiz');
  quiz();
});

// ---------- Timeline: every artifact in date order ----------
function timeline(era) {
  const list = items.filter(i => !era || i.era === era).sort((a, b) => a.year - b.year);
  $('#rail').html(list.map(i => `<li><time>${i.year < 0 ? -i.year + ' BCE' : i.year + ' CE'}</time>
    <button data-view="${i.id}">${img(i)}<strong>${i.name}</strong></button></li>`).join('')).scrollLeft(0);
  fill();
}
$('[data-time]').on('click', function () {
  $('[data-time]').attr('aria-pressed', false); $(this).attr('aria-pressed', true);
  timeline($(this).data('time'));
});
$('[data-move]').on('click', function () {
  const rail = $('#rail');
  rail.stop().animate({ scrollLeft: rail.scrollLeft() + $(this).data('move') * rail.width() * 0.8 }, 500);
});
