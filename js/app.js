/* «Информатика» — студент платформасы. Әзірлеуші: Худабай Бейбітжан */
(function () {
  "use strict";
  const C = window.COURSE, CFG = window.APP_CONFIG, R = window.Rules;
  const IT = R.ITEMS, L = R.LESSONS;
  const app = document.getElementById("app");
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const P = () => API.progress;
  const T = API.teacher; // оқытушы көрінісі
  const save = (now) => API.syncProgress(now);
  let cleanup = null;

  /* ---------- код бояу ---------- */
  const PYKW = /\b(def|return|if|elif|else|for|while|in|not|and|or|import|from|print|True|False|None|break|continue|range|len|int|input|float|str|class|pragma|contract|function|public|uint|let|const|var)\b/g;
  function hl(lang, raw) {
    let s = esc(raw);
    if (lang === "html") {
      return s.replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="cm">$1</span>')
        .replace(/(&lt;\/?)([\w!-]+)/g, '$1<span class="tag">$2</span>')
        .replace(/([\w-]+)=(&quot;.*?&quot;)/g, '<span class="at">$1</span>=<span class="str">$2</span>');
    }
    if (lang === "css") return s.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="cm">$1</span>').replace(/([\w-]+)(\s*:)(?=[^{}]*;)/g, '<span class="at">$1</span>$2').replace(/(@media)/g, '<span class="kw">$1</span>');
    const parts = [];
    s = s.replace(/(#[^\n]*|\/\/[^\n]*|&quot;(?:[^&\n]|&(?!quot;))*?&quot;|'[^'\n]*')/g, (m) => {
      parts.push(/^(#|\/\/)/.test(m) ? '<span class="cm">' + m + "</span>" : '<span class="str">' + m + "</span>");
      return "\u0000" + (parts.length - 1) + "\u0000";
    });
    s = s.replace(PYKW, '<span class="kw">$1</span>').replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="num">$1</span>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => parts[i]);
  }
  function decorate(root) {
    root.querySelectorAll("pre[data-lang]").forEach((pre) => {
      const lang = pre.dataset.lang, raw = pre.textContent.replace(/^\n/, "").replace(/\s+$/, "");
      pre.innerHTML = '<span class="lang">' + lang + "</span><code>" + hl(lang, raw) + '</code><button class="copy">Көшіру</button>';
      pre.querySelector(".copy").onclick = () => {
        navigator.clipboard && navigator.clipboard.writeText(raw);
        const b = pre.querySelector(".copy"); b.textContent = "Көшірілді ✓"; setTimeout(() => (b.textContent = "Көшіру"), 1500);
      };
    });
  }

  const passedCount = () => (API.user ? L.filter((l) => R.passed(l, P())).length : 0);
  const pct = () => Math.round((passedCount() / L.length) * 100);
  const current = () => IT.find((l) => R.isUnlocked(l, P()) && !R.passed(l, P())) || L[L.length - 1];
  const label = (x) => x.intro ? `ОН ${x.code} бейнесабағы` : `${x.n} тақырып`;
  const link = (x) => `#/lesson/${x.id}`;

  /* ---------- жоғарғы панель ---------- */
  function userbox() {
    const b = $("#userbox");
    if (T) { b.innerHTML = `<a class="btn sm" href="teacher.html#course">← Кабинетке оралу</a>`; return; }
    if (!API.user) { b.innerHTML = `<a class="btn sm" href="#/login">Кіру / Тіркелу</a>`; return; }
    b.innerHTML = `<span class="ub-name"><span class="ava">${esc((API.user.name || "?")[0])}</span><span><b>${esc(API.user.surname)} ${esc(API.user.name)}</b><small>${esc(API.user.group)}</small></span></span><button class="btn o sm" id="logout">Шығу</button>`;
    $("#logout").onclick = () => { if (confirm("Шығасыз ба?")) { API.logout(); location.hash = "#/"; userbox(); route(); } };
  }

  /* ---------- басты бет ---------- */
  function home() {
    const p = API.user ? P() : null;
    app.innerHTML = `
    <section class="hero2">
      <div class="h2-txt">
        <span class="eyebrow">Онлайн оқыту платформасы · қазақ тілінде</span>
        <h1>${C.title}</h1>
        <p>${C.tagline}</p>
        <div class="h2-btns">${API.user ? `<a class="btn big" href="${link(current())}">Оқуды жалғастыру →</a>` : `<a class="btn big" href="#/login">Тіркеліп, оқуды бастау →</a>`}
        <a class="btn ghost" href="#/program">Бағдарлама</a><a class="btn ghost" href="#/glossary">Глоссарий</a></div>
      </div>
      <div class="h2-art" aria-hidden="true"><div class="term"><div class="term-bar"><i></i><i></i><i></i></div>
        <pre>&gt; 1011<sub>2</sub> = 11<sub>10</sub>
&gt; A ∧ B ∨ ¬C
&gt; &lt;h1&gt;Сәлем!&lt;/h1&gt;
&gt; def solve(task):
     return "✓"</pre></div></div>
    </section>
    <h2 class="sec">Курс бағдарламасы</h2>
    ${homeModules(p)}
    <div class="stats2">
      <div><b>${C.hours}</b><span>сағат</span></div><div><b>${C.modules.length}</b><span>бөлім (ОН)</span></div>
      <div><b>${L.length}</b><span>тақырып</span></div><div><b>${C.modules.length}</b><span>бейнесабақ</span></div>
      <div><b>${L.length}</b><span>тренажер</span></div><div><b>${API.user ? pct() + "%" : C.finalBank.length}</b><span>${API.user ? "үлгерімім" : "тест сұрағы"}</span></div>
    </div>
    <h2 class="sec">Оқу қалай өтеді?</h2>
    <div class="flow2"><div><span>🎬</span><b>Бөлім бейнесабағы</b><small>әр бөлімнің басында</small></div>${R.STEPS.map((s, i) => `<div><span>${s.icon}</span><b>${s.name}</b><small>${["соңына дейін оқу", "соңғы слайдқа дейін", "кемінде " + CFG.VIDEO_DONE + "% көру", "100% орындау", "кемінде " + CFG.PASS_PERCENT + "%"][i]}</small></div>`).join("")}</div>
    <p class="muted center">Әр қадам алдыңғысы орындалғанда ашылады. Келесі тақырып алдыңғы тақырып толық аяқталғанда ғана ашылады.</p>`;
  }

  // Басты беттегі бөлімдер: әр бөлімнің бейнесі мен тақырыптары суретімен
  function homeModules(p) {
    const card = (l, m) => {
      const st = p ? R.lessonStatus(l, p) : null, locked = st && !st.unlocked;
      const steps = R.stepsOf(l);
      return `<a class="hm-t ${locked ? "locked" : ""}" href="${link(l)}" title="${esc(l.intro ? m.title : l.title)}">
        <span class="hm-img"><img src="img/topics/${l.intro ? m.code : l.n}.jpg" alt="" width="480" height="300" loading="lazy">${l.intro ? '<i class="hm-play">▶</i>' : ""}${st && st.passed ? '<i class="hm-ok">✓</i>' : locked ? '<i class="hm-lock">🔒</i>' : ""}</span>
        <b class="hm-n">${l.intro ? "Кіріспе" : l.n}</b><span class="hm-name">${l.intro ? "Бөлім бейнесабағы" : esc(l.title)}</span>
        ${p ? `<span class="hm-steps" aria-label="Орындалған қадам: ${st.passed ? steps.length : st.done} / ${steps.length}">${steps.map((s) => `<i class="${st.passed || st.s[s.k] ? "on" : ""}"></i>`).join("")}</span>` : ""}</a>`;
    };
    return C.modules.map((m, i) => {
      let tag = `<span class="hm-tag">${m.lessons.length} тақырып</span>`;
      if (p) {
        const all = [m.intro].concat(m.lessons).map((l) => R.lessonStatus(l, p));
        const total = all.reduce((a, x) => a + x.total, 0), done = all.reduce((a, x) => a + (x.passed ? x.total : x.done), 0);
        tag = all.every((x) => x.passed) ? '<span class="hm-tag ok">✓ Аяқталды</span>' : all.some((x) => x.unlocked) ? `<span class="hm-tag open">Ашық · ${Math.round((done / total) * 100)}%</span>` : '<span class="hm-tag">🔒 Жабық</span>';
      }
      return `<section class="hm c${i + 1}"><div class="hm-h"><span class="hm-ic">${m.icon}</span><div><small>Бөлім ${i + 1} · ОН ${m.code}</small><h3>${esc(m.title)}</h3></div>${tag}</div>
        <div class="hm-g">${[m.intro].concat(m.lessons).map((l) => card(l, m)).join("")}</div></section>`;
    }).join("") + `<a class="hm hm-final" href="#/final"><span class="hm-h"><span class="hm-ic">🏁</span><span><small>${C.finalCount} сұрақ · ${CFG.FINAL_MINUTES} минут</small><b>Қорытынды тест</b></span>${!p ? "" : p.tests.final && p.tests.final.passed ? `<span class="hm-tag ok">✓ ${p.tests.final.best}%</span>` : R.finalOpen(p) ? '<span class="hm-tag open">Ашық</span>' : '<span class="hm-tag">🔒 Жабық</span>'}</span></a>`;
  }

  function programList() {
    const p = API.user ? P() : null, cur = p ? current() : null;
    return C.modules.map((m, i) => {
      const d = p ? m.lessons.filter((l) => R.passed(l, p)).length : 0;
      const rows = [m.intro].concat(m.lessons).map((l) => {
        const st = p ? R.lessonStatus(l, p) : null;
        const ico = l.intro ? (st && st.passed ? "✓" : st && !st.unlocked ? "🔒" : "▶") : !p ? l.k : st.passed ? "✓" : st.unlocked ? l.k : "🔒";
        return `<a class="lesson-row ${l.intro ? "intro" : ""} ${st && st.passed ? "done" : ""} ${st && !st.unlocked ? "locked" : ""}" href="${link(l)}"><span class="st">${ico}</span>
          <span>${l.intro ? `<b>🎬 ${esc(l.title)}</b>` : `<span class="code">${l.n}</span> ${esc(l.title)}`}${st && st.unlocked && !st.passed && !l.intro ? `<small class="mini-steps">${R.STEPS.map((s) => `<i class="${st.s[s.k] ? "on" : ""}" title="${s.name}">${s.icon}</i>`).join("")}</small>` : ""}</span>
          <span class="dur">${l.intro ? (st && st.s.videoPct ? st.s.videoPct + "%" : "бейне") : "2 сағ"}</span></a>`;
      }).join("");
      return `<details class="module" ${i === 0 || (cur && cur.mi === i) ? "open" : ""}>
        <summary><span class="num">${m.icon} ОН ${m.code}</span>${esc(m.title)}<span class="bar"><i style="width:${(d / m.lessons.length) * 100}%"></i></span></summary>${rows}
        ${m.pptx ? `<a class="lesson-row dl" href="${m.pptx}" download><span class="st">⬇</span><span>Бөлімнің PowerPoint презентациясы (PPTX)</span><span class="dur">жүктеу</span></a>` : ""}</details>`;
    }).join("") + `<details class="module"><summary><span class="num">★ Қорытынды</span>Қорытынды тестілеу</summary>
      <a class="lesson-row ${p && p.tests.final && p.tests.final.passed ? "done" : ""}" href="#/final"><span class="st">★</span><span>Қорытынды тест (${C.finalCount} сұрақ, УМК тест жинағынан)</span><span class="dur">1 сағ</span></a></details>`;
  }

  function program() {
    app.innerHTML = `<h1>Пәннің тақырыптық жоспары</h1><p class="muted">${C.modules.length} бөлім (оқыту нәтижесі) · ${L.length} тақырып · ${C.hours} сағат · қорытынды тест</p>${programList()}`;
  }

  function glossary() {
    app.innerHTML = `<article class="content narrow"><h1>📚 Глоссарий</h1><input id="gq" class="gq" placeholder="Терминді іздеу…">
      <div id="gl" class="gloss">${C.glossary.map((g) => `<div class="g-i"><b>${esc(g[0])}</b><span>${esc(g[1])}</span></div>`).join("")}</div></article>`;
    $("#gq").oninput = (e) => { const q = e.target.value.toLowerCase(); app.querySelectorAll(".g-i").forEach((x) => (x.hidden = !x.textContent.toLowerCase().includes(q))); };
  }

  /* ---------- кіру / тіркелу ---------- */
  function auth(tab) {
    tab = tab || "login";
    app.innerHTML = `<div class="auth card">
      <div class="tabs"><button data-t="login" class="${tab === "login" ? "on" : ""}">Кіру</button><button data-t="reg" class="${tab === "reg" ? "on" : ""}">Тіркелу</button></div>
      ${API.mode === "local" ? '<div class="note" style="font-size:13.5px">Демо режим: деректер осы браузерде ғана сақталады. Оқытушы Google Таблицаны қосқанда барлық құрылғыдан кіруге болады.</div>' : ""}
      <div id="aerr"></div>
      ${tab === "login" ? `<form id="af">
        <label>Логин<input name="login" required autocomplete="username"></label>
        <label>Құпия сөз<input name="password" type="password" required autocomplete="current-password"></label>
        <button class="btn wide">Кіру</button></form>`
      : `<form id="af">
        <div class="two"><label>Тегі<input name="surname" required maxlength="40"></label><label>Аты<input name="name" required maxlength="40"></label></div>
        <label>Тобы<input name="group" required maxlength="20" placeholder="мысалы, ИНФ-1"></label>
        <label>Логин<input name="login" required maxlength="30" pattern="[A-Za-z0-9_.\\-]{3,30}" title="Латын әріптері, сандар, 3–30 таңба" autocomplete="username"></label>
        <label>Құпия сөз<input name="password" type="password" required minlength="4" autocomplete="new-password"></label>
        <button class="btn wide">Тіркелу</button></form>`}
    </div>`;
    app.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => auth(b.dataset.t)));
    $("#af").onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target).entries());
      const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Күте тұрыңыз…";
      try {
        if (tab === "login") await API.login(f); else await API.register(f);
        userbox(); location.hash = link(current());
      } catch (err) {
        $("#aerr").innerHTML = `<div class="result bad">${esc(err.message)}</div>`;
        btn.disabled = false; btn.textContent = tab === "login" ? "Кіру" : "Тіркелу";
      }
    };
  }

  /* ---------- тест көмекшілері ---------- */
  function quizHtml(qs, name) {
    return qs.map((q, i) => `<div class="q" data-i="${i}"><p>${i + 1}. ${esc(q.q)}</p>${q.a.map((a, j) => `<label><input type="radio" name="${name}${i}" value="${j}">${esc(a)}</label>`).join("")}</div>`).join("");
  }
  function checkQuiz(box, qs, name) {
    let ok = 0, empty = 0; const wrong = [];
    qs.forEach((q, i) => {
      const sel = box.querySelector(`input[name="${name}${i}"]:checked`);
      const labels = box.querySelectorAll(`.q[data-i="${i}"] label`);
      labels.forEach((l) => l.classList.remove("right", "wrong"));
      if (!sel) { empty++; return; }
      const v = +sel.value;
      if (v === q.c) ok++; else { wrong.push(i + 1); labels[v].classList.add("wrong"); }
      labels[q.c].classList.add("right");
    });
    return { ok, empty, wrong };
  }
  function recordTest(id, ok, max, passPct) {
    const p = P(), percent = Math.round((ok / max) * 100), passed = percent >= passPct;
    const prev = p.tests[id];
    p.tests[id] = { best: Math.max(prev ? prev.best : 0, percent), last: percent, attempts: (prev ? prev.attempts : 0) + 1, passed: !!(passed || (prev && prev.passed)), date: new Date().toISOString() };
    return { percent, passed };
  }
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const shuffleOptions = (q) => { const o = shuffle(q.a.map((_, i) => i)); return { q: q.q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };

  /* ---------- прокторингпен тест өткізу ----------
     o: id, box, makeQs(), name, strict, minutes, fullscreen, onDone(r, reason) — r: {ok, empty, wrong, note}
     Аяқталмаған тест осы браузерде сақталады: бетті жаңарту есепті нөлдемейді, 1 шығу болып саналады. */
  let examOn = false;
  const examKey = (id) => "inf_exam_v1:" + API.user.login + ":" + id;
  const examLoad = (id) => { try { return JSON.parse(localStorage.getItem(examKey(id)) || "null"); } catch (e) { return null; } };
  function runExam(o) {
    const key = examKey(o.id), max = CFG.PROCTOR_MAX_EXITS, prev = examLoad(o.id);
    const S = prev || { n: 0, sec: 0, ans: {} };
    if (prev && !S.away) S.n++; // away — шығу беттен кеткенде саналып қойған
    S.away = false;
    if (o.strict) { S.qs = S.qs || o.makeQs(); S.end = S.end || Date.now() + o.minutes * 60000; }
    const qs = o.strict ? S.qs : o.makeQs();
    if (!o.strict) S.ans = {};
    const keep = () => { try { localStorage.setItem(key, JSON.stringify(S)); } catch (e) { } };
    keep();
    o.box.innerHTML = `<div class="exam-bar" id="exbar"></div><div class="exam-qs">${quizHtml(qs, o.name)}</div><button class="btn" id="exend">Тестті аяқтау</button><div id="exres"></div>`;
    Object.keys(S.ans).forEach((i) => { const r = o.box.querySelector(`input[name="${o.name}${i}"][value="${S.ans[i]}"]`); if (r) r.checked = true; });
    let pr = null, veil = null;
    const bar = (rep, left) => {
      const mm = left == null ? "" : `<span class="${left < 300000 ? "hot" : ""}">⏱ ${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}</span>`;
      const b = $("#exbar"); if (!b) return;
      b.innerHTML = `${mm}<span class="${rep.n ? "hot" : ""}">👁 Беттен шығу: ${rep.n}${o.strict ? " / " + max : ""}</span><span>Жауап: ${o.box.querySelectorAll("input:checked").length} / ${qs.length}</span>`;
    };
    const unveil = () => { if (veil) { veil.remove(); veil = null; } };
    const showVeil = (rep, needFs) => {
      unveil(); veil = document.createElement("div"); veil.className = "exam-veil";
      veil.innerHTML = `<div class="card" role="alertdialog" aria-modal="true"><div style="font-size:48px">⚠️</div><h2>Сіз тест бетінен шықтыңыз</h2>
        <p>Бұл ${rep.n}-рет. ${o.strict ? `Барлығы ${max} рет шықсаңыз, тест автоматты түрде аяқталады. Уақыт тоқтамайды.` : "Мұны оқытушы көреді."}</p><button class="btn">Тестке оралу</button></div>`;
      document.body.appendChild(veil);
      veil.querySelector("button").onclick = async () => { if (needFs) await Proctor.enterFullscreen(); unveil(); };
    };
    const close = () => { examOn = false; document.body.classList.remove("exam"); unveil(); if (pr) pr.stop(); Proctor.exitFullscreen(); };
    const finish = (reason) => {
      const rep = pr ? pr.report() : { n: S.n, sec: S.sec };
      const r = checkQuiz(o.box, qs, o.name);
      if (r.empty && !reason) { $("#exres").innerHTML = `<div class="result bad">Барлық сұраққа жауап беріңіз (${r.empty} сұрақ бос).</div>`; o.box.querySelectorAll(".right,.wrong").forEach((x) => x.classList.remove("right", "wrong")); return; }
      close(); cleanup = null; localStorage.removeItem(key);
      o.box.querySelectorAll("input").forEach((x) => (x.disabled = true)); $("#exend").disabled = true;
      const blank = qs.map((_, i) => i + 1).filter((i) => !o.box.querySelector(`input[name="${o.name}${i - 1}"]:checked`));
      const wrong = r.wrong.concat(blank).sort((a, b) => a - b).join(", ");
      r.note = CFG.PROCTOR ? Proctor.format(rep, reason, wrong) : wrong;
      const why = reason === "exit" ? `Тест тоқтатылды: сіз беттен ${rep.n} рет шықтыңыз. Берілген жауаптар ғана есептелді.` : reason === "time" ? "Уақыт бітті. Берілген жауаптар ғана есептелді." : "";
      o.onDone(r, why ? `<div class="note">${why}</div>` : "");
      $("#exbar").innerHTML = "<span>Тест аяқталды</span>";
      $("#exres").scrollIntoView({ block: "center" });
    };
    o.box.onchange = (e) => { if (e.target.type === "radio") { S.ans[e.target.name.slice(o.name.length)] = +e.target.value; keep(); } };
    $("#exend").onclick = () => finish("");
    if (o.strict && Date.now() >= S.end) { finish("time"); return; }
    if (o.strict && S.n >= max) { finish("exit"); return; }
    examOn = true;
    if (o.strict) { document.body.classList.add("exam"); window.scrollTo(0, 0); }
    cleanup = close;
    if (!CFG.PROCTOR && !o.strict) return;
    const upd = (rep, away) => { S.n = rep.n; S.sec = rep.sec; S.away = !!away; keep(); };
    pr = Proctor.start({ strict: o.strict, fullscreen: o.fullscreen, max, n: S.n, sec: S.sec, end: S.end,
      onTick: bar, onLeave: (rep) => { upd(rep, true); if (!o.strict || rep.n < max) showVeil(rep, o.fullscreen); }, onReturn: (rep) => upd(rep),
      onEnd: (reason, rep) => { upd(rep); finish(reason); } });
  }
  // Тест алдындағы ереже, «Бастау» батырмасы; go(fullscreen) — тестті бастау
  function examIntro(id, minutes) {
    const open = examLoad(id), fs = Proctor.canFullscreen;
    return `${CFG.PROCTOR ? `<div class="note"><b>Тест ережесі</b><ul>
        ${fs ? "<li>Тест толық экранда өтеді.</li>" : ""}<li>Басқа бетке, бағдарламаға өту${fs ? " немесе толық экраннан шығу" : ""} саналады және оқытушыға көрінеді.</li>
        <li><b>${CFG.PROCTOR_MAX_EXITS} рет</b> шықсаңыз, тест автоматты түрде аяқталады. Бетті жаңарту да шығу болып саналады.</li>
        <li>Уақыт — ${minutes} минут, тоқтамайды. Біткенде берілген жауаптар есептеледі.</li>
        <li>Камера мен микрофон қолданылмайды. Бастамас бұрын хабарламаларды өшіріп қойыңыз.</li></ul></div>` : ""}
      ${open ? `<div class="result bad">Сізде аяқталмаған тест бар. Жалғастырсаңыз, 1 шығу қосылады.</div>` : ""}
      <button class="btn big" id="exstart">${open ? "Тестті жалғастыру" : "Тестті бастау"}</button>`;
  }
  function examReady(id, go) {
    const open = examLoad(id);
    if (CFG.PROCTOR && open && open.end && Date.now() >= open.end) { go(false); return; } // уақыты өтіп кеткен тест бірден есептеледі
    $("#exstart").onclick = async () => { $("#exstart").disabled = true; go(!!CFG.PROCTOR && await Proctor.enterFullscreen()); };
  }
  const ytId = (u) => (u.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/) || [])[1];

  /* ---------- бүйір мәзір ---------- */
  function sideNav(id, p) {
    return C.modules.map((m) => `<h4>${m.icon} ОН ${m.code}</h4>${[m.intro].concat(m.lessons).map((x) => {
      const xs = R.lessonStatus(x, p);
      const ic = xs.passed ? '<span class="ok">✓</span>' : xs.unlocked ? `<span class="n">${x.intro ? "▶" : x.k}</span>` : '<span class="n">🔒</span>';
      return `<a href="${link(x)}" class="${x.id === id ? "on" : ""} ${xs.unlocked ? "" : "lk"} ${x.intro ? "iv" : ""}">${ic}${x.intro ? "Бөлім бейнесабағы" : esc(x.title)}</a>`;
    }).join("")}`).join("") + `<h4>★ Қорытынды</h4><a href="#/final" class="${R.finalOpen(p) ? "" : "lk"}"><span class="n">★</span>Қорытынды тест</a>`;
  }

  /* ---------- тақырып беті ---------- */
  function lesson(id, step) {
    if (!API.user) { location.hash = "#/login"; return; }
    const l = IT.find((x) => x.id === id);
    if (!l) return home();
    const p = P(), st = R.lessonStatus(l, p);
    const i = IT.indexOf(l), prev = IT[i - 1], next = IT[i + 1];
    if (!st.unlocked) {
      app.innerHTML = `<div class="content locked-page"><div style="font-size:60px">🔒</div><h1>${l.intro ? "ОН " + l.code + ": " + esc(l.moduleTitle) : l.n + ". " + esc(l.title)}</h1>
        <p>Бұл ${l.intro ? "бөлім" : "тақырып"} әзірге жабық. Алдымен <a href="${link(prev)}"><b>${label(prev)}</b></a> толық аяқтаңыз${prev.intro ? " (бейнені кемінде " + CFG.VIDEO_DONE + "% көріңіз)" : ": теория, презентация, бейнесабақ, тренажер және тест (кемінде " + CFG.PASS_PERCENT + "%)"}.</p>
        <p class="muted">Қажет болса, оқытушы бұл ${l.intro ? "бөлімді" : "тақырыпты"} сізге ашып бере алады.</p><a class="btn" href="${link(prev)}">← ${label(prev)}</a></div>`;
      return;
    }
    const navbtns = `<div class="navbtns">
          ${prev ? `<a class="btn o" href="${link(prev)}">← ${label(prev)}</a>` : "<span></span>"}
          ${next ? (R.isUnlocked(next, p) ? `<a class="btn" href="${link(next)}">${label(next)} →</a>` : `<span class="muted">🔒 ${label(next)} осы ${l.intro ? "бейне көрілгенде" : "тақырыптың тесті тапсырылғанда"} ашылады</span>`)
                 : `<a class="btn" href="#/final">Қорытынды тест →</a>`}</div>`;
    const shell = (inner) => `<div class="lesson-wrap"><aside class="side" id="side">${sideNav(id, p)}</aside>
      <article class="content"><button class="btn o sm side-toggle" id="sideBtn">☰ Тақырыптар</button>${inner}${navbtns}</article></div>`;

    /* --- бөлімге кіріспе бейнесабақ --- */
    if (l.intro) {
      const m = C.modules[l.mi];
      app.innerHTML = shell(`<div class="crumb">ОН ${m.code} · ${m.lessons.length} тақырып</div>
        <h1>${m.icon} ${esc(m.title)}</h1>
        <div class="meta"><span>🎬 Бөлімге кіріспе бейнесабақ</span>${st.passed ? `<span class="done-mark">✓ ${st.skipped && !st.s.video ? "Оқытушы өткізді" : "Көрілді"}</span>` : ""}${st.opened ? '<span class="tagb">🔓 Оқытушы ашқан</span>' : ""}</div>
        <p>Бөлімнің тақырыптарына кіріспес бұрын бейнесабақты көріңіз. Бейнені алға тек көрілген жерге дейін айналдыруға болады; бөлімнің тақырыптары бейненің кемінде <b>${CFG.VIDEO_DONE}%</b>-ы көрілгенде ашылады.</p>
        <div id="vbox"></div><div class="step-done" id="vdone"></div>
        <h3>Бөлімнің тақырыптары</h3><ol class="intro-list">${m.lessons.map((x) => `<li><span class="code">${x.n}</span> ${esc(x.title)}</li>`).join("")}</ol>
        ${m.pptx ? `<p><a class="btn o sm" href="${m.pptx}" download>⬇ Бөлімнің презентациясы (PPTX)</a></p>` : ""}`);
      $("#sideBtn").onclick = () => $("#side").classList.toggle("show");
      const showDone = () => { $("#vdone").innerHTML = `<span class="done-mark">✓ Бейнесабақ көрілді</span> <a class="btn" href="${link(next)}">${label(next)} →</a>`; };
      if (st.s.video) showDone();
      let was = st.s.video;
      cleanup = Media.mountVideo($("#vbox"), l, T ? 100 : P().video[id] || 0, (v) => {
        const pp = P(); pp.video[id] = Math.max(pp.video[id] || 0, Math.round(v)); save();
        if (!was && pp.video[id] >= CFG.VIDEO_DONE) { was = true; save(true); showDone(); }
      }, l.video);
      return;
    }

    if (!step) step = (R.STEPS.find((s) => !st.s[s.k]) || R.STEPS[0]).k;
    if (step !== "task" && step !== "res" && !R.stepOpen(l, p, step)) step = R.STEPS.find((s) => !st.s[s.k]).k;

    app.innerHTML = shell(`
        <div class="crumb">ОН ${l.moduleCode}: ${esc(l.moduleTitle)}</div>
        <h1><span class="code big">${l.n}</span> ${esc(l.title)}</h1>
        <div class="meta"><span>⏱ 2 сағат</span><span>${esc(l.type)}</span>${st.passed ? `<span class="done-mark">✓ ${st.skipped && !st.s.test ? "Оқытушы өткізді" : "Аяқталды"}</span>` : ""}${st.opened ? '<span class="tagb">🔓 Оқытушы ашқан</span>' : ""}</div>
        <div class="stepper">${R.STEPS.map((s, k) => {
          const open = R.stepOpen(l, p, s.k), done = st.s[s.k];
          return `<button data-s="${s.k}" class="${s.k === step ? "on" : ""} ${done ? "done" : ""}" ${open ? "" : "disabled"} title="${open ? "" : "Алдыңғы қадамды аяқтаңыз"}">
            <span class="si">${done ? "✓" : open ? s.icon : "🔒"}</span><span>${k + 1}. ${s.name}${s.k === "video" && !done && st.s.videoPct ? ` <small>${st.s.videoPct}%</small>` : ""}</span></button>`;
        }).join("")}
          ${l.hasTask ? `<button data-s="task" class="extra ${step === "task" ? "on" : ""} ${st.s.task ? "done" : ""}"><span class="si">🛠</span><span>Практикум (А/В/С)</span></button>` : ""}
          <button data-s="res" class="extra ${step === "res" ? "on" : ""}"><span class="si">🔗</span><span>Ресурстар</span></button></div>
        <div id="pane"></div>`);
    $("#sideBtn").onclick = () => $("#side").classList.toggle("show");
    app.querySelectorAll(".stepper button").forEach((b) => (b.onclick = () => { if (!b.disabled) location.hash = `#/lesson/${id}/${b.dataset.s}`; }));
    const pane = $("#pane");
    const goNext = (k) => {
      save(true);
      const idx = R.STEPS.findIndex((s) => s.k === k), nx = R.STEPS[idx + 1];
      location.hash = nx ? `#/lesson/${id}/${nx.k}` : `#/lesson/${id}/test`;
      if (location.hash === `#/lesson/${id}/${k}`) route();
    };

    if (step === "theory") {
      pane.innerHTML = `<div class="goal"><b>📋 Жоспар</b><ol>${l.plan.map((g) => `<li>${esc(g)}</li>`).join("")}</ol>${l.criterion ? `<p><b>Бағалау критерийі:</b> ${esc(l.criterion)}</p>` : ""}</div>
        <div class="theory">${l.theory}</div>
        ${l.self.length ? `<div class="selfq"><h2>❓ Өзін-өзі бақылауға арналған сұрақтар</h2><ol>${l.self.map((q) => `<li>${esc(q)}</li>`).join("")}</ol></div>` : ""}
        <div id="endMark"></div>
        <div class="step-done">${st.s.theory ? `<span class="done-mark">✓ Теория оқылды</span> <button class="btn" id="nx">Презентацияға өту →</button>`
          : `<button class="btn" id="rd" disabled>✓ Теорияны оқыдым</button> <span class="muted" id="rdHint">Батырма теорияның соңына дейін оқығанда белсенді болады.</span>`}</div>`;
      decorate(pane);
      if (st.s.theory) $("#nx").onclick = () => goNext("theory");
      else {
        const t0 = Date.now(), minRead = Math.min(120, 20 + Math.round(l.theory.length / 120)) * 1000;
        let reached = false;
        const iv = setInterval(() => {
          const m = $("#endMark"), b = $("#rd");
          if (!m || !b) return clearInterval(iv);
          if (!reached && m.getBoundingClientRect().top < window.innerHeight + 40) reached = true;
          const left = Math.ceil((minRead - (Date.now() - t0)) / 1000);
          if (reached && left <= 0) { b.disabled = false; $("#rdHint").textContent = ""; clearInterval(iv); }
          else if (reached) $("#rdHint").textContent = `Мұқият оқыңыз… (${left} с)`;
        }, 1000);
        cleanup = () => clearInterval(iv);
        $("#rd").onclick = () => { P().read[id] = new Date().toISOString(); goNext("theory"); };
      }
    } else if (step === "slides") {
      const n = Media.buildSlides(l).length, m = C.modules[l.mi];
      pane.innerHTML = `<div class="media-card"><div class="mc-ico">🖥️</div><div><h3>Тақырыптың интерактивті презентациясы</h3>
        <p>${n} слайд. Пернетақтадағы → / ← немесе тышқанмен ауыстырыңыз. Қадам соңғы слайдқа жеткенде орындалады.</p>
        <button class="btn" id="op">▶ Презентацияны ашу</button> ${st.s.slides ? `<span class="done-mark">✓ Көрілді</span> <button class="btn o" id="nx">Бейнесабаққа өту →</button>` : ""}
        ${m.pptx ? `<p class="muted" style="font-size:13.5px;margin-top:12px">Қосымша: <a href="${m.pptx}" download>⬇ ОН ${m.code} бөлімінің PowerPoint презентациясы</a></p>` : ""}</div></div>`;
      $("#op").onclick = () => Media.showSlides(l, () => { if (!P().slides[id]) { P().slides[id] = new Date().toISOString(); save(true); } });
      if (st.s.slides) $("#nx").onclick = () => goNext("slides");
      const onClose = () => { window.removeEventListener("media-closed", onClose); if (P().slides[id] && !st.s.slides) route(); };
      window.addEventListener("media-closed", onClose);
      cleanup = () => window.removeEventListener("media-closed", onClose);
    } else if (step === "video") {
      const vids = l.videos.filter((v) => ytId(v[1]));
      const tabs = vids.map((v, k) => ({ name: v[0], url: v[1], k })).concat([{ name: "Платформаның анимациялық бейнесабағы", url: "", k: vids.length }]);
      pane.innerHTML = `<p class="muted" style="font-size:14px">Төмендегі бейнелердің <b>кез келген бірін</b> кемінде ${CFG.VIDEO_DONE}% көріңіз. Бейне ашылмаса — басқасын немесе анимациялық бейнесабақты таңдаңыз.</p>
        <div class="vtabs">${tabs.map((t) => `<button data-k="${t.k}">${t.url ? "▶" : "✨"} ${esc(t.name)}</button>`).join("")}</div>
        <div id="vbox"></div><div class="step-done" id="vdone"></div>`;
      const showDone = () => { $("#vdone").innerHTML = `<span class="done-mark">✓ Бейнесабақ көрілді</span> <button class="btn" id="nx">Тренажерға өту →</button>`; $("#nx").onclick = () => goNext("video"); };
      if (st.s.video) showDone();
      let wasDone = st.s.video, stop = null;
      const play = (k) => {
        if (stop) { try { stop(); } catch (e) { } }
        app.querySelectorAll(".vtabs button").forEach((b) => b.classList.toggle("on", +b.dataset.k === k));
        const t = tabs[k];
        const vkey = t.url ? id + ":" + k : id + ":anim"; // әр бейненің өз прогресі
        stop = Media.mountVideo($("#vbox"), l, T ? 100 : P().video[vkey] || 0, (v) => {
          const pp = P(); pp.video[vkey] = Math.max(pp.video[vkey] || 0, Math.round(v));
          pp.video[id] = Math.max(pp.video[id] || 0, pp.video[vkey]); save();
          if (!wasDone && pp.video[id] >= CFG.VIDEO_DONE) { wasDone = true; save(true); showDone(); }
        }, t.url, () => { $("#vbox").insertAdjacentHTML("afterbegin", '<div class="note">Бұл бейне қазір ашылмады. Басқа бейнені таңдаңыз.</div>'); });
      };
      app.querySelectorAll(".vtabs button").forEach((b) => (b.onclick = () => play(+b.dataset.k)));
      play(0);
      cleanup = () => stop && stop();
    } else if (step === "trainer") {
      pane.innerHTML = `<div id="tbox"></div><div class="step-done" id="tdone"></div>`;
      const showDone = () => { $("#tdone").innerHTML = `<button class="btn" id="nx">Тестке өту →</button>`; $("#nx").onclick = () => goNext("trainer"); };
      if (st.s.trainer) showDone();
      Trainers.mount($("#tbox"), l, P().trainers[id] || 0, (score) => {
        const pp = P(); const was = (pp.trainers[id] || 0) >= 100;
        pp.trainers[id] = Math.max(pp.trainers[id] || 0, score); save(true);
        if (!was && score >= 100) showDone();
      });
    } else if (step === "task") {
      const t = l.task;
      pane.innerHTML = `<div class="task"><h3>🛠 ${esc(t.kind)}</h3>
        ${t.goal ? `<p><b>Жұмыстың мақсаты:</b> ${esc(t.goal)}</p>` : ""}${t.tools ? `<p><b>Құрал-жабдықтар:</b> ${esc(t.tools)}</p>` : ""}
        <div class="levels">${t.levels.map((lv, i) => `<div class="lvl lv${i}"><div class="lv-h"><b>${esc(lv[0])}</b><small>${esc(lv[1])}</small></div><ol>${lv[2].map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>`).join("")}</div>
        ${t.control ? `<p><b>Бақылау сұрақтары:</b> ${esc(t.control)}</p>` : ""}
        ${t.steps.length ? `<details class="doc"><summary>📌 Жұмысты орындауға нұсқаулар</summary><ol>${t.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>${t.report ? `<p><b>Есеп беру нысаны:</b> ${esc(t.report)}</p>` : ""}</details>` : ""}
        ${T ? `<p class="muted">Студент жауабын осы жерге жазады. Жауаптарды кабинеттегі студент терезесінен оқисыз.</p></div>` : `<p><b>Жауабыңызды, орындалған жұмыстың сілтемесін (Google Drive, CodePen, GitHub) осында сақтаңыз</b> — оқытушыға көрінеді:</p>
        <textarea id="taskTxt" placeholder="Деңгейі (А/В/С), жауаптарыңыз немесе жұмыс сілтемесі...">${esc(P().tasks[id] || "")}</textarea>
        <button class="btn" id="saveTask">💾 Сақтау</button> <span id="saved" class="ok-txt"></span></div>`}`;
      if (!T) $("#saveTask").onclick = () => { P().tasks[id] = $("#taskTxt").value.slice(0, 1500); save(true); $("#saved").textContent = "✓ Сақталды"; };
    } else if (step === "res") {
      pane.innerHTML = `<div class="task"><h3>🔗 Бейнесабақтар және онлайн-ресурстар</h3>
        <ul class="res-list">${l.videos.map((v) => `<li>▶ <a href="${esc(v[1])}" target="_blank" rel="noopener">${esc(v[0])}</a></li>`).join("")}
        ${l.resources.map((v) => `<li>🌐 <a href="${esc(v[1])}" target="_blank" rel="noopener">${esc(v[0])}</a></li>`).join("")}</ul></div>`;
    } else if (step === "test") {
      if (T) { pane.innerHTML = `<div class="note">Студентке ${l.quiz.length} сұрақ беріледі, уақыты ${CFG.LESSON_MINUTES} минут, өту шегі ${CFG.PASS_PERCENT}%, жауаптардың орны араласады. Дұрыс жауаптары белгіленген.</div>${answerKey(l.quiz)}`; return; }
      const t = P().tests[id];
      pane.innerHTML = `<p>Тақырып тесті: ${l.quiz.length} сұрақ. Өту шегі — <b>${CFG.PASS_PERCENT}%</b>. Тесттен өткенде келесі тақырып ашылады.</p>
        ${t ? `<div class="tip">Ең жақсы нәтиже: <b>${t.best}%</b> · әрекет саны: ${t.attempts}${t.passed ? " · ✅ өтті" : ""}</div>` : ""}
        <div id="qz">${examIntro(id, CFG.LESSON_MINUTES)}</div>`;
      examReady(id, (fullscreen) => runExam({ id, box: $("#qz"), name: "q", strict: !!CFG.PROCTOR, minutes: CFG.LESSON_MINUTES, fullscreen, makeQs: () => l.quiz.map(shuffleOptions), onDone: (r, why) => {
        const t = recordTest(id, r.ok, l.quiz.length, CFG.PASS_PERCENT);
        API.saveResult({ section: l.n + " тақырып", score: r.ok, max: l.quiz.length, percent: t.percent, passed: t.passed, wrong: r.note }).catch((e) => console.warn(e));
        $("#exres").innerHTML = why + (t.passed
          ? `<div class="result ok">🎉 Жарайсыз! ${r.ok}/${l.quiz.length} (${t.percent}%). Тақырып аяқталды. ${next ? `<a href="${link(next)}" class="btn">${label(next)} →</a>` : `<a href="#/final" class="btn">Қорытынды тест →</a>`}</div>`
          : `<div class="result bad">${r.ok}/${l.quiz.length} (${t.percent}%). Өту шегі — ${CFG.PASS_PERCENT}%. Теорияны қайталап, қайта тапсырыңыз. <button class="btn o" onclick="location.reload()">Қайта тапсыру</button></div>`);
      } }));
    }
  }

  /* ---------- қорытынды тест: әр ОН-нан тең мөлшерде кездейсоқ сұрақтар ---------- */
  function pickFinal() {
    const by = {}; C.finalBank.forEach((q) => (by[q.on] = by[q.on] || []).push(q));
    const per = Math.ceil(C.finalCount / Object.keys(by).length);
    const sh = (a) => a.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return shuffle(Object.keys(by).flatMap((k) => sh(by[k]).slice(0, per)).slice(0, C.finalCount)).map(shuffleOptions);
  }
  function finalTest() {
    if (!API.user) { location.hash = "#/login"; return; }
    const p = P();
    if (!R.finalOpen(p)) {
      app.innerHTML = `<div class="content locked-page"><div style="font-size:60px">🔒</div><h1>Қорытынды тестілеу</h1>
        <p>Қорытынды тест барлық ${L.length} тақырып және бөлім бейнесабақтары аяқталғанда ашылады. Сіз ${passedCount()} тақырыпты аяқтадыңыз.</p><a class="btn" href="${link(current())}">Оқуды жалғастыру →</a></div>`;
      return;
    }
    const t = p.tests.final, strict = !!CFG.PROCTOR;
    app.innerHTML = `<article class="content narrow">
      <div class="crumb">Қорытынды</div><h1>Қорытынды тестілеу</h1>
      <div class="meta"><span>📝 ${C.finalCount} сұрақ (УМК тест жинағынан)</span>${strict ? `<span>⏱ ${CFG.FINAL_MINUTES} минут</span>` : ""}<span>Өту шегі: ${CFG.FINAL_PASS_PERCENT}%</span></div>
      ${t ? `<div class="tip">Ең жақсы нәтиже: <b>${t.best}%</b> · әрекет: ${t.attempts}${t.passed ? ' · ✅ өтті · <a href="#/cert">Сертификат</a>' : ""}</div>` : ""}
      <div id="ft">${examIntro("final", CFG.FINAL_MINUTES)}</div></article>`;
    const go = (fullscreen) => runExam({ id: "final", box: $("#ft"), name: "f", strict, minutes: CFG.FINAL_MINUTES, fullscreen, makeQs: pickFinal, onDone: (r, why) => {
      const n = C.finalCount, t = recordTest("final", r.ok, n, CFG.FINAL_PASS_PERCENT);
      API.saveResult({ section: "Қорытынды", score: r.ok, max: n, percent: t.percent, passed: t.passed, wrong: r.note }).catch((e) => console.warn(e));
      $("#exres").innerHTML = why + (t.passed
        ? `<div class="result ok">🎓 Құттықтаймыз! ${r.ok}/${n} (${t.percent}%). <a class="btn" href="#/cert">Сертификатты алу →</a></div>`
        : `<div class="result bad">${r.ok}/${n} (${t.percent}%). Өту шегі — ${CFG.FINAL_PASS_PERCENT}%. <button class="btn o" onclick="location.reload()">Қайта тапсыру</button></div>`);
    } });
    examReady("final", go);
  }


  /* ---------- үлгерім ---------- */
  function progress() {
    if (!API.user) { location.hash = "#/login"; return; }
    const p = P();
    const cell = (ok, txt) => `<td class="${ok ? "c-ok" : "c-no"}">${txt || (ok ? "✓" : "—")}</td>`;
    app.innerHTML = `<article class="content">
      <h1>Менің үлгерімім</h1>
      <p><b>${esc(API.user.surname)} ${esc(API.user.name)}</b> · тобы: <b>${esc(API.user.group)}</b> · логин: ${esc(API.user.login)}</p>
      <div class="big-bar"><i style="width:${pct()}%"></i></div>
      <p>${L.length} тақырыптың <b>${passedCount()}</b>-і аяқталды (${pct()}%). Қорытынды тест: <b>${p.tests.final ? p.tests.final.best + "%" + (p.tests.final.passed ? " ✅" : "") : "тапсырылмаған"}</b></p>
      <div class="tbl-wrap"><table><tr><th>№</th><th>Тақырып</th>${R.STEPS.map((s) => `<th>${s.icon} ${s.name}</th>`).join("")}<th>🛠 Практикум</th></tr>
      ${IT.map((l) => { const st = R.lessonStatus(l, p);
        if (l.intro) return `<tr class="mod-row ${st.unlocked ? "" : "lk"}"><td>▶</td><td><a href="${link(l)}"><b>ОН ${l.code}. ${esc(l.moduleTitle)}</b> — бөлім бейнесабағы</a></td><td colspan="2"></td>${cell(st.s.video || st.skipped, st.s.videoPct ? st.s.videoPct + "%" : st.skipped ? "өткізілді" : "")}<td colspan="3"></td></tr>`;
        return `<tr class="${st.unlocked ? "" : "lk"}"><td>${l.n}</td><td><a href="${link(l)}">${esc(l.title)}</a>${st.unlocked ? "" : " 🔒"}</td>
        ${cell(st.s.theory)}${cell(st.s.slides)}${cell(st.s.video, st.s.videoPct ? st.s.videoPct + "%" : "")}${cell(st.s.trainer, st.s.trainerPct ? st.s.trainerPct + "%" : "")}
        ${cell(st.s.test || st.skipped, st.s.testBest != null ? st.s.testBest + "%" : st.skipped ? "өткізілді" : "")}${cell(st.s.task)}</tr>`; }).join("")}</table></div>
      ${p.tests.final && p.tests.final.passed ? '<p><a class="btn" href="#/cert">🎓 Сертификат</a></p>' : ""}
      <p class="muted" style="font-size:14px">Аты-жөніңізді немесе тобыңызды өзгерту үшін оқытушыға хабарласыңыз.</p></article>`;
  }

  function cert() {
    const p = P();
    if (!API.user || !(p.tests.final && p.tests.final.passed)) {
      app.innerHTML = `<div class="content"><h1>Сертификат әзір емес</h1><p>Барлық тақырыпты аяқтап, қорытынды тестті ${CFG.FINAL_PASS_PERCENT}%-дан жоғары тапсырыңыз.</p><a class="btn" href="#/progress">Үлгерімді қарау</a></div>`;
      return;
    }
    const d = new Date(p.tests.final.date).toLocaleDateString("kk-KZ");
    app.innerHTML = `<div class="cert"><div style="font-size:50px">💻</div><h1>СЕРТИФИКАТ</h1><p>Осы сертификат</p>
      <div class="name">${esc(API.user.surname)} ${esc(API.user.name)}</div><p>(${esc(API.user.group)} тобы)</p>
      <p>«<b>${C.title}</b>» пәні бойынша онлайн курсты (${C.hours} сағат, ${L.length} тақырып) толық аяқтап,<br>қорытынды тестті <b>${p.tests.final.best}%</b> нәтижемен тапсырғанын растайды.</p>
      <div class="sig"><span>Күні: ${d}</span><span>Платформа әзірлеушісі: Худабай Бейбітжан</span></div></div>
      <p class="noprint" style="text-align:center"><button class="btn" onclick="print()">🖨 Басып шығару / PDF</button></p>`;
  }

  /* ---------- оқытушы көрінісі: сұрақтар дұрыс жауабымен ---------- */
  const answerKey = (qs) => qs.map((q, i) => `<div class="q"><p>${i + 1}. ${esc(q.q)}</p>${q.a.map((a, j) => `<label class="${j === q.c ? "right" : ""}">${j === q.c ? "✓ " : ""}${esc(a)}</label>`).join("")}</div>`).join("");
  function finalKey() {
    app.innerHTML = `<article class="content narrow"><div class="crumb">Қорытынды</div><h1>Қорытынды тестілеу</h1>
      <div class="note">Тест қорында ${C.finalBank.length} сұрақ бар. Әр студентке ${C.finalCount} сұрақ кездейсоқ түседі, уақыты ${CFG.FINAL_MINUTES} минут, өту шегі ${CFG.FINAL_PASS_PERCENT}%. Дұрыс жауаптары белгіленген.</div>
      ${C.modules.map((m) => `<h2>ОН ${m.code}. ${esc(m.title)}</h2>${answerKey(C.finalBank.filter((q) => q.on === m.code))}`).join("")}</article>`;
  }

  /* ---------- маршрутизатор ---------- */
  function setNav(r) { document.querySelectorAll(".topbar nav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#/" + r)); }
  function route() {
    if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; }
    const h = location.hash.replace(/^#\/?/, "").split("/");
    if (T && !["lesson", "program", "glossary", "final"].includes(h[0])) h[0] = "program";
    $(".topbar nav").classList.remove("show");
    setNav(h[0]);
    if (h[0] === "lesson") lesson(h[1], h[2]);
    else if (h[0] === "program") program();
    else if (h[0] === "glossary") glossary();
    else if (h[0] === "final") T ? finalKey() : finalTest();
    else if (h[0] === "progress") progress();
    else if (h[0] === "cert") cert();
    else if (h[0] === "login") API.user ? (location.hash = "#/") : auth();
    else home();
    window.scrollTo(0, 0);
  }

  $("#menuBtn").onclick = () => $(".topbar nav").classList.toggle("show");
  window.addEventListener("hashchange", route);
  if (!T && new URLSearchParams(location.search).get("view") === "teacher") { location.replace("teacher.html#course"); return; } // кабинетке кірмеген
  if (T) document.body.classList.add("teacher-view");
  API.loadSession();
  userbox();
  route();
  // Оқытушы өзгерткен деректерді (ашылған тақырып, топ, аты-жөні) серверден алу
  const refresh = () => API.refresh().then((changed) => { if (changed && !examOn) { userbox(); const h = location.hash; if (document.querySelector(".locked-page") || (!/\/(video|trainer|test|task)$/.test(h) && !/final|v\d/.test(h))) route(); } });
  if (API.user) refresh();
  setInterval(() => { if (API.user && !T && !document.hidden) refresh(); }, 60000);
})();
