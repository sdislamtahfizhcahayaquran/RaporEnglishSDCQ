// Text helpers and the printed report (format approved by the school).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || 'The student';
const GROUP = { L: 'Banin', P: 'Banat' };
const GENDER_CODE = { Banin: 'L', Banat: 'P' };
const classLabel = (r) => [r.class_name, GROUP[r.gender]].filter(Boolean).join(' ');
const PERIOD_LABEL = { MID: 'Mid-term', END: 'End of semester' };

function pron(text, g) {
  if (g === 'L') return text.replace(/himself\/herself/g, 'himself').replace(/his\/her/g, 'his').replace(/He\/She/g, 'He');
  if (g === 'P') return text.replace(/himself\/herself/g, 'herself').replace(/his\/her/g, 'her').replace(/He\/She/g, 'She');
  return text.replace(/himself\/herself/g, 'themselves').replace(/his\/her/g, 'their').replace(/He\/She/g, 'They');
}

function joinList(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function composeComment(r) {
  const L = LEVELS[r.level];
  const str = (r.strengths || []).map((i) => pron(L.strengths[i], r.gender)).filter(Boolean);
  const nxt = (r.next_steps || []).map((i) => pron(L.nextSteps[i], r.gender)).filter(Boolean);
  let out = str.length
    ? `${firstName(r.student_name)} ${joinList(str)}. `
    : `${firstName(r.student_name)} has made steady progress in ${L.name} this semester. `;
  out += `${pron('He/She', r.gender)} ${r.gender ? 'shows' : 'show'} good effort and a positive attitude in class. `;
  if (nxt.length) out += `Next step: ${joinList(nxt)}`.replace(/[."]*$/, (m) => (m.includes('"') ? '."' : '.'));
  return out.trim();
}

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
  const nextLevel = L.next ? LEVELS[L.next].name : 'A2 Key (KET) preparation';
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
      <div><small>Level</small><strong>${esc(L.name)}</strong><em>Target: Cambridge ${esc(L.exam)}</em></div>
      ${test}
      <div><small>Cambridge exam readiness</small><strong>${r.readiness ? esc(READINESS_SHORT[r.readiness]) : '—'}</strong><em>${nextText}</em></div>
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
    ${na ? '' : `<p class="r-legend">Shields are scored 1–5, as in Cambridge Young Learners results: 5 Outstanding · 4 Very good · 3 Good · 2 Developing · 1 Beginning</p>`}

    <h3><span>3</span>Attitude in class</h3>
    <table class="r-attr"><tr>${ATTRIBUTES.map((a) => `<th>${a}</th>`).join('')}</tr><tr>${ATTRIBUTES.map((a) => `<td>${esc(attrs[a] || '—')}</td>`).join('')}</tr></table>

    <h3><span>4</span>Tutor's comment</h3>
    <div class="r-comment">${esc(r.comment) || '&nbsp;'}</div>

    <div class="r-place">${esc(term.report_date)}</div>
    <div class="r-sign">
      ${signatureBlock('Parent / guardian', '', '')}
      ${signatureBlock('English tutor', r.tutor_name, tutorSign)}
      ${signatureBlock('Principal', settings.principal_name, settings.principal_signature)}
    </div>
  </article>`;
}
