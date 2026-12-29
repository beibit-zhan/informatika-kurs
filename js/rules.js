// =====================================================================
//  Ашылу шарттары (студент беті мен оқытушы кабинеті ортақ)
//  Әр бөлім (ОН) басында — 🎬 кіріспе бейнесабақ (кемінде 90% көру)
//  Әр тақырып: 📖 Теория → 🖥️ Презентация → 🎬 Бейнесабақ → 🎮 Тренажер → ✅ Тест
//  Келесі тақырып алдыңғысы толық аяқталғанда ғана ашылады
// =====================================================================
(function () {
  const CFG = window.APP_CONFIG;
  const C = window.COURSE;
  // ITEMS — кезекпен өтілетін барлық элементтер (бөлім бейнесі + тақырыптар)
  const ITEMS = [];
  C.modules.forEach((m, mi) => {
    Object.assign(m.intro, { mi, moduleTitle: m.title, moduleCode: m.code });
    ITEMS.push(m.intro);
    m.lessons.forEach(l => { Object.assign(l, { mi, moduleTitle: m.title, moduleCode: m.code, hasTask: !!l.task }); ITEMS.push(l); });
  });
  const LESSONS = ITEMS.filter(x => !x.intro);
  const INTROS = ITEMS.filter(x => x.intro);
  const STEPS = [
    { k: 'theory', icon: '📖', name: 'Теория' },
    { k: 'slides', icon: '🖥️', name: 'Презентация' },
    { k: 'video', icon: '🎬', name: 'Бейнесабақ' },
    { k: 'trainer', icon: '🎮', name: 'Тренажер' },
    { k: 'test', icon: '✅', name: 'Тест' }
  ];
  const INTRO_STEPS = [{ k: 'video', icon: '🎬', name: 'Бөлім бейнесабағы' }];
  const stepsOf = l => l.intro ? INTRO_STEPS : STEPS;

  // Қай қадам орындалды
  function steps(l, p) {
    const vp = Math.round(p.video[l.id] || 0);
    if (l.intro) return { intro: true, video: vp >= CFG.VIDEO_DONE, videoPct: vp, theory: true, slides: true, trainer: true, test: true, testBest: null, trainerPct: 0, task: false };
    const t = p.tests[l.id];
    return {
      theory: !!p.read[l.id],
      slides: !!p.slides[l.id],
      video: vp >= CFG.VIDEO_DONE,
      trainer: (p.trainers[l.id] || 0) >= 100,
      test: !!(t && t.passed),
      videoPct: vp,
      trainerPct: Math.round(p.trainers[l.id] || 0),
      testBest: t ? t.best : null,
      task: !!(p.tasks && p.tasks[l.id])
    };
  }

  const skipped = (l, p) => !!(p.unlocked && p.unlocked[l.id + ':skip']);
  const openedByTeacher = (l, p) => !!(p.unlocked && p.unlocked[l.id]);
  // Элемент аяқталды: барлық қадам орындалды немесе оқытушы өткізіп жіберді
  const passed = (l, p) => { const s = steps(l, p); return (l.intro ? s.video : s.test) || skipped(l, p); };

  const teacher = () => !!(window.API && window.API.teacher); // оқытушы көрінісінде бәрі ашық
  function isUnlocked(l, p) {
    if (teacher()) return true;
    const i = ITEMS.indexOf(l);
    if (i <= 0 || openedByTeacher(l, p) || skipped(l, p)) return true;
    return passed(ITEMS[i - 1], p);
  }

  // Тақырып ішіндегі қадам ашық па: алдыңғы қадамдардың бәрі орындалуы керек
  function stepOpen(l, p, k) {
    if (teacher()) return true;
    if (!isUnlocked(l, p)) return false;
    const s = steps(l, p);
    for (const st of stepsOf(l)) {
      if (st.k === k) return true;
      if (!s[st.k]) return false;
    }
    return true;
  }

  function lessonStatus(l, p) {
    const s = steps(l, p), list = stepsOf(l);
    const done = list.filter(x => s[x.k]).length;
    return { s, done, total: list.length, missing: list.filter(x => !s[x.k]).map(x => x.k), passed: passed(l, p), skipped: skipped(l, p),
      unlocked: isUnlocked(l, p), opened: openedByTeacher(l, p) };
  }

  const allPassed = p => ITEMS.every(l => passed(l, p));
  const finalOpen = p => teacher() || allPassed(p) || !!(p.unlocked && p.unlocked.final);

  // Google Таблицаға жіберілетін қысқаша мәлімет
  function summary(p) {
    const s = { level: 0, read: 0, slides: 0, videos: 0, intros: 0, trainers: 0, tasks: 0, tests: {} };
    LESSONS.forEach(l => {
      const x = steps(l, p);
      if (x.theory) s.read++; if (x.slides) s.slides++; if (x.video) s.videos++; if (x.trainer) s.trainers++; if (x.task) s.tasks++;
      if (passed(l, p)) s.level++;
      s.tests[l.id] = x.testBest == null ? '' : x.testBest;
    });
    INTROS.forEach(l => { if (steps(l, p).video) s.intros++; });
    s.tests.final = p.tests.final ? p.tests.final.best : '';
    return s;
  }

  window.Rules = { ITEMS, LESSONS, INTROS, STEPS, stepsOf, steps, isUnlocked, stepOpen, lessonStatus, passed, skipped, allPassed, finalOpen, summary };
})();
