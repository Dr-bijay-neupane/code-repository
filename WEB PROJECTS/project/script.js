let items = [];
const log = [];
const photos = {};

// ---------- Safe browser storage ----------
const read = (store, key, fallback) => {
  try {
    const value = JSON.parse(store.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (store, key, value) => {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    log.push('Could not save ' + key + ': ' + error.message);
    return false;
  }
};

let favs = read(localStorage, 'favs', []);
let bag = read(localStorage, 'bag', []);
if (!Array.isArray(favs)) favs = [];
if (!Array.isArray(bag)) bag = [];

// ---------- Async/Await: load collection data ----------
async function loadItems() {
  try {
    const response = await fetch('product.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    if (!Array.isArray(data)) throw new Error('The JSON file must contain an array.');

    items = data;
    log.push('Loaded ' + items.length + ' artifacts from product.json.');
  } catch (error) {
    items = Array.isArray(BACKUP) ? BACKUP : [];
    log.push('Could not load product.json: ' + error.message);
    log.push('Loaded the backup collection from data.js instead.');
  }

  start();
}

// ---------- Async/Await: load artifact photographs ----------
async function searchPhoto(item) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '1',
    gsrsearch: 'filetype:bitmap ' + item.wiki + (item.category === 'Cameras' ? ' camera' : ''),
    prop: 'imageinfo',
    iiprop: 'url',
    iiurlwidth: '500'
  });

  const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params);
  if (!response.ok) throw new Error('Wikimedia Commons request failed.');

  const data = await response.json();
  const pages = data.query && data.query.pages ? Object.values(data.query.pages) : [];
  return pages[0]?.imageinfo?.[0]?.thumburl || '';
}

async function loadPhoto(item) {
  if (photos[item.id]) return photos[item.id];

  photos[item.id] = (async () => {
    try {
      const url = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(item.wiki);
      const response = await fetch(url);
      if (!response.ok) throw new Error('Wikipedia request failed.');

      const data = await response.json();
      log.push('Loaded photograph information for ' + item.name);

      if (data.thumbnail?.source) {
        return data.thumbnail.source.replace(/\/\d+px-/, '/500px-');
      }
    } catch (error) {
      log.push('Wikipedia image unavailable for ' + item.name);
    }

    try {
      const fallback = await searchPhoto(item);
      if (fallback) log.push('Found a backup photograph for ' + item.name);
      return fallback;
    } catch (error) {
      log.push('No photograph found for ' + item.name);
      return '';
    }
  })();

  return photos[item.id];
}

function img(item) {
  if (!item) return '<p>Photograph unavailable.</p>';
  const safeName = $('<div>').text(item.name).html();
  return '<img class="photo" data-id="' + item.id + '" alt="' + safeName + '" loading="lazy">';
}

// Load all currently visible photographs concurrently.
async function fill() {
  const elements = Array.from(document.querySelectorAll('img[data-id]:not([src])'));

  await Promise.all(elements.map(async element => {
    const item = items.find(i => i.id === Number(element.dataset.id));
    if (!item) {
      element.replaceWith(document.createTextNode('Photograph unavailable.'));
      return;
    }

    const source = await loadPhoto(item);
    if (!element.isConnected) return;

    if (!source) {
      element.replaceWith(document.createTextNode('Photograph unavailable.'));
      return;
    }

    element.addEventListener('error', () => {
      if (element.isConnected) element.replaceWith(document.createTextNode('Photograph unavailable.'));
    }, { once: true });

    element.src = source;
  }));
}

// ---------- Start the website after data has loaded ----------
function start() {
  $('#category').empty().append('<option value="">All categories</option>');
  [...new Set(items.map(item => item.category))].forEach(category => {
    $('#category').append($('<option>').val(category).text(category));
  });

  const filters = read(sessionStorage, 'filters', {});
  $('#search').val(filters.search || '');
  $('#category').val(filters.category || '');
  $('#era').val(filters.era || '');
  $('#sort').val(filters.sort || 'id');

  const feature = items.find(item => item.name === 'Rosetta Stone');
  if (feature) {
    $('#featured').html(
      img(feature) +
      '<figcaption>' + feature.name + ' · ' + feature.period + '</figcaption>' +
      '<div class="stone-explorer">' +
        '<p class="explorer-label">THREE SCRIPTS · ONE DECREE</p>' +
        '<div class="script-tabs">' +
          '<button type="button" data-script="hieroglyphic" aria-pressed="true">Hieroglyphic</button>' +
          '<button type="button" data-script="demotic" aria-pressed="false">Demotic</button>' +
          '<button type="button" data-script="greek" aria-pressed="false">Ancient Greek</button>' +
        '</div>' +
        '<p id="scriptNote" aria-live="polite">Formal picture-sign writing used for important religious and royal texts.</p>' +
        '<button type="button" class="stone-more" data-stone-open>Explore the artifact ↗</button>' +
      '</div>'
    );
  }

  const rareNames = ['Antikythera mechanism', 'Lion Capital of Ashoka', 'Diamond Sutra'];
  $('#rareList').html(rareNames.map(name => {
    const item = items.find(entry => entry.name === name);
    if (!item) return '';
    return '<button data-view="' + item.id + '">' + img(item) +
      '<h3>' + item.name + '</h3><p>' + item.description + '</p></button>';
  }).join(''));

  render();
  counts();
  quiz();
  timeline('');
  fill();
}

const scriptNotes = {
  hieroglyphic: 'Formal picture-sign writing used for important religious and royal texts.',
  demotic: 'A quicker, everyday Egyptian script used in documents and administration.',
  greek: 'Ancient Greek helped scholars understand the meaning of the other two scripts.'
};

$('#featured').on('click', '[data-script]', function () {
  const script = $(this).data('script');
  $('#featured [data-script]').attr('aria-pressed', false);
  $(this).attr('aria-pressed', true);
  $('#scriptNote').text(scriptNotes[script]);
});
$('#featured').on('click', '[data-stone-open]', function () {
  const feature = items.find(item => item.name === 'Rosetta Stone');
  if (feature) openItem(feature.id);
});

// ---------- Search, filters and sorting ----------
function render() {
  const filters = {
    search: $('#search').val() || '',
    category: $('#category').val() || '',
    era: $('#era').val() || '',
    sort: $('#sort').val() || 'id'
  };

  write(sessionStorage, 'filters', filters);
  const query = filters.search.toLowerCase();

  const list = items.filter(item =>
    (item.name + ' ' + item.origin + ' ' + item.story).toLowerCase().includes(query) &&
    (!filters.category || item.category === filters.category) &&
    (!filters.era || item.era === filters.era)
  );

  list.sort((a, b) => {
    if (filters.sort === 'name') return a.name.localeCompare(b.name);
    if (filters.sort === 'significance') return b.significance - a.significance;
    if (filters.sort === 'year') return a.year - b.year;
    return a.id - b.id;
  });

  $('#status').text(list.length
    ? list.length + ' artifacts on display'
    : 'Nothing matches. Try another word or choose all periods.');

  $('#gallery').html(list.map(card).join(''));
  fill();
}

function buttons(item) {
  return '<div class="actions">' +
    '<button data-fav="' + item.id + '" aria-pressed="' + favs.includes(item.id) + '">' +
      (favs.includes(item.id) ? 'Favourited' : 'Favourite') + '</button>' +
    '<button data-bag="' + item.id + '" aria-pressed="' + bag.includes(item.id) + '">' +
      (bag.includes(item.id) ? 'In bag' : 'Add to bag') + '</button>' +
    '</div>';
}

function card(item) {
  return '<article class="piece"><button data-view="' + item.id + '">' +
    img(item) + '<h3>' + item.name + '</h3><p>' + item.period + ', ' + item.origin + '</p>' +
    '</button>' + buttons(item) + '</article>';
}

function counts() {
  $('#favCount').text(favs.length);
  $('#bagCount').text(bag.length);
}

// ---------- Artifact details and saved lists ----------
function show(html) {
  $('#modalBody').html(html);
  const modal = $('#modal')[0];
  if (!modal.open) modal.showModal();
  fill();
}

function openItem(id) {
  const item = items.find(entry => entry.id === Number(id));
  if (!item) return;

  const seen = read(sessionStorage, 'viewed', []);
  if (!seen.includes(item.id)) write(sessionStorage, 'viewed', [...seen, item.id]);

  show(img(item) + '<h2>' + item.name + '</h2>' +
    '<p>' + item.category + '. ' + item.period + '. ' + item.origin + '.</p>' +
    '<p>Historical significance: ' + item.significance + ' out of 5 (curator’s estimate)</p>' +
    '<p><strong>' + item.description + '</strong></p><p>' + item.story + '</p>' + buttons(item));
}

function openList(title, ids) {
  const saved = items.filter(item => ids.includes(item.id));
  show('<h2>' + title + '</h2>' +
    (saved.length ? saved.map(card).join('') : '<p>Nothing saved yet. Add an artifact from the collection.</p>'));
}

// ---------- Events ----------
$(document).on('click', '[data-view]', function () {
  openItem(Number($(this).data('view')));
});

$(document).on('click', '[data-fav], [data-bag]', function () {
  const isFavourite = this.hasAttribute('data-fav');
  const id = Number(isFavourite ? this.dataset.fav : this.dataset.bag);
  let list = isFavourite ? favs : bag;

  list = list.includes(id) ? list.filter(value => value !== id) : [...list, id];

  if (isFavourite) favs = list;
  else bag = list;

  write(localStorage, isFavourite ? 'favs' : 'bag', list);

  const active = list.includes(id);
  const selector = isFavourite ? '[data-fav="' + id + '"]' : '[data-bag="' + id + '"]';
  $(selector)
    .attr('aria-pressed', active)
    .text(isFavourite ? (active ? 'Favourited' : 'Favourite') : (active ? 'In bag' : 'Add to bag'));

  counts();
});

$('[data-open]').on('click', function () {
  const type = $(this).data('open');
  openList(type === 'saved' ? 'My museum' : 'Collection bag', type === 'saved' ? favs : bag);
});

$('#close').on('click', () => $('#modal')[0].close());
$('#modal').on('click', function (event) {
  if (event.target === this) this.close();
});

$('#search').on('input', render);
$('#category, #era, #sort').on('change', render);

$('#menu').on('click', function () {
  const expanded = $('nav').toggleClass('open').hasClass('open');
  $(this).attr('aria-expanded', expanded);
});
$('nav').on('click', 'a, button', () => $('nav').removeClass('open'));

$('#reveal').on('click', () => {
  if (!items.length) return;
  const item = items[Math.floor(Math.random() * items.length)];
  $('#mysteryOut').hide()
    .html('<button data-view="' + item.id + '">' + img(item) +
      '<h3>' + item.name + '</h3><p>Read its story</p></button>')
    .slideDown(600);
  fill();
});

$(window).on('scroll', () => {
  if (innerWidth > 900 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $('#featured img').css('object-position', '50% ' + Math.max(35, 50 - scrollY / 35) + '%');
  }
});

// ---------- Quiz: fresh randomized questions ----------
const questions = [
  ['Which object helped scholars understand Egyptian hieroglyphs?', ['Rosetta Stone', 'Magna Carta', 'Fra Mauro map', 'Book of Kells'], 0],
  ['Which map is famous for introducing the name America?', ['Fra Mauro map', 'Waldseemüller map', 'Ptolemy map', 'Hereford map'], 1],
  ['Which ancient device used gears to model astronomical movements?', ['Astrolabe', 'Abacus', 'Antikythera mechanism', 'Sundial'], 2],
  ['Which printed work is dated to 868 CE?', ['Book of Kells', 'Diamond Sutra', 'Magna Carta', 'Codex Sinaiticus'], 1],
  ['Where was the Lion Capital of Ashoka originally raised?', ['Sarnath', 'Rome', 'Dunhuang', 'Cremona'], 0],
  ['Which object was made by Antonio Stradivari?', ['Lyres of Ur', 'Leica I', 'Messiah Stradivarius', 'Kodak Brownie'], 2],
  ['What was the main material of the famous Rosetta Stone?', ['Papyrus', 'Granite-like stone', 'Vellum', 'Bronze'], 1],
  ['Which camera helped make photography more accessible around 1900?', ['Leica I', 'Kodak Brownie', 'Polaroid SX-70', 'Daguerreotype'], 1],
  ['What was the Roman denarius primarily known as?', ['A silver coin', 'A world map', 'A musical instrument', 'A writing tool'], 0],
  ['Which ancient objects are among the oldest known stringed instruments?', ['Lyres of Ur', 'Pocket watches', 'Astrolabes', 'Croeseid coins'], 0],
  ['What was the Magna Carta associated with?', ['Limiting royal power', 'Naming America', 'Printing the first dated book', 'Measuring latitude'], 0],
  ['What could an astrolabe help an astronomer determine?', ['Latitude', 'The age of a coin', 'The weight of a book', 'The depth of a shipwreck'], 0]
];

const QUESTIONS_PER_ROUND = 4;

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function newQuizRound(previous = []) {
  let round = shuffled(questions.map((_, index) => index)).slice(0, QUESTIONS_PER_ROUND);

  if (round.every(index => previous.includes(index))) {
    const replacement = shuffled(questions.map((_, index) => index).filter(index => !round.includes(index)))[0];
    round[round.length - 1] = replacement;
    round = shuffled(round);
  }

  return { n: 0, score: 0, picks: [], round };
}

function quiz(message = '') {
  let state = read(sessionStorage, 'quiz', null);

  if (!state || !Array.isArray(state.round) || state.round.length !== QUESTIONS_PER_ROUND) {
    state = newQuizRound(read(sessionStorage, 'lastQuizRound', []));
    write(sessionStorage, 'quiz', state);
  }

  const roundQuestions = state.round.map(index => questions[index]);
  const question = roundQuestions[state.n];

  $('#quizBox').html('<p role="status">' + message + '</p>' +
    '<p>ROUND ' + Math.min(state.n + 1, QUESTIONS_PER_ROUND) + ' OF ' + QUESTIONS_PER_ROUND +
    ' · SCORE ' + state.score + '</p>' +
    (question
      ? '<h3>' + question[0] + '</h3>' +
        question[1].map((answer, index) => '<button data-answer="' + index + '">' + answer + '</button>').join('')
      : '<h3>You scored ' + state.score + ' out of ' + QUESTIONS_PER_ROUND + '</h3>' +
        roundQuestions.map(([questionText, options, correct], index) => {
          const picked = (state.picks || [])[index];
          return '<div class="review"><strong>' + questionText + '</strong><br>' +
            'Your answer: ' + (options[picked] ?? 'not recorded') +
            ' (' + (picked === correct ? 'right' : 'wrong') + ')<br>' +
            'Correct answer: ' + options[correct] + '</div>';
        }).join('') + '<button id="again">Play a new round</button>'
    )
  );
}

$('#quizBox').on('click', '[data-answer]', function () {
  const state = read(sessionStorage, 'quiz', null);
  if (!state || state.n >= QUESTIONS_PER_ROUND) return;

  const question = questions[state.round[state.n]];
  const picked = Number($(this).data('answer'));
  const correct = picked === question[2];

  const next = {
    ...state,
    n: state.n + 1,
    score: state.score + Number(correct),
    picks: [...(state.picks || []), picked]
  };

  write(sessionStorage, 'quiz', next);
  quiz(correct ? 'Correct.' : 'Not quite. The answer was ' + question[1][question[2]] + '.');
});

$('#quizBox').on('click', '#again', () => {
  const previous = read(sessionStorage, 'quiz', {});
  write(sessionStorage, 'lastQuizRound', previous.round || []);
  write(sessionStorage, 'quiz', newQuizRound(previous.round || []));
  quiz();
});

// ---------- Timeline ----------
function timeline(era) {
  const list = items.filter(item => !era || item.era === era).sort((a, b) => a.year - b.year);

  $('#rail').html(list.map(item =>
    '<li><time>' + (item.year < 0 ? -item.year + ' BCE' : item.year + ' CE') + '</time>' +
    '<button data-view="' + item.id + '">' + img(item) + '<strong>' + item.name + '</strong></button></li>'
  ).join('')).scrollLeft(0);

  fill();
}

$('[data-time]').on('click', function () {
  $('[data-time]').attr('aria-pressed', false);
  $(this).attr('aria-pressed', true);
  timeline($(this).data('time'));
});

$('[data-move]').on('click', function () {
  const rail = $('#rail');
  rail.stop().animate({
    scrollLeft: rail.scrollLeft() + $(this).data('move') * rail.width() * 0.8
  }, 500);
});

// Begin loading only after the document and its elements are ready.
$(async function () {
  await loadItems();
});
