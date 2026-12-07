// Text helpers and the printed report (format approved by the school).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || 'The student';
const GROUP = { L: 'Banin', P: 'Banat' };
const GENDER_CODE = { Banin: 'L', Banat: 'P' };
const classLabel = (r) => [r.class_name, GROUP[r.gender]].filter(Boolean).join(' ');
const PERIOD_LABEL = { MID: 'Mid-term', END: 'End of semester' };

function pron(text, g) {
  const m = g === 'L' ? ['himself', 'his', 'He', 'he', 'him'] : g === 'P' ? ['herself', 'her', 'She', 'she', 'her'] : ['themselves', 'their', 'They', 'they', 'them'];
  return text.replace(/himself\/herself/g, m[0]).replace(/his\/her/g, m[1]).replace(/He\/She/g, m[2])
    .replace(/he\/she/g, m[3]).replace(/him\/her/g, m[4]);
}

// Kalau salah satu bagian sudah memakai "and"/"dan", penghubung terakhir diganti
// supaya tidak berulang ("…, and …" / "…, serta …").
function joinList(items, and = 'and') {
  if (items.length <= 1) return items.join('');
  const busy = items.some((x) => x.includes(` ${and} `));
  const last = busy ? (and === 'dan' ? ', serta' : ', and') : ` ${and}`;
  return `${items.slice(0, -1).join(', ')}${last} ${items[items.length - 1]}`;
}
const endSentence = (t) => (/[.!?]"?$/.test(t) ? t : `${t}.`);

// Pilih variasi kalimat secara tetap per siswa, supaya komentar tiap anak berbeda
// tapi tidak berubah-ubah setiap kali dibuka.
function pick(r, salt, list) {
  let h = 7;
  for (const c of `${r.student_id}|${salt}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

function attitudeGroups(r) {
  const a = r.attributes || {};
  const by = (...v) => ATTRIBUTES.filter((x) => v.includes(a[x]));
  return { always: by('Always'), usually: by('Usually'), grow: by('Sometimes', 'Not yet') };
}

// Komentar bahasa Inggris, disusun dari pilihan tutor.
function composeComment(r) {
  const L = LEVELS[r.level] || LEVELS.starter;
  const name = firstName(r.student_name);
  const He = r.gender ? pron('He/She', r.gender) : name;
  const he = r.gender ? pron('he/she', r.gender) : name;
  const his = pron('his/her', r.gender);
  const str = (r.strengths || []).map((i) => L.strengths[i] && pron(L.strengths[i], r.gender)).filter(Boolean);
  const nxt = (r.next_steps || []).map((i) => L.nextSteps[i] && pron(L.nextSteps[i], r.gender)).filter(Boolean);
  const out = [];
  out.push(str.length ? pick(r, 'open', [
    `${name} ${joinList(str)}.`,
    `This semester, ${name} ${joinList(str)}.`,
    `${name} has made good progress in ${L.name}: ${he} ${joinList(str)}.`,
  ]) : pick(r, 'open', [
    `${name} has made steady progress in ${L.name} this semester.`,
    `${name} is settling well into ${L.name} and is building ${his} English step by step.`,
    `${name} has worked through the ${L.name} topics this semester with growing confidence.`,
  ]));
  const g = attitudeGroups(r);
  const lc = (xs) => joinList(xs.map((x) => x.toLowerCase()));
  if (g.always.length) out.push(`${He} is always ${lc(g.always)} in class${g.usually.length ? `, and usually ${lc(g.usually)}` : ''}.`);
  else if (g.usually.length) out.push(`${He} is usually ${lc(g.usually)} in class.`);
  else if (!g.grow.length) out.push(pick(r, 'att', [
    `${He} shows good effort and a positive attitude in class.`,
    `${He} works hard and keeps a positive attitude in lessons.`,
    `${He} takes part in lessons with a good attitude and tries ${his} best.`,
  ]));
  if (g.grow.length) out.push(`${He} is learning to be more ${lc(g.grow)}.`);
  if (nxt.length) out.push(endSentence(pick(r, 'next', [
    `Next step: ${joinList(nxt)}`,
    `To keep improving, ${he} should ${joinList(nxt)}`,
    `For next semester, ${he} is encouraged to ${joinList(nxt)}`,
  ])));
  return out.join(' ');
}

// Versi Bahasa Indonesia dari komentar di atas (kalimat yang sama, diterjemahkan).
function composeCommentId(r) {
  const L = LEVELS[r.level] || LEVELS.starter;
  const T = LEVELS_ID[r.level] || LEVELS_ID.starter;
  const name = `Ananda ${firstName(r.student_name)}`;
  const str = (r.strengths || []).map((i) => T.strengths[i]).filter(Boolean);
  const nxt = (r.next_steps || []).map((i) => T.nextSteps[i]).filter(Boolean);
  const dan = (xs) => joinList(xs, 'dan');
  const out = [];
  out.push(str.length ? pick(r, 'open', [
    `${name} ${dan(str)}.`,
    `Pada semester ini, ${name} ${dan(str)}.`,
    `${name} menunjukkan kemajuan yang baik di level ${L.name}: ia ${dan(str)}.`,
  ]) : pick(r, 'open', [
    `${name} menunjukkan kemajuan yang baik di level ${L.name} semester ini.`,
    `${name} mulai nyaman belajar di level ${L.name} dan kemampuan bahasa Inggrisnya berkembang sedikit demi sedikit.`,
    `${name} telah mempelajari materi level ${L.name} semester ini dengan rasa percaya diri yang terus tumbuh.`,
  ]));
  const g = attitudeGroups(r);
  const id = (xs) => dan(xs.map((x) => ATTRIBUTES_ID[x]));
  if (g.always.length) out.push(`Ia selalu ${id(g.always)} di kelas${g.usually.length ? `, serta biasanya ${id(g.usually)}` : ''}.`);
  else if (g.usually.length) out.push(`Ia biasanya ${id(g.usually)} di kelas.`);
  else if (!g.grow.length) out.push(pick(r, 'att', [
    'Ia menunjukkan usaha yang baik dan sikap yang positif di kelas.',
    'Ia belajar dengan sungguh-sungguh dan selalu bersikap positif.',
    'Ia mengikuti pelajaran dengan sikap yang baik dan berusaha sebaik mungkin.',
  ]));
  if (g.grow.length) out.push(`Ia sedang belajar untuk lebih ${id(g.grow)}.`);
  if (nxt.length) out.push(endSentence(pick(r, 'next', [
    `Langkah selanjutnya: ${dan(nxt)}`,
    `Agar terus berkembang, ${name} perlu ${dan(nxt)}`,
    `Untuk semester depan, ${name} disarankan untuk ${dan(nxt)}`,
  ])));
  return out.join(' ');
}

// Format komentar lama (sebelum ada variasi), untuk mengenali komentar yang belum diedit tutor.
function legacyComment(r) {
  const L = LEVELS[r.level];
  if (!L) return '';
  const str = (r.strengths || []).map((i) => pron(L.strengths[i] || '', r.gender)).filter(Boolean);
  const nxt = (r.next_steps || []).map((i) => pron(L.nextSteps[i] || '', r.gender)).filter(Boolean);
  let out = str.length
    ? `${firstName(r.student_name)} ${joinList(str)}. `
    : `${firstName(r.student_name)} has made steady progress in ${L.name} this semester. `;
  out += `${pron('He/She', r.gender)} ${r.gender ? 'shows' : 'show'} good effort and a positive attitude in class. `;
  if (nxt.length) out += `Next step: ${joinList(nxt)}`.replace(/[."]*$/, (m) => (m.includes('"') ? '."' : '.'));
  return out.trim();
}

// Komentar format lama yang belum diedit tutor (juga yang dibuat sebelum
// Banin/Banat atau pilihan komentar diisi).
function isLegacy(r) {
  const c = (r.comment || '').trim();
  if (!c) return false;
  for (const gender of [r.gender, '']) {
    for (const pickNone of [false, true]) {
      const x = { ...r, gender, ...(pickNone ? { strengths: [], next_steps: [] } : {}) };
      if (c === legacyComment(x)) return true;
    }
  }
  return false;
}
// Komentar masih buatan otomatis (belum ditulis ulang tutor)?
const commentIsAuto = (r) => !(r.comment || '').trim() || r.comment.trim() === composeComment(r) || isLegacy(r);
const commentEn = (r) => (isLegacy(r) ? composeComment(r) : r.comment || '');
// Terjemahan otomatis hanya untuk komentar otomatis; komentar tulisan tutor
// memakai terjemahan yang disimpan (comment_id).
const commentId = (r) => (r.comment_id || '').trim() || (r.comment && commentIsAuto(r) ? composeCommentId(r) : '');

function candoFor(level, skill, v) {
  const c = LEVELS[level].cando[skill];
  if (!v) return '—';
  return v >= 4 ? c[0] : v === 3 ? c[1] : c[2];
}

// Nilai ujian: angka 0–100, kosong (belum diisi), atau ABSENT (siswa tidak ikut ujian).
// Kolom checkpoint di database = nilai Mid-term test.
const ABSENT = -1;
const hasScore = (v) => v != null && v !== '' && Number(v) >= 0;
const testText = (v) => (Number(v) === ABSENT ? 'Not taken' : hasScore(v) ? esc(v) : '—');
// "Not assessed": kehadiran terlalu sedikit untuk menilai skill (disimpan di shields.na).
const notAssessed = (r) => !!r.shields?.na;
const lowAttendance = (r) => r.attendance != null && r.meetings > 0 && r.attendance < r.meetings / 2;

// Kesiapan ujian dari nilai tes: akhir semester pakai final test (kalau tidak ada, mid-term).
// Ready juga butuh ketiga skill minimal 4 shield; kalau belum, turun jadi nearly.
// Tidak ikut semua ujian yang ada = not yet.
const READY_MIN = 85;
const NEARLY_MIN = 65;
const READY_SHIELDS = 4;
function autoReadiness(r, period) {
  const tests = period === 'END' ? [r.final_test, r.checkpoint] : [r.checkpoint];
  const score = tests.find(hasScore);
  if (score == null) return tests.every((v) => Number(v) === ABSENT) ? 'notyet' : '';
  if (score < NEARLY_MIN) return 'notyet';
  if (score < READY_MIN) return 'nearly';
  return SKILLS.every((k) => Number(r.shields?.[k.id] || 0) >= READY_SHIELDS) ? 'ready' : 'nearly';
}

function shieldSvg(on) {
  return `<svg viewBox="0 0 24 28" class="shield ${on ? 'on' : ''}" aria-hidden="true"><path d="M12 1 L22 5 V13 C22 20 17.5 24.5 12 27 C6.5 24.5 2 20 2 13 V5 Z"/></svg>`;
}

function signatureBlock(label, name, image) {
  return `<div><span>${label}</span><b>${image ? `<img src="${image}" alt="">` : ''}</b><em>${esc(name) || '&nbsp;'}</em></div>`;
}

function reportHtml(r, ctx) {
  const { term, settings, tutors } = ctx;
  const L = LEVELS[r.level] || LEVELS.starter;
  const isMid = term.period === 'MID';
  const nextLevel = L.next ? LEVELS[L.next].name : 'CEFR A2+ preparation';
  const nextText = !r.readiness ? '—'
    : r.readiness === 'ready' ? `Next level: ${esc(nextLevel)}` : `Stay in ${esc(L.name)} to consolidate`;
  const tutor = tutors[r.tutor_name] || {};
  const tutorSign = tutor.sign_mode === 'digital' ? tutor.signature : '';
  const shields = r.shields || {};
  const attrs = r.attributes || {};
  const test = isMid
    ? `<div><small>Mid-term test</small><strong>${testText(r.checkpoint)}</strong><em>Score out of 100</em></div>`
    : `<div><small>Final test</small><strong>${testText(r.final_test)}</strong><em>Mid-term test: ${testText(r.checkpoint)}</em></div>`;
  const na = notAssessed(r);

  return `<article class="sheet${term.locked ? '' : ' draft'}" data-id="${esc(r.student_id)}">
    <header class="r-head">
      <img src="logo-cq.png" alt="">
      <div>
        <div class="r-school">SD Islam Tahfizh Cahaya Qur'an</div>
        <div class="r-title">English Club Report</div>
        <div class="r-sub">${PERIOD_LABEL[term.period]} · Semester ${esc(term.semester)} · Academic Year ${esc(term.academic_year)}</div>
      </div>
    </header>

    <table class="r-info">
      <tr><th>Name</th><td><strong>${esc(r.student_name)}</strong></td><th>Class</th><td>${esc(classLabel(r)) || '—'}</td></tr>
      <tr><th>English tutor</th><td>${esc(r.tutor_name) || '—'}</td><th>Attendance</th><td>${r.attendance != null && r.meetings ? `${esc(r.attendance)} of ${esc(r.meetings)} meetings` : '—'}</td></tr>
    </table>

    <h3><span>1</span>${isMid ? 'Mid-term result' : 'Semester result'}</h3>
    <div class="r-summary">
      <div><small>Level</small><strong>${esc(L.name)}</strong><em>Target: ${esc(L.exam)}</em></div>
      ${test}
      <div><small>Level readiness</small><strong>${r.readiness ? esc(READINESS_SHORT[r.readiness]) : '—'}</strong><em>${nextText}</em></div>
    </div>

    <h3><span>2</span>English skills</h3>
    ${na ? `<p class="r-na">Not assessed — attendance was too low to assess listening, reading &amp; writing and speaking this ${isMid ? 'term' : 'semester'}.</p>` : `<table class="r-skills">
      ${SKILLS.map((k) => {
        const v = Number(shields[k.id] || 0);
        return `<tr>
          <td class="sk"><strong>${k.label}</strong></td>
          <td class="sh"><div class="r-shields">${[1, 2, 3, 4, 5].map((i) => shieldSvg(i <= v)).join('')}</div><b>${v ? SHIELD_LABELS[v] : '—'}</b></td>
          <td>${esc(pron(candoFor(r.level, k.id, v), r.gender))}</td></tr>`;
      }).join('')}
    </table>`}
    ${na ? '' : `<p class="r-legend">Shields are scored 1–5: 5 Outstanding · 4 Very good · 3 Good · 2 Developing · 1 Beginning</p>`}

    <h3><span>3</span>Attitude in class</h3>
    <table class="r-attr"><tr>${ATTRIBUTES.map((a) => `<th>${a}</th>`).join('')}</tr><tr>${ATTRIBUTES.map((a) => `<td>${esc(attrs[a] || '—')}</td>`).join('')}</tr></table>

    <h3><span>4</span>Tutor's comment</h3>
    <div class="r-comment"><p>${esc(commentEn(r)) || '&nbsp;'}</p>${commentId(r) ? `<p class="r-comment-id"><small>Bahasa Indonesia</small>${esc(commentId(r))}</p>` : ''}</div>

    <div class="r-place">${esc(term.report_date)}</div>
    <div class="r-sign">
      ${signatureBlock('Parent / guardian', '', '')}
      ${signatureBlock('English tutor', r.tutor_name, tutorSign)}
      ${signatureBlock('Principal', settings.principal_name, settings.principal_signature)}
    </div>
  </article>`;
}
