// =====================================================================
//  Интерактивті тренажерлар (әр тақырыпқа бір тренажер)
//  Түрлері: match (сәйкестендіру), classify (топтау), order (ретін құру), fill (бос орын),
//  input (есеп/код нәтижесі), numconv (санау жүйелері генераторы), truth (ақиқат кестесі),
//  html (HTML/CSS тірі редакторы), password (құпиясөз зертханасы)
//  Тренажер 100% дұрыс орындалғанда ғана есептеледі. Әзірлеуші: Худабай Бейбітжан
// =====================================================================
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const norm = s => String(s).trim().toLowerCase().replace(/\s+/g, '').replace(',', '.').replace(/[₀-₉]/g, '');
  const SUB = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);

  const T = {
    '6.1.1': { type: 'classify', title: 'Компьютер сыныбындағы қауіпсіздік ережелері', text: 'Әр әрекетті қай кезеңге жататынымен топтаңыз.',
      cats: ['Жұмыс алдында', 'Жұмыс кезінде', 'Апаттық жағдайда', 'Жұмыс аяқталғанда'], items: [
        ['Сымдар мен ашалардың бүтіндігін тексеру', 0], ['Мониторды көзден 50–70 см қашықтыққа қою', 0],
        ['Әр 45–60 минут сайын 5–10 минут үзіліс жасау', 1], ['Тамақ пен сусынды пернетақтаның қасына қоймау', 1], ['Ылғал қолмен құрылғыны ұстамау', 1],
        ['Токты өшіріп, оқытушыға хабарлау', 2], ['Көмірқышқыл немесе ұнтақты өрт сөндіргіш қолдану', 2],
        ['ОЖ-ны «Завершение работы» арқылы өшіру', 3], ['Жұмыс орнын ретке келтіру', 3]] },
    '6.1.2': { type: 'classify', title: 'Микроклимат: норма ма?', text: 'Компьютер сыныбындағы көрсеткіштерді «Норма» немесе «Нормадан тыс» деп белгілеңіз (суық кезең).',
      cats: ['✅ Норма', '⚠️ Нормадан тыс'], items: [
        ['Ауа температурасы 23 °C', 0], ['Ауа температурасы 29 °C', 1], ['Салыстырмалы ылғалдылық 50 %', 0], ['Салыстырмалы ылғалдылық 85 %', 1],
        ['Жұмыс бетінің жарықтануы 400 люкс', 0], ['Жұмыс бетінің жарықтануы 120 люкс', 1], ['Ауа қозғалысы 0,1 м/с', 0], ['Принтер шуы 70 дБ', 1], ['Жүйелік блок шуы 45 дБ', 0]] },
    '6.2.1': { type: 'match', title: 'Компьютердің негізгі компоненттері', text: 'Әр компонентті оның қызметімен сәйкестендіріңіз.', pairs: [
      ['Процессор (CPU)', 'Командаларды орындау, есептеу'], ['Жедел жад (RAM)', 'Уақытша деректер'], ['NVMe SSD', 'Ұзақ сақтау'],
      ['Аналық плата', 'Барлық құрылғыларды байланыстыру'], ['Бейнекарта (GPU)', 'Графика және ЖИ есептеулері'], ['NPU', 'Нейрондық желі есептерін жеделдету'], ['Қоректендіру блогы', 'Ток беру']] },
    '6.2.2': { type: 'input', title: 'Процессор есептері', text: 'Есептерді шығарып, жауапты сан түрінде жазыңыз.', qs: [
      ['Команданы орындау циклының 3-кезеңі (ағылшынша атауы)', ['execute']],
      ['5 ГГц жиілік секундына неше млрд такт? (сан)', ['5']],
      ['Жиілігі 3 ГГц, IPC = 4. Бір ядро секундына неше млрд команда орындайды?', ['12']],
      ['Сол процессорда 8 ядро болса, идеал жағдайда секундына неше млрд команда?', ['96']],
      ['Барлық ядроларға ортақ кэш деңгейі (мысалы: L1)', ['l3']]] },
    '6.2.3': { type: 'classify', title: 'ARM немесе x86?', text: 'Әр сипаттаманы сәйкес архитектураға жатқызыңыз.', cats: ['ARM (RISC)', 'x86 (CISC)'], items: [
      ['Қарапайым, тұрақты ұзындықты командалар', 0], ['Күрделі, әр түрлі ұзындықты командалар', 1], ['Энергия тұтыну 1–10 Вт', 0], ['Энергия тұтыну 15–250 Вт', 1],
      ['Apple, Qualcomm, MediaTek', 0], ['Intel, AMD', 1], ['Смартфон, планшет', 0], ['Үстел ДК, сервер', 1], ['big.LITTLE технологиясы', 0]] },
    '6.3.1': { type: 'numconv', title: 'Санау жүйелері: аудару генераторы', text: 'Сандарды көрсетілген жүйеге аударыңыз. «Қайта бастау» жаңа есептер береді.',
      tasks: [[2, 10, 5, 60], [8, 10, 20, 400], [16, 10, 20, 255], [10, 2, 9, 120], [10, 16, 30, 255], [10, 8, 20, 300]] },
    '6.3.2': { type: 'numconv', title: 'Тікелей әдіс: 2 ↔ 8 ↔ 16', text: 'Триада (3 бит) және тетрада (4 бит) әдісімен аударыңыз.',
      tasks: [[2, 8, 40, 500], [2, 16, 40, 1000], [16, 2, 20, 255], [8, 2, 10, 300], [8, 16, 20, 500], [16, 8, 20, 400]] },
    '6.3.3': { type: 'truth', title: 'Негізгі логикалық операциялар', text: 'Ұяшықтарды басып, 0 немесе 1 мәнін қойыңыз.', vars: ['A', 'B'], cols: [
      ['¬A', (A) => !A], ['A ∧ B', (A, B) => A && B], ['A ∨ B', (A, B) => A || B], ['A ⊕ B', (A, B) => A !== B], ['A → B', (A, B) => !A || B]] },
    '6.3.4': { type: 'truth', title: 'Ақиқат кестесін құру: F = A ∧ ¬B ∨ C', text: 'Аралық бағандарды және нәтижені толтырыңыз (орындалу реті: ¬ → ∧ → ∨).', vars: ['A', 'B', 'C'], cols: [
      ['¬B', (A, B) => !B], ['A ∧ ¬B', (A, B) => A && !B], ['F = A ∧ ¬B ∨ C', (A, B, C) => (A && !B) || C]] },
    '6.4.1': { type: 'classify', title: 'Кестелер арасындағы байланыс түрлері', text: 'Әр жұпқа байланыс түрін таңдаңыз.', cats: ['1:1 (бірге-бір)', '1:N (бірге-көп)', 'M:N (көпке-көп)'], items: [
      ['Студент – студенттік билет', 0], ['Азамат – жеке куәлік', 0], ['Топ – студенттер', 1], ['Клиент – тапсырыстар', 1], ['Кафедра – оқытушылар', 1],
      ['Студенттер – пәндер', 2], ['Тауарлар – тапсырыстар', 2], ['Кітаптар – авторлар', 2]] },
    '6.4.2': { type: 'classify', title: 'Блокчейн, ЖИ және машиналық оқыту', text: 'Ұғымдарды тиесілі саласына жатқызыңыз.', cats: ['Блокчейн', 'Генеративті ЖИ', 'Машиналық оқыту'], items: [
      ['Proof of Stake', 0], ['Алдыңғы блоктың хэші', 0], ['Hyperledger Fabric', 0], ['ChatGPT, Gemini, Claude', 1], ['Google Veo, Kling, Runway', 1], ['Промпт: рөл + тапсырма + формат', 1],
      ['Спам-сүзгі (мұғаліммен оқыту)', 2], ['Клиенттерді топтау (мұғалімсіз оқыту)', 2], ['Нейрондық желі қабаттары', 2]] },
    '6.4.3': { type: 'fill', title: 'Solidity: алғашқы ақылды келісімшарт', text: 'Бос орындарды толтырыңыз (кіші әріппен).',
      code: `// SPDX-License-Identifier: MIT
[[pragma]] solidity ^0.8.20;

[[contract]] Counter {
    uint public count = 0;
    [[function]] increment() public {
        count [[+=]] 1;
    }
}
// Шарт: ЕГЕР increment() шақырылса, ОНДА count 1-ге артады
// Ортасы: [[remix]].ethereum.org` },
    '6.5.1': { type: 'match', title: '3D модельдеу: операциялар мен форматтар', text: 'Сәйкестендіріңіз.', pairs: [
      ['G', 'Жылжыту (Move)'], ['R', 'Бұру (Rotate)'], ['S', 'Масштабтау (Scale)'], ['E', 'Экструзия'], ['STL', '3D басып шығару'], ['glTF/GLB', 'Веб және AR'],
      ['UV-жазба', '3D бетті 2D жазықтыққа жазу'], ['Рендеринг', 'Сахнадан соңғы суретті есептеу']] },
    '6.5.2': { type: 'order', title: 'Веб-бет қалай ашылады?', text: 'Қадамдарды дұрыс ретпен басыңыз.', lines: [
      'Пайдаланушы браузерге URL енгізеді', 'DNS домен атын IP-адреске айналдырады', 'Браузер серверге HTTP(S) сұраныс жібереді',
      'Сервер HTML, CSS, JS файлдарын қайтарады', 'Браузер бетті бейнелейді'] },
    '6.5.3': { type: 'html', title: 'HTML: «Менің мамандығым» беті', text: 'Кодты өңдеңіз — оң жақта нәтиже бірден көрінеді. Барлық талап жасыл болғанда «Тексеру» басыңыз.',
      start: `<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="UTF-8">
  <title>Менің сайтым</title>
</head>
<body>
  <h1>Сәлеметсіз бе!</h1>

  <!-- Осы жерге абзац, тізім, сілтеме және сурет қосыңыз -->

</body>
</html>`,
      checks: [
        ['Кемінде 2 абзац <p>', d => d.querySelectorAll('p').length >= 2],
        ['Кемінде 3 элементі бар тізім <ul>/<ol>', d => [...d.querySelectorAll('ul,ol')].some(x => x.querySelectorAll('li').length >= 3)],
        ['Сыртқы сайтқа сілтеме <a href="https://…">', d => [...d.querySelectorAll('a[href]')].some(a => /^https?:\/\//.test(a.getAttribute('href')))],
        ['Сілтеме жаңа терезеде: target="_blank"', d => !!d.querySelector('a[target="_blank"]')],
        ['Суретте alt атрибуты бар <img src alt>', d => [...d.querySelectorAll('img')].some(i => i.getAttribute('src') && (i.getAttribute('alt') || '').trim())],
        ['Семантикалық тег: <header>, <main> немесе <footer>', d => !!d.querySelector('header,main,footer')]] },
    '6.5.4': { type: 'html', title: 'CSS: навигация және батырма', text: '<style> ішінде стильдер жазыңыз. Талаптарды орындаңыз.',
      start: `<style>
  nav { background: #1e293b; padding: 12px; }
  nav a { color: white; }
  /* .btn класын және nav үшін flex жазыңыз */

</style>
<nav>
  <a href="#">Басты бет</a>
  <a href="#">Қызметтер</a>
  <a href="#">Байланыс</a>
</nav>
<p>CSS үйреніп жатырмын.</p>
<a href="#" class="btn">Тіркелу</a>`,
      checks: [
        ['nav үшін display: flex', (d, css) => /nav\s*\{[^}]*display\s*:\s*flex/.test(css)],
        ['nav ішінде gap немесе justify-content', (d, css) => /nav\s*\{[^}]*(gap|justify-content)\s*:/.test(css)],
        ['.btn класында background', (d, css) => /\.btn\s*\{[^}]*background/.test(css)],
        ['.btn класында padding', (d, css) => /\.btn\s*\{[^}]*padding\s*:/.test(css)],
        ['.btn класында border-radius', (d, css) => /\.btn\s*\{[^}]*border-radius\s*:/.test(css)],
        ['Күй селекторы .btn:hover', (d, css) => /\.btn:hover\s*\{/.test(css)]] },
    '6.5.5': { type: 'html', title: 'HTML/CSS кесте: сабақ кестесі', text: 'Сабақ кестесін құрып, оны CSS-пен безендіріңіз.',
      start: `<style>
  /* кестені безендіріңіз */

</style>
<table>
  <tr><th>Күн</th><th>Пән</th><th>Кабинет</th></tr>
  <tr><td>Дүйсенбі</td><td>Информатика</td><td>305</td></tr>
</table>`,
      checks: [
        ['Кестенің атауы <caption>', d => !!d.querySelector('table caption')],
        ['Кемінде 4 жол <tr>', d => d.querySelectorAll('tr').length >= 4],
        ['Біріктірілген ұяшық: colspan немесе rowspan', d => !!d.querySelector('[colspan],[rowspan]')],
        ['CSS: border-collapse: collapse', (d, css) => /border-collapse\s*:\s*collapse/.test(css)],
        ['CSS: th, td үшін border және padding', (d, css) => /(th|td)[^{]*\{[^}]*border[^}]*\}/.test(css) && /(th|td)[^{]*\{[^}]*padding/.test(css)],
        ['CSS: тақырып ұяшығының (th) фоны', (d, css) => /th\s*\{[^}]*background/.test(css)]] },
    '6.5.6': { type: 'html', title: 'Мультимедиа және сценарий', text: 'Бетке бейне, аудио және батырма сценарийін қосыңыз.',
      start: `<h2>Промо бет</h2>
<!-- 1) <video> 2) <audio> 3) <button> және <script> -->

<p id="msg"></p>`,
      checks: [
        ['<video> тегі controls атрибутымен', d => !!d.querySelector('video[controls]')],
        ['<audio> тегі controls атрибутымен', d => !!d.querySelector('audio[controls]')],
        ['id атрибуты бар батырма <button id="…">', d => !!d.querySelector('button[id]')],
        ['<script> ішінде addEventListener', (d, css, src) => /<script[\s\S]*addEventListener\s*\(\s*['"]click['"]/.test(src)],
        ['Сценарий #msg мәтінін өзгертеді (textContent)', (d, css, src) => /textContent\s*=/.test(src)],
        ['«ЖИ көмегімен жасалған» белгісі', d => /ЖИ көмегімен жасалған/i.test(d.body.textContent)]] },
    '6.5.7': { type: 'match', title: 'UX принциптері және сайтты жылжыту', text: 'Ұғымды сипаттамасымен сәйкестендіріңіз.', pairs: [
      ['Фиттс заңы', 'Маңызды батырма үлкен әрі оңай қолжетімді'], ['Якоб заңы', 'Пайдаланушы үйренген стандарттарды бұзбау'], ['Кері байланыс', 'Батырма басылғанда реакция болуы'],
      ['«3 басу» ережесі', 'Керек ақпаратқа тез жету'], ['Персона', 'Типтік пайдаланушының сипаттамасы'], ['SEO', '<title>, meta description, жылдам жүктелу'], ['SMM', 'Instagram, TikTok, Telegram-да жарнамалау']] },
    '6.6.1': { type: 'order', title: 'Python: орташа бағаны есептейтін функция', text: 'Код жолдарын дұрыс ретпен құрастырыңыз.', lines: [
      'def average(scores):', '    total = 0', '    for s in scores:', '        total += s', '    return total / len(scores)', "print(average([78, 92, 65, 88]))"] },
    '6.6.2': { type: 'input', title: 'Бағдарлама не шығарады?', text: 'Кодты ойша орындап, экранға шығатын нәтижені жазыңыз.', qs: [
      ['score = 80\nif score >= 90:\n    print("A")\nelif score >= 75:\n    print("B")\nelse:\n    print("C")', ['b']],
      ['total = 0\nfor n in [12, 7, 30]:\n    total += n\nprint(total)', ['49']],
      ['for i in range(1, 4):\n    print(i * 7, end=" ")', ['7 14 21', '71421']],
      ['n = 0\nwhile n < 10:\n    n += 3\nprint(n)', ['12']],
      ['D = 5**2 - 4*1*6\nprint(D >= 0)', ['true']]] },
    '6.6.3': { type: 'html', title: 'Адаптивті карточкалар (Mobile First)', text: 'Карточкалар телефонда 1 бағанда, кең экранда 2+ бағанда тұрсын. Алдын ала қарау енін ауыстырып көріңіз.', widths: true,
      start: `<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  .cards { display: grid; gap: 16px; }
  .card { background: #e0f2fe; padding: 16px; border-radius: 10px; }
  /* медиа-сұраныс және суретке ереже жазыңыз */

</style>
<div class="cards">
  <div class="card">Карточка 1</div>
  <div class="card">Карточка 2</div>
  <div class="card">Карточка 3</div>
  <div class="card">Карточка 4</div>
</div>`,
      checks: [
        ['viewport мета-тегі бар', d => !!d.querySelector('meta[name="viewport"]')],
        ['.cards үшін grid-template-columns: 1fr (мобильді)', (d, css) => /\.cards\s*\{[^}]*grid-template-columns\s*:\s*1fr/.test(css)],
        ['@media (min-width: …) медиа-сұранысы', (d, css) => /@media\s*\(\s*min-width\s*:\s*\d+px\s*\)/.test(css)],
        ['Медиа-сұраныс ішінде repeat(…, 1fr)', (d, css) => /@media[^{]*\{[\s\S]*repeat\(\s*\d+\s*,\s*1fr\s*\)/.test(css)],
        ['img { max-width: 100% }', (d, css) => /img\s*\{[^}]*max-width\s*:\s*100%/.test(css)]] },
    '6.7.1': { type: 'classify', title: 'CIA үштігі: қай қасиет бұзылды?', text: 'Әр жағдайда ақпараттың қай қасиеті бұзылғанын анықтаңыз.', cats: ['Құпиялылық', 'Тұтастық', 'Қолжетімділік'], items: [
      ['Студенттің құпиясөзі ұрланып, жеке кабинеті оқылды', 0], ['Клиенттер базасы интернетке ағып кетті', 0], ['Журналдағы баға заңсыз өзгертілді', 1],
      ['Келісімшарт мәтіні рұқсатсыз түзетілді', 1], ['DDoS шабуылынан сайт ашылмай қалды', 2], ['Ransomware файлдарды шифрлап, қолжетімсіз етті', 2], ['Сервер өртеніп, сақтық көшірме жоқ болды', 2]] },
    '6.7.2': { type: 'password', title: 'Құпиясөз зертханасы', text: 'Барлық талапқа сай күшті құпиясөз (немесе парольдік фраза) ойлап табыңыз. Ол ешқайда жіберілмейді және сақталмайды.' }
  };

  // ---------- ақиқат кестесі ----------
  const combos = n => Array.from({ length: 1 << n }, (_, i) => Array.from({ length: n }, (_, j) => !!(i >> (n - 1 - j) & 1)));

  function mount(box, lesson, prev, onScore) {
    const t = T[lesson.code];
    if (!t) { box.innerHTML = '<p>Бұл тақырыпқа тренажер жоқ.</p>'; onScore(100); return; }
    box.innerHTML = `<div class="trainer"><h3>🎮 ${esc(t.title)}</h3><p>${esc(t.text)}</p><div id="trBody"></div>
      <div class="row"><button class="btn" id="trCheck">Тексеру</button><button class="btn o" id="trReset">Қайта бастау</button></div><div id="trRes"></div></div>`;
    const body = box.querySelector('#trBody'), res = box.querySelector('#trRes');
    const report = (ok, total, extra) => {
      const pct = Math.round(ok / total * 100);
      onScore(pct);
      res.innerHTML = pct === 100 ? `<div class="result ok">🎉 Тамаша! Тренажер толық орындалды (${ok}/${total}). Енді тестке өтуге болады.</div>`
        : `<div class="result bad">${ok}/${total} дұрыс (${pct}%). Тренажер 100% орындалғанда ғана есептеледі. ${extra || ''}</div>`;
    };
    const mark = (el, g) => { el.classList.toggle('good', g); el.classList.toggle('bad', !g); };
    let check;

    if (t.type === 'match') {
      const defs = shuffle(t.pairs.map(p => p[1]));
      body.innerHTML = `<div class="tr-match">${shuffle(t.pairs.map((p, i) => i)).map(i => `<div class="tr-mrow" data-i="${i}"><b>${esc(t.pairs[i][0])}</b><select><option value="">— таңдаңыз —</option>${defs.map(d => `<option>${esc(d)}</option>`).join('')}</select></div>`).join('')}</div>`;
      check = () => { let ok = 0; body.querySelectorAll('.tr-mrow').forEach(r => { const g = r.querySelector('select').value === t.pairs[+r.dataset.i][1]; mark(r, g); if (g) ok++; }); report(ok, t.pairs.length); };

    } else if (t.type === 'classify') {
      const order = shuffle(t.items.map((x, i) => i));
      body.innerHTML = `<div class="tr-cls">${order.map(i => `<div class="tr-crow" data-i="${i}"><span>${esc(t.items[i][0])}</span><div class="tr-cats">${t.cats.map((c, j) => `<button type="button" data-c="${j}">${esc(c)}</button>`).join('')}</div></div>`).join('')}</div>`;
      body.querySelectorAll('.tr-crow').forEach(r => r.querySelectorAll('button').forEach(b => b.onclick = () => { r.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); r.dataset.v = b.dataset.c; r.classList.remove('good', 'bad'); }));
      check = () => {
        const rows = [...body.querySelectorAll('.tr-crow')];
        if (rows.some(r => r.dataset.v === undefined)) { res.innerHTML = '<div class="result bad">Барлық жолға топ таңдаңыз.</div>'; return; }
        let ok = 0; rows.forEach(r => { const g = +r.dataset.v === t.items[+r.dataset.i][1]; mark(r, g); if (g) ok++; }); report(ok, rows.length);
      };

    } else if (t.type === 'order') {
      let picked = [];
      const pool = shuffle(t.lines.map((l, i) => i));
      const draw = () => {
        body.innerHTML = `<div class="tr-order"><div><b>Жолдар:</b>${pool.filter(i => !picked.includes(i)).map(i => `<button class="tr-chip" data-i="${i}">${esc(t.lines[i])}</button>`).join('') || '<p class="muted">Барлығы таңдалды</p>'}</div>
          <div><b>Сіздің ретіңіз:</b><ol class="tr-seq">${picked.map((i, k) => `<li data-k="${k}"><code>${esc(t.lines[i])}</code> <span class="tr-x" title="Алып тастау">✕</span></li>`).join('')}</ol></div></div>`;
        body.querySelectorAll('.tr-chip').forEach(b => b.onclick = () => { picked.push(+b.dataset.i); draw(); });
        body.querySelectorAll('.tr-x').forEach(x => x.onclick = () => { picked.splice(+x.parentNode.dataset.k, 1); draw(); });
      };
      draw();
      check = () => {
        if (picked.length < t.lines.length) { res.innerHTML = '<div class="result bad">Барлық жолды таңдаңыз.</div>'; return; }
        let ok = 0; body.querySelectorAll('.tr-seq li').forEach((li, k) => { const g = picked[k] === k; mark(li, g); if (g) ok++; }); report(ok, t.lines.length);
      };

    } else if (t.type === 'fill') {
      const answers = [];
      const html = esc(t.code).replace(/\[\[(.+?)\]\]/g, (_, a) => { answers.push(a); return `<input class="tr-in" data-i="${answers.length - 1}" size="${Math.max(4, a.length + 1)}" autocomplete="off" spellcheck="false">`; });
      body.innerHTML = `<pre class="tr-code">${html}</pre><p class="muted" style="font-size:13px">Бос орындар саны — ${answers.length}.</p>`;
      check = () => { let ok = 0; body.querySelectorAll('.tr-in').forEach(inp => { const g = inp.value.trim().toLowerCase() === answers[+inp.dataset.i].toLowerCase(); mark(inp, g); if (g) ok++; }); report(ok, answers.length); };

    } else if (t.type === 'input') {
      body.innerHTML = `<div class="tr-input">${t.qs.map((q, i) => `<div class="tr-irow" data-i="${i}">${q[0].includes('\n') ? `<pre class="tr-code">${esc(q[0])}</pre>` : `<p>${i + 1}. ${esc(q[0])}</p>`}<input class="tr-in" placeholder="Жауабыңыз" autocomplete="off" spellcheck="false"></div>`).join('')}</div>`;
      check = () => { let ok = 0; body.querySelectorAll('.tr-irow').forEach(r => { const v = norm(r.querySelector('input').value); const g = t.qs[+r.dataset.i][1].some(a => norm(a) === v); mark(r.querySelector('input'), g); if (g) ok++; }); report(ok, t.qs.length); };

    } else if (t.type === 'numconv') {
      const NAMES = { 2: 'екілік', 8: 'сегіздік', 10: 'ондық', 16: 'он алтылық' };
      const tasks = t.tasks.map(([from, to, a, b]) => ({ from, to, n: rnd(a, b) }));
      body.innerHTML = `<div class="tr-input">${tasks.map((x, i) => `<div class="tr-irow nc" data-i="${i}"><span class="nc-q"><b>${x.n.toString(x.from).toUpperCase()}</b><sub>${x.from}</sub> → ${NAMES[x.to]} (${x.to})</span>
        <input class="tr-in" placeholder="?" autocomplete="off" spellcheck="false"><sub>${x.to}</sub></div>`).join('')}</div>
        <p class="muted" style="font-size:13px">Он алтылық цифрлар: A=10, B=11, C=12, D=13, E=14, F=15. Жауапқа жүйе индексін жазбаңыз.</p>`;
      check = () => { let ok = 0; body.querySelectorAll('.tr-irow').forEach(r => { const x = tasks[+r.dataset.i], v = r.querySelector('input').value.trim().toUpperCase().replace(/^0+(?=.)/, ''); const g = v === x.n.toString(x.to).toUpperCase(); mark(r.querySelector('input'), g); if (g) ok++; }); report(ok, tasks.length); };

    } else if (t.type === 'truth') {
      const rows = combos(t.vars.length);
      body.innerHTML = `<div class="tbl-wrap"><table class="tr-truth"><tr>${t.vars.map(v => `<th>${v}</th>`).join('')}${t.cols.map(c => `<th>${esc(c[0])}</th>`).join('')}</tr>
        ${rows.map((r, i) => `<tr>${r.map(v => `<td class="fix">${+v}</td>`).join('')}${t.cols.map((c, j) => `<td><button class="tt" data-r="${i}" data-c="${j}">?</button></td>`).join('')}</tr>`).join('')}</table></div>`;
      body.querySelectorAll('.tt').forEach(b => b.onclick = () => { b.textContent = b.textContent === '1' ? '0' : '1'; b.classList.remove('good', 'bad'); });
      check = () => {
        const bs = [...body.querySelectorAll('.tt')];
        if (bs.some(b => b.textContent === '?')) { res.innerHTML = '<div class="result bad">Барлық ұяшықты толтырыңыз (басқан сайын 1 ↔ 0 ауысады).</div>'; return; }
        let ok = 0; bs.forEach(b => { const g = +b.textContent === +!!t.cols[+b.dataset.c][1](...rows[+b.dataset.r]); mark(b, g); if (g) ok++; }); report(ok, bs.length);
      };

    } else if (t.type === 'html') {
      body.innerHTML = `<div class="tr-layout"><div><textarea id="htIn" spellcheck="false">${esc(t.start)}</textarea>
        <ul class="tr-checks">${t.checks.map((c, i) => `<li data-i="${i}">${esc(c[0])}</li>`).join('')}</ul></div>
        <div class="browser">${t.widths ? `<div class="bw-sw"><button data-w="360">📱 360px</button><button data-w="800">💻 800px</button><button data-w="">↔ Толық</button></div>` : ''}
        <div class="browser-bar"><i></i><i></i><i></i><span>index.html</span></div><div class="bw-wrap"><iframe id="pv" sandbox="allow-scripts" title="Алдын ала қарау"></iframe></div></div></div>`;
      const ta = body.querySelector('#htIn'), pv = body.querySelector('#pv');
      const evalChecks = () => {
        const src = ta.value, d = new DOMParser().parseFromString(src, 'text/html');
        const css = [...d.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
        return t.checks.map(c => { try { return !!c[1](d, css, src); } catch (e) { return false; } });
      };
      let tm = 0;
      const upd = () => {
        clearTimeout(tm); tm = setTimeout(() => { pv.srcdoc = ta.value; }, 250);
        const r = evalChecks(); body.querySelectorAll('.tr-checks li').forEach((li, i) => li.classList.toggle('good', r[i]));
        return r;
      };
      ta.oninput = upd;
      ta.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2; upd(); } };
      body.querySelectorAll('.bw-sw button').forEach(b => b.onclick = () => { pv.style.width = b.dataset.w ? b.dataset.w + 'px' : '100%'; });
      upd();
      check = () => { const r = upd(); report(r.filter(Boolean).length, r.length, 'Жасыл белгіленбеген талаптарды орындаңыз.'); };

    } else if (t.type === 'password') {
      const WEAK = ['123456', 'qwerty', 'password', 'admin', '111111', 'iloveyou', 'astana', 'qazaq', 'парол', 'пароль'];
      const rules = [
        ['Кемінде 12 таңба', p => p.length >= 12],
        ['Бас әріп бар', p => /[A-ZА-ЯӘҒҚҢӨҰҮҺІЁ]/.test(p)],
        ['Кіші әріп бар', p => /[a-zа-яәғқңөұүһіё]/.test(p)],
        ['Цифр бар', p => /\d/.test(p)],
        ['Арнайы таңба бар (!@#$% т.б.)', p => /[^\wА-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё]/.test(p)],
        ['Танымал әлсіз сөздер жоқ (123456, qwerty, password…)', p => p && !WEAK.some(w => p.toLowerCase().includes(w))],
        ['Бір таңба 3 рет қатар қайталанбайды (ааа, 111)', p => p && !/(.)\1\1/.test(p)]
      ];
      body.innerHTML = `<div class="pw"><label>Құпиясөз<div class="pw-in"><input id="pwIn" type="password" autocomplete="off" spellcheck="false" placeholder="мысалы: Мен3ТілдіБілемін!..."><button class="btn o sm" id="pwEye" type="button">👁</button></div></label>
        <div class="pw-meter"><i id="pwBar"></i></div><p id="pwInfo" class="muted"></p><ul class="tr-checks">${rules.map((r, i) => `<li data-i="${i}">${esc(r[0])}</li>`).join('')}</ul>
        <div class="tip">💡 Парольдік фраза — бірнеше сөз + цифр + таңба: ұзын әрі есте сақтауға оңай. Әр сайтқа бөлек құпиясөз және 2FA/passkey қолданыңыз.</div></div>`;
      const inp = body.querySelector('#pwIn');
      const upd = () => {
        const p = inp.value, r = rules.map(x => x[1](p));
        body.querySelectorAll('.tr-checks li').forEach((li, i) => li.classList.toggle('good', r[i]));
        let pool = 0; if (/[a-z]/.test(p)) pool += 26; if (/[A-Z]/.test(p)) pool += 26; if (/[а-яәғқңөұүһіё]/.test(p)) pool += 42; if (/[А-ЯӘҒҚҢӨҰҮҺІЁ]/.test(p)) pool += 42; if (/\d/.test(p)) pool += 10; if (/[^\wА-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё]/.test(p)) pool += 32;
        const bits = Math.round(p.length * Math.log2(pool || 1));
        const years = Math.pow(2, bits) / 1e10 / 3.15e7; // секундына 10 млрд болжам
        body.querySelector('#pwBar').style.width = Math.min(100, bits / 1.2) + '%';
        body.querySelector('#pwBar').className = bits < 50 ? 'lo' : bits < 80 ? 'mid' : 'hi';
        body.querySelector('#pwInfo').textContent = p ? `Энтропия ≈ ${bits} бит · бұзу уақыты (секундына 10 млрд болжам): ${years < 1 / 365 ? 'бір күннен аз' : years < 1 ? Math.round(years * 365) + ' күн' : years > 1e9 ? 'миллиард жылдан артық' : Math.round(years).toLocaleString() + ' жыл'}` : '';
        return r;
      };
      inp.oninput = upd;
      body.querySelector('#pwEye').onclick = () => { inp.type = inp.type === 'password' ? 'text' : 'password'; };
      upd();
      check = () => { const r = upd(); report(r.filter(Boolean).length, r.length, 'Барлық талапты орындаңыз.'); };
    }

    box.querySelector('#trCheck').onclick = check;
    box.querySelector('#trReset').onclick = () => mount(box, lesson, prev, onScore);
    if (prev >= 100) res.innerHTML = '<div class="result ok">✓ Бұл тренажерды бұрын толық орындағансыз. Қайта жаттығуға болады.</div>';
  }

  window.Trainers = { mount, get: code => T[code], all: T };
})();
