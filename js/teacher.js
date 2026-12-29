// =====================================================================
//  ОҚЫТУШЫ КАБИНЕТІ: статистика, студент/топ деректерін өзгерту, сабақты ашу/өткізу
//  Әзірлеуші: Худабай Бейбітжан
// =====================================================================
(function () {
  const C = window.COURSE, CFG = window.APP_CONFIG, R = window.Rules, L = R.LESSONS, IT = R.ITEMS, NI = R.INTROS.length;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const main = $('#tmain');
  const KEY = 'inf_teacher_key';
  const key = () => sessionStorage.getItem(KEY);
  const OK = 'inf_teacher_ok'; // кілт серверде тексерілді — курсты көруге рұқсат
  const onCourse = () => location.hash === '#course';
  const N = L.length, NT = L.filter(l => l.hasTask).length;
  let data = null, sortK = 'name', sortDir = 1, groupF = '', modF = '', q = '';

  const fmtDate = d => { if (!d) return '—'; const x = new Date(d); return isNaN(x) ? '—' : x.toLocaleString('kk-KZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const scoreCls = v => v === '' || v == null ? 's-no' : v >= 85 ? 's-hi' : v >= CFG.PASS_PERCENT ? 's-mid' : 's-lo';
  const frac = (a, b) => `<span class="score ${a === b ? 's-hi' : a === 0 ? 's-lo' : 's-mid'}">${a}/${b}</span>`;

  // Бір топтың әртүрлі жазылуы бір топ болып саналады: латын A / кирилл А, бос орын, сызықша түрлері, кіші әріп
  const NOGROUP = 'ТОПСЫЗ';
  const LAT = 'ABCEHIKMOPTXY', CYR = 'АВСЕНІКМОРТХУ';
  const groupKey = g => String(g).toUpperCase().replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/[A-Z]/g, c => { const i = LAT.indexOf(c); return i < 0 ? c : CYR[i]; })
    .replace(/[\s_.,\/\\\-\u2010-\u2015\u2212]+/g, '-').replace(/([^\d\-])(?=\d)/g, '$1-').replace(/(\d)(?=[^\d\-])/g, '$1-').replace(/^-+|-+$/g, '');
  let variants = {}; // топтың көрсетілетін атауы → таблицадағы жазылу түрлері
  function unifyGroups(users, results) {
    const by = {};
    users.forEach(u => { u.rawGroup = String(u.group == null ? '' : u.group); const c = by[groupKey(u.rawGroup)] = by[groupKey(u.rawGroup)] || {}; c[u.rawGroup] = (c[u.rawGroup] || 0) + 1; });
    const label = {}; variants = {};
    Object.keys(by).forEach(k => {
      const raws = Object.keys(by[k]).sort((a, b) => by[k][b] - by[k][a]);
      label[k] = k ? raws[0].trim() : NOGROUP; variants[label[k]] = raws;
    });
    users.forEach(u => u.group = label[groupKey(u.rawGroup)]);
    results.forEach(r => { const g = String(r.group == null ? '' : r.group); r.group = label[groupKey(g)] || g; });
  }

  // Прокторинг белгісі: r — Proctor.parse нәтижесі
  const dur = s => s < 60 ? s + ' с' : Math.floor(s / 60) + ' мин ' + (s % 60) + ' с';
  const procTag = r => r.n == null ? '<span class="muted">—</span>' : `<span class="score ${r.reason === 'тоқтатылды' || r.n >= CFG.PROCTOR_MAX_EXITS ? 's-lo' : r.n ? 's-mid' : 's-hi'}" title="${r.n ? 'Тест кезінде беттен шықты' : 'Беттен шықпады'}">${r.n ? r.n + ' рет · ' + dur(r.sec) : '✓ таза'}${r.reason ? ' · ' + esc(r.reason) : ''}</span>`;
  // Студенттің тесттері бойынша жиынтық (таңдалған бөлім ішінде)
  function procSum(login) {
    const a = data.results.filter(r => r.login === login && r.pr.n != null && (!modF || String(r.section).startsWith(modF + '.'))).map(r => r.pr);
    return a.length ? { n: a.reduce((s, x) => s + x.n, 0), sec: a.reduce((s, x) => s + x.sec, 0), reason: '' } : { n: null, sec: 0, reason: '' };
  }

  function enrich(u) {
    const p = API.parseProgress(u.progress);
    const st = L.map(l => R.lessonStatus(l, p));
    const sti = IT.map(l => R.lessonStatus(l, p));
    const intros = R.INTROS.filter(l => R.lessonStatus(l, p).s.video).length;
    const cnt = k => st.filter(x => x.s[k]).length;
    const tests = L.map(l => p.tests[l.id] ? p.tests[l.id].best : '');
    const done = tests.filter(t => t !== '');
    const avg = done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length) : '';
    const passed = st.filter(x => x.passed).length;
    const cur = IT.find((l, i) => sti[i].unlocked && !sti[i].passed);
    const steps = sti.reduce((a, x) => a + x.done, 0);
    return Object.assign({}, u, { p, st, sti, intros, tests, avg, passed, read: cnt('theory'), slides: cnt('slides'), videos: cnt('video'), trainers: cnt('trainer'), tasks: cnt('task'),
      current: cur ? (cur.intro ? 'ОН ' + cur.code + ' бейне' : cur.n) : (passed === N ? 'аяқтады' : '—'), curN: cur ? IT.indexOf(cur) : IT.length + 1,
      final: p.tests.final ? p.tests.final.best : '', finalPass: !!(p.tests.final && p.tests.final.passed),
      progress: Math.round(steps / (N * R.STEPS.length + NI) * 100), fullname: (u.surname || '') + ' ' + (u.name || '') });
  }

  // ---------- «Курс» бөлімі: барлық бөлім, тақырып, қадам ----------
  function tabs(on) {
    const t = $('#ttabs'); t.hidden = !on;
    $$('a', t).forEach(a => a.classList.toggle('on', (a.getAttribute('href') === '#course') === onCourse()));
  }
  function course() {
    tabs(true);
    $('#tbox').innerHTML = '<button class="btn o sm" id="lo">Шығу</button>'; $('#lo').onclick = logout;
    const go = (h, txt, cls) => `<a class="${cls || 'cstep'}" href="index.html?view=teacher#/${h}">${txt}</a>`;
    main.innerHTML = `<h1>📚 Курс</h1>
      <p class="muted">${C.modules.length} бөлім, ${N} тақырып, ${C.hours} сағат. Сізге бәрі ашық: тақырыптың атын немесе қадамын басыңыз. Мұнда қарағаныңыз студенттердің статистикасына әсер етпейді.</p>
      ${C.modules.map(m => `<section class="card cmod"><h2>${m.icon} ОН ${m.code}. ${esc(m.title)}</h2>
        <div class="crow intro"><b>${go('lesson/' + m.intro.id, '🎬 Бөлім бейнесабағы', 'ctitle')}</b>${m.pptx ? `<span class="csteps"><a class="cstep" href="${esc(m.pptx)}" download>⬇ PPTX презентация</a></span>` : ''}</div>
        ${m.lessons.map(l => `<div class="crow">${go('lesson/' + l.id + '/theory', `<span class="code">${l.n}</span> ${esc(l.title)}`, 'ctitle')}
          <span class="csteps">${R.STEPS.map(s => go(`lesson/${l.id}/${s.k}`, s.icon + ' ' + s.name)).join('')}${l.hasTask ? go(`lesson/${l.id}/task`, '🛠 Практикум') : ''}</span></div>`).join('')}</section>`).join('')}
      <section class="card cmod"><h2>★ Қорытынды</h2><div class="crow">${go('final', `Қорытынды тест: ${C.finalBank.length} сұрақ, дұрыс жауаптарымен`, 'ctitle')}<span class="csteps">${go('glossary', '📖 Глоссарий')}</span></div></section>`;
  }
  function logout() { [KEY, OK].forEach(k => sessionStorage.removeItem(k)); data = null; login(); }
  const show = () => { if (!key()) return login(); if (onCourse() && sessionStorage.getItem(OK)) return course(); data ? render() : load(); };

  function login(err) {
    tabs(false);
    $('#tbox').innerHTML = '';
    main.innerHTML = `<div class="auth card"><h2 style="margin-top:0">Оқытушы ретінде кіру</h2>${err ? `<div class="result bad">${esc(err)}</div>` : ''}
      ${API.mode === 'local' ? `<div class="note" style="font-size:13.5px">Демо режим: тек осы браузерде тіркелген студенттер көрінеді. Барлық студентті көру үшін Google Таблицаны қосыңыз (README.md).</div>` : ''}
      <form id="tf"><label>Оқытушы кілті<input type="password" name="k" required autocomplete="current-password"></label>
      <button class="btn wide">Кіру</button></form></div>`;
    $('#tf').onsubmit = e => { e.preventDefault(); sessionStorage.setItem(KEY, new FormData(e.target).get('k')); load(); };
  }

  async function load(reopen) {
    if (!key()) return login();
    tabs(!!sessionStorage.getItem(OK));
    if (!data) main.innerHTML = '<div class="content" style="text-align:center">Деректер жүктелуде…</div>';
    try {
      const r = await API.stats(key());
      // Таблица цифрлық логин мен топты санға айналдырады — мәтінге қайтарамыз
      r.users.forEach(u => u.login = String(u.login)); (r.results || []).forEach(x => { x.login = String(x.login); x.pr = Proctor.parse(x.wrong); x.wrong = x.pr.wrong; });
      unifyGroups(r.users, r.results || []);
      data = { users: r.users.map(enrich), results: r.results || [] };
      sessionStorage.setItem(OK, '1');
      if (onCourse()) return course();
      render();
      if (reopen) detail(data.users.find(u => u.login === reopen));
    } catch (e) { [KEY, OK].forEach(k => sessionStorage.removeItem(k)); data = null; login(e.message); }
  }

  async function act(fn, msg, reopen) {
    try { await fn(); if (msg) toast(msg); await load(reopen); } catch (e) { alert(e.message); }
  }
  function toast(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
    document.body.appendChild(d); setTimeout(() => d.remove(), 2600);
  }

  // Бөлім сүзгісі: көрсеткіштер тек таңдалған бөлім (ОН) бойынша есептеледі
  function scopeOf(code) {
    const m = code ? C.modules.find(x => x.code === code) : null;
    const items = IT.filter(l => !m || l.moduleCode === code), ls = items.filter(l => !l.intro);
    return { m, items, L: ls, N: ls.length, NI: items.length - ls.length, NT: ls.filter(l => l.hasTask).length };
  }
  function scoped(u, S) {
    if (!S.m) return u;
    const st = S.L.map(l => u.sti[IT.indexOf(l)]), cnt = k => st.filter(x => x.s[k]).length;
    const tests = S.L.map(l => u.p.tests[l.id] ? u.p.tests[l.id].best : ''), done = tests.filter(t => t !== '');
    const steps = S.items.reduce((a, l) => a + u.sti[IT.indexOf(l)].done, 0);
    return Object.assign({}, u, { tests, passed: st.filter(x => x.passed).length, intros: S.items.filter(l => l.intro && u.sti[IT.indexOf(l)].s.video).length,
      read: cnt('theory'), slides: cnt('slides'), videos: cnt('video'), trainers: cnt('trainer'), tasks: cnt('task'),
      avg: done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length) : '', progress: Math.round(steps / (S.N * R.STEPS.length + S.NI) * 100) });
  }

  // Бүкіл топқа бөлімді ашу / қайта жабу
  async function groupSection(group, code, open, onProgress) {
    const S = scopeOf(code), ids = S.items.map(l => l.id);
    const raws = variants[group].filter(Boolean);
    try {
      let changed = 0;
      if (raws.length === variants[group].length) { for (const g of raws) changed += (await API.unlockGroup(key(), g, ids, open)).changed; return { changed }; }
    }
    catch (e) { if (!/ескі нұсқасы/.test(e.message)) throw e; }
    // Таблицадағы Code.gs жаңартылмаған болса — студенттерді бір-бірлеп өңдейміз (бір мезгілде 3 студент)
    const queue = data.users.filter(u => u.group === group), total = queue.length, failed = [];
    let done = 0;
    const worker = async () => {
      for (let u; (u = queue.shift());) {
        try {
          for (const l of S.items) if (u.sti[IT.indexOf(l)].opened !== open) await API.setUnlock(key(), u.login, l.id, open);
        } catch (e) { failed.push(u.fullname); }
        onProgress(++done, total);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    return { changed: total - failed.length, failed };
  }

  function render() {
    tabs(true);
    $('#tbox').innerHTML = `${CFG.SHEET_URL ? `<a class="btn o sm" href="${esc(CFG.SHEET_URL)}" target="_blank" rel="noopener">📗 Google Таблица</a>` : ''}
      <button class="btn o sm" id="rf">⟳ Жаңарту</button><button class="btn o sm" id="lo">Шығу</button>`;
    $('#rf').onclick = () => load(); $('#lo').onclick = logout;
    const groups = [...new Set(data.users.map(u => u.group))].filter(Boolean).sort();
    if (groupF && !groups.includes(groupF)) groupF = '';
    const gCount = g => data.users.filter(u => u.group === g).length;
    const U = data.users.filter(u => (!groupF || u.group === groupF) && (!q || (u.fullname + ' ' + u.login).toLowerCase().includes(q)));
    const S = scopeOf(modF), N = S.N, NI = S.NI, NT = S.NT;
    U.forEach((u, i) => { const pr = procSum(u.login); U[i] = Object.assign({}, scoped(u, S), { pr, exits: pr.n == null ? '' : pr.n }); });
    const n = U.length;
    const av = U.filter(u => u.avg !== ''); const avgScore = av.length ? Math.round(av.reduce((a, u) => a + u.avg, 0) / av.length) + '%' : '—';
    const active7 = U.filter(u => u.lastSeen && (Date.now() - new Date(u.lastSeen)) < 7 * 864e5).length;
    const pctOf = k => n ? Math.round(U.reduce((a, u) => a + u[k], 0) / (n * N) * 100) : 0;

    // Сабақтар бойынша: сабақ ашық студенттердің ішінде кім нені орындамады
    const lessonStat = S.items.map(l => {
      const i = IT.indexOf(l);
      const open = U.filter(u => u.sti[i].unlocked);
      const who = k => open.filter(u => !u.sti[i].s[k] && !u.sti[i].skipped).map(u => u.fullname);
      return { l, open: open.length, passed: U.filter(u => u.sti[i].passed).length, theory: who('theory'), slides: who('slides'), video: who('video'), trainer: who('trainer'),
        test: open.filter(u => !u.sti[i].passed).map(u => u.fullname), opened: U.filter(u => u.sti[i].opened || u.sti[i].skipped).length };
    });
    const whoCell = arr => `<td class="who ${arr.length ? 'has' : ''}" title="${esc(arr.join(', '))}">${arr.length ? `<b>${arr.length}</b>` : '0'}${arr.length ? `<div class="who-list">${arr.map(esc).join('<br>')}</div>` : ''}</td>`;

    const sorted = U.slice().sort((a, b) => {
      const v = (x, k) => k === 'name' ? x.fullname : k === 'group' ? String(x.group) + x.fullname : k === 'last' ? new Date(x.lastSeen || 0).getTime() : k === 'current' ? x.curN : (x[k] === '' ? -1 : x[k]);
      const A = v(a, sortK), B = v(b, sortK);
      return (typeof A === 'string' ? A.localeCompare(B, 'kk') : A - B) * sortDir;
    });

    // Топтарды салыстыру: тек «Барлық топтар» таңдалғанда
    const groupRow = g => {
      const G = data.users.filter(u => u.group === g).map(u => scoped(u, S)), k = G.length;
      const pct = (f, all) => { const v = Math.round(G.reduce((a, u) => a + u[f], 0) / (k * all) * 100); return `<td><span class="score ${v >= 85 ? 's-hi' : v >= 40 ? 's-mid' : 's-lo'}">${v}%</span></td>`; };
      const t = G.filter(u => u.avg !== ''), avg = t.length ? Math.round(t.reduce((a, u) => a + u.avg, 0) / t.length) : '';
      return `<tr data-g="${esc(g)}" class="click"><td><b>${esc(g)}</b></td><td>${k}</td>${pct('intros', NI)}${pct('read', N)}${pct('slides', N)}${pct('videos', N)}${pct('trainers', N)}
        <td><span class="score ${scoreCls(avg)}">${avg === '' ? '—' : avg + '%'}</span></td>${pct('passed', N)}${pct('progress', 100)}</tr>`;
    };
    const groupTable = groupF || groups.length < 2 ? '' : `<h2>Топтар бойынша</h2><p class="muted" style="margin-top:-6px">Топ бойынша орташа орындалу. Топты бассаңыз, бүкіл статистика тек сол топ бойынша шығады.</p>
      <div class="tbl-wrap"><table class="t-table groups"><tr><th>Топ</th><th>Студент</th><th>🎞 Бөлім бейне</th><th>📖 Теория</th><th>🖥️ Презент.</th><th>🎬 Видео</th><th>🎮 Тренажер</th><th>Тест орт.</th><th>✅ Аяқталған тақырып</th><th>Прогресс</th></tr>${groups.map(groupRow).join('')}</table></div>`;
    const modOpts = sel => C.modules.map(m => `<option value="${m.code}" ${m.code === sel ? 'selected' : ''}>ОН ${m.code}. ${esc(m.title)}</option>`).join('');
    main.innerHTML = `<h1>📊 Студенттер статистикасы</h1>
      ${API.mode === 'local' ? '<div class="note">Демо режим (localStorage): Google Таблица қосылмаған, тек осы браузердің деректері көрінеді.</div>' : ''}
      <div class="row toolbar filters"><label>Топ<select id="gf"><option value="">Барлық топтар (${groups.length})</option>${groups.map(g => `<option value="${esc(g)}" ${g === groupF ? 'selected' : ''}>${esc(g)} — ${gCount(g)} студент</option>`).join('')}</select></label>
        <label>Бөлім<select id="mf"><option value="">Барлық бөлім (${C.modules.length})</option>${modOpts(modF)}</select></label>
        ${groupF || modF ? '<button class="btn o sm" id="cf">✕ Сүзгіні тазалау</button>' : ''}
        ${groupF && groupF !== NOGROUP ? '<button class="btn o sm" id="rg">✏️ Топ атауын өзгерту</button>' : ''}
        <label>Іздеу<input id="qs" placeholder="Аты-жөні / логин" value="${esc(q)}"></label>
        <button class="btn o sm" id="csv">⬇ CSV (Excel)</button></div>
      ${groups.filter(g => (!groupF || g === groupF) && g !== NOGROUP && variants[g].length > 1).map(g => `<div class="note gvar"><b>${esc(g)}</b> тобы таблицада ${variants[g].length} түрлі жазылған: ${variants[g].map(v => `«${esc(v)}» — ${data.users.filter(u => u.rawGroup === v).length}`).join(', ')}. Мұнда олар бір топ болып саналады (латын және кирилл әріптері көзге бірдей көрінуі мүмкін). <button class="btn o sm" data-merge="${esc(g)}">Таблицада да біріктіру</button></div>`).join('')}
      ${groups.length ? `<div class="card gopen"><b>🔓 Бүкіл топқа бөлім ашу</b>
        <div class="row toolbar"><select id="og" aria-label="Топ"><option value="">Топты таңдаңыз</option>${groups.map(g => `<option value="${esc(g)}" ${g === groupF ? 'selected' : ''}>${esc(g)} (${data.users.filter(u => u.group === g).length})</option>`).join('')}</select>
          <select id="om" aria-label="Бөлім"><option value="">Бөлімді таңдаңыз</option>${modOpts(modF)}</select>
          <button class="btn sm" id="oopen">🔓 Топқа ашу</button><button class="btn o sm" id="oclose">🔒 Қайта жабу</button></div>
        <p class="muted" id="omsg">Бөлімнің бейнесі мен барлық тақырыбы топтың әр студентіне ашылады. Тақырып ішіндегі қадамдарды студент өзі ретімен өтеді.</p></div>` : ''}
      ${S.m ? `<p class="muted">Көрсеткіштер тек <b>ОН ${S.m.code}. ${esc(S.m.title)}</b> бөлімі бойынша. «Курсты аяқтағандар», «Белсенді» және «Қорытынды» бүкіл курсқа қатысты.</p>` : ''}
      <div class="kpis">
        <div class="kpi"><span>Студенттер</span><b>${n}</b></div>
        <div class="kpi"><span>Сабақ тесттерінің орташасы</span><b>${avgScore}</b></div>
        <div class="kpi"><span>Курсты аяқтағандар</span><b>${U.filter(u => u.finalPass).length}</b></div>
        <div class="kpi"><span>7 күнде белсенді</span><b>${active7}</b></div>
        <div class="kpi"><span>📖 Теория (орташа)</span><b>${pctOf('read')}%</b></div>
        <div class="kpi"><span>🖥️ Презентация</span><b>${pctOf('slides')}%</b></div>
        <div class="kpi"><span>🎬 Бейнесабақ</span><b>${pctOf('videos')}%</b></div>
        <div class="kpi"><span>🎞 Бөлім бейнелері</span><b>${n ? Math.round(U.reduce((a, u) => a + u.intros, 0) / (n * NI) * 100) : 0}%</b></div>
        <div class="kpi"><span>🎮 Тренажер</span><b>${pctOf('trainers')}%</b></div></div>
      ${groupTable}
      <h2>Тақырыптар бойынша: кім нені орындамады${groupF ? ' — ' + esc(groupF) : ''}</h2>
      <p class="muted" style="margin-top:-6px">Сан — тақырыбы ашық, бірақ осы қадамды орындамаған студенттер саны (оқылмаған теория, көрілмеген презентация мен бейне, орындалмаған тренажер). Санды басып (немесе үстіне апарып) аты-жөндерін көріңіз.</p>
      <div class="tbl-wrap"><table class="t-table topics"><tr><th>Тақырып</th><th>Ашық</th><th>✅ Аяқтады</th><th>📖 Теорияны оқымаған</th><th>🖥️ Презентацияны көрмеген</th><th>🎬 Бейнені көрмеген</th><th>🎮 Тренажерды орындамаған</th><th>✅ Тесттен өтпеген</th><th>🔓 Оқытушы ашқан/өткізген</th></tr>
        ${lessonStat.map(x => x.l.intro ? `<tr class="mod-row"><td><b>🎬 ОН ${x.l.code}</b> — бөлім бейнесабағы</td><td>${x.open}</td><td>${x.passed}</td><td class="na">—</td><td class="na">—</td>${whoCell(x.video)}<td class="na">—</td><td class="na">—</td><td>${x.opened}</td></tr>`
          : `<tr><td><b>${x.l.n}</b> ${esc(x.l.title)}</td><td>${x.open}</td><td>${x.passed}</td>${whoCell(x.theory)}${whoCell(x.slides)}${whoCell(x.video)}${whoCell(x.trainer)}${whoCell(x.test)}<td>${x.opened}</td></tr>`).join('')}</table></div>
      <h2>Студенттер тізімі${groupF ? ' — ' + esc(groupF) : ''}</h2><p class="muted" style="margin-top:-6px">Студентті басып: толық статистика, аты-жөнін/тобын өзгерту, тақырыпты/бөлімді ашу немесе өткізіп жіберу.</p>
      <div class="tbl-wrap tall"><table class="t-table"><thead><tr>
        ${[['#', '#'], ['name', 'Аты-жөні'], ['group', 'Тобы'], ['current', 'Қазіргі тақырып'], ['passed', 'Аяқталған'], ['intros', '🎞 Бөлім бейне'], ['read', '📖 Теория'], ['slides', '🖥️ Презент.'], ['videos', '🎬 Видео'], ['trainers', '🎮 Тренажер'], ['tasks', '🛠 Практикум'], ['avg', 'Тест орт.'], ['final', 'Қорытынды'], ['exits', '👁 Беттен шығу'], ['progress', 'Прогресс'], ['last', 'Соңғы кіру']]
          .map(([k, l]) => `<th data-s="${k}">${l}${sortK === k ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
        <tbody>${sorted.map((u, i) => `<tr data-u="${esc(u.login)}" class="click"><td>${i + 1}</td><td><b>${esc(u.fullname)}</b><br><small class="muted">${esc(u.login)}</small></td><td>${esc(u.group)}</td>
          <td>${esc(u.current)}${Object.keys(u.p.unlocked).length ? ' 🔓' : ''}</td><td>${frac(u.passed, N)}</td><td>${frac(u.intros, NI)}</td><td>${frac(u.read, N)}</td><td>${frac(u.slides, N)}</td><td>${frac(u.videos, N)}</td><td>${frac(u.trainers, N)}</td><td>${frac(u.tasks, NT)}</td>
          <td><span class="score ${scoreCls(u.avg)}">${u.avg === '' ? '—' : u.avg + '%'}</span></td><td><span class="score ${scoreCls(u.final)}">${u.final === '' ? '—' : u.final + '%'}</span></td><td>${procTag(u.pr)}</td>
          <td style="min-width:70px"><div class="bar"><i style="width:${u.progress}%"></i></div><small>${u.progress}%</small></td><td><small>${fmtDate(u.lastSeen)}</small></td></tr>`).join('') || `<tr><td colspan="16" class="muted" style="padding:30px;text-align:center">Әзірге студенттер жоқ</td></tr>`}</tbody></table></div>
      <h2>Соңғы тест нәтижелері</h2><p class="muted" style="margin-top:-6px">👁 Бақылау — тест кезінде студент беттен неше рет шығып, қанша уақыт сыртта болғаны. «—» — бақылау қосылғанға дейінгі тест. Бұл көшірудің дәлелі емес, назар аударатын белгі ғана.</p>
      <div class="tbl-wrap" style="max-height:50vh"><table class="t-table"><tr><th>Уақыты</th><th>Аты-жөні</th><th>Тобы</th><th>Тақырып</th><th>Балл</th><th>%</th><th>Нәтиже</th><th>👁 Бақылау</th><th>Қате сұрақтар №</th></tr>
        ${data.results.filter(r => (!groupF || r.group === groupF) && (!modF || String(r.section).startsWith(modF + '.'))).slice().reverse().slice(0, 300).map(r => `<tr><td><small>${fmtDate(r.time)}</small></td><td>${esc(r.fullname)}</td><td>${esc(r.group)}</td><td>${esc(r.section)}</td><td>${r.score}/${r.max}</td>
          <td><span class="score ${scoreCls(+r.percent)}">${r.percent}%</span></td><td>${String(r.passed) === 'true' || r.passed === true ? '✅ өтті' : '❌ өтпеді'}</td><td>${procTag(r.pr)}</td><td><small>${esc(r.wrong || '')}</small></td></tr>`).join('') || '<tr><td colspan="9" class="muted">Әзірге нәтиже жоқ</td></tr>'}</table></div>`;

    $('#gf').onchange = e => { groupF = e.target.value; render(); };
    $('#mf').onchange = e => { modF = e.target.value; render(); };
    if ($('#cf')) $('#cf').onclick = () => { groupF = modF = ''; render(); };
    $$('tr[data-g]').forEach(tr => tr.onclick = () => { groupF = tr.dataset.g; render(); window.scrollTo({ top: 0 }); });
    const runGroup = open => async () => {
      const g = $('#og').value, code = $('#om').value;
      if (!g || !code) { alert(!g ? 'Алдымен топты таңдаңыз.' : 'Алдымен бөлімді таңдаңыз.'); return; }
      const cnt = data.users.filter(u => u.group === g).length;
      if (!confirm(open ? `${g} тобының барлық студентіне (${cnt}) ОН ${code} бөлімі ашылсын ба?`
        : `${g} тобының барлық студентіне (${cnt}) ОН ${code} бөлімі қайта жабылсын ба? Жеке ашып берген тақырыптарыңыз да жабылады. Студенттердің нәтижелері сақталады.`)) return;
      $$('.gopen button, .gopen select, .toolbar select, .toolbar input, #rf').forEach(x => x.disabled = true);
      const say = t => { const m = $('#omsg'); if (m) m.textContent = t; };
      say('Күте тұрыңыз, бетті жаппаңыз…');
      try {
        const r = await groupSection(g, code, open, (a, b) => say(`Күте тұрыңыз, бетті жаппаңыз… ${a} / ${b} студент`));
        if (r.failed && r.failed.length) alert(`Мына студенттерде орындалмады: ${r.failed.join(', ')}.\nБатырманы қайта басыңыз.`);
        else toast(`${g}: ОН ${code} бөлімі ${open ? 'ашылды' : 'қайта жабылды'} (${r.changed} студент)`);
      } catch (e) { alert(e.message); }
      await load();
    };
    if ($('#oopen')) { $('#oopen').onclick = runGroup(true); $('#oclose').onclick = runGroup(false); }
    if ($('#rg')) $('#rg').onclick = () => {
      const to = prompt(`«${groupF}» тобының жаңа атауы:`, groupF);
      if (!to || to.trim().toUpperCase() === groupF) return;
      const from = groupF; groupF = to.trim().toUpperCase();
      const raws = variants[from];
      act(async () => { for (const g of raws) if (g !== groupF) await API.renameGroup(key(), g, to.trim()); }, `Топ атауы өзгертілді: ${from} → ${groupF}`);
    };
    $$('[data-merge]').forEach(b => b.onclick = () => {
      const g = b.dataset.merge, rest = variants[g].filter(v => v !== g);
      if (!confirm(`Таблицада ${rest.map(v => '«' + v + '»').join(', ')} деп жазылған студенттердің тобы «${g}» болып түзетілсін бе?`)) return;
      b.disabled = true;
      act(async () => { for (const v of rest) await API.renameGroup(key(), v, g); }, `${g}: топ атауы бірдей болды`);
    });
    $('#qs').oninput = e => { q = e.target.value.toLowerCase(); clearTimeout(window._qt); window._qt = setTimeout(() => { render(); const i = $('#qs'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
    $$('th[data-s]').forEach(th => th.onclick = () => { const k = th.dataset.s; if (k === '#') return; sortDir = sortK === k ? -sortDir : 1; sortK = k; render(); });
    $$('tr[data-u]').forEach(tr => tr.onclick = () => detail(data.users.find(u => u.login === tr.dataset.u)));
    $$('td.who.has').forEach(td => td.onclick = () => td.classList.toggle('open'));
    $('#csv').onclick = () => exportCsv(sorted, S);
  }

  function detail(u) {
    if (!u) { $('#modal').hidden = true; return; }
    const res = data.results.filter(r => r.login === u.login);
    const groups = [...new Set(data.users.map(x => x.group))].filter(g => g && g !== NOGROUP).sort();
    const yes = (b, t) => `<td class="${b ? 'c-ok' : 'c-no'}">${t || (b ? '✓' : '✗')}</td>`;
    // бөлімнің (ОН) барлық элементі: кіріспе бейне + тақырыптар
    const secIdx = l => IT.map((x, j) => x.mi === l.mi ? j : -1).filter(j => j >= 0);
    const row = (l, i) => {
      const st = u.sti[i], s = st.s;
      const state = st.passed ? (st.skipped && !s.test ? '<span class="tagb">⏭ өткізілді</span>' : '<span class="tagb ok">✅ аяқтады</span>') : !st.unlocked ? '<span class="tagb">🔒 жабық</span>' : '<span class="tagb cur">оқып жатыр</span>';
      const btns = [];
      if (l.intro) {
        const sec = secIdx(l);
        if (sec.some(j => !u.sti[j].unlocked)) btns.push(`<button class="btn sm" data-opsec="${l.id}" title="Бейнесі мен барлық тақырыбын ашу">🔓 Бөлімді ашу</button>`);
        if (sec.some(j => u.sti[j].opened)) btns.push(`<button class="btn o sm" data-unsec="${l.id}">🔒 Бөлімді жабу</button>`);
      } else if (i > 0) btns.push(st.opened ? `<button class="btn o sm" data-un="${l.id}">🔒 Жабу</button>` : !st.unlocked ? `<button class="btn sm" data-op="${l.id}">🔓 Ашу</button>` : '');
      btns.push(st.skipped ? `<button class="btn o sm" data-unskip="${l.id}">↩ Өткізуді болдырмау</button>` : !(l.intro ? s.video : s.test) ? `<button class="btn o sm" data-skip="${l.id}" title="Аяқталды деп белгілеп, келесісін ашу">⏭ Өткізу</button>` : '');
      if (l.intro) return `<tr class="mod-row"><td><b>🎬 ОН ${l.code}</b> — ${esc(l.moduleTitle)}<br>${state}${st.opened ? ' <span class="tagb">🔓 ашылған</span>' : ''}</td>
        <td class="na">—</td><td class="na">—</td>${yes(s.video, s.videoPct + '%')}<td class="na">—</td><td class="na">—</td><td></td><td class="nowrap">${btns.join(' ')}</td></tr>`;
      return `<tr><td><b>${l.n}</b> ${esc(l.title)}<br>${state}${st.opened ? ' <span class="tagb">🔓 ашылған</span>' : ''}</td>
        ${yes(s.theory)}${yes(s.slides)}${yes(s.video, s.videoPct + '%')}${yes(s.trainer, s.trainerPct + '%')}
        <td>${s.testBest != null ? `<span class="score ${scoreCls(s.testBest)}">${s.testBest}%</span> <small>(${u.p.tests[l.id].attempts})</small>` : '—'}</td>
        <td>${l.hasTask ? (u.p.tasks[l.id] ? `<button class="btn o sm" data-task="${l.id}">👁 Көру</button>` : '—') : ''}</td>
        <td class="nowrap">${btns.join(' ')}</td></tr>`;
    };
    $('#modalBox').innerHTML = `<div class="mhead"><h2>${esc(u.fullname)}</h2><button class="icon-btn" id="mc">✕</button></div>
      <p class="muted">Логин: <b>${esc(u.login)}</b> · Тіркелген: ${fmtDate(u.registered)} · Соңғы кіру: ${fmtDate(u.lastSeen)} · Аяқталған: <b>${u.passed}/${N}</b> · Прогресс: <b>${u.progress}%</b></p>
      <form id="ef" class="card editf"><b>Студент ақпаратын өзгерту</b>
        <div class="row" style="align-items:flex-end">
          <label>Тегі<input name="surname" value="${esc(u.surname)}" maxlength="40" required></label>
          <label>Аты<input name="name" value="${esc(u.name)}" maxlength="40" required></label>
          <label>Тобы<input name="group" value="${esc(u.group === NOGROUP ? '' : u.group)}" maxlength="20" list="glist" required><datalist id="glist">${groups.map(g => `<option value="${esc(g)}">`).join('')}</datalist></label>
          <button class="btn sm">💾 Сақтау</button></div></form>
      <h3>Тақырыптар бойынша орындалуы</h3>
      <p class="muted" style="margin-top:-6px;font-size:13.5px"><b>🔓 Бөлімді ашу</b> — бөлімнің бейнесі мен барлық тақырыбын ашады. <b>🔓 Ашу</b> — бір тақырыпты алдыңғысын аяқтамай-ақ ашады (студент қадамдарды өзі өтеді). <b>⏭ Өткізу</b> — аяқталды деп белгілейді, келесісі бірден ашылады. Студентте 1 минут ішінде немесе бетті жаңартқанда көрінеді.</p>
      <div class="tbl-wrap"><table class="t-table topics"><tr><th>Тақырып</th><th>📖 Теория</th><th>🖥️ Презент.</th><th>🎬 Видео</th><th>🎮 Тренажер</th><th>✅ Тест</th><th>🛠 Практикум</th><th>Басқару</th></tr>
        ${IT.map(row).join('')}
        <tr><td><b>★ Қорытынды тест</b><br>${u.finalPass ? '<span class="tagb ok">✅ өтті</span>' : R.finalOpen(u.p) ? '<span class="tagb cur">ашық</span>' : '<span class="tagb">🔒 жабық</span>'}</td><td colspan="4"></td>
          <td>${u.final === '' ? '—' : `<span class="score ${scoreCls(u.final)}">${u.final}%</span>`}</td><td></td>
          <td>${u.p.unlocked.final ? '<button class="btn o sm" data-un="final">🔒 Жабу</button>' : R.allPassed(u.p) ? '' : '<button class="btn sm" data-op="final">🔓 Ашу</button>'}</td></tr></table></div>
      <h3>Тест әрекеттері</h3><div class="tbl-wrap"><table class="t-table"><tr><th>Уақыты</th><th>Тақырып</th><th>Балл</th><th>%</th><th>👁 Бақылау</th><th>Қате сұрақтар №</th></tr>
      ${res.map(r => `<tr><td>${fmtDate(r.time)}</td><td>${esc(r.section)}</td><td>${r.score}/${r.max}</td><td><span class="score ${scoreCls(+r.percent)}">${r.percent}%</span></td><td>${procTag(r.pr)}</td><td><small>${esc(r.wrong || '')}</small></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Әзірге тест тапсырмаған</td></tr>'}</table></div>
      <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn o sm danger" id="del">Студентті жою</button></div>`;
    $('#modal').hidden = false;
    $('#mc').onclick = () => $('#modal').hidden = true;
    $('#ef').onsubmit = e => { e.preventDefault(); act(() => API.updateUser(key(), u.login, Object.fromEntries(new FormData(e.target).entries())), 'Студент ақпараты сақталды', u.login); };
    const lname = id => { if (id === 'final') return 'Қорытынды тест'; const x = IT.find(l => l.id === id); return x.intro ? 'ОН ' + x.code + ' бейнесабағы' : x.n + ' тақырып'; };
    $$('[data-op]').forEach(b => b.onclick = () => { if (confirm(`${u.fullname}: «${lname(b.dataset.op)}» ашылсын ба?`)) act(() => API.setUnlock(key(), u.login, b.dataset.op, true), lname(b.dataset.op) + ' ашылды', u.login); });
    const section = (id, open) => async () => {
      const l = IT.find(x => x.id === id);
      for (const j of secIdx(l)) if (u.sti[j].opened !== open) await API.setUnlock(key(), u.login, IT[j].id, open);
    };
    const secBtn = (b, id, open) => {
      const l = IT.find(x => x.id === id);
      if (open && !confirm(`${u.fullname}: ОН ${l.code} бөлімі түгел (бейнесі мен барлық тақырыбы) ашылсын ба?`)) return;
      b.disabled = true; b.textContent = 'Күте тұрыңыз…';
      act(section(id, open), `ОН ${l.code} бөлімі ${open ? 'ашылды' : 'қайта жабылды'}`, u.login);
    };
    $$('[data-opsec]').forEach(b => b.onclick = () => secBtn(b, b.dataset.opsec, true));
    $$('[data-unsec]').forEach(b => b.onclick = () => secBtn(b, b.dataset.unsec, false));
    $$('[data-un]').forEach(b => b.onclick = () => act(() => API.setUnlock(key(), u.login, b.dataset.un, false), lname(b.dataset.un) + ' қайта жабылды', u.login));
    $$('[data-skip]').forEach(b => b.onclick = () => { if (confirm(`${u.fullname}: «${lname(b.dataset.skip)}» өткізіліп (аяқталды деп белгіленіп), келесісі ашылсын ба?`)) act(() => API.setUnlock(key(), u.login, b.dataset.skip + ':skip', true), lname(b.dataset.skip) + ' өткізілді', u.login); });
    $$('[data-unskip]').forEach(b => b.onclick = () => act(() => API.setUnlock(key(), u.login, b.dataset.unskip + ':skip', false), 'Өткізу болдырылмады', u.login));
    $$('[data-task]').forEach(b => b.onclick = () => { const l = L.find(x => x.id === b.dataset.task); alert(`${u.fullname} — ${l.n} тақырып практикумы:\n\n${u.p.tasks[l.id]}`); });
    $('#del').onclick = () => { if (confirm(`${u.fullname} студентін жоюға сенімдісіз бе? Оның прогресі өшеді.`)) { $('#modal').hidden = true; act(() => API.deleteUser(key(), u.login), 'Студент жойылды'); } };
  }
  $('#modal').onclick = e => { if (e.target.id === 'modal') $('#modal').hidden = true; };

  function exportCsv(U, S) {
    const { L, N, NI, NT } = S;
    const head = ['№', 'Тегі', 'Аты', 'Тобы', 'Логин', 'Қазіргі тақырып', `Аяқталған (/${N})`, `Бөлім бейнесі (/${NI})`, `Теория (/${N})`, `Презентация (/${N})`, `Видео (/${N})`, `Тренажер (/${N})`, `Практикум (/${NT})`,
      ...L.map(l => l.n + ' тест %'), 'Тест орташа %', 'Қорытынды %', 'Беттен шығу (рет)', 'Сыртта (сек)', 'Прогресс %', 'Оқытушы ашқан', 'Соңғы кіру'];
    const rows = U.map((u, i) => [i + 1, u.surname, u.name, u.group, u.login, u.current, u.passed, u.intros, u.read, u.slides, u.videos, u.trainers, u.tasks, ...u.tests, u.avg, u.final, u.exits, u.pr.n == null ? '' : u.pr.sec, u.progress, Object.keys(u.p.unlocked).join(' '), fmtDate(u.lastSeen)]);
    const csv = '\ufeff' + [head, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `informatika_statistika_${groupF || 'barlygy'}${modF ? '_ON' + modF : ''}_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  }

  window.addEventListener('hashchange', () => { $('#modal').hidden = true; show(); window.scrollTo(0, 0); });
  show();
})();
