// =====================================================================
//  ПЛАТФОРМА БАПТАУЛАРЫ — «Информатика» онлайн оқыту платформасы
//  Әзірлеуші: Худабай Бейбітжан
// =====================================================================
window.APP_CONFIG = {
  // Google Apps Script веб-қосымшасының URL мекенжайы (README.md → 1-бөлім).
  // Бос қалса, платформа демо режимде: деректер тек осы браузерде сақталады.
  API_URL: "https://script.google.com/macros/s/AKfycbzZ8ATRK0BSVSAOHbNz5ZAynx_eZHEpPmqhTIj4iRRrZls-ukwP99Ji_oe-e4MpkVT_9w/exec",

  // Оқытушыға Google Таблицаның сілтемесі (міндетті емес)
  SHEET_URL: "https://docs.google.com/spreadsheets/d/1P1fDIjR7mW9qkdLbe0kcn3waVULLKa3wu2KWFew6zZU/edit",

  // Тақырып тестінен өту шегі (%) — келесі тақырып осыдан кейін ашылады
  PASS_PERCENT: 60,

  // Қорытынды тесттен өту шегі (%)
  FINAL_PASS_PERCENT: 70,

  // Бейнесабақтың кемінде қанша пайызы көрілуі керек
  VIDEO_DONE: 90,

  // Прокторинг (камерасыз) барлық тестте қатаң: толық экран, уақыт шегі,
  // PROCTOR_MAX_EXITS рет шықса тест автоматты аяқталады. PROCTOR: false — бақылау мүлде өшеді.
  PROCTOR: true,
  PROCTOR_MAX_EXITS: 3,
  FINAL_MINUTES: 40,   // қорытынды тест (35 сұрақ)
  LESSON_MINUTES: 10,  // тақырып тесті (5 сұрақ)

  // Тек демо режимде (API_URL бос) оқытушы кабинетінің кілті
  LOCAL_TEACHER_KEY: "Informatika2026"
};
