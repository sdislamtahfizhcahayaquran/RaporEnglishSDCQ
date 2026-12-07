const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const app = {
  terms: [],
  settings: { principal_name: '', principal_signature: '', active_term: null },
  tutors: {},
  termId: null,
  rows: [],
  currentId: null,
  adminPass: null,
  view: 'students',
};

const term = () => app.terms.find((t) => t.id === app.termId) || null;
const locked = () => !!term()?.locked;
const termLabel = (t) => `${t.academic_year} · Semester ${t.semester} · ${PERIOD_LABEL[t.period]}`;
const current = () => app.rows.find((r) => r.student_id === app.currentId) || null;
const tutorLevel = (name) => app.tutors[name]?.level || TUTOR_LEVELS[name] || '';
// Belum disentuh tutor: aman untuk disesuaikan levelnya otomatis.
const untouched = (r) => !(r.strengths || []).length && !(r.next_steps || []).length
  && !SKILLS.some((k) => r.shields?.[k.id]) && !r.comment;
const skillsDone = (r) => notAssessed(r) || SKILLS.every((k) => r.shields?.[k.id]);
const isComplete = (r) => !!(r.gender && skillsDone(r) && r.readiness && r.comment);

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, kind = '') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `toast no-print show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast no-print'; }, 2600);
}

/* ---------- Load ---------- */
async function loadMeta() {
  const [terms, settings, tutors] = await Promise.all([
    db.select('terms', 'order=created_at.desc'),
    db.select('app_settings', 'id=eq.1'),
    db.select('tutors', 'order=name'),
  ]);
  app.terms = terms || [];
  app.settings = (settings && settings[0]) || app.settings;
  app.tutors = Object.fromEntries((tutors || []).map((t) => [t.name, t]));
  if (!app.termId || !app.terms.some((t) => t.id === app.termId)) {
    app.termId = app.settings.active_term || app.terms[0]?.id || null;
  }
}

async function loadRows() {
  if (!app.termId) { app.rows = []; return; }
  app.rows = await db.select('reports', `term_id=eq.${encodeURIComponent(app.termId)}&order=student_name`) || [];
}

/* ---------- Roster sync from EkskulSDCQ ---------- */
async function syncRoster({ quiet = false } = {}) {
  const t = term();
  if (!t || t.locked || t.id !== app.settings.active_term) return;
  const status = $('#sync-status');
  status.textContent = 'Syncing…';
  try {
    const boot = await ekskul('bootstrap');
    const ex = (boot.extracurriculars || []).find((x) => /english/i.test(x.name));
    if (!ex) throw new Error('English Club not found');
    const assigns = (boot.assignments || []).filter((a) => a.extracurricular_id === ex.id);
    const meetings = t.period === 'MID' ? Number(ex.pts_target_sessions || 8) : Number(ex.total_target_sessions || 16);
    const periods = t.period === 'MID' ? ['PTS'] : ['PTS', 'SEMESTER'];

    const found = [];
    await Promise.all(assigns.map(async (a) => {
      const tutorName = a.coach_name || a.label || '';
      const [roster, ...att] = await Promise.all([
        ekskul('roster', { assignment_id: a.id }),
        ...periods.map((p) => ekskul('load_assessments', { assignment_id: a.id, semester_no: Number(t.semester), assessment_period: p })),
      ]);
      const hadir = new Map();
      att.forEach((d) => (d.rows || []).forEach((r) => hadir.set(r.student_id, (hadir.get(r.student_id) || 0) + Number(r.hadir || 0))));
      (roster.students || []).forEach((s) => found.push({
        student_id: s.id, student_name: s.full_name, tutor_name: tutorName, assignment_id: a.id,
        attendance: hadir.has(s.id) ? hadir.get(s.id) : null, meetings,
        class_name: s.class_name || '', gender: GENDER_CODE[s.gender_group] || '',
      }));
    }));

    const existing = new Map(app.rows.map((r) => [r.student_id, r]));
    // Kelas & Banin/Banat dari CQlass; bila kosong pakai nilai yang sudah ada.
    found.forEach((f) => {
      const r = existing.get(f.student_id) || {};
      if (!f.class_name) f.class_name = r.class_name || '';
      if (!f.gender) f.gender = r.gender || '';
      const tl = tutorLevel(f.tutor_name);
      if (existing.has(f.student_id)) f.level = tl && untouched(r) ? tl : r.level;
    });
    const fresh = found.filter((f) => !existing.has(f.student_id));
    const changed = found.filter((f) => {
      const r = existing.get(f.student_id);
      return r && (r.student_name !== f.student_name || r.tutor_name !== f.tutor_name
        || r.assignment_id !== f.assignment_id || r.attendance !== f.attendance || r.meetings !== f.meetings
        || (r.class_name || '') !== f.class_name || (r.gender || '') !== f.gender || r.level !== f.level);
    });

    if (fresh.length) {
      // Bawa level, Banin/Banat, dan kelas dari rapor sebelumnya bila ada.
      const ids = fresh.map((f) => `"${f.student_id}"`).join(',');
      const past = await db.select('reports', `select=student_id,level,gender,class_name&student_id=in.(${ids})&order=updated_at.desc`) || [];
      const last = new Map();
      past.forEach((p) => { if (!last.has(p.student_id)) last.set(p.student_id, p); });
      await db.insert('reports', fresh.map((f) => {
        const p = last.get(f.student_id) || {};
        return { ...f, term_id: t.id, level: tutorLevel(f.tutor_name) || p.level || 'starter', gender: f.gender || p.gender || '', class_name: f.class_name || p.class_name || '' };
      }), { upsert: true, onConflict: 'term_id,student_id' });
    }
    if (changed.length) {
      await db.insert('reports', changed.map((f) => ({ ...f, term_id: t.id })), { upsert: true, onConflict: 'term_id,student_id' });
    }
    const tutorNames = [...new Set(found.map((f) => f.tutor_name).filter(Boolean))].filter((n) => !app.tutors[n]);
    if (tutorNames.length) {
      await request(`${DB_URL}/rest/v1/tutors?on_conflict=name`, {
        method: 'POST', body: tutorNames.map((name) => ({ name })),
        headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' },
      });
      tutorNames.forEach((name) => { app.tutors[name] = { name, sign_mode: 'wet', signature: '' }; });
    }
    if (fresh.length || changed.length) await loadRows();
    status.textContent = `Synced ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    if (!quiet && !fresh.length && !changed.length) toast('Roster is up to date');
    if (fresh.length) toast(`${fresh.length} new student${fresh.length > 1 ? 's' : ''} added`, 'ok');
    renderAll();
  } catch (e) {
    status.textContent = 'Sync failed';
    if (!quiet) toast(e.message, 'err');
  }
}

/* ---------- Saving (debounced per student) ---------- */
const pending = new Map();
let saveTimer;
function patch(studentId, fields) {
  const r = app.rows.find((x) => x.student_id === studentId);
  if (!r || locked()) return;
  Object.assign(r, fields);
  pending.set(studentId, { ...(pending.get(studentId) || {}), ...fields });
  setSaveState('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 500);
}

async function flush() {
  const jobs = [...pending.entries()];
  pending.clear();
  try {
    for (const [id, fields] of jobs) {
      const res = await db.update('reports', { term_id: app.termId, student_id: id }, fields);
      if (Array.isArray(res) && !res.length) throw new Error('This term is locked');
    }
    setSaveState('saved');
  } catch (e) {
    setSaveState('error');
    toast(`Not saved: ${e.message}`, 'err');
  }
}

function setSaveState(s) {
  const el = $('#save-state');
  if (!el) return;
  el.dataset.state = s;
  el.textContent = { saving: 'Saving…', saved: 'Saved', error: 'Not saved' }[s] || '';
}

/* ---------- Header ---------- */
function renderHeader() {
  const sel = $('#term-select');
  sel.innerHTML = app.terms.map((t) => `<option value="${esc(t.id)}">${esc(termLabel(t))}${t.id === app.settings.active_term ? '' : ' (archive)'}</option>`).join('');
  sel.value = app.termId || '';
  const b = $('#lock-badge');
  b.textContent = locked() ? 'Locked' : 'Open';
  b.className = `badge ${locked() ? 'locked' : 'open'}`;
}

$('#term-select').addEventListener('change', async (e) => {
  app.termId = e.target.value;
  app.currentId = null;
  await loadRows();
  renderAll();
  syncRoster({ quiet: true });
});

/* ---------- Navigation ---------- */
$$('#nav button').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
function showView(v) {
  app.view = v;
  $$('#nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
  $$('.view').forEach((s) => s.classList.toggle('active', s.id === `view-${v}`));
  document.body.classList.toggle('show-print', v === 'print');
  if (v === 'print') renderPrint();
  if (v === 'tutors') renderTutors();
  if (v === 'admin') renderAdmin();
}

/* ---------- Filters & list ---------- */
function tutorNames() {
  return [...new Set([...Object.keys(app.tutors), ...app.rows.map((r) => r.tutor_name)].filter(Boolean))].sort();
}

function fillFilterOptions() {
  const tutorOpts = tutorNames().map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
  const levelOpts = LEVEL_ORDER.map((k) => `<option value="${k}">${LEVELS[k].name}</option>`).join('');
  for (const id of ['#f-tutor', '#p-tutor']) {
    const el = $(id); let v = el.value;
    if (id === '#f-tutor' && !app.tutorRestored) { app.tutorRestored = true; try { v = localStorage.getItem('tutor') || ''; } catch (e) { /* ignore */ } }
    el.innerHTML = `<option value="">All tutors</option>${tutorOpts}`; el.value = v;
    if (el.value !== v) el.value = '';
  }
  for (const id of ['#f-level', '#p-level']) {
    const el = $(id); const v = el.value;
    el.innerHTML = `<option value="">All levels</option>${levelOpts}`; el.value = v;
  }
}

function filtered(prefix) {
  const tutor = $(`#${prefix}-tutor`).value;
  const level = $(`#${prefix}-level`).value;
  const group = $(`#${prefix}-group`).value;
  const q = prefix === 'f' ? $('#search').value.trim().toLowerCase() : '';
  return app.rows.filter((r) => (!tutor || r.tutor_name === tutor) && (!level || r.level === level)
    && (!group || r.gender === group) && (!q || r.student_name.toLowerCase().includes(q)));
}

function renderList() {
  fillFilterOptions();
  const list = filtered('f');
  const done = app.rows.filter(isComplete).length;
  $('#stats').innerHTML = `
    <div><b>${app.rows.length}</b><span>Students</span></div>
    <div><b>${done}</b><span>Complete</span></div>
    <div class="ring" style="--p:${app.rows.length ? Math.round((done / app.rows.length) * 100) : 0}"><span>${app.rows.length ? Math.round((done / app.rows.length) * 100) : 0}%</span></div>`;
  $('#student-list').innerHTML = list.length ? list.map((r) => `
    <li data-id="${esc(r.student_id)}" class="${r.student_id === app.currentId ? 'active' : ''}">
      <i class="dot ${isComplete(r) ? 'done' : (r.shields && SKILLS.some((k) => r.shields[k.id])) ? 'partial' : ''}"></i>
      <span class="nm">${esc(r.student_name)}</span>
      <span class="meta">${esc(r.tutor_name)} · ${LEVELS[r.level]?.name || ''}${GROUP[r.gender] ? ` · ${GROUP[r.gender]}` : ''}</span>
    </li>`).join('') : `<li class="empty">${app.rows.length ? 'No match' : 'No students yet'}</li>`;
  $$('#student-list li[data-id]').forEach((li) => li.addEventListener('click', () => {
    app.currentId = li.dataset.id; renderList(); renderEditor();
  }));
}
['#search', '#f-tutor', '#f-level', '#f-group'].forEach((s) => $(s).addEventListener('input', renderList));
$('#f-tutor').addEventListener('change', (e) => { try { localStorage.setItem('tutor', e.target.value); } catch (err) { /* ignore */ } });
$('#btn-sync').addEventListener('click', () => syncRoster());

/* ---------- Editor ---------- */
function seg(name, options, value, disabled) {
  return `<div class="seg" data-seg="${name}">${options.map(([v, l]) =>
    `<button type="button" data-v="${esc(v)}" class="${String(value) === String(v) ? 'on' : ''}" ${disabled ? 'disabled' : ''}>${esc(l)}</button>`).join('')}</div>`;
}

// Kolom nilai ujian + tombol "Absent" (siswa tidak ikut ujian, bukan nilai 0).
function testField(f, label, value, disabled) {
  const absent = Number(value) === ABSENT;
  const d = disabled ? 'disabled' : '';
  return `<div class="field"><span class="field-label">${label}</span>
    <div class="test-input">
      <input class="score" type="number" inputmode="numeric" min="0" max="100" data-f="${f}" value="${absent ? '' : esc(value ?? '')}" placeholder="${absent ? 'Not taken' : '0–100'}" ${absent ? 'disabled' : d}>
      <button type="button" class="ghost small toggle ${absent ? 'on' : ''}" data-absent="${f}" ${d}>Absent</button>
    </div></div>`;
}

function stepsDone(r) {
  const needFinal = term()?.period === 'END';
  return [
    !!(r.readiness && r.checkpoint != null && (!needFinal || r.final_test != null)),
    skillsDone(r),
    ATTRIBUTES.every((a) => r.attributes?.[a]),
    !!(r.comment && r.comment.trim()),
  ];
}

function nextStudentId() {
  const list = filtered('f');
  const i = list.findIndex((r) => r.student_id === app.currentId);
  const after = [...list.slice(i + 1), ...list.slice(0, Math.max(i, 0))];
  return (after.find((r) => !isComplete(r)) || list[i + 1] || null)?.student_id || null;
}

function step(n, title, done, body) {
  return `<section class="step ${done ? 'done' : ''}">
    <header><span class="step-num">${done ? '&#10003;' : n}</span><h4>${title}</h4></header>
    ${body}
  </section>`;
}

function renderEditor() {
  const el = $('#editor');
  const r = current();
  if (!r) {
    el.innerHTML = `<div class="placeholder"><img src="logo-cq.png" alt=""><p>Choose a student from the list</p></div>`;
    return;
  }
  // Komentar format lama yang belum diedit tutor diganti versi baru yang bervariasi.
  if (isLegacy(r) && !locked()) patch(r.student_id, { comment: composeComment(r) });
  const L = LEVELS[r.level] || LEVELS.starter;
  const dis = locked();
  const d = dis ? 'disabled' : '';
  const sh = r.shields || {};
  const idCol = app.rows.some((x) => 'comment_id' in x);
  const na = notAssessed(r);
  const done = stepsDone(r);
  const count = done.filter(Boolean).length;
  const isEnd = term()?.period === 'END';
  const cls = classLabel(r);

  el.innerHTML = `
    <div class="ed-head">
      <div>
        <h2>${esc(r.student_name)}</h2>
        <p class="muted">${cls ? `<b class="cls">${esc(cls)}</b> · ` : ''}${esc(r.tutor_name)} · ${r.attendance != null ? `${r.attendance}/${r.meetings || '-'} meetings` : 'No attendance yet'}</p>
      </div>
      <div class="ed-actions">
        <span id="save-state" class="save-state">${dis ? 'Locked' : ''}</span>
      </div>
    </div>

    <div class="progress">
      <div class="progress-bar"><i style="width:${count * 25}%"></i></div>
      <span>${count === 4 ? 'Report complete' : `${count} of 4 steps done`}</span>
    </div>

    ${step(1, 'Level and tests', done[0], `
      ${tutorLevel(r.tutor_name) ? `
      <p class="level-line">Level <b>${esc(L.name)}</b> · ${esc(L.exam)}${r.level !== tutorLevel(r.tutor_name) ? ' <span class="muted">(different from the group)</span>' : ''}</p>
      <details class="adjust"><summary>Change level for this student only</summary>
        ${seg('level', LEVEL_ORDER.map((k) => [k, LEVELS[k].name]), r.level, dis)}</details>` : `
      <div class="field"><span class="field-label">Level</span>
        ${seg('level', LEVEL_ORDER.map((k) => [k, LEVELS[k].name]), r.level, dis)}</div>`}
      ${lowAttendance(r) ? `<p class="note-low">Low attendance: ${r.attendance} of ${r.meetings} meetings. If there is not enough to judge, mark the skills as "Not assessed" in step 2.</p>` : ''}
      <div class="field-row">
        ${testField('checkpoint', 'Mid-term test score', r.checkpoint, dis)}
        ${isEnd ? testField('final_test', 'Final test score', r.final_test, dis) : ''}
      </div>
      <div class="field"><span class="field-label">Ready for ${esc(L.exam)}?</span>
        ${seg('readiness', Object.entries(READINESS_SHORT), r.readiness, dis)}
        <p class="hint small-gap">Filled from the ${isEnd ? 'final test (or the mid-term test if the final was missed)' : 'test'} score: ${READY_MIN}+ ready (with ${READY_SHIELDS}+ shields in every skill), ${NEARLY_MIN}–${READY_MIN - 1} nearly ready, below ${NEARLY_MIN} not yet. Absent from every test = not yet. Tap to change.</p></div>
    `)}

    ${step(2, 'English skills', done[1], `
      ${na ? '' : `<p class="hint">Tap the shields: 1 = beginning, 5 = outstanding.</p>`}
      ${na ? `<p class="note-low">Not assessed. The report will say attendance was too low to assess the skills.</p>` : SKILLS.map((k) => `
        <div class="skill">
          <div><b>${k.label}</b></div>
          <div class="shield-pick" data-skill="${k.id}">${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-v="${i}" ${d} aria-label="${i}">${shieldSvg(i <= (sh[k.id] || 0))}</button>`).join('')}</div>
          <span class="skill-label">${sh[k.id] ? SHIELD_LABELS[sh[k.id]] : ''}</span>
        </div>`).join('')}
      <button type="button" class="ghost small toggle ${na ? 'on' : ''}" id="btn-na" ${d}>${na ? 'Assess skills again' : 'Not assessed (attendance too low)'}</button>
    `)}

    ${step(3, 'Attitude in class', done[2], `
      ${dis ? '' : `<div class="quick">Same for all: ${ATTRIBUTE_SCALE.slice(0, 3).map((v) => `<button type="button" class="ghost small" data-all="${v}">${v}</button>`).join('')}</div>`}
      <div class="attr-list">
        ${ATTRIBUTES.map((a) => `<div class="attr-row"><b>${a}</b>${seg(`attr:${a}`, ATTRIBUTE_SCALE.map((v) => [v, v]), r.attributes?.[a] || '', dis)}</div>`).join('')}
      </div>
    `)}

    ${step(4, "Tutor's comment", done[3], `
      <p class="hint">Pick what fits. The comment writes itself, and you can still edit it.</p>
      <span class="field-label">Strengths</span>
      <div class="chips" data-arr="strengths">${L.strengths.map((t, i) => `<button type="button" data-v="${i}" class="${(r.strengths || []).includes(i) ? 'on' : ''}" ${d}>${esc(pron(t, r.gender))}</button>`).join('')}</div>
      <span class="field-label">Next steps</span>
      <div class="chips" data-arr="next_steps">${L.nextSteps.map((t, i) => `<button type="button" data-v="${i}" class="${(r.next_steps || []).includes(i) ? 'on' : ''}" ${d}>${esc(pron(t, r.gender))}</button>`).join('')}</div>
      <span class="field-label">Comment (English)</span>
      <textarea data-f="comment" rows="4" ${d}>${esc(r.comment)}</textarea>
      <span class="field-label">Bahasa Indonesia</span>
      <textarea data-f="comment_id" rows="4" ${idCol && !dis ? '' : 'disabled'} placeholder="${commentIsAuto(r) ? 'Translated automatically' : 'Write the Indonesian version of the comment above'}">${esc(commentId(r))}</textarea>
      <p class="hint small-gap">${idCol
        ? 'Translated automatically from the choices above. If you rewrite the English comment yourself, update this too. Clear it to go back to the automatic translation.'
        : 'Translated automatically from the choices above. Editing will be possible once the database update has been run.'}</p>
    `)}

    <details class="adjust profile">
      <summary>Class and group ${cls ? `(${esc(cls)})` : '— not set'} · change</summary>
      <div class="field-row">
        <div class="field"><span class="field-label">Group</span>${seg('gender', [['L', 'Banin'], ['P', 'Banat']], r.gender, dis)}</div>
        <div class="field"><span class="field-label">Class</span><input data-f="class_name" value="${esc(r.class_name)}" placeholder="3A" ${d}></div>
      </div>
    </details>

    <div class="ed-foot">
      <button type="button" class="primary" id="btn-next">Next student &rarr;</button>
    </div>`;

  const id = r.student_id;
  const rerender = () => { renderEditor(); renderList(); };
  // Kesiapan ikut berubah selama tutor belum mengubahnya sendiri.
  const withReadiness = (fields) => {
    const period = term()?.period;
    if (r.readiness && r.readiness !== autoReadiness(r, period)) return fields;
    return { ...fields, readiness: autoReadiness({ ...r, ...fields }, period) };
  };
  // Komentar ikut tersusun ulang selama tutor belum menulisnya sendiri.
  const withComment = (fields) => (commentIsAuto(r) ? { ...fields, comment: composeComment({ ...r, ...fields }) } : fields);

  $$('[data-f]', el).forEach((inp) => inp.addEventListener('input', () => {
    const f = inp.dataset.f;
    let v = inp.value;
    const fields = {};
    if (f === 'checkpoint' || f === 'final_test') {
      v = v === '' ? null : Math.max(0, Math.min(100, Number(v)));
      const period = term()?.period;
      const before = autoReadiness(r, period);
      if (!r.readiness || r.readiness === before) {
        fields.readiness = autoReadiness({ ...r, [f]: v }, period);
        $$('[data-seg=readiness] button', el).forEach((b) => b.classList.toggle('on', b.dataset.v === fields.readiness));
      }
    }
    patch(id, { [f]: v, ...fields });
  }));
  $$('[data-f]', el).forEach((inp) => inp.addEventListener('change', rerender));
  $$('[data-seg]', el).forEach((g) => $$('button', g).forEach((b) => b.addEventListener('click', () => {
    const f = g.dataset.seg;
    const v = b.dataset.v;
    if (f.startsWith('attr:')) {
      const a = f.slice(5);
      patch(id, withComment({ attributes: { ...r.attributes, [a]: r.attributes?.[a] === v ? '' : v } }));
    } else if (f === 'level') {
      if (r.level !== v) patch(id, withComment({ level: v, strengths: [], next_steps: [] }));
    } else {
      patch(id, { [f]: r[f] === v ? '' : v });
    }
    rerender();
  })));
  $$('[data-all]', el).forEach((b) => b.addEventListener('click', () => {
    patch(id, withComment({ attributes: Object.fromEntries(ATTRIBUTES.map((a) => [a, b.dataset.all])) }));
    rerender();
  }));
  $$('.shield-pick', el).forEach((p) => $$('button', p).forEach((b) => b.addEventListener('click', () => {
    const k = p.dataset.skill; const v = Number(b.dataset.v);
    patch(id, withReadiness({ shields: { ...r.shields, [k]: r.shields?.[k] === v ? 0 : v } }));
    rerender();
  })));
  $('#btn-na', el)?.addEventListener('click', () => {
    patch(id, { shields: { ...r.shields, na: !na } });
    rerender();
  });
  $$('[data-absent]', el).forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.absent;
    patch(id, withReadiness({ [f]: Number(r[f]) === ABSENT ? null : ABSENT }));
    rerender();
  }));
  $$('.chips', el).forEach((c) => $$('button', c).forEach((b) => b.addEventListener('click', () => {
    const f = c.dataset.arr; const v = Number(b.dataset.v);
    const arr = r[f] || [];
    patch(id, withComment({ [f]: arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v].sort((a, b2) => a - b2) }));
    rerender();
  })));
  $('#btn-next', el).addEventListener('click', () => {
    const next = nextStudentId();
    if (!next) { toast('All students in this list are complete', 'ok'); return; }
    app.currentId = next; rerender();
    $(`#student-list li[data-id="${CSS.escape(next)}"]`)?.scrollIntoView({ block: 'nearest' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ---------- Print ---------- */
function ctx() {
  return { term: term(), settings: app.settings, tutors: app.tutors };
}

function renderPrint() {
  fillFilterOptions();
  const list = filtered('p').sort((a, b) => (a.gender || '').localeCompare(b.gender || '')
    || (a.class_name || '').localeCompare(b.class_name || '') || a.student_name.localeCompare(b.student_name));
  $('#p-count').textContent = `${list.length} report${list.length === 1 ? '' : 's'}`;
  $('#print-area').innerHTML = term() && list.length ? list.map((r) => reportHtml(r, ctx())).join('')
    : '<p class="empty no-print">No reports to show</p>';
  fitSheets();
}

// Rapor harus muat satu halaman A4. Rapor yang kepanjangan (biasanya karena komentar
// panjang) dirapatkan bertahap: fit1 → fit4.
function fitSheets() {
  const area = $('#print-area');
  const shown = document.body.classList.contains('show-print');
  if (!shown) document.body.classList.add('show-print');
  area.classList.add('measuring');
  const limit = (297 * 96) / 25.4 + 1;
  $$('.sheet', area).forEach((s) => {
    s.classList.remove('fit1', 'fit2', 'fit3', 'fit4');
    for (let i = 1; i <= 4 && s.offsetHeight > limit; i++) s.classList.add(`fit${i}`);
  });
  area.classList.remove('measuring');
  if (!shown) document.body.classList.remove('show-print');
}
window.addEventListener('beforeprint', fitSheets);
['#p-tutor', '#p-level', '#p-group'].forEach((s) => $(s).addEventListener('input', renderPrint));
$('#btn-print').addEventListener('click', () => { renderPrint(); window.print(); });

/* ---------- Tutors ---------- */
// Level ditentukan per kelompok tutor: semua siswa tutor itu ikut levelnya.
async function applyTutorLevel(name, level) {
  const t = term();
  if (!t || t.locked) return 0;
  const moved = await request(
    `${DB_URL}/rest/v1/reports?term_id=eq.${encodeURIComponent(t.id)}&tutor_name=eq.${encodeURIComponent(name)}&level=neq.${level}`,
    { method: 'PATCH', body: { level, strengths: [], next_steps: [] }, headers: { Prefer: 'return=representation' } },
  ) || [];
  moved.forEach((m) => { const r = app.rows.find((x) => x.student_id === m.student_id); if (r) Object.assign(r, m); });
  return moved.length;
}

function renderTutors() {
  const names = tutorNames();
  $('#tutor-grid').innerHTML = names.length ? names.map((n) => {
    const t = app.tutors[n] || { name: n, sign_mode: 'wet', signature: '' };
    const rows = app.rows.filter((r) => r.tutor_name === n);
    const done = rows.filter(isComplete).length;
    return `<div class="glass tutor" data-name="${esc(n)}">
      <div class="tutor-head">
        <div class="avatar">${esc(n.replace(/^(Mr|Ms|Mrs)\.?\s+/i, '').slice(0, 1))}</div>
        <div><b>${esc(n)}</b><span class="muted">${done}/${rows.length} reports complete</span></div>
      </div>
      <div class="bar"><i style="width:${rows.length ? (done / rows.length) * 100 : 0}%"></i></div>
      <label>Group level</label>
      <select data-level ${locked() ? 'disabled' : ''}>
        <option value="">Choose level</option>
        ${LEVEL_ORDER.map((k) => `<option value="${k}" ${tutorLevel(n) === k ? 'selected' : ''}>${LEVELS[k].name} · ${LEVELS[k].exam}</option>`).join('')}
      </select>
      <label>Signature</label>
      ${seg('sign_mode', [['wet', 'Wet ink'], ['digital', 'Digital']], t.sign_mode, false)}
      ${t.sign_mode === 'digital' ? `
        <div class="sig-box">${t.signature ? `<img src="${t.signature}" alt="Signature">` : '<span class="muted">No signature uploaded</span>'}</div>
        <label class="upload">${t.signature ? 'Replace signature' : 'Upload signature'}<input type="file" accept="image/*" hidden></label>` : ''}
    </div>`;
  }).join('') : '<p class="empty">Tutors appear after the roster is synced</p>';

  $$('.tutor').forEach((card) => {
    const name = card.dataset.name;
    const save = async (fields) => {
      try {
        await db.insert('tutors', [{ name, ...fields }], { upsert: true, onConflict: 'name' });
        app.tutors[name] = { ...(app.tutors[name] || { name, signature: '' }), ...fields };
        renderTutors();
        toast('Saved', 'ok');
      } catch (e) { toast(e.message, 'err'); }
    };
    $$('[data-seg=sign_mode] button', card).forEach((b) => b.addEventListener('click', () => save({ sign_mode: b.dataset.v })));
    $('[data-level]', card).addEventListener('change', async (e) => {
      const level = e.target.value;
      if (!level) return;
      try {
        await db.insert('tutors', [{ name, level }], { upsert: true, onConflict: 'name' });
        app.tutors[name] = { ...(app.tutors[name] || { name, sign_mode: 'wet', signature: '' }), level };
        const n = await applyTutorLevel(name, level);
        renderAll();
        toast(n ? `${n} student${n > 1 ? 's' : ''} moved to ${LEVELS[level].name}` : 'Saved', 'ok');
      } catch (err) {
        toast(/level/i.test(err.message) ? 'Run the tutor-level SQL update in Supabase first' : err.message, 'err');
        renderTutors();
      }
    });
    $('input[type=file]', card)?.addEventListener('change', async (e) => {
      try { save({ sign_mode: 'digital', signature: await imageToDataUrl(e.target.files[0]) }); } catch (err) { toast(err.message, 'err'); }
    });
  });
}

/* ---------- Admin ---------- */
function renderAdmin() {
  const el = $('#admin');
  if (!app.adminPass) {
    el.innerHTML = `
      <form class="glass login" id="admin-login">
        <img src="logo-cq.png" alt="">
        <h2>Admin</h2>
        <input type="password" id="admin-pass" placeholder="Password" autocomplete="current-password">
        <button class="primary" type="submit">Sign in</button>
      </form>`;
    $('#admin-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const p = $('#admin-pass').value;
      try {
        const ok = await db.rpc('admin_login', { p_password: p });
        if (!ok) { toast('Wrong password', 'err'); return; }
        app.adminPass = p;
        renderAdmin();
      } catch (err) { toast(err.message, 'err'); }
    });
    return;
  }

  const t = term();
  const byTutor = tutorNames().map((n) => {
    const rows = app.rows.filter((r) => r.tutor_name === n);
    return { n, total: rows.length, done: rows.filter(isComplete).length };
  });
  const readyCount = Object.entries(READINESS_SHORT).map(([k, l]) => [l, app.rows.filter((r) => r.readiness === k).length]);
  el.innerHTML = `
    <div class="admin-grid">
      <div class="glass card">
        <h4>Current term</h4>
        ${t ? `<p class="big">${esc(termLabel(t))}</p>
        <p class="muted">${t.locked ? `Locked ${t.locked_at ? new Date(t.locked_at).toLocaleString() : ''}` : 'Open for editing'}</p>
        <button id="btn-lock" class="${t.locked ? 'ghost' : 'primary'}">${t.locked ? 'Unlock term' : 'Lock term'}</button>` : '<p class="muted">No term</p>'}
      </div>

      <div class="glass card">
        <h4>Open a term</h4>
        <div class="two">
          <div><label>Academic year</label><input id="a-year" value="${esc(t?.academic_year || '')}" placeholder="2026/2027"></div>
          <div><label>Semester</label><select id="a-sem"><option value="1">1</option><option value="2">2</option></select></div>
        </div>
        <div class="two">
          <div><label>Period</label><select id="a-period"><option value="MID">Mid-term</option><option value="END">End of semester</option></select></div>
          <div><label>Place and date</label><input id="a-date" value="${esc(t?.report_date || '')}" placeholder="Depok, 19 December 2026"></div>
        </div>
        <button id="btn-term" class="primary">Save and set active</button>
      </div>

      <div class="glass card">
        <h4>Principal</h4>
        <label>Name</label>
        <input id="a-principal" value="${esc(app.settings.principal_name)}">
        <label>Signature and stamp</label>
        <div class="sig-box">${app.settings.principal_signature ? `<img src="${app.settings.principal_signature}" alt="">` : '<span class="muted">No signature uploaded</span>'}</div>
        <div class="row">
          <label class="upload">Upload image<input type="file" id="a-sign" accept="image/*" hidden></label>
          <button id="btn-principal" class="primary">Save</button>
        </div>
      </div>

      <div class="glass card">
        <h4>Progress</h4>
        <table class="mini">${byTutor.map((x) => `<tr><td>${esc(x.n)}</td><td>${x.done}/${x.total}</td><td><div class="bar"><i style="width:${x.total ? (x.done / x.total) * 100 : 0}%"></i></div></td></tr>`).join('')}</table>
        <div class="grade-dist three">${readyCount.map(([g, c]) => `<div><b>${c}</b><span>${g}</span></div>`).join('')}</div>
        <button id="btn-csv" class="ghost">Download results (CSV)</button>
      </div>

      <div class="glass card">
        <h4>Admin password</h4>
        <input type="password" id="a-newpass" placeholder="New password" autocomplete="new-password">
        <div class="row">
          <button id="btn-pass" class="ghost">Change password</button>
          <button id="btn-logout" class="ghost">Sign out</button>
        </div>
      </div>
    </div>`;

  if (t) { $('#a-sem').value = String(t.semester); $('#a-period').value = t.period; }
  let principalSign = null;
  const run = async (fn, okMsg) => {
    try { await fn(); toast(okMsg, 'ok'); } catch (e) { toast(e.message, 'err'); }
  };

  $('#btn-lock')?.addEventListener('click', () => run(async () => {
    if (pending.size) await flush();
    await db.rpc('admin_set_lock', { p_password: app.adminPass, p_term: t.id, p_locked: !t.locked });
    await loadMeta(); renderAll();
  }, t.locked ? 'Term unlocked' : 'Term locked'));

  $('#btn-term').addEventListener('click', () => run(async () => {
    const year = $('#a-year').value.trim();
    if (!/^\d{4}\/\d{4}$/.test(year)) throw new Error('Use the format 2026/2027');
    const id = await db.rpc('admin_open_term', {
      p_password: app.adminPass, p_academic_year: year, p_semester: Number($('#a-sem').value),
      p_period: $('#a-period').value, p_report_date: $('#a-date').value.trim(),
    });
    app.termId = id;
    await loadMeta(); await loadRows(); renderAll();
    syncRoster({ quiet: true });
  }, 'Term saved'));

  $('#a-sign').addEventListener('change', async (e) => {
    try {
      principalSign = await imageToDataUrl(e.target.files[0], 700);
      $('.sig-box', $('#a-principal').closest('.card')).innerHTML = `<img src="${principalSign}" alt="">`;
    } catch (err) { toast(err.message, 'err'); }
  });
  $('#btn-principal').addEventListener('click', () => run(async () => {
    await db.rpc('admin_save_settings', {
      p_password: app.adminPass, p_principal_name: $('#a-principal').value.trim(), p_principal_signature: principalSign,
    });
    await loadMeta(); renderAdmin();
  }, 'Principal saved'));

  $('#btn-csv').addEventListener('click', () => {
    const score = (v) => (Number(v) === ABSENT ? 'Absent' : hasScore(v) ? v : '');
    const head = ['student_id', 'student_name', 'class', 'tutor', 'level', 'attendance', 'meetings', 'mid_term_test', 'final_test', 'readiness'];
    const lines = app.rows.map((r) => [r.student_id, r.student_name, classLabel(r), r.tutor_name, LEVELS[r.level]?.name,
      r.attendance, r.meetings, score(r.checkpoint), score(r.final_test), READINESS_SHORT[r.readiness] || '']
      .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `english-club-results-${(t?.id || 'term').replace(/\//g, '-')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('#btn-pass').addEventListener('click', () => run(async () => {
    const np = $('#a-newpass').value;
    await db.rpc('admin_change_password', { p_old: app.adminPass, p_new: np });
    app.adminPass = np; $('#a-newpass').value = '';
  }, 'Password changed'));
  $('#btn-logout').addEventListener('click', () => { app.adminPass = null; renderAdmin(); });
}

/* ---------- Boot ---------- */
function renderAll() {
  renderHeader();
  renderList();
  renderEditor();
  if (app.view === 'print') renderPrint();
  if (app.view === 'tutors') renderTutors();
  if (app.view === 'admin') renderAdmin();
}

window.addEventListener('beforeunload', (e) => {
  if (pending.size) { flush(); e.preventDefault(); }
});

(async function boot() {
  try {
    await loadMeta();
    await loadRows();
    renderAll();
    syncRoster({ quiet: true });
  } catch (e) {
    $('#editor').innerHTML = `<div class="placeholder"><p>Can't reach the database</p><small class="muted">${esc(e.message)}</small></div>`;
    renderHeader();
  }
})();
