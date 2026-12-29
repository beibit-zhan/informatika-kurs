// =====================================================================
//  Презентация (слайдтар) және анимациялық бейнесабақ — теориядан автоматты құрылады
// =====================================================================
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cut = (s, n) => { s = s.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 3).replace(/\s\S*$/, '') + '…' : s; };

  // Теорияны h2 бойынша бөлімдерге бөлу
  function groups(lesson) {
    const box = document.createElement('div');
    box.innerHTML = lesson.theory;
    const gs = []; let cur = null;
    Array.from(box.children).forEach(el => {
      if (el.classList.contains('tbl-wrap') && el.querySelector('table')) el = el.querySelector('table');
      el.querySelectorAll('br').forEach(b => b.replaceWith(' · '));
      if (el.tagName === 'H2') { cur = { title: el.textContent.trim(), p: [], li: [], code: [], tables: [], boxes: [] }; gs.push(cur); return; }
      if (!cur) { cur = { title: lesson.title, p: [], li: [], code: [], tables: [], boxes: [] }; gs.push(cur); }
      if (el.tagName === 'P') cur.p.push(el.textContent);
      else if (el.tagName === 'UL' || el.tagName === 'OL') el.querySelectorAll(':scope > li').forEach(li => cur.li.push(li.textContent));
      else if (el.tagName === 'PRE') cur.code.push({ lang: el.dataset.lang || '', text: el.textContent.replace(/^\n/, '').replace(/\s+$/, '') });
      else if (el.tagName === 'TABLE') cur.tables.push(Array.from(el.rows).map(r => Array.from(r.cells).map(c => c.textContent.trim())));
      else if (el.classList.contains('note') || el.classList.contains('tip')) cur.boxes.push({ cls: el.className, text: el.textContent });
      else if (el.tagName === 'H3') cur.li.push('▸ ' + el.textContent);
    });
    return gs;
  }

  const codeLines = (t, n) => { const l = t.split('\n'); return l.length > n ? l.slice(0, n).join('\n') + '\n…' : t; };

  // ---------------- ПРЕЗЕНТАЦИЯ ----------------
  function buildSlides(lesson) {
    const S = [];
    S.push({ cls: 'cover', html: `<div class="s-kick">ОН ${esc(lesson.moduleCode)} · Тақырып ${esc(lesson.n)}</div><h2>${esc(lesson.title)}</h2><div class="s-sub">${esc(lesson.moduleTitle)}</div>` });
    S.push({ html: `<h2>📋 Сабақ жоспары</h2><ol>${lesson.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ol>${lesson.criterion ? `<p class="s-crit"><b>Бағалау критерийі:</b> ${esc(lesson.criterion)}</p>` : ''}` });
    groups(lesson).forEach(g => {
      const pts = g.p.map(p => cut(p, 200)).concat(g.li.map(x => cut(x, 150))).slice(0, 6);
      if (pts.length) S.push({ html: `<h2>${esc(g.title)}</h2><ul>${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` });
      g.tables.forEach(t => S.push({ html: `<h2>${esc(g.title)}</h2><div class="s-tbl"><table>${t.slice(0, 7).map((r, i) => `<tr>${r.map(c => i ? `<td>${esc(cut(c, 80))}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>` }));
      g.code.slice(0, 2).forEach(c => S.push({ html: `<h2>${esc(g.title)}</h2><pre class="s-code"><span class="lang">${esc(c.lang)}</span>${esc(codeLines(c.text, 16))}</pre>` }));
      g.boxes.forEach(b => S.push({ html: `<h2>${b.cls.includes('note') ? '⚠️ Назар аударыңыз' : b.cls.includes('ex') ? '💡 Мысал · ' + esc(g.title) : '💡 Кеңес'}</h2><p class="s-big">${esc(cut(b.text, 300))}</p>` }));
    });
    const sq = (lesson.self && lesson.self.length ? lesson.self : lesson.quiz.map(q => q.q)).slice(0, 7);
    S.push({ html: `<h2>✅ Өзін-өзі бақылау сұрақтары</h2><ol>${sq.map(q => `<li>${esc(q)}</li>`).join('')}</ol>` });
    S.push({ cls: 'cover', html: `<h2>Рефлексия «3-2-1»</h2><ul class="s-ref"><li>3 — бүгін білген жаңа ұғым</li><li>2 — қызықты болған нәрсе</li><li>1 — әлі де түсініксіз сұрақ</li></ul>` });
    return S;
  }

  function showSlides(lesson, onDone) {
    const slides = buildSlides(lesson);
    let i = 0;
    const m = document.createElement('div');
    m.className = 'media-modal';
    m.innerHTML = `<div class="slides-stage"><div class="slide" id="slideEl"></div></div>
      <div class="media-bar"><button data-a="prev">◀ Артқа</button><span id="slideNum"></span>
      <button data-a="next">Алға ▶</button><button data-a="fs">⛶ Толық экран</button><button data-a="close">✕ Жабу</button></div>`;
    document.body.appendChild(m);
    const el = m.querySelector('#slideEl'), num = m.querySelector('#slideNum');
    const render = () => {
      const s = slides[i];
      el.className = 'slide ' + (s.cls || '');
      el.innerHTML = s.html + `<div class="s-foot"><span>Информатика · ${esc(lesson.n)}</span><span>${i + 1} / ${slides.length}</span></div>`;
      num.textContent = `${i + 1} / ${slides.length}`;
      if (i === slides.length - 1 && onDone) { onDone(); onDone = null; }
    };
    const go = d => { i = Math.max(0, Math.min(slides.length - 1, i + d)); render(); };
    const close = () => { document.removeEventListener('keydown', key); if (document.fullscreenElement) document.exitFullscreen(); m.remove(); window.dispatchEvent(new Event('media-closed')); };
    const key = e => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
      else if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', key);
    m.addEventListener('click', e => {
      const a = e.target.dataset.a;
      if (a === 'prev') go(-1); else if (a === 'next') go(1); else if (a === 'close') close();
      else if (a === 'fs') { document.fullscreenElement ? document.exitFullscreen() : m.requestFullscreen(); }
      else if (e.target.closest('.slide')) go(1);
    });
    render();
  }

  // ---------------- АНИМАЦИЯЛЫҚ БЕЙНЕСАБАҚ ----------------
  function buildScenes(lesson) {
    const sc = [{ kind: 'title', title: lesson.title, caption: 'ОН ' + lesson.moduleCode + ': ' + lesson.moduleTitle, dur: 5 }];
    groups(lesson).forEach(g => {
      const caption = cut(g.p[0] || g.li[0] || '', 240);
      const bullets = g.li.slice(0, 4).map(x => cut(x, 110));
      const c = g.code[0] ? codeLines(g.code[0].text, 14) : '';
      const dur = Math.min(26, 5 + caption.length * 0.04 + bullets.length * 1.6 + (c ? c.split('\n').length * 0.55 : 0));
      sc.push({ kind: 'scene', title: g.title, caption, bullets, code: c, lang: g.code[0] ? g.code[0].lang : '', dur });
    });
    sc.push({ kind: 'title', title: 'Сабақ аяқталды!', caption: 'Енді тренажерды орындап, тест тапсырыңыз.', dur: 4 });
    let t = 0; sc.forEach(s => { s.start = t; t += s.dur; });
    return { scenes: sc, total: t };
  }

  const fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // container ішіне ойнатқыш салу; onProgress(pct) — көрілген пайыз
  function mountVideo(container, lesson, startPct, onProgress, url, onError) {
    if (url) return mountExternal(container, url, startPct, onProgress, onError);
    const { scenes, total } = buildScenes(lesson);
    let cur = 0, maxW = (startPct || 0) / 100 * total, playing = false, rate = 1, last = 0, raf = 0, lastSent = 0;
    container.innerHTML = `<div class="vplayer"><div class="vscreen" id="vs"></div>
      <div class="vctrl"><button id="vp" class="vbtn">▶</button><span id="vt" class="vtime">0:00 / ${fmt(total)}</span>
      <div class="vtrack" id="vtr"><i class="vwatch" id="vw"></i><i class="vpos" id="vpo"></i></div>
      <select id="vr" class="vrate"><option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select>
      <button id="vf" class="vbtn">⛶</button></div></div>
      <p class="muted stud-only" style="font-size:13px;margin-top:6px">Бейнені алға тек көрілген бөлікке дейін айналдыруға болады. Бөлім аяқталуы үшін кемінде ${window.APP_CONFIG.VIDEO_DONE}% көріңіз.</p>`;
    const vs = container.querySelector('#vs'), vp = container.querySelector('#vp');
    let shown = -1;
    function draw() {
      let i = scenes.findIndex(s => cur >= s.start && cur < s.start + s.dur); if (i < 0) i = scenes.length - 1;
      const s = scenes[i], lt = (cur - s.start) / s.dur;
      if (i !== shown) {
        shown = i;
        vs.innerHTML = s.kind === 'title'
          ? `<div class="v-title"><div class="v-logo">💻</div><h2>${esc(s.title)}</h2><p>${esc(s.caption)}</p></div>`
          : `<div class="v-scene"><h3>${esc(s.title)}</h3><div class="v-body"><div class="v-left"><p class="v-cap"></p><ul class="v-bul">${s.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>
             ${s.code ? `<pre class="v-code"><span class="lang">${esc(s.lang)}</span><code></code></pre>` : ''}</div></div>`;
      }
      if (s.kind === 'scene') {
        const capT = Math.min(1, lt / 0.35);
        vs.querySelector('.v-cap').textContent = s.caption.slice(0, Math.round(s.caption.length * capT));
        vs.querySelectorAll('.v-bul li').forEach((li, k) => li.classList.toggle('on', lt > 0.2 + k * 0.12));
        if (s.code) {
          const ct = Math.max(0, Math.min(1, (lt - 0.15) / 0.75));
          vs.querySelector('.v-code code').textContent = s.code.slice(0, Math.round(s.code.length * ct));
        }
      }
      container.querySelector('#vt').textContent = fmt(cur) + ' / ' + fmt(total);
      container.querySelector('#vpo').style.width = (cur / total * 100) + '%';
      container.querySelector('#vw').style.width = (maxW / total * 100) + '%';
    }
    function tick() {
      if (!playing) return;
      const ts = Date.now();
      // бет жасырын болса (басқа қойынды) — уақыт есептелмейді
      const dt = last && !document.hidden ? Math.min(1, (ts - last) / 1000) : 0; last = ts;
      cur = Math.min(total, cur + dt * rate);
      if (cur > maxW) maxW = cur;
      draw();
      const pct = maxW / total * 100;
      if (pct - lastSent >= 5 || (cur >= total && lastSent < 100)) { lastSent = pct; onProgress(Math.min(100, pct)); }
      if (cur >= total) { playing = false; vp.textContent = '↻'; onProgress(100); return; }
      raf = setTimeout(tick, 100);
    }
    vp.onclick = () => {
      if (cur >= total) { cur = 0; shown = -1; }
      playing = !playing; vp.textContent = playing ? '❚❚' : '▶'; last = 0;
      if (playing) tick(); else clearTimeout(raf);
    };
    container.querySelector('#vtr').onclick = e => {
      const r = e.currentTarget.getBoundingClientRect();
      cur = Math.min(maxW, (e.clientX - r.left) / r.width * total); shown = -1; draw();
    };
    container.querySelector('#vr').onchange = e => rate = +e.target.value;
    container.querySelector('#vf').onclick = () => { const p = container.querySelector('.vplayer'); document.fullscreenElement ? document.exitFullscreen() : p.requestFullscreen(); };
    draw();
    return () => { playing = false; clearTimeout(raf); };
  }

  // Сыртқы бейне: YouTube немесе mp4
  function mountExternal(container, url, startPct, onProgress, onError) {
    const yt = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
    let maxPct = startPct || 0, timer = 0;
    const report = (cur, dur) => { if (!dur) return; const p = cur / dur * 100; if (p > maxPct + 2 || p >= 99) { maxPct = Math.max(maxPct, p); onProgress(Math.min(100, maxPct)); } };
    if (yt) {
      container.innerHTML = `<div class="vplayer"><div id="ytp" style="aspect-ratio:16/9;width:100%"></div></div>`;
      const make = () => {
        const pl = new YT.Player('ytp', { videoId: yt[1], width: '100%', height: '100%', playerVars: { rel: 0 },
          events: { onError: () => { if (onError) onError(); }, onReady: () => { timer = setInterval(() => { try { if (pl.getPlayerState() === 1) report(pl.getCurrentTime(), pl.getDuration()); } catch (e) { } }, 2000); } } });
      };
      if (window.YT && window.YT.Player) make();
      else { window.onYouTubeIframeAPIReady = make; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s); }
    } else {
      container.innerHTML = `<div class="vplayer"><video src="${esc(url)}" controls style="width:100%;display:block" controlslist="nodownload"></video></div>`;
      const v = container.querySelector('video');
      let seen = 0;
      v.addEventListener('timeupdate', () => { if (window.API && window.API.teacher) return; if (v.currentTime > seen + 2) v.currentTime = seen; else seen = Math.max(seen, v.currentTime); report(seen, v.duration); });
      v.addEventListener('ended', () => onProgress(100));
    }
    return () => clearInterval(timer);
  }

  window.Media = { showSlides, mountVideo, buildSlides };
})();
