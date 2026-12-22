/**
 * «Информатика» онлайн оқыту платформасы — Google Sheets серверлік бөлігі (Apps Script)
 * Әзірлеуші: Худабай Бейбітжан
 * Орнату нұсқаулығы: README.md → «1. Google Таблицаны қосу»
 *
 * Код жаңартылғанда: Deploy → Manage deployments → ✏️ → Version: New version → Deploy
 */

// !!! Оқытушы кілтін міндетті түрде өзгертіңіз !!!
const TEACHER_KEY = 'Informatika2026';

const SH_USERS = 'Студенттер';
const SH_RESULTS = 'Тест нәтижелері';
const LESSONS = Array.from({ length: 24 }, (_, i) => 'l' + (i + 1));
const CODES = ["6.1.1", "6.1.2", "6.2.1", "6.2.2", "6.2.3", "6.3.1", "6.3.2", "6.3.3", "6.3.4", "6.4.1", "6.4.2", "6.4.3", "6.5.1", "6.5.2", "6.5.3", "6.5.4", "6.5.5", "6.5.6", "6.5.7", "6.6.1", "6.6.2", "6.6.3", "6.7.1", "6.7.2"];
// Жаңа бағандар тек соңына қосылады (бұрынғы деректер ығыспауы үшін)
const U_HEAD = ['Логин', 'Тегі', 'Аты', 'Тобы', 'Тіркелген', 'Соңғы кіру', 'Аяқталған тақырып (0-24)']
  .concat(LESSONS.map((l, i) => CODES[i] + ' тест (%)'))
  .concat(['Қорытынды тест (%)', 'Оқылған теория', 'Презентация', 'Бейнесабақ', 'Тренажер', 'Практикум', 'Оқытушы ашқан', 'Хэш', 'Прогресс (JSON)', 'Бөлім бейнелері (0-7)']);
const R_HEAD = ['Уақыты', 'Логин', 'Аты-жөні', 'Тобы', 'Тақырып', 'Балл', 'Максимум', 'Пайыз', 'Нәтиже', 'Қате сұрақтар №'];
const COL = {}; U_HEAD.forEach((h, i) => COL[h] = i);

/** Бір рет қолмен іске қосыңыз: парақтарды жасайды / тақырып жолын жаңартады */
function setup() {
  const ss = SpreadsheetApp.getActive();
  [[SH_USERS, U_HEAD], [SH_RESULTS, R_HEAD]].forEach(([name, head]) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#e0e7ff');
    sh.setFrozenRows(1);
  });
  ss.getSheetByName(SH_USERS).hideColumns(COL['Хэш'] + 1, 2);
  ['Sheet1', 'Лист1', 'Парақ1'].forEach(n => { const d = ss.getSheetByName(n); if (d && ss.getSheets().length > 2) ss.deleteSheet(d); });
}

function doGet() {
  return json({ ok: true, service: 'Информатика платформасы API', version: 1 });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    const fn = { register, login, me, saveProgress, saveResult, stats, deleteUser, updateUser, renameGroup, setUnlock, unlockGroup }[d.action];
    if (!fn) return json({ error: 'Белгісіз әрекет' });
    return json(fn(d));
  } catch (err) {
    return json({ error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheet(name) {
  let sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) { setup(); sh = SpreadsheetApp.getActive().getSheetByName(name); }
  return sh;
}

function allUsers() {
  const sh = sheet(SH_USERS);
  const n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, U_HEAD.length).getValues();
}

function findUser(login) {
  const rows = allUsers();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase() === String(login).toLowerCase()) return { row: i + 2, values: rows[i] };
  }
  return null;
}

function emptyP() { return { read: {}, slides: {}, video: {}, trainers: {}, tasks: {}, tests: {}, unlocked: {} }; }
function parseProgress(v) {
  try { return Object.assign(emptyP(), JSON.parse(v || '{}')); } catch (e) { return emptyP(); }
}

function userObj(v) {
  return {
    login: v[COL['Логин']], surname: v[COL['Тегі']], name: v[COL['Аты']], group: v[COL['Тобы']],
    registered: v[COL['Тіркелген']], lastSeen: v[COL['Соңғы кіру']], progress: v[COL['Прогресс (JSON)']] || ''
  };
}

// Формула инъекциясынан қорғау
function clean(s, max) { return String(s || '').replace(/^[=+\-@]/, "'").trim().slice(0, max || 60); }

function checkKey(d) { if (d.key !== TEACHER_KEY) throw new Error('Оқытушы кілті қате.'); }

function register(d) {
  if (!d.login || !d.hash || !d.surname || !d.name || !d.group) throw new Error('Барлық өрістерді толтырыңыз');
  if (findUser(d.login)) throw new Error('Бұл логин бос емес. Басқа логин таңдаңыз.');
  const now = new Date();
  const row = new Array(U_HEAD.length).fill('');
  row[COL['Логин']] = clean(d.login, 30).toLowerCase();
  row[COL['Тегі']] = clean(d.surname, 40);
  row[COL['Аты']] = clean(d.name, 40);
  row[COL['Тобы']] = clean(d.group, 20).toUpperCase();
  row[COL['Тіркелген']] = now;
  row[COL['Соңғы кіру']] = now;
  row[COL['Аяқталған тақырып (0-24)']] = 0;
  row[COL['Хэш']] = d.hash;
  row[COL['Прогресс (JSON)']] = JSON.stringify(emptyP());
  sheet(SH_USERS).appendRow(row);
  return { user: userObj(row) };
}

function auth(d) {
  const u = findUser(d.login);
  if (!u || u.values[COL['Хэш']] !== d.hash) throw new Error('Логин немесе құпия сөз қате.');
  return u;
}

function login(d) {
  const u = auth(d);
  sheet(SH_USERS).getRange(u.row, COL['Соңғы кіру'] + 1).setValue(new Date());
  return { user: userObj(u.values) };
}

/** Студенттің серверде сақталған соңғы деректері (оқытушы өзгерткен аты, тобы, ашылған сабақтар) */
function me(d) {
  return { user: userObj(auth(d).values) };
}

function writeProgress(u, d) {
  const sh = sheet(SH_USERS);
  const s = d.summary || {};
  const vals = u.values.slice();
  // Оқытушы ашқан сабақтарды тек сервер басқарады
  const stored = parseProgress(vals[COL['Прогресс (JSON)']]);
  const p = Object.assign({}, d.progress || {}, { unlocked: stored.unlocked });
  vals[COL['Соңғы кіру']] = new Date();
  vals[COL['Аяқталған тақырып (0-24)']] = s.level || 0;
  LESSONS.forEach((l, i) => { vals[COL[CODES[i] + ' тест (%)']] = (s.tests && s.tests[l] !== undefined) ? s.tests[l] : ''; });
  vals[COL['Қорытынды тест (%)']] = s.tests && s.tests.final !== undefined ? s.tests.final : '';
  vals[COL['Оқылған теория']] = s.read || 0;
  vals[COL['Презентация']] = s.slides || 0;
  vals[COL['Бейнесабақ']] = s.videos || 0;
  vals[COL['Тренажер']] = s.trainers || 0;
  vals[COL['Практикум']] = s.tasks || 0;
  vals[COL['Бөлім бейнелері (0-7)']] = s.intros || 0;
  vals[COL['Оқытушы ашқан']] = Object.keys(stored.unlocked || {}).join(', ');
  vals[COL['Прогресс (JSON)']] = JSON.stringify(p).slice(0, 48000);
  sh.getRange(u.row, 1, 1, U_HEAD.length).setValues([vals]);
  return p;
}

function saveProgress(d) {
  const u = auth(d);
  const p = writeProgress(u, d);
  return { ok: true, unlocked: p.unlocked };
}

function saveResult(d) {
  const u = auth(d);
  const r = d.result || {};
  sheet(SH_RESULTS).appendRow([new Date(), u.values[COL['Логин']], clean(r.fullname, 90), clean(r.group, 20), clean(r.section, 20),
    Number(r.score) || 0, Number(r.max) || 0, Number(r.percent) || 0, r.passed ? 'өтті' : 'өтпеді', clean(r.wrong, 80)]);
  writeProgress(u, d);
  return { ok: true };
}

function stats(d) {
  checkKey(d);
  const rs = sheet(SH_RESULTS);
  const users = allUsers().map(userObj);
  const results = rs.getLastRow() > 1 ? rs.getRange(2, 1, rs.getLastRow() - 1, R_HEAD.length).getValues().map(v => ({
    time: v[0], login: v[1], fullname: v[2], group: v[3], section: v[4], score: v[5], max: v[6], percent: v[7], passed: v[8] === 'өтті', wrong: v[9]
  })) : [];
  return { users, results };
}

function deleteUser(d) {
  checkKey(d);
  const u = findUser(d.target);
  if (u) sheet(SH_USERS).deleteRow(u.row);
  return { ok: true };
}

/** Оқытушы: студенттің тегін, атын, тобын өзгерту */
function updateUser(d) {
  checkKey(d);
  const u = findUser(d.target);
  if (!u) throw new Error('Студент табылмады');
  const sh = sheet(SH_USERS);
  if (d.surname) sh.getRange(u.row, COL['Тегі'] + 1).setValue(clean(d.surname, 40));
  if (d.name) sh.getRange(u.row, COL['Аты'] + 1).setValue(clean(d.name, 40));
  if (d.group) sh.getRange(u.row, COL['Тобы'] + 1).setValue(clean(d.group, 20).toUpperCase());
  const v = sh.getRange(u.row, 1, 1, U_HEAD.length).getValues()[0];
  const rs = sheet(SH_RESULTS);
  if (rs.getLastRow() > 1) {
    const data = rs.getRange(2, 1, rs.getLastRow() - 1, 4).getValues();
    data.forEach((r, i) => {
      if (String(r[1]).toLowerCase() === String(d.target).toLowerCase()) {
        rs.getRange(i + 2, 3, 1, 2).setValues([[v[COL['Тегі']] + ' ' + v[COL['Аты']], v[COL['Тобы']]]]);
      }
    });
  }
  return { ok: true };
}

/** Оқытушы: бүкіл топтың атауын өзгерту */
function renameGroup(d) {
  checkKey(d);
  const from = String(d.from || ''), to = clean(d.to, 20).toUpperCase();
  if (!from || !to) throw new Error('Топ атауы бос');
  const sh = sheet(SH_USERS);
  let n = 0;
  allUsers().forEach((v, i) => { if (String(v[COL['Тобы']]) === from) { sh.getRange(i + 2, COL['Тобы'] + 1).setValue(to); n++; } });
  const rs = sheet(SH_RESULTS);
  if (rs.getLastRow() > 1) {
    const g = rs.getRange(2, 4, rs.getLastRow() - 1, 1).getValues();
    rs.getRange(2, 4, g.length, 1).setValues(g.map(r => [String(r[0]) === from ? to : r[0]]));
  }
  return { ok: true, changed: n };
}

/** Оқытушы: бүкіл топқа бөлімді (мысалы, ["v4","l10","l11","l12"]) бірден ашу немесе қайта жабу */
function unlockGroup(d) {
  checkKey(d);
  const group = String(d.group || ''), secs = d.sections || [];
  if (!group) throw new Error('Топ атауы бос');
  if (!secs.length || !secs.every(s => /^[lv]\d{1,2}$/.test(s))) throw new Error('Сабақ коды қате');
  const sh = sheet(SH_USERS), now = new Date().toISOString();
  let n = 0;
  allUsers().forEach((v, i) => {
    if (String(v[COL['Тобы']]) !== group) return;
    const p = parseProgress(v[COL['Прогресс (JSON)']]);
    secs.forEach(s => { if (!d.open) delete p.unlocked[s]; else if (!p.unlocked[s]) p.unlocked[s] = now; });
    sh.getRange(i + 2, COL['Прогресс (JSON)'] + 1).setValue(JSON.stringify(p));
    sh.getRange(i + 2, COL['Оқытушы ашқан'] + 1).setValue(Object.keys(p.unlocked).join(', '));
    n++;
  });
  SpreadsheetApp.flush();
  return { ok: true, changed: n };
}

/** Оқытушы: сабақты ("l5") немесе бөлім бейнесін ("v2") ашу, өткізіп жіберу ("l5:skip"), қорытынды тестті ашу ("final") немесе қайта жабу */
function setUnlock(d) {
  checkKey(d);
  const u = findUser(d.target);
  if (!u) throw new Error('Студент табылмады');
  const sec = String(d.section || '');
  if (!/^([lv]\d{1,2}(:skip)?|final)$/.test(sec)) throw new Error('Сабақ коды қате');
  const p = parseProgress(u.values[COL['Прогресс (JSON)']]);
  if (d.open) p.unlocked[sec] = new Date().toISOString(); else delete p.unlocked[sec];
  const sh = sheet(SH_USERS);
  sh.getRange(u.row, COL['Прогресс (JSON)'] + 1).setValue(JSON.stringify(p));
  sh.getRange(u.row, COL['Оқытушы ашқан'] + 1).setValue(Object.keys(p.unlocked).join(', '));
  return { ok: true, unlocked: p.unlocked };
}
