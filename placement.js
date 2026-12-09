// Placement test untuk siswa baru: 44 soal otomatis (4 bagian, makin sulit) + speaking
// yang dinilai tutor (5 pertanyaan x 0–2). Total 54, sesuai rentang skor di Modul Ekskul English:
// Starter 0–15, Beginner A 16–28, Elementary B 29–42, Pre-Intermediate C 43–54.

/* ---------- Gambar sederhana (SVG) ---------- */
const PIC = {
  apple: '<circle cx="32" cy="38" r="18" fill="#e04a3f"/><path d="M32 20c0-6 3-10 7-12" stroke="#6b4a2b" stroke-width="3" fill="none"/><path d="M34 18c6-6 13-4 14-1-6 4-11 4-14 1z" fill="#4caf50"/>',
  ball: '<path d="M32 12A22 22 0 0 1 54 34H32z" fill="#e04a3f"/><path d="M54 34A22 22 0 0 1 32 56V34z" fill="#f2c200"/><path d="M32 56A22 22 0 0 1 10 34h22z" fill="#2f6fd6"/><path d="M10 34A22 22 0 0 1 32 12v22z" fill="#2e9b46"/><circle cx="32" cy="34" r="22" fill="none" stroke="#333" stroke-width="1.5"/><circle cx="32" cy="34" r="4" fill="#fff" stroke="#333" stroke-width="1"/>',
  book: '<path d="M8 16c8-3 16-3 24 2v36c-8-5-16-5-24-2z" fill="#f2c200"/><path d="M56 16c-8-3-16-3-24 2v36c8-5 16-5 24-2z" fill="#f7d84a"/><path d="M32 18v36" stroke="#a88600" stroke-width="2"/>',
  pencil: '<g transform="rotate(-35 32 32)"><rect x="14" y="26" width="30" height="12" fill="#f2a900"/><rect x="10" y="26" width="6" height="12" fill="#e88"/><path d="M44 26l12 6-12 6z" fill="#f3d9b1"/><path d="M52 30l4 2-4 2z" fill="#333"/></g>',
  cat: '<path d="M14 26l4-16 10 10M50 26l-4-16-10 10" fill="#f0a35e"/><circle cx="32" cy="36" r="20" fill="#f0a35e"/><circle cx="25" cy="33" r="3" fill="#222"/><circle cx="39" cy="33" r="3" fill="#222"/><path d="M30 41h4l-2 3z" fill="#c0504d"/><path d="M10 40h12M10 45h12M42 40h12M42 45h12" stroke="#7a4a20" stroke-width="1.5"/>',
  fish: '<ellipse cx="28" cy="32" rx="20" ry="13" fill="#3aa6b9"/><path d="M46 32l14-11v22z" fill="#2b8a9b"/><circle cx="18" cy="29" r="3" fill="#fff"/><circle cx="18" cy="29" r="1.5" fill="#222"/>',
  sun: '<circle cx="32" cy="32" r="12" fill="#f5b700"/><g stroke="#f5b700" stroke-width="4" stroke-linecap="round"><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6"/></g>',
  tree: '<rect x="28" y="36" width="8" height="22" fill="#8a5a2b"/><circle cx="32" cy="26" r="18" fill="#3f9b4a"/>',
  ballOnBox: '<rect x="12" y="34" width="40" height="24" fill="#c99a5b" stroke="#8a6532" stroke-width="2"/><circle cx="32" cy="22" r="11" fill="#2f6fd6"/>',
};
const pic = (name) => `<svg viewBox="0 0 64 64" class="pt-pic" aria-hidden="true">${PIC[name]}</svg>`;
const swatch = (c) => `<span class="pt-swatch" style="background:${c}"></span>`;
function dots(n) {
  const pos = [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48], [32, 10], [32, 54]];
  return `<svg viewBox="0 0 64 64" class="pt-pic big" aria-hidden="true">${pos.slice(0, n).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#1d3a66"/>`).join('')}</svg>`;
}
const apples = (n) => `<div class="pt-row">${Array.from({ length: n }, () => pic('apple')).join('')}</div>`;
const COLORS = { red: '#d93a2f', blue: '#2f6fd6', green: '#2e9b46', yellow: '#f2c200', pink: '#ef7fb0' };

const SARA = 'Last Sunday, Sara went to the beach with her family. She swam in the sea and built a sandcastle. In the evening, she was tired but happy.';
const DINA = 'Dear Rina,\nI am writing from my grandparents\' farm. We have been here for three days. Every morning I help my grandfather feed the chickens. Tomorrow we are going to pick strawberries. I will bring some home for you!\nLove, Dina';

/* ---------- Soal ---------- */
// say = dibacakan oleh browser; text = soal tertulis; show = gambar/teks; options; a = indeks jawaban benar.
const PT_PARTS = [
  { name: 'Part 1', level: 'Starter', items: [
    { say: 'red', text: 'Tap the colour you hear.', options: [{ color: 'blue' }, { color: 'red' }, { color: 'green' }, { color: 'yellow' }], a: 1 },
    { say: 'green', text: 'Tap the colour you hear.', options: [{ color: 'yellow' }, { color: 'blue' }, { color: 'pink' }, { color: 'green' }], a: 3 },
    { say: 'seven', text: 'Tap the number you hear.', options: ['3', '7', '9', '1'], a: 1, big: true },
    { say: 'twelve', text: 'Tap the number you hear.', options: ['20', '2', '12', '15'], a: 2, big: true },
    { say: 'B', text: 'Tap the letter you hear.', options: ['D', 'P', 'E', 'B'], a: 3, big: true },
    { say: 'M', text: 'Tap the letter you hear.', options: ['M', 'N', 'W', 'H'], a: 0, big: true },
    { say: 'How many circles?', text: 'How many circles?', show: () => dots(5), options: ['4', '6', '5', '3'], a: 2, big: true },
    { say: 'a book', text: 'Tap the picture you hear.', options: [{ pic: 'ball' }, { pic: 'book' }, { pic: 'apple' }, { pic: 'pencil' }], a: 1 },
    { say: 'a cat', text: 'Tap the picture you hear.', options: [{ pic: 'fish' }, { pic: 'sun' }, { pic: 'tree' }, { pic: 'cat' }], a: 3 },
    { say: 'a pencil', text: 'Tap the picture you hear.', options: [{ pic: 'pencil' }, { pic: 'book' }, { pic: 'ball' }, { pic: 'fish' }], a: 0 },
    { text: 'Read the word. Tap the picture.', show: () => '<p class="pt-word">ball</p>', options: [{ pic: 'apple' }, { pic: 'cat' }, { pic: 'ball' }, { pic: 'tree' }], a: 2 },
    { text: 'Read the word. Tap the picture.', show: () => '<p class="pt-word">sun</p>', options: [{ pic: 'tree' }, { pic: 'sun' }, { pic: 'fish' }, { pic: 'book' }], a: 1 },
  ] },
  { name: 'Part 2', level: 'Beginner A', items: [
    { say: 'dog', text: 'Tap the word you hear.', options: ['dig', 'bog', 'dog', 'dug'], a: 2, big: true },
    { say: 'fish', text: 'Tap the word you hear.', options: ['fish', 'dish', 'wish', 'fist'], a: 0, big: true },
    { say: 'How many apples?', text: 'How many apples?', show: () => apples(3), options: ['two apples', 'four apples', 'five apples', 'three apples'], a: 3 },
    { text: 'This is a ___.', show: () => pic('cat'), options: ['dog', 'cat', 'fish', 'bird'], a: 1 },
    { text: 'I ___ a red ball.', options: ['has', 'am', 'have', 'is'], a: 2 },
    { text: 'My mum\'s mother is my ___.', options: ['grandmother', 'sister', 'aunt', 'brother'], a: 0 },
    { text: 'A banana is ___.', options: ['blue', 'yellow', 'black', 'purple'], a: 1 },
    { text: '"What is your name?"', options: ['I am seven.', 'It is red.', 'My name is Ali.', 'Yes, I do.'], a: 2 },
    { text: '"How old are you?"', options: ['I am eight.', 'I am fine.', 'I am Ali.', 'I like cats.'], a: 0 },
    { text: '"Do you like apples?"', options: ['Yes, I am.', 'Yes, it is.', 'Yes, I have.', 'Yes, I do.'], a: 3 },
    { text: 'What colour is the dog?', show: () => '<p class="pt-passage">Tom has a big dog. The dog is brown.</p>', options: ['big', 'black', 'brown', 'Tom'], a: 2 },
    { text: 'He ___ football every day.', options: ['plays', 'play', 'playing', 'is play'], a: 0 },
  ] },
  { name: 'Part 3', level: 'Elementary B', items: [
    { text: 'Look! The children ___ in the park.', options: ['plays', 'are playing', 'is playing', 'play'], a: 1 },
    { text: 'There ___ two books on the table.', options: ['is', 'am', 'be', 'are'], a: 3 },
    { text: 'The ball is ___ the box.', show: () => pic('ballOnBox'), options: ['in', 'on', 'under', 'behind'], a: 1 },
    { text: 'An elephant is ___ than a dog.', options: ['big', 'biggest', 'bigger', 'more big'], a: 2 },
    { text: 'Yesterday I ___ to the zoo.', options: ['went', 'go', 'goes', 'going'], a: 0 },
    { text: 'Last night we ___ TV.', options: ['watch', 'watched', 'watching', 'watches'], a: 1 },
    { text: '___ you go to school yesterday?', options: ['Do', 'Are', 'Was', 'Did'], a: 3 },
    { text: 'I like swimming ___ it is fun.', options: ['but', 'because', 'or', 'so'], a: 1 },
    { text: 'She is ___ a picture now.', options: ['drawing', 'draws', 'drew', 'draw'], a: 0 },
    { text: 'Where did Sara go?', show: () => `<p class="pt-passage">${SARA}</p>`, options: ['to the zoo', 'to school', 'to the beach', 'to the park'], a: 2 },
    { text: 'What did Sara build?', show: () => `<p class="pt-passage">${SARA}</p>`, options: ['a boat', 'a sandcastle', 'a house', 'a car'], a: 1 },
    { text: 'How did Sara feel in the evening?', show: () => `<p class="pt-passage">${SARA}</p>`, options: ['sad and angry', 'hungry', 'cold', 'tired but happy'], a: 3 },
  ] },
  { name: 'Part 4', level: 'Pre-Intermediate C', items: [
    { text: 'Mount Everest is the ___ mountain in the world.', options: ['higher', 'high', 'highest', 'most high'], a: 2 },
    { text: 'I was reading a book when the phone ___.', options: ['rang', 'rings', 'ring', 'was ring'], a: 0 },
    { text: 'Look at those dark clouds! It ___ rain.', options: ['rains', 'is going to', 'rained', 'raining'], a: 1 },
    { text: 'I have ___ been to Japan.', options: ['ago', 'yet', 'ever', 'never'], a: 3 },
    { text: 'She has lived here ___ 2020.', options: ['for', 'since', 'from', 'at'], a: 1 },
    { text: 'How long has Dina been at the farm?', show: () => `<p class="pt-passage">${esc(DINA).replace(/\n/g, '<br>')}</p>`, options: ['since this morning', 'for one day', 'for three days', 'for three weeks'], a: 2 },
    { text: 'What does Dina do every morning?', show: () => `<p class="pt-passage">${esc(DINA).replace(/\n/g, '<br>')}</p>`, options: ['She helps feed the chickens.', 'She picks strawberries.', 'She writes letters.', 'She goes to school.'], a: 0 },
    { text: 'What will Dina bring for Rina?', show: () => `<p class="pt-passage">${esc(DINA).replace(/\n/g, '<br>')}</p>`, options: ['a chicken', 'some eggs', 'a letter', 'some strawberries'], a: 3 },
  ] },
];

const PT_SPEAKING = [
  'What\'s your name? How old are you?',
  'Point to things in the room: "What\'s this? What colour is it?"',
  '"Tell me about your family." / "What do you like?"',
  '"What did you do last weekend?"',
  '"What are you going to do in the holidays?" / "Cats or dogs: which do you like better? Why?"',
];
const PT_SPEAK_SCALE = [['0', '0 · No answer'], ['1', '1 · Single words / needs help'], ['2', '2 · Clear sentence']];

const PT_ONLINE_MAX = PT_PARTS.reduce((n, p) => n + p.items.length, 0); // 44
const PT_MAX = PT_ONLINE_MAX + PT_SPEAKING.length * 2; // 54
// Kalau nilai satu bagian kurang dari separuh, bagian berikutnya dilewati (langsung speaking).
const PT_STOP_BELOW = 0.5;
const PT_BANDS = [[43, 'preIntermediateC'], [29, 'elementaryB'], [16, 'beginnerA'], [0, 'starter']];
const ptLevel = (total) => PT_BANDS.find(([min]) => total >= min)[1];

/* ---------- State ---------- */
const PT = { stage: 'home', info: null, part: 0, item: 0, answers: {}, partScores: [], stopped: false, speaking: {}, results: null, tableMissing: false };

function ptSpeak(text) {
  if (!text || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = speechSynthesis.getVoices().find((v) => /^en[-_](US|GB)/i.test(v.lang)) || speechSynthesis.getVoices().find((v) => /^en/i.test(v.lang));
  if (voice) u.voice = voice;
  u.lang = voice?.lang || 'en-US';
  u.rate = 0.8;
  speechSynthesis.speak(u);
}

const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';

function optionHtml(o) {
  if (typeof o === 'string') return `<span class="pt-opt-text">${esc(o)}</span>`;
  if (o.pic) return pic(o.pic);
  if (o.color) return swatch(COLORS[o.color]);
  return '';
}

/* ---------- Tampilan ---------- */
function renderPlacement() {
  const el = $('#placement');
  if (!el) return;
  if (PT.stage === 'test') return renderPtQuestion(el);
  if (PT.stage === 'speaking') return renderPtSpeaking(el);
  if (PT.stage === 'result') return renderPtResult(el);
  renderPtHome(el);
}

function renderPtHome(el) {
  const classes = [...new Set(app.rows.map((r) => r.class_name).filter(Boolean))].sort();
  const tutors = tutorNames();
  el.innerHTML = `
    <div class="pt-home">
      <div class="glass card">
        <h4>New placement test</h4>
        <p class="muted">For new students. The student answers ${PT_ONLINE_MAX} questions on this device, then the tutor scores a short speaking check. The result suggests a level (score out of ${PT_MAX}).</p>
        <label for="pt-name">Student name</label>
        <input id="pt-name" autocomplete="off" placeholder="Full name">
        <div class="two">
          <div><label for="pt-class">Class</label><input id="pt-class" list="pt-classes" placeholder="3A"><datalist id="pt-classes">${classes.map((c) => `<option value="${esc(c)}">`).join('')}</datalist></div>
          <div><label>Group</label>${seg('pt-gender', [['L', 'Banin'], ['P', 'Banat']], PT.gender || '', false)}</div>
        </div>
        <label for="pt-tester">Tutor</label>
        <select id="pt-tester"><option value="">Choose tutor</option>${tutors.map((n) => `<option ${PT.tester === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
        <p class="hint small-gap">Turn the sound on. Listening questions are read aloud by the device.</p>
        <div class="row"><button id="pt-start" class="primary">Start test</button></div>
      </div>
      <div class="glass card pt-results">
        <h4>Results</h4>
        <div id="pt-list"><p class="muted">Loading…</p></div>
      </div>
    </div>`;
  $$('[data-seg="pt-gender"] button', el).forEach((b) => b.addEventListener('click', () => {
    PT.gender = PT.gender === b.dataset.v ? '' : b.dataset.v;
    $$('[data-seg="pt-gender"] button', el).forEach((x) => x.classList.toggle('on', x.dataset.v === PT.gender));
  }));
  $('#pt-start', el).addEventListener('click', () => {
    const name = $('#pt-name', el).value.trim();
    if (!name) { toast('Type the student\'s name', 'err'); return; }
    PT.tester = $('#pt-tester', el).value;
    PT.info = { student_name: name, class_name: $('#pt-class', el).value.trim(), gender: PT.gender || '', tester: PT.tester };
    Object.assign(PT, { stage: 'test', part: 0, item: 0, answers: {}, partScores: [], stopped: false, speaking: {}, results: null });
    ptSpeak(' '); // membuka izin suara di HP (harus dari klik)
    renderPlacement();
  });
  loadPtResults();
}

function renderPtQuestion(el) {
  const part = PT_PARTS[PT.part];
  const q = part.items[PT.item];
  const done = PT_PARTS.slice(0, PT.part).reduce((n, p) => n + p.items.length, 0) + PT.item;
  el.innerHTML = `
    <div class="glass pt-test">
      <div class="pt-top">
        <span><b>${esc(part.name)}</b> · Question ${PT.item + 1} of ${part.items.length}</span>
        <button class="ghost small" id="pt-exit">Stop test</button>
      </div>
      <div class="progress-bar"><i style="width:${Math.round((done / PT_ONLINE_MAX) * 100)}%"></i></div>
      <div class="pt-q">
        ${q.say ? `<button class="pt-listen" id="pt-listen" aria-label="Listen again">${SPEAKER}<span>Listen</span></button>` : ''}
        <p class="pt-text">${esc(q.text)}</p>
        ${q.show ? `<div class="pt-show">${q.show()}</div>` : ''}
      </div>
      <div class="pt-options ${q.big ? 'big' : ''}">
        ${q.options.map((o, i) => `<button data-i="${i}">${optionHtml(o)}</button>`).join('')}
      </div>
      ${q.say ? `<details class="pt-help"><summary>No sound?</summary>The tutor reads aloud: <b>${esc(q.say)}</b></details>` : ''}
    </div>`;
  if (q.say) {
    $('#pt-listen', el).addEventListener('click', () => ptSpeak(q.say));
    setTimeout(() => ptSpeak(q.say), 250);
  }
  $('#pt-exit', el).addEventListener('click', () => {
    if (confirm('Stop this test? The answers so far will be lost.')) { PT.stage = 'home'; renderPlacement(); }
  });
  $$('.pt-options button', el).forEach((b) => b.addEventListener('click', () => {
    $$('.pt-options button', el).forEach((x) => { x.disabled = true; });
    b.classList.add('picked');
    PT.answers[`${PT.part}.${PT.item}`] = Number(b.dataset.i);
    setTimeout(ptNext, 300);
  }));
}

function partScore(p) {
  return PT_PARTS[p].items.filter((q, i) => PT.answers[`${p}.${i}`] === q.a).length;
}

function ptNext() {
  const part = PT_PARTS[PT.part];
  if (PT.item + 1 < part.items.length) { PT.item += 1; renderPlacement(); return; }
  const score = partScore(PT.part);
  PT.partScores[PT.part] = score;
  const last = PT.part + 1 >= PT_PARTS.length;
  if (!last && score >= part.items.length * PT_STOP_BELOW) {
    PT.part += 1; PT.item = 0;
  } else {
    PT.stopped = !last;
    PT.stage = 'speaking';
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  renderPlacement();
}

function renderPtSpeaking(el) {
  el.innerHTML = `
    <div class="glass pt-test">
      <div class="pt-top"><span><b>Speaking</b> · for the tutor</span></div>
      <p class="muted">${PT.stopped ? 'The written part ended early because the next part was too difficult. ' : ''}Ask each question and choose a score. Give the device back to the tutor now.</p>
      <div class="pt-speak">
        ${PT_SPEAKING.map((s, i) => `<div class="pt-speak-row"><p><b>${i + 1}.</b> ${esc(s)}</p>${seg(`pt-s${i}`, PT_SPEAK_SCALE, PT.speaking[i] ?? '', false)}</div>`).join('')}
      </div>
      <div class="row"><button id="pt-finish" class="primary">See result</button></div>
    </div>`;
  PT_SPEAKING.forEach((_, i) => $$(`[data-seg="pt-s${i}"] button`, el).forEach((b) => b.addEventListener('click', () => {
    PT.speaking[i] = b.dataset.v;
    $$(`[data-seg="pt-s${i}"] button`, el).forEach((x) => x.classList.toggle('on', x.dataset.v === b.dataset.v));
  })));
  $('#pt-finish', el).addEventListener('click', () => {
    if (PT_SPEAKING.some((_, i) => PT.speaking[i] == null)) { toast('Score every speaking question', 'err'); return; }
    const online = PT.partScores.reduce((a, b) => a + (b || 0), 0);
    const speaking = PT_SPEAKING.reduce((n, _, i) => n + Number(PT.speaking[i]), 0);
    const total = online + speaking;
    PT.results = { online, speaking, total, level: ptLevel(total), final: ptLevel(total), notes: '', saved: false };
    PT.stage = 'result';
    renderPlacement();
  });
}

function groupsForLevel(level) {
  return tutorNames().filter((n) => tutorLevel(n) === level);
}

function renderPtResult(el) {
  const R = PT.results;
  const L = LEVELS[R.final];
  const groups = groupsForLevel(R.final);
  el.innerHTML = `
    <div class="glass pt-test">
      <div class="pt-top"><span><b>${esc(PT.info.student_name)}</b>${PT.info.class_name ? ` · ${esc(PT.info.class_name)}` : ''}</span></div>
      <div class="pt-score">
        <div><small>Total</small><b>${R.total}</b><span>of ${PT_MAX}</span></div>
        <div><small>Suggested level</small><b>${esc(LEVELS[R.level].name)}</b><span>${esc(LEVELS[R.level].exam)}</span></div>
      </div>
      <table class="mini pt-break">
        ${PT_PARTS.map((p, i) => `<tr><td>${esc(p.name)} · ${esc(p.level)}</td><td>${PT.partScores[i] == null ? '<span class="muted">skipped</span>' : `${PT.partScores[i]} / ${p.items.length}`}</td></tr>`).join('')}
        <tr><td>Speaking</td><td>${R.speaking} / ${PT_SPEAKING.length * 2}</td></tr>
      </table>
      <p class="hint">Bands: Starter 0–15 · Beginner A 16–28 · Elementary B 29–42 · Pre-Intermediate C 43–54</p>
      <label>Level to place in</label>
      ${seg('pt-final', LEVEL_ORDER.map((k) => [k, LEVELS[k].name]), R.final, R.saved)}
      <p class="hint small-gap">${groups.length ? `Groups at ${esc(L.name)}: ${groups.map(esc).join(', ')}` : `No tutor group is set to ${esc(L.name)} yet.`}</p>
      <label for="pt-notes">Notes (optional)</label>
      <textarea id="pt-notes" rows="2" ${R.saved ? 'disabled' : ''}>${esc(R.notes)}</textarea>
      <div class="row">
        ${R.saved ? '<span class="muted">Saved</span>' : '<button id="pt-save" class="primary">Save result</button>'}
        <button id="pt-new" class="ghost">New test</button>
      </div>
    </div>`;
  $$('[data-seg="pt-final"] button', el).forEach((b) => b.addEventListener('click', () => { R.final = b.dataset.v; R.notes = $('#pt-notes', el).value; renderPlacement(); }));
  $('#pt-new', el).addEventListener('click', () => {
    if (!R.saved && !confirm('This result is not saved yet. Start a new test anyway?')) return;
    PT.stage = 'home'; renderPlacement();
  });
  $('#pt-save', el)?.addEventListener('click', async () => {
    R.notes = $('#pt-notes', el).value.trim();
    try {
      await db.insert('placement_tests', [{
        ...PT.info, answers: PT.answers, part_scores: PT.partScores, speaking: PT.speaking,
        online_score: R.online, speaking_score: R.speaking, total: R.total, level: R.level, final_level: R.final, notes: R.notes,
      }]);
      R.saved = true; toast('Result saved', 'ok'); renderPlacement();
    } catch (e) {
      toast(/placement_tests/.test(e.message) ? 'The database is not ready yet: run update-placement.sql in Supabase first' : e.message, 'err');
    }
  });
}

async function loadPtResults() {
  const box = $('#pt-list');
  if (!box) return;
  try {
    const rows = await db.select('placement_tests', 'order=created_at.desc&limit=300') || [];
    box.innerHTML = rows.length ? `<table class="mini pt-table">
      <tr><th>Date</th><th>Student</th><th>Score</th><th>Level</th><th>Tutor</th></tr>
      ${rows.map((r) => `<tr>
        <td>${new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
        <td><b>${esc(r.student_name)}</b>${r.class_name || r.gender ? `<br><span class="muted">${esc([r.class_name, GROUP[r.gender]].filter(Boolean).join(' '))}</span>` : ''}</td>
        <td>${r.total}/${PT_MAX}</td>
        <td>${esc(LEVELS[r.final_level || r.level]?.name || '')}${r.final_level && r.final_level !== r.level ? '<br><span class="muted">changed by tutor</span>' : ''}</td>
        <td>${esc(r.tester)}</td></tr>`).join('')}
    </table>` : '<p class="muted">No tests yet.</p>';
  } catch (e) {
    box.innerHTML = `<p class="muted">${/placement_tests/.test(e.message) ? 'Results will appear here once the database update (update-placement.sql) has been run.' : esc(e.message)}</p>`;
  }
}
