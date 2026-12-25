/* ממשק המשתמש: טופס רב-שלבי ומסך תוצאה. אין כאן שום קריאת רשת ושום שמירה — הכול בזיכרון הדף בלבד. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  i18nCountryNames(LIFE_TABLES);
  var DEF_COUNTRY = LANGS[LANG].country;
  var data = { country: DEF_COUNTRY };   // הערכים שהוזנו

  // ---------- שמירה במכשיר (localStorage בלבד — שום דבר לא נשלח) ----------
  var STORE = 'ofek-data-v1', remember = true, saveTimer = null;
  function storage() { try { return window.localStorage; } catch (e) { return null; } }
  function save() {
    var ls = storage(); if (!ls) return;
    try { if (remember) ls.setItem(STORE, JSON.stringify(data)); else ls.removeItem(STORE); } catch (e) { /* אחסון מלא או חסום */ }
  }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }
  function wipe() {
    var ls = storage(); try { if (ls) { ls.removeItem(STORE); ls.removeItem('ofek-checks'); ls.removeItem('ofek-brand-v1'); ls.removeItem('ofek-history-v1'); } } catch (e) { /* */ }
    data = { country: DEF_COUNTRY };
  }
  (function load() {
    var ls = storage(); if (!ls) return;
    try {
      remember = ls.getItem(STORE + '-off') !== '1';
      var saved = JSON.parse(ls.getItem(STORE) || 'null');
      if (saved && typeof saved === 'object' && LIFE_TABLES[saved.country]) data = saved;
    } catch (e) { /* נתונים פגומים — מתחילים מחדש */ }
  })();
  var step = 0;                    // 0 = פתיחה, 1..4 = שלבי הטופס, 5 = תוצאה

  var DISCLAIMER = L('<div class="disclaimer"><strong>חשוב לדעת:</strong> זו הערכה סטטיסטית לצורכי סקרנות בלבד. ') +
    L('היא מתארת ממוצעים של קבוצות גדולות של אנשים, לא את העתיד של אדם מסוים. היא אינה אבחנה רפואית, אינה ייעוץ רפואי ואינה תחליף לרופא או לרופאה.') +
    L(' ההערכה נשענת על מחקרים תצפיתיים, שמראים קשר סטטיסטי ולא בהכרח סיבתי, ולכן שינוי הרגל אינו מבטיח את ההפרש המוצג.') + L(' האתר נבנה בעזרת בינה מלאכותית ולא נבדק עדיין על ידי רופא, אקטואר או עורך דין.') + '</div>';

  // ---------- הגדרת הטופס ----------

  var countryOptions = Object.keys(LIFE_TABLES).map(function (c) { return [c, LIFE_TABLES[c].name]; })
    .sort(function (a, b) { return a[0] === 'ISR' ? -1 : b[0] === 'ISR' ? 1 : a[1].localeCompare(b[1], 'he'); });

  var STEPS = [
    {
      title: L('פרטים אישיים'), intro: L('אלה קובעים את נקודת הבסיס: לוח התמותה הרשמי לפי גיל, מין ומדינה.'),
      fields: [
        { row: [
          { id: 'age', type: 'num', label: L('גיל'), unit: L('שנים'), min: 18, max: 105, required: true },
          { id: 'country', type: 'select', label: L('מדינת מגורים'), options: countryOptions, required: true }
        ] },
        { id: 'sex', type: 'choice', label: L('מין'), hint: L('לוחות התמותה מחולקים לגברים ולנשים.'), options: [['m', L('גבר')], ['f', L('אישה')]], required: true },
        { row: [
          { id: 'height', type: 'num', label: L('גובה'), unit: L('ס"מ'), min: 120, max: 220 },
          { id: 'weight', type: 'num', label: L('משקל'), unit: L('ק"ג'), min: 30, max: 250 }
        ] },
        { id: 'waist', type: 'num', label: L('היקף מותניים'), hint: L('רשות. באמצע המרחק בין הצלע התחתונה לעצם האגן, בעמידה, אחרי נשיפה רגילה. עוזר להבחין בין שריר לשומן, ש-BMI לבדו לא רואה.'), unit: L('ס"מ'), min: 50, max: 200 },
        { id: 'eduYears', type: 'choice', label: L('השכלה'), options: [['9', L('עד 10 שנות לימוד')], ['12', L('תיכון')], ['14', L('על-תיכונית')], ['15', L('תואר ראשון')], ['17', L('תואר שני')], ['20', L('דוקטורט')]] },
        { id: 'marital', type: 'choice', label: L('מצב משפחתי'), options: [['married', L('בנישואין או בזוגיות קבועה')], ['single', L('ללא בן או בת זוג')]] },
        { id: 'srh', type: 'choice', label: L('איך הבריאות שלך באופן כללי?'), hint: L('שאלה אחת שמנבאת תמותה טוב יותר מהרבה בדיקות.'), options: [['excellent', L('מצוינת')], ['good', L('טובה')], ['fair', L('בינונית')], ['poor', L('גרועה')]] },
        { id: 'conditions', type: 'multi', label: L('האם אובחנה אצלך אחת מהמחלות האלה?'), hint: L('סוכרת נשאלת בשלב בדיקות הדם.'), options: [['mi', L('התקף לב')], ['stroke', L('אירוע מוחי')], ['cancer', L('סרטן')], ['copd', L('מחלת ריאות כרונית (COPD)')], ['other', L('מחלה קשה אחרת')]] },
        { id: 'meds', type: 'multi', label: L('תרופות קבועות'), options: [['bp', L('ללחץ דם')], ['statin', L('לכולסטרול (סטטינים)')]] }
      ]
    },
    {
      title: L('אורח חיים'), intro: L('הגורמים שהכי קל לשנות, ושחלקם משפיעים יותר מכל השאר.'),
      fields: [
        { id: 'smoking', type: 'choice', label: L('עישון'), hint: L('המחשבון מניח מעשן ממוצע. כמות הסיגריות ומשך העישון לא נשאלים, ויש הבדלים גדולים בסיכון ביניהם.'), options: [['never', L('מעולם לא עישנתי')], ['former', L('עישנתי והפסקתי')], ['current', L('עישון כיום')]] },
        { id: 'quitAge', type: 'num', label: L('באיזה גיל הפסקת לעשן?'), unit: L('שנים'), min: 10, max: 100, showIf: function () { return data.smoking === 'former'; } },
        { id: 'alcohol', type: 'choice', label: L('אלכוהול'), hint: L('מנה = כוס יין, בקבוק בירה קטן או כוסית משקה חריף, כ-14 גרם אלכוהול.'), options: [['none', L('לא שותה')], ['light', L('עד 7 מנות בשבוע')], ['mod', '8–14'], ['heavy', '15–25'], ['vheavy', L('מעל 25')]] },
        { id: 'activity', type: 'choice', label: L('פעילות גופנית בשבוע'), hint: L('הליכה מהירה, ריצה, שחייה, אופניים וכדומה. דקת פעילות עצימה שווה שתי דקות מתונות.'), options: [['none', L('כמעט בכלל לא')], ['low', L('פחות מ-150 דקות')], ['rec', L('150–300 דקות')], ['high', L('300–450 דקות')], ['vhigh', L('מעל 450 דקות')]] },
        { id: 'walkPace', type: 'choice', label: L('מה קצב ההליכה הרגיל שלך?'), hint: L('לפי התחושה שלך. אם יש לך מדידת VO2max משעון כושר, היא תשמש במקום.'), options: [['brisk', L('מהיר')], ['average', L('ממוצע')], ['slow', L('איטי')]] },
        { id: 'sleep', type: 'choice', label: L('שעות שינה בלילה, בממוצע'), options: [['short', L('פחות מ-6')], ['normal', L('6 עד 9')], ['long', L('מעל 9')]] },
        { id: 'fruitveg', type: 'choice', label: L('מנות פירות וירקות ביום'), hint: L('מנה = פרי בינוני או כוס ירקות חתוכים.'), options: [['1', '0–1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', L('5 ומעלה')]] },
        { id: 'sitting', type: 'choice', label: L('שעות ישיבה ביום'), hint: L('עבודה, נסיעות ומסכים יחד.'), options: [['3', L('פחות מ-4')], ['5.5', '4–7'], ['9', '8–10'], ['12', L('11 ומעלה')]] },
        { type: 'heading', label: L('יש לך שעון כושר?') },
        { type: 'text', label: L('שני מספרים שהשעון כבר מודד, ואפשר פשוט להעתיק אותם מהאפליקציה בטלפון. שניהם רשות.') },
        { row: [
          { id: 'rhr', type: 'num', label: L('דופק במנוחה'), hint: L('באפליקציית Garmin Connect: בכרטיס "דופק" (Heart Rate) במסך הבית, המספר שליד "מנוחה" (Resting).'), unit: L('פעימות בדקה'), min: 30, max: 150 },
          { id: 'vo2max', type: 'num', label: L('VO2max (מדד כושר)'), hint: L('באפליקציה: בתפריט "עוד" (More) ← "נתוני ביצועים" (Performance Stats) ← VO2 Max. מספר בין 20 ל-60 בערך.'), unit: L('מ"ל/ק"ג/דקה'), min: 10, max: 90, stepAttr: '0.1' }
        ] },
        { type: 'text', label: L('בשעון עצמו: הדופק במנוחה מופיע במסך הדופק, וה-VO2max במסך "מצב אימון" (Training Status). בשעונים של יצרנים אחרים (Apple, Fitbit, Polar) שני הנתונים מופיעים באפליקציית הבריאות של השעון.') },
        { type: 'garmin' },
        { id: 'isolated', type: 'choice', label: L('באיזו תדירות יש לך מפגש או שיחה עם חברים או בני משפחה שלא גרים איתך?'), options: [['weekly', L('לפחות פעם בשבוע')], ['rarely', L('פחות מפעם בשבוע')]] },
        { id: 'lonely', type: 'choice', label: L('האם לעיתים קרובות יש לך תחושת בדידות?'), hint: L('גם מי שמוקף באנשים יכול להרגיש בודד, ולהפך. לכן אלה שתי שאלות נפרדות.'), options: [['no', L('לא')], ['yes', L('כן')]] }
      ]
    },
    {
      title: L('משפחה ומוצא'), intro: L('אריכות ימים עוברת חלקית במשפחה. מלאו מה שידוע לכם, ודלגו על השאר.'),
      fields: [
        { type: 'heading', label: L('הורים') },
        { id: 'mother', type: 'person', label: L('אמא') },
        { id: 'father', type: 'person', label: L('אבא') },
        { type: 'heading', label: L('סבים וסבתות') },
        { id: 'gp0', type: 'person', label: L('סבתא (מצד אמא)') },
        { id: 'gp1', type: 'person', label: L('סבא (מצד אמא)') },
        { id: 'gp2', type: 'person', label: L('סבתא (מצד אבא)') },
        { id: 'gp3', type: 'person', label: L('סבא (מצד אבא)') },
        { id: 'gpAvg', type: 'choice', label: L('לא מכירים כל אחד? בערך עד איזה גיל חיו הסבים והסבתות שלך, בממוצע?'), hint: L('בלי מי שנפטר בתאונה או במלחמה. מי שעדיין בחיים, לפי הגיל שלו היום. אם מילאתם את הסבים והסבתות אחד אחד למעלה, התשובה הזו לא תשמש.'), options: [['65', L('פחות מ-70')], ['75', '70–79'], ['85', '80–89'], ['93', L('90 ומעלה')], ['', L('לא ידוע')]] },
        { type: 'heading', label: L('מחלות במשפחה') },
        { id: 'famHeart', type: 'choice', label: L('האם לאחד ההורים היה התקף לב או אירוע מוחי בגיל צעיר?'), hint: L('לפני גיל 55 אצל האב, או לפני גיל 65 אצל האם.'), options: [['no', L('לא')], ['yes', L('כן')], ['', L('לא ידוע')]] },
        { id: 'hered', type: 'multi', label: L('מחלות נוספות אצל קרובים מדרגה ראשונה'), hint: L('לא נכלל בחישוב, אבל יופיע בהערות.'), options: [['breast', L('סרטן שד או שחלה')], ['colon', L('סרטן המעי הגס')], ['t2d', L('סוכרת סוג 2')], ['alz', L('אלצהיימר')], ['fh', L('כולסטרול גבוה משפחתי')]] },
        { id: 'origin', type: 'multi', showIf: function () { return LANG === 'he'; }, label: L('מוצא משפחתי'), hint: L('לא נכלל בחישוב. הסבר למה מופיע במסך התוצאה.'), options: [['ashk', L('אשכנזי')], ['seph', L('ספרדי / צפון אפריקה')], ['miz', L('עיראק / איראן / כורדיסטן')], ['yem', L('תימן')], ['eth', L('אתיופיה')], ['arab', L('ערבי / דרוזי / בדואי')], ['other', L('אחר')]] }
      ]
    },
    {
      title: L('בדיקות דם ולחץ דם'), intro: L('הכול כאן רשות. אפשר להשאיר כל שדה ריק ולהמשיך לשלב הבא: החישוב ישתמש במה שהוזן.'),
      fields: [
        { id: 'diabetes', type: 'choice', label: L('האם אובחנת בסוכרת?'), options: [['no', L('לא')], ['yes', L('כן')]] },
        { id: 'hasLabs', type: 'choice', gate: true, label: L('יש לך תוצאות של בדיקות דם או מדידה של לחץ דם מהשנה-שנתיים האחרונות?'), hint: L('לא חובה. בלי בדיקות מקבלים הערכה מלאה; עם בדיקות היא מדויקת יותר.'), options: [['yes', L('כן, אני רוצה להזין')], ['no', L('לא, לדלג')]] },
        { type: 'upload' },
        { row: [
          { id: 'sbp', type: 'num', label: L('לחץ דם סיסטולי'), hint: L('המספר הגבוה, במנוחה.'), unit: L('ממ"כ'), min: 70, max: 250 },
          { id: 'dbp', type: 'num', label: L('לחץ דם דיאסטולי'), hint: L('המספר הנמוך. נכנס לחישוב יחד עם הסיסטולי.'), unit: L('ממ"כ'), min: 40, max: 150 }
        ] },
        { row: [
          { id: 'tc', type: 'num', label: L('כולסטרול כללי'), unit: L('מ"ג/ד"ל'), min: 80, max: 500 },
          { id: 'hdl', type: 'num', label: L('HDL ("הטוב")'), unit: L('מ"ג/ד"ל'), min: 10, max: 150 }
        ] },
        { row: [
          { id: 'ldl', type: 'num', label: L('LDL ("הרע")'), hint: L('נכנס לחישוב רק אם לא הוזן כולסטרול כללי.'), unit: L('מ"ג/ד"ל'), min: 20, max: 400 },
          { id: 'tg', type: 'num', label: L('טריגליצרידים'), unit: L('מ"ג/ד"ל'), min: 20, max: 2000 }
        ] },
        { row: [
          { id: 'glucose', type: 'num', label: L('גלוקוז בצום'), unit: L('מ"ג/ד"ל'), min: 40, max: 500 },
          { id: 'hba1c', type: 'num', label: 'HbA1c', unit: '%', min: 3, max: 18, stepAttr: '0.1' }
        ] },
        { row: [
          { id: 'creatinine', type: 'num', label: L('קריאטינין'), unit: L('מ"ג/ד"ל'), min: 0.2, max: 15, stepAttr: '0.01' },
          { id: 'crp', type: 'num', label: 'CRP', unit: L('מ"ג/ליטר'), min: 0, max: 200, stepAttr: '0.1' }
        ] },
        { row: [
          { id: 'ggt', type: 'num', label: L('GGT (אנזים כבד)'), unit: 'U/L', min: 3, max: 2000 },
          { id: 'acr', type: 'num', label: L('אלבומין/קריאטינין בשתן'), unit: L('מ"ג/ג'), min: 0, max: 5000 }
        ] },
        { id: 'lpa', type: 'num', label: L('ליפופרוטאין (a) — Lp(a)'), hint: L('בדיקה חד-פעמית בדרך כלל; הערך כמעט לא משתנה לאורך החיים.'), unit: L('מ"ג/ד"ל'), min: 0, max: 400, stepAttr: '0.1' },
        { type: 'heading', label: L('לחישוב הגיל הביולוגי') },
        { type: 'text', label: L('ששת הערכים האלה, יחד עם גלוקוז, קריאטינין ו-CRP שלמעלה, מאפשרים לחשב גיל ביולוגי. כולם מופיעים בספירת דם ובבדיקת כימיה רגילות.') },
        { row: [
          { id: 'albumin', type: 'num', label: L('אלבומין'), unit: L('ג/ד"ל'), min: 1.5, max: 6.5, stepAttr: '0.1' },
          { id: 'alp', type: 'num', label: L('פוספטאזה בסיסית (ALP)'), unit: 'U/L', min: 10, max: 1000 }
        ] },
        { row: [
          { id: 'wbc', type: 'num', label: L('תאים לבנים (WBC)'), unit: L('אלפים/מק"ל'), min: 0.5, max: 50, stepAttr: '0.1' },
          { id: 'lymph', type: 'num', label: L('לימפוציטים'), unit: '%', min: 5, max: 80, stepAttr: '0.1' }
        ] },
        { row: [
          { id: 'mcv', type: 'num', label: 'MCV', unit: 'fL', min: 50, max: 130, stepAttr: '0.1' },
          { id: 'rdw', type: 'num', label: 'RDW', unit: '%', min: 9, max: 25, stepAttr: '0.1' }
        ] }
      ]
    }
  ];

  // גרסה מהירה: השאלות עם ההשפעה הגדולה ביותר, בשלב אחד. השדות עצמם משותפים לשאלון המלא.
  function F(id) { return fieldById(id); }
  var QUICK = [{
    title: L('השאלות העיקריות'), intro: L('כמה שאלות שמשפיעות הכי הרבה על התוצאה, כדקה למילוי. אחרי התוצאה אפשר להוסיף פרטים.'),
    fields: [
      { row: [F('age'), F('country')] }, F('sex'), { row: [F('height'), F('weight')] }, F('waist'),
      F('smoking'), F('quitAge'), F('activity'), F('walkPace'), F('alcohol'), F('sleep'), F('srh'), F('diabetes'),
      Object.assign({}, F('conditions'), { hint: undefined })
    ]
  }];
  var mode = data._mode === 'quick' ? 'quick' : 'full';
  var hideNum = false; // המשתמש בחר לראות קודם מה אפשר לשפר; ההערכה בשנים מוצגת רק בלחיצה (לא נשמר)
  function steps() { return mode === 'quick' ? QUICK : STEPS; }
  function setMode(m) { mode = m; data._mode = m; }

  // ---------- עזרים ----------

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // מפריד עשרוני לתצוגה: פסיק בספרדית ובצרפתית, נקודה בשאר השפות. גם הקלדה עם פסיק (5,8) מתקבלת.
  var DEC = (LANG === 'es' || LANG === 'fr' || LANG === 'de' || LANG === 'ru') ? ',' : '.';
  function dec(s) { return DEC === '.' ? String(s) : String(s).replace('.', DEC); }
  function num(v) { if (v === undefined || v === null || String(v).trim() === '') return undefined; var n = Number(String(v).trim().replace(/^(-?\d+),(\d+)$/, '$1.$2')); return isFinite(n) ? n : undefined; }
  function flat(fields) { var out = []; fields.forEach(function (f) { if (f.row) out = out.concat(f.row); else out.push(f); }); return out; }
  // ---------- בדיקת סבירות רכה: מסמנת ערך חריג בלי לחסום ----------
  // טווחים רחבים לאדם בוגר. מחוץ להם הערך אפשרי אבל נדיר, ולכן עדיף לוודא שלא הוזן בטעות (גלגלת עכבר, הקלדה, יחידות).
  var SOFT = { height: [140, 205], weight: [40, 180], waist: [55, 140], rhr: [40, 100], vo2max: [20, 70], sbp: [90, 200], dbp: [50, 120],
    tc: [100, 350], hdl: [20, 100], ldl: [40, 250], tg: [30, 800], glucose: [60, 300], hba1c: [4, 12], creatinine: [0.4, 3], crp: [0, 50],
    ggt: [5, 300], acr: [0, 1000], lpa: [0, 300], albumin: [2.5, 5.5], alp: [25, 300], wbc: [2, 20], lymph: [10, 60], mcv: [70, 110],
    rdw: [11, 18], gpAvg: [50, 105] };
  var SOFT_AGE = [30, 108];
  var SOFT_MSG = L('ערך חריג. כדאי לוודא שהוזן נכון.');
  function softBad(id) { var r = SOFT[id], v = num(data[id]); return !!r && v !== undefined && (v < r[0] || v > r[1]); }
  function softPersonBad(id) { var p = data[id], a = p && p.status ? num(p.age) : undefined; return a !== undefined && (a < SOFT_AGE[0] || a > SOFT_AGE[1]); }
  function setSoft(id, bad) { var w = document.getElementById('w_' + id); if (w) w.textContent = bad ? SOFT_MSG : ''; }
  function flaggedInputs() {
    var out = [];
    STEPS.forEach(function (st) {
      flat(st.fields).forEach(function (f) {
        if (f.type === 'num' && softBad(f.id)) out.push(f.label);
        else if (f.type === 'person' && softPersonBad(f.id)) out.push(f.label);
      });
    });
    return out;
  }
  function fmt(x, d) { return dec(x.toFixed(d === undefined ? 1 : d)); }
  function signed(x) { return (x >= 0 ? '+' : '−') + dec(Math.abs(x).toFixed(1)); }

  // ---------- ציור הטופס ----------

  function fieldHTML(f) {
    if (f.row) return '<div class="row2">' + f.row.map(fieldHTML).join('') + '</div>';
    if (f.type === 'heading') return '<h3>' + esc(f.label) + '</h3>';
    if (f.type === 'text') return '<p class="small muted">' + esc(f.label) + '</p>';
    if (f.type === 'upload') {
      return L('<div class="upload"><div class="lbl">יש לכם קובצי PDF של בדיקות דם?</div>') +
        L('<p class="hint">אפשר לבחור כמה קבצים יחד: כמה דפים של אותה בדיקה, וגם בדיקות ישנות יותר. הטופס יתמלא מהבדיקה העדכנית ביותר, ובמסך התוצאה תוצג המגמה לאורך זמן. הקבצים נקראים במכשיר שלכם בלבד.</p>') +
        L('<label class="filebtn"><input type="file" id="labfile" multiple accept="application/pdf,.pdf,.txt,text/plain"><span>בחירת קובצי PDF</span></label>') +
        L('<details><summary>או הדבקת טקסט מתוך הבדיקות</summary><textarea id="labtext" rows="5" dir="auto" aria-label="טקסט הבדיקות"></textarea>') +
        L('<button type="button" id="labparse">שליפת ערכים מהטקסט</button></details>') +
        manualHTML() + backupHTML() + '<div id="labdocs"></div><div id="labresult" aria-live="polite"></div></div>';
    }
    if (f.type === 'garmin') {
      return L('<details class="adv"><summary>למתקדמים: ייבוא אוטומטי מקובץ ייצוא של Garmin</summary><div class="upload">') +
        L('<p class="hint">לא חובה, וההזנה הידנית למעלה נותנת בדיוק את אותה תוצאה. מי שביקש מגרמין את כל הנתונים שלו (באתר Garmin: Account ← Data Management ← Export Your Data, והקובץ מגיע במייל) יכול לבחור כאן את קובץ ה-ZIP. הקובץ נקרא במכשיר שלכם בלבד.</p>') +
        L('<label class="filebtn"><input type="file" id="garminfile" multiple accept=".zip,.json,.csv,application/zip,application/json,text/csv"><span>בחירת קובץ ייצוא</span></label>') +
        '<div id="garminresult" aria-live="polite"></div></div></details>';
    }
    var hidden = f.showIf && !f.showIf() ? ' hidden' : '';
    var hint = f.hint ? '<div class="hint">' + esc(f.hint) + '</div>' : '';
    var v = data[f.id];
    if (f.type === 'num') {
      return '<div class="field" data-field="' + f.id + '"' + hidden + '><label for="f_' + f.id + '">' + esc(f.label) + '</label>' + hint +
        '<div class="with-unit"><input type="number" inputmode="decimal" id="f_' + f.id + '" data-id="' + f.id + '" step="' + (f.stepAttr || '1') +
        '" value="' + esc(v === undefined ? '' : v) + '"><span>' + esc(f.unit || '') + '</span></div><div class="err" id="e_' + f.id + '"></div><div class="softwarn" id="w_' + f.id + '"></div></div>';
    }
    if (f.type === 'select') {
      return '<div class="field"><label for="f_' + f.id + '">' + esc(f.label) + '</label>' + hint + '<select id="f_' + f.id + '" data-id="' + f.id + '">' +
        f.options.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
    }
    if (f.type === 'choice' || f.type === 'multi') {
      var multi = f.type === 'multi';
      return '<div class="field" role="group" aria-label="' + esc(f.label) + '"><div class="lbl">' + esc(f.label) + '</div>' + hint + '<div class="opts">' +
        f.options.map(function (o) {
          var on = multi ? (v || []).indexOf(o[0]) >= 0 : (v === o[0] && v !== undefined);
          return '<label class="opt"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="f_' + f.id + '" data-id="' + f.id + '" value="' + o[0] + '"' + (on ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
        }).join('') + '</div><div class="err" id="e_' + f.id + '"></div></div>';
    }
    if (f.type === 'person') {
      var p = data[f.id] || {};
      return '<div class="person" data-person="' + f.id + '"><div class="lbl">' + esc(f.label) + '</div><div class="person-grid">' +
        '<select data-p="status" aria-label="' + esc(f.label) + L(' — מצב"><option value="">לא ידוע</option><option value="alive"') + (p.status === 'alive' ? ' selected' : '') + L('>בחיים</option><option value="dead"') + (p.status === 'dead' ? ' selected' : '') + L('>לא בחיים</option></select>') +
        '<input type="number" inputmode="numeric" data-p="age" min="0" max="120" placeholder="' + (p.status === 'dead' ? L('גיל בפטירה') : L('גיל')) + '" aria-label="' + esc(f.label) + L(' — גיל" value="') + esc(p.age === undefined ? '' : p.age) + '"' + (p.status ? '' : ' hidden') + '>' +
        '<select data-p="cause" aria-label="' + esc(f.label) + L(' — סיבת הפטירה"') + (p.status === 'dead' ? '' : ' hidden') + L('><option value="natural">ממחלה או מזקנה</option><option value="external"') + (p.cause === 'external' ? ' selected' : '') + L('>תאונה, מלחמה או אלימות</option></select>') +
        '</div><div class="err" id="e_' + f.id + '"></div><div class="softwarn" id="w_' + f.id + '"></div></div>';
    }
    return '';
  }

  // שדות של שלב, כשאחרי שאלת "שער" (gate) שאר השדות מוסתרים עד שעונים "כן"
  var LAB_IDS = ['sbp', 'dbp', 'tc', 'hdl', 'ldl', 'tg', 'glucose', 'hba1c', 'creatinine', 'crp', 'ggt', 'acr', 'lpa', 'albumin', 'alp', 'wbc', 'lymph', 'mcv', 'rdw'];
  function fieldsHTML(fields) {
    var gi = -1;
    fields.forEach(function (f, i) { if (f.gate && gi < 0) gi = i; });
    if (gi < 0) return fields.map(fieldHTML).join('');
    var g = fields[gi];
    if (!data[g.id] && LAB_IDS.some(function (k) { return num(data[k]) !== undefined; })) data[g.id] = 'yes';
    return fields.slice(0, gi + 1).map(fieldHTML).join('') +
      '<div id="gatebody"' + (data[g.id] === 'yes' ? '' : ' hidden') + '>' + fields.slice(gi + 1).map(fieldHTML).join('') + '</div>';
  }

  function renderIntro() {
    var returning = num(data.age) !== undefined && !!data.sex;
    app.innerHTML = '<div class="card">' +
      L('<h1>כמה שנים צפויות לך?</h1>') +
      L('<p>המחשבון מתחיל מלוח התמותה הרשמי של ארגון הבריאות העולמי (לפי גיל, מין ומדינה), ומתאים אותו לאורח החיים שלך, להיסטוריה המשפחתית ולבדיקות הדם. ההתאמות מבוססות על מחקרים גדולים.</p>') +
      L('<p class="small muted">המספר הוא תוחלת חיים, לא תוחלת בריאות. המטרה היא לא רק עוד שנים אלא שנים טובות, ולכן התוצאה כוללת גם מה אפשר לשפר.</p>') +
      (returning
        ? L('<div class="welcome"><b>הנתונים שהזנת בפעם הקודמת שמורים במכשיר הזה.</b> אפשר לעבור ישר לתוצאה, או לעדכן רק את מה שהשתנה.</div>')
        : L('<p class="muted">אפשר להתחיל בגרסה המהירה, כדקה למילוי, ולהוסיף פרטים אחרי שרואים את התוצאה. רק הגיל, המין והמדינה הם חובה.</p>')) +
      DISCLAIMER +
      '<label class="remember"><input type="checkbox" id="remember"' + (remember ? ' checked' : '') + L('> לזכור את הנתונים שלי במכשיר הזה, כדי שלא אצטרך להזין שוב</label>') +
      L('<p class="small muted">🔒 פרטיות: כל החישוב נעשה בדפדפן שלך, והתשובות שלך לא נשלחות לשום מקום. אם בחרת לזכור, הנתונים נשמרים רק בדפדפן הזה, ואפשר למחוק אותם בכל רגע בכפתור "מחיקת הנתונים" למעלה. במחשב משותף עדיף לא לסמן.</p>') +
      '<p class="small"><a href="#booklet-sample" id="bksample">' + L('מה מקבלים בסוף? דוגמה לחוברת האישית') + '</a></p>' +
      L('<div class="guidelink"><button type="button" id="guideOpen">📖 מדריכים: שינה, תזונה, צום, סוכר ועוד <span class="small muted">(בלי להזין נתונים)</span></button></div>') +
      '<div class="nav">' + (returning ? L('<button id="edit">עדכון הנתונים</button><button class="primary" id="next">לתוצאה שלי</button>')
        : L('<button id="full">שאלון מלא, כ-4 דקות</button><button class="primary" id="next">חישוב מהיר, כדקה</button>')) + '</div></div>';
    document.getElementById('remember').onchange = function () {
      remember = this.checked;
      var ls = storage(); try { if (ls) { if (remember) ls.removeItem(STORE + '-off'); else ls.setItem(STORE + '-off', '1'); } } catch (e) { /* */ }
      save();
    };
    document.getElementById('next').onclick = function () { if (!returning) setMode('quick'); step = returning ? steps().length + 1 : 1; render(); };
    if (!returning) document.getElementById('full').onclick = function () { setMode('full'); step = 1; render(); };
    document.getElementById('guideOpen').onclick = function () { location.href = SiteURL('topics'); };
    document.getElementById('bksample').onclick = function (e) { e.preventDefault(); history.replaceState(null, '', '#booklet-sample'); openSample(); };
    if (returning) document.getElementById('edit').onclick = function () { setMode('full'); step = 1; render(); };
  }

  function renderStep() {
    var S = steps(), s = S[step - 1];
    var prog = '<div class="progress" aria-hidden="true">' + S.map(function (_, i) { return '<div class="' + (i < step ? 'on' : '') + '"></div>'; }).join('') + '</div>';
    app.innerHTML = '<div class="card">' + prog +
      (S.length > 1 ? L('<div class="step-label">שלב ') + step + L(' מתוך ') + S.length + '</div>' : '') + '<h2>' + esc(s.title) + '</h2><p class="muted">' + esc(s.intro) + '</p>' +
      fieldsHTML(s.fields) +
      L('<div class="nav"><button id="back">חזרה</button><button class="primary" id="next">') + (step === S.length ? L('חשבו את ההערכה') : L('המשך')) + '</button>' +
      '</div></div>';

    app.querySelectorAll('[data-id]').forEach(function (el) {
      el.addEventListener(el.type === 'number' ? 'input' : 'change', function () {
        var id = el.dataset.id;
        if (el.type === 'checkbox') {
          data[id] = Array.prototype.map.call(app.querySelectorAll('[data-id="' + id + '"]:checked'), function (c) { return c.value; });
        } else data[id] = el.value;
        if (el.type === 'number') setSoft(id, softBad(id));
        if (id === 'hasLabs') { var gb = document.getElementById('gatebody'); if (gb) gb.hidden = el.value !== 'yes'; }
        // שדות מותנים
        flat(s.fields).forEach(function (f) {
          if (f.showIf) { var w = app.querySelector('[data-field="' + f.id + '"]'); if (w) w.hidden = !f.showIf(); }
        });
      });
    });
    app.querySelectorAll('[data-person]').forEach(function (box) {
      var id = box.dataset.person;
      var st = box.querySelector('[data-p=status]'), ag = box.querySelector('[data-p=age]'), ca = box.querySelector('[data-p=cause]');
      function sync() {
        data[id] = { status: st.value, age: num(ag.value), cause: ca.value };
        ag.hidden = !st.value; ca.hidden = st.value !== 'dead';
        ag.placeholder = st.value === 'dead' ? L('גיל בפטירה') : L('גיל כיום');
        setSoft(id, softPersonBad(id));
      }
      st.onchange = sync; ag.oninput = sync; ca.onchange = sync;
    });
    // גלגלת העכבר על שדה מספר ממוקד משנה את הערך בלי ששמים לב (עד המקסימום). מסירים מיקוד בגלילה.
    flat(s.fields).forEach(function (f) { if (f.type === 'num') setSoft(f.id, softBad(f.id)); else if (f.type === 'person') setSoft(f.id, softPersonBad(f.id)); });
    app.querySelectorAll('input[type=number]').forEach(function (el) { el.addEventListener('wheel', function () { if (document.activeElement === el) el.blur(); }, { passive: true }); });
    wireUpload();
    wireGarmin();
    document.getElementById('back').onclick = function () { step--; render(); };
    document.getElementById('next').onclick = function () { if (validate(s)) { if (step === S.length) hideNum = true; step++; render(); } };
    var ni = document.getElementById('nextimp');
    if (ni) ni.onclick = function () { if (validate(s)) { hideNum = true; step++; render(); } };
  }

  // ---------- שליפת ערכים ממסמך בדיקות ----------

  function heDate(iso) { var p = String(iso).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; }
  function dlabel(iso) { return iso ? heDate(iso) : L('ללא תאריך'); }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /** מסמכי הבדיקות לפי תאריך: [{date, values:{id:value}}], מהישן לחדש. מסמכים מאותו תאריך מתמזגים. */
  function labsByDate() {
    var map = {};
    (data.labDocs || []).forEach(function (doc) {
      var k = doc.date || '';
      map[k] = map[k] || {};
      doc.found.forEach(function (r) { map[k][r.id] = r.value; });
    });
    return Object.keys(map).sort().map(function (k) { return { date: k, values: map[k] }; });
  }

  /** ממלא את שדות הטופס מהבדיקה העדכנית ביותר שיש בה כל ערך */
  function applyLabDocs() {
    var latest = {}, undated = {}, dates = {};
    labsByDate().forEach(function (d) { Object.keys(d.values).forEach(function (id) { if (d.date) { latest[id] = d.values[id]; dates[id] = d.date; } else undated[id] = d.values[id]; }); });
    data.labDates = {}; data.labVals = {};
    // מסמך בלי תאריך לא דורס שום דבר: הוא ממלא רק שדה שאין בו ערך מבדיקה מתוארכת ושעדיין ריק בטופס
    Object.keys(undated).forEach(function (id) { if (latest[id] === undefined && (data[id] === undefined || data[id] === '')) latest[id] = undated[id]; });
    Object.keys(latest).forEach(function (id) {
      if (id === 'hrv') return; // HRV הוא מגמה בלבד: לא נכנס לטופס ולא לחישוב
      data[id] = String(latest[id]);
      if (dates[id]) { data.labDates[id] = dates[id]; data.labVals[id] = String(latest[id]); } // תאריך הערך, כדי לזהות ערכים ישנים (נמחק אם המשתמש מקליד ערך ידנית)
      var el = document.getElementById('f_' + id); if (el) el.value = latest[id];
    });
    save();
  }

  // ---------- הזנה ידנית של בדיקות ומדידות עם תאריך, וגיבוי לקובץ ----------

  // מדידות גוף ולב: אותן שדות כמו בטופס הראשי, עם טווח סביר לבדיקת שפיות
  function bodyMetrics() {
    return [
      { id: 'weight', label: L('משקל'), unit: L('ק"ג'), min: 30, max: 250 },
      { id: 'waist', label: L('היקף מותניים'), unit: L('ס"מ'), min: 50, max: 200 },
      { id: 'sbp', label: L('לחץ דם סיסטולי'), unit: L('ממ"כ'), min: 70, max: 250 },
      { id: 'dbp', label: L('לחץ דם דיאסטולי'), unit: L('ממ"כ'), min: 40, max: 150 },
      { id: 'rhr', label: L('דופק במנוחה'), unit: L('פעימות בדקה'), min: 30, max: 150 },
      { id: 'vo2max', label: L('VO2max (מדד כושר)'), unit: L('מ"ל/ק"ג/דקה'), min: 10, max: 90 },
      { id: 'hrv', label: L('HRV בשינה (ממוצע שבועי, משעון)'), unit: L('מ"ש'), min: 5, max: 300, trendOnly: true }
    ];
  }
  function metricInfo(id) {
    var b = bodyMetrics().filter(function (x) { return x.id === id; })[0];
    return b || LabParser.TESTS.filter(function (x) { return x.id === id; })[0];
  }
  function manualHTML() {
    function inputs(list) {
      return '<div class="mgrid">' + list.map(function (m) {
        return '<label class="mfield"><span>' + esc(m.label) + ' <span class="small muted">(' + esc(m.unit) + ')</span></span>' +
          '<input type="number" step="any" inputmode="decimal" dir="ltr" data-m="' + m.id + '"></label>';
      }).join('') + '</div>';
    }
    return L('<details class="manual" id="manualbox"><summary>הוספת בדיקה או מדידה מהעבר, בלי PDF</summary>') +
      L('<p class="hint">מלאו רק את מה שיש לכם. שדה ריק לא נשמר. הערכים נשמרים עם התאריך שבחרתם ויופיעו במגמות. היחידות כמו בטופס: מ"ג/ד"ל, ובלי המרה מ-mmol.</p>') +
      '<label class="mdate">' + L('תאריך') + ' <input type="date" id="mdate" max="' + todayISO() + '" value="' + todayISO() + '"></label>' +
      '<h4>' + L('מדידות גוף ולב') + '</h4>' + inputs(bodyMetrics()) +
      '<h4>' + L('בדיקות דם') + '</h4>' + inputs(LabParser.TESTS.filter(function (t) { return t.unit; })) +
      '<button type="button" class="btn primary" id="madd">' + L('הוספה') + '</button><div id="mmsg" role="status"></div></details>';
  }
  /** הוספת מסמך ידני למאגר. מחזיר {ok, msg}. שדה ריק לא נשמר ולא נחשב כאפס. */
  function addManual(date, vals) {
    if (!date || date > todayISO()) return { ok: false, msg: L('לא נבחר תאריך תקין (לא מאוחר מהיום).') };
    var found = [], bad = [];
    Object.keys(vals).forEach(function (id) {
      var raw = String(vals[id]).replace(',', '.').trim(); if (raw === '') return;
      var v = Number(raw), m = metricInfo(id);
      if (!m || !isFinite(v) || v < m.min || v > m.max) bad.push((m ? m.label : id) + ' (' + (m ? m.min + '–' + m.max : '') + ')');
      else found.push({ id: id, label: m.label, unit: m.unit, value: v, line: '' });
    });
    if (bad.length) return { ok: false, msg: L('ערך מחוץ לטווח הסביר: ') + bad.join(', ') };
    if (!found.length) return { ok: false, msg: L('לא הוזן אף ערך.') };
    data.labDocs = data.labDocs || [];
    data.labDocs.push({ name: L('הזנה ידנית'), manual: true, date: date, found: found, other: [] });
    return { ok: true, msg: L('נוספה בדיקה מתאריך ') + heDate(date) + ' (' + found.length + L(' ערכים).') };
  }

  var BACKUP_APP = 'ofek-labs', BACKUP_VER = 1;
  function backupHTML() {
    return L('<div class="backup"><b>גיבוי הנתונים</b> ') +
      L('<button type="button" class="btn ghost bk-save">שמירת גיבוי לקובץ</button> ') +
      '<label class="filebtn bk-loadwrap"><input type="file" class="bk-file" accept="application/json,.json"><span>' + L('טעינה מגיבוי') + '</span></label>' +
      L('<p class="small muted">הקובץ נשמר במכשיר שלכם בלבד ומכיל את ערכי הבדיקות, ולכן שמרו אותו במקום פרטי. אפשר לטעון אותו כאן שוב, גם במכשיר אחר.</p>') +
      '<div class="bk-msg small" role="status"></div></div>';
  }
  function backupFile() {
    return JSON.stringify({ app: BACKUP_APP, v: BACKUP_VER, saved: todayISO(), labDocs: (data.labDocs || []).map(function (d) {
      return { name: d.name, manual: !!d.manual, source: d.source === 'garmin-hrv' ? d.source : undefined, date: d.date || '', found: (d.found || []).map(function (f) { return { id: f.id, value: f.value }; }) };
    }) });
  }
  /** קורא גיבוי ומחזיר מסמכים תקינים בלבד: מזהי בדיקה מוכרים, ערכים בטווח הסביר, תאריך תקין. */
  function parseBackup(text) {
    var o; try { o = JSON.parse(text); } catch (e) { return null; }
    if (!o || o.app !== BACKUP_APP || !Array.isArray(o.labDocs)) return null;
    var docs = [];
    o.labDocs.forEach(function (d) {
      if (!d || !Array.isArray(d.found)) return;
      var date = typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && d.date <= todayISO() ? d.date : '';
      var found = d.found.map(function (f) {
        var m = f && metricInfo(f.id), v = f && Number(f.value);
        return m && isFinite(v) && v >= m.min && v <= m.max ? { id: f.id, label: m.label, unit: m.unit, value: v, line: '' } : null;
      }).filter(Boolean);
      if (found.length) docs.push({ name: typeof d.name === 'string' ? d.name.slice(0, 120) : L('גיבוי'), source: d.source === 'garmin-hrv' ? d.source : undefined, manual: true, date: date, found: found, other: [] });
    });
    return docs;
  }
  var bkPending = ''; // הודעה שצריכה לשרוד רינדור מחדש של מסך התוצאה אחרי טעינת גיבוי
  function wireBackup(root, onChange) {
    var save = root.querySelector('.bk-save'), file = root.querySelector('.bk-file'), msg = root.querySelector('.bk-msg');
    if (!save || !file) return;
    if (bkPending) { msg.textContent = bkPending; bkPending = ''; }
    save.onclick = function () {
      if (!(data.labDocs || []).length) { msg.textContent = L('אין מה לשמור: עדיין לא נוספו בדיקות.'); return; }
      var a = document.createElement('a'), url = URL.createObjectURL(new Blob([backupFile()], { type: 'application/json' }));
      a.href = url; a.download = 'ofek-backup-' + todayISO() + '.json'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
      msg.textContent = L('הגיבוי נשמר בקובץ.');
    };
    file.onchange = function () {
      var f = file.files && file.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var docs = parseBackup(String(rd.result));
        if (!docs) { msg.textContent = L('הקובץ אינו גיבוי תקין של אופק.'); return; }
        data.labDocs = data.labDocs || [];
        var have = {}; data.labDocs.forEach(function (d) { have[JSON.stringify([d.date, d.found.map(function (x) { return [x.id, x.value]; })])] = 1; });
        var added = 0;
        docs.forEach(function (d) { var k = JSON.stringify([d.date, d.found.map(function (x) { return [x.id, x.value]; })]); if (!have[k]) { have[k] = 1; data.labDocs.push(d); added++; } });
        var done = L('הגיבוי נטען: נוספו ') + added + L(' בדיקות.');
        msg.textContent = done; bkPending = done;
        applyLabDocs(); onChange();
        setTimeout(function () { bkPending = ''; }, 0);
      };
      rd.readAsText(f); file.value = '';
    };
  }

  function wireUpload() {
    var file = document.getElementById('labfile'); if (!file) return;
    var out = document.getElementById('labresult'), list = document.getElementById('labdocs');
    data.labDocs = data.labDocs || [];
    var madd = document.getElementById('madd');
    if (madd) madd.onclick = function () {
      var vals = {}; app.querySelectorAll('[data-m]').forEach(function (el) { vals[el.dataset.m] = el.value; });
      var res = addManual(document.getElementById('mdate').value, vals), mm = document.getElementById('mmsg');
      mm.className = res.ok ? 'pos' : 'neg'; mm.textContent = res.msg;
      if (res.ok) { app.querySelectorAll('[data-m]').forEach(function (el) { el.value = ''; }); drawDocs(); applyLabDocs(); }
    };
    wireBackup(app, function () { drawDocs(); });
    function msg(html, cls) { out.className = cls || ''; out.innerHTML = html; }

    function drawDocs() {
      if (!data.labDocs.length) { list.innerHTML = ''; return; }
      list.innerHTML = '<div class="doclist">' + data.labDocs.map(function (d, i) {
        return '<div class="docrow"><span class="docname" dir="auto">' + esc(d.name) + '</span>' +
          '<input type="date" data-doc="' + i + '" value="' + esc(d.date) + '" max="' + todayISO() + L('" aria-label="תאריך הבדיקה">') +
          '<span class="small muted">' + d.found.length + L(' ערכים</span>') +
          '<button type="button" data-rm="' + i + L('" aria-label="הסרת המסמך">הסרה</button></div>');
      }).join('') + L('</div><p class="small muted">בדקו שתאריך כל בדיקה נכון. מסמכים מאותו תאריך נחשבים בדיקה אחת.</p>');
      list.querySelectorAll('[data-doc]').forEach(function (el) {
        el.onchange = function () { data.labDocs[+el.dataset.doc].date = el.value; applyLabDocs(); };
      });
      list.querySelectorAll('[data-rm]').forEach(function (el) {
        el.onclick = function () { data.labDocs.splice(+el.dataset.rm, 1); drawDocs(); applyLabDocs(); msg(''); };
      });
    }

    function addDoc(name, text, fromPdf) {
      var found = LabParser.parse(text), other = LabParser.parseOther(text);
      if (!found.length && !other.length) {
        var half = text.split('\n\n')[0] || text;
        return { name: name, ok: false, scanned: fromPdf && text.replace(/\s/g, '').length < 20,
          preview: half.split('\n').filter(function (l) { return l.trim(); }).slice(0, 40).map(function (l) { return l.slice(0, 110); }).join('\n') };
      }
      return { name: name, ok: true, found: found, other: other, support: LabParser.parseSupport(text), date: LabParser.findDate(text) || '' };
    }

    // בדיקת עקביות: LDL אמור להיות קרוב ל"כללי פחות HDL פחות טריגליצרידים/5" (נוסחת Friedewald, תקפה עד טריגליצרידים 400).
    // אם הערכים רחוקים, כנראה ערך אחד נקרא משורה לא נכונה. אזהרה בלבד, לא מתקנת כלום.
    function lipidWarning(found) {
      var v = {}; found.forEach(function (r) { v[r.id] = r.value; });
      if (v.tc === undefined || v.hdl === undefined || v.ldl === undefined || v.tg === undefined || v.tg >= 400) return '';
      return Math.abs(v.tc - v.hdl - v.tg / 5 - v.ldl) > 20
        ? L('<p><b>כדאי לבדוק:</b> כולסטרול כללי, HDL, LDL וטריגליצרידים לא מתיישבים זה עם זה (LDL אמור להיות קרוב ל"כללי פחות HDL פחות טריגליצרידים חלקי 5"). ייתכן שערך נקרא משורה לא נכונה, ולכן כדאי לבדוק כל אחד מהם מול הקובץ לפני שממשיכים.</p>') : '';
    }

    // בדיקות שפיות נוספות (אזהרה בלבד): MCV מול המטוקריט ו-RBC (MCV = 10 × HCT / RBC), ו-CRP גבוה במידה חשודה (בלבול יחידות).
    function labSanity(g, vals) {
      var v = {}, sp = {}, h = '';
      vals.forEach(function (x) { v[x.id] = x.value; });
      (g.support || []).forEach(function (x) { sp[x.id] = x.value; });
      if (v.mcv !== undefined && sp.hct !== undefined && sp.rbc !== undefined) {
        var calc = 10 * sp.hct / sp.rbc;
        if (Math.abs(calc - v.mcv) / v.mcv > 0.1) h += L('<p><b>כדאי לבדוק:</b> ערך ה-MCV (') + v.mcv + L(') לא מתיישב עם המטוקריט ו-RBC בקובץ (לפיהם כ-') + Math.round(calc) + L('). ייתכן שהערך נקרא משורה לא נכונה; בדקו אותו מול הקובץ.</p>');
      }
      if (v.crp !== undefined && v.crp > 30) h += L('<p><b>כדאי לבדוק:</b> ערך ה-CRP גבוה (') + v.crp + L(' מ"ג/ליטר). אם בקובץ הוא מופיע ב-mg/dL, ייתכן שהיחידות לא הומרו.</p>');
      return h;
    }

    // ערך מקובץ ישן (מעל 12 חודשים) לא יחליף אוטומטית ערך שכבר בטופס ואין לו תאריך ידוע (הוקלד ידנית או נשאר מהזנה קודמת): ייתכן שהוא חדש יותר
    function holdOld(date, r) {
      var cur = data[r.id], cut = new Date(); cut.setFullYear(cut.getFullYear() - 1);
      var cutS = cut.getFullYear() + '-' + String(cut.getMonth() + 1).padStart(2, '0') + '-' + String(cut.getDate()).padStart(2, '0');
      return !!date && date < cutS && cur !== undefined && cur !== '' && !(data.labDates && data.labDates[r.id]) && Number(cur) !== r.value;
    }

    // שלב אישור: הערכים שנקראו מוצגים לבדיקה, והטופס מתמלא רק אחרי שהמשתמש לוחץ "אישור". אפשר לתקן מספר או להסיר סימון מערך שגוי.
    function reviewHTML(good) {
      var h = L('<p><b>בדקו כל ערך מול המסמך ואשרו.</b> הטופס יתמלא רק אחרי שתלחצו "אישור ומילוי הטופס". אפשר לתקן מספר, או להסיר את הסימון מערך שאינו נכון.</p>') +
        L('<p class="small muted">כשיש כמה בדיקות, בכל ערך נבחרת הבדיקה העדכנית ביותר לפי התאריך.</p>');
      good.forEach(function (g, gi) {
        h += '<div class="review"><div class="revhead"><b dir="auto">' + esc(g.name) + '</b> <label class="small">' + L('תאריך הבדיקה: ') +
          '<input type="date" data-gdate="' + gi + '" value="' + esc(g.date) + '" max="' + todayISO() + '"></label><span class="small nodatenote" data-dn="' + gi + '"></span></div><ul class="revlist">';
        g.found.forEach(function (r, i) {
          h += '<li><label class="revrow"><input type="checkbox"' + (holdOld(g.date, r) ? '' : ' checked') + ' data-g="' + gi + '" data-i="' + i + '" aria-label="' + esc(r.label) + '"> <span>' + esc(r.label) + '</span></label> ' +
            '<input type="number" step="any" dir="ltr" class="revval" data-g="' + gi + '" data-i="' + i + '" value="' + r.value + '"> ' + esc(r.unit) +
            (r.converted ? L(' (הומר מיחידות אחרות)') : '') +
            '<div class="small revnote" data-n="' + gi + '-' + i + '"></div>' +
            '<div class="src" dir="auto">' + esc(r.line) + '</div></li>';
        });
        h += '</ul><div data-w="' + gi + '"></div></div>';
      });
      return h + '<div class="revbtns"><button type="button" class="btn primary" id="labconfirm">' + L('אישור ומילוי הטופס') + '</button> <button type="button" class="btn ghost" id="labcancel">' + L('ביטול') + '</button></div>';
    }

    function markFromFile(ids) {
      // ערך ישן: מעל 12 חודשים מהיום (אותו חלון כמו בחישוב הגיל הביולוגי). התגית מתעדכנת גם כשערך חדש יותר דורס את הקודם.
      var cut = new Date(); cut.setFullYear(cut.getFullYear() - 1);
      var cutS = cut.getFullYear() + '-' + String(cut.getMonth() + 1).padStart(2, '0') + '-' + String(cut.getDate()).padStart(2, '0');
      ids.forEach(function (id) {
        var el = document.getElementById('f_' + id), box = el && el.closest('.field');
        if (!el || !box) return;
        var tag = box.querySelector('.filetag');
        if (!tag) {
          el.classList.add('fromfile');
          tag = document.createElement('div'); tag.className = 'filetag small'; box.appendChild(tag);
          el.addEventListener('input', function () { el.classList.remove('fromfile'); if (tag.parentNode) tag.parentNode.removeChild(tag); });
        }
        var ld = data.labDates && data.labDates[id];
        var exp = ld && LabParser.expiredValues(data, todayISO(), 24).some(function (x) { return x.id === id; });
        tag.textContent = L('מולא מקובץ') + (ld && ld < cutS ? (exp ? L(' · ערך ישן, לא ייכלל בחישוב (') : L(' · ערך ישן (')) + heDate(ld) + ')' : '');
        tag.classList.toggle('warn', !!exp);
      });
    }

    function wireReview(good) {
      function checked(gi) {
        var vals = [];
        out.querySelectorAll('input[type=checkbox][data-g="' + gi + '"]').forEach(function (cb) {
          if (!cb.checked) return;
          var i = +cb.dataset.i, v = parseFloat(out.querySelector('input.revval[data-g="' + gi + '"][data-i="' + i + '"]').value);
          if (isFinite(v)) vals.push({ i: i, id: good[gi].found[i].id, value: v });
        });
        return vals;
      }
      function noteFor(g, gi, r) {
        var dEl = out.querySelector('input[data-gdate="' + gi + '"]'), date = dEl ? dEl.value : g.date;
        var cur = data[r.id], has = cur !== undefined && cur !== '', newest = '';
        if (!has) return '';
        var cbx = out.querySelector('input[type=checkbox][data-g="' + gi + '"][data-i="' + g.found.indexOf(r) + '"]');
        if (date && cbx && !cbx.checked && holdOld(date, r)) return L('בטופס כרגע: ') + esc(cur) + L(' (לא סומן: זה ערך ישן, ולא ידוע מתי נמדד הערך שבטופס. סמנו אם תרצו להחליף)');
        (data.labDocs || []).forEach(function (d) { if (d.date && d.date > newest && d.found.some(function (x) { return x.id === r.id; })) newest = d.date; });
        // קבצים אחרים באותה העלאה (עדיין לא אושרו): אם באחד מהם יש את אותו ערך בתאריך חדש יותר, הוא זה שייכנס לטופס
        var pendingNewer = '';
        good.forEach(function (o, oi) {
          if (o === g) return;
          var oe = out.querySelector('input[data-gdate="' + oi + '"]'), od = oe ? oe.value : o.date;
          if (od && od > pendingNewer && o.found.some(function (x) { return x.id === r.id; })) pendingNewer = od;
        });
        if (date && pendingNewer && pendingNewer > date && pendingNewer > newest) return L('בטופס כרגע: ') + esc(cur) + L(' (הערך הזה לא ייכנס: יש בדיקה חדשה יותר מ-') + heDate(pendingNewer) + L(' באותה העלאה)');
        if (date) {
          if (newest && newest > date) return L('בטופס כרגע: ') + esc(cur) + L(' (יישאר: קיימת בדיקה חדשה יותר מ-') + heDate(newest) + ')';
          return Number(cur) !== r.value ? L('בטופס כרגע: ') + esc(cur) + L(' (יוחלף)') : '';
        }
        return L('בטופס כרגע: ') + esc(cur) + L(' (יישאר: לא ידוע תאריך הבדיקה)');
      }
      function refresh() {
        good.forEach(function (g, gi) {
          var w = out.querySelector('[data-w="' + gi + '"]'); if (w) w.innerHTML = lipidWarning(checked(gi)) + labSanity(g, checked(gi));
          var dEl = out.querySelector('input[data-gdate="' + gi + '"]'), dn = out.querySelector('[data-dn="' + gi + '"]');
          if (dn) dn.textContent = dEl && !dEl.value ? L('לא זוהה תאריך בקובץ. אפשר להשאיר ריק, ואז הערכים ימלאו רק שדות שעדיין ריקים.') : '';
          g.found.forEach(function (r, i) { var n = out.querySelector('[data-n="' + gi + '-' + i + '"]'); if (n) n.innerHTML = noteFor(g, gi, r); });
        });
      }
      out.querySelectorAll('input[data-i], input[data-gdate]').forEach(function (el) { el.addEventListener('input', refresh); el.addEventListener('change', refresh); });
      refresh();
      document.getElementById('labcancel').onclick = function () { msg(''); };
      document.getElementById('labconfirm').onclick = function () {
        var count = 0, ids = [];
        good.forEach(function (g, gi) {
          var kept = checked(gi).map(function (k) {
            var r = g.found[k.i]; ids.push(r.id);
            return { id: r.id, label: r.label, unit: r.unit, value: k.value, converted: r.converted, line: r.line };
          });
          var dEl = out.querySelector('input[data-gdate="' + gi + '"]');
          if (kept.length) { data.labDocs.push({ name: g.name, date: (dEl && dEl.value) || g.date, found: kept, other: g.other }); count += kept.length; }
        });
        drawDocs(); applyLabDocs(); markFromFile(ids);
        msg(count ? L('הטופס מולא מ-') + count + L(' ערכים שאישרתם. אפשר לתקן כל שדה ידנית.') : L('לא אושר אף ערך, והטופס לא השתנה.'), count ? 'ok' : 'warn');
      };
    }

    function report(results) {
      var good = results.filter(function (r) { return r.ok; }), bad = results.filter(function (r) { return !r.ok; });
      var held = 0;
      good.forEach(function (g) { g.found.forEach(function (r) { if (holdOld(g.date, r)) held++; }); });
      var html = L('<p class="small"><b>סיכום:</b> נקראו ') + results.length + L(' קבצים: ') + good.length + L(' עם בדיקות שזוהו, ') + bad.length + L(' בלי בדיקות מוכרות או שלא נקראו.</p>');
      if (held) html += '<p class="small">' + held + L(' ערכים לא סומנו כברירת מחדל: הם ישנים (מעל 12 חודשים), ובטופס כבר יש ערך ללא תאריך. אפשר לסמן אותם ולהחליף.') + '</p><p><button type="button" class="btn ghost" id="labselall">' + L('סימון כל הערכים') + '</button></p>';
      var unrec = bad.filter(function (r) { return !r.error && !r.scanned; }), grouped = unrec.length > 1 || (unrec.length === 1 && good.length > 0);
      html += good.length ? reviewHTML(good) : '';
      if (grouped) html += '<details class="rawtext"><summary>' + unrec.length + L(' קבצים בלי בדיקות מוכרות (הצגת הרשימה)') + '</summary><ul>' + unrec.map(function (r) { return '<li dir="auto">' + esc(r.name) + '</li>'; }).join('') + '</ul></details>';
      bad.forEach(function (r) {
        if (grouped && !r.error && !r.scanned) return;
        html += '<p>' + esc(r.name) + ': ' + (r.error ? (r.error === 'ScriptLoadError' ? L('רכיב קריאת ה-PDF לא נטען. אם הדף פתוח בכתובת localhost, השרת המקומי כנראה כבוי: פתחו את הקובץ index.html ישירות בלחיצה כפולה, או הפעילו את השרת מחדש ורעננו.')
          : /Password/.test(r.error) ? L('הקובץ מוגן בסיסמה ולא נפתח. נסו שוב והקלידו את הסיסמה (בדרך כלל מספר תעודת הזהות).')
          : L('לא הצלחתי לקרוא את הקובץ; ייתכן שהוא פגום או שאינו PDF. (פרט טכני: ') + esc(r.error) + ')')
          : r.scanned ? L('לא נמצא טקסט. כנראה מסמך סרוק (תמונה), וכרגע נקראים רק קובצי PDF עם טקסט.')
          : L('לא זוהו בדיקות מוכרות.')) + '</p>' +
          (r.preview && !r.scanned ? L('<details class="rawtext"><summary>הצגת הטקסט שנקרא מהקובץ</summary><p class="small">זה מה שהמערכת הצליחה לקרוא. אם זה אכן דוח בדיקות, העתיקו מכאן כמה שורות של תוצאות (בלי שם, תעודת זהות או פרטים מזהים) כדי שאפשר יהיה להתאים את הקריאה למבנה של הדוח.</p><pre dir="auto">') + esc(r.preview) + '</pre></details>' : '');
      });
      if (bad.length) html += L('<p><b>אפשר גם למלא את הערכים ידנית.</b> כל קובץ שהמערכת לא הצליחה לקרוא אפשר לדלג עליו ולהקליד את התוצאות בשדות שבטופס. אף ערך אינו חובה.</p>');
      msg(html, good.length ? 'ok' : 'warn');
      if (good.length) wireReview(good);
      var sa = document.getElementById('labselall');
      if (sa) sa.onclick = function () {
        out.querySelectorAll('input[type=checkbox][data-g]').forEach(function (cb) { cb.checked = true; cb.dispatchEvent(new Event('change')); });
      };
    }

    file.onchange = function () {
      var files = Array.prototype.slice.call(file.files); if (!files.length) return;
      msg(L('קורא ') + (files.length === 1 ? L('את הקובץ') : files.length + L(' קבצים')) + '…');
      Promise.all(files.map(function (f) {
        var isPdf = /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name);
        return (isPdf ? LabParser.readPdf(f) : f.text()).then(function (t) { return addDoc(f.name, t, isPdf); },
          function (e) { return { name: f.name, ok: false, error: (e && e.name) || 'Error' }; });
      })).then(report);
      file.value = '';
    };
    document.getElementById('labparse').onclick = function () { report([addDoc(L('טקסט שהודבק'), document.getElementById('labtext').value, false)]); };
    drawDocs();
    // תגיות תאריך גם בטעינה מחדש של הטופס (לא רק מיד אחרי העלאה)
    markFromFile(Object.keys(data.labDates || {}).filter(function (id) { return data.labVals && String(data[id]) === data.labVals[id]; }));
  }

  // ---------- ייבוא מ-Garmin ----------

  function wireGarmin() {
    var file = document.getElementById('garminfile'); if (!file) return;
    var hrvOffer = null;
    var out = document.getElementById('garminresult');
    function msg(html, cls) { out.className = 'impres ' + (cls || ''); out.innerHTML = html; }
    function fmtD(d) { return d ? L(' (עד ') + d.toLocaleDateString(LANGS[LANG].locale) + ')' : ''; }
    // HRV מהשעון: מגמה בלבד. נוסף רק בלחיצה, כממוצע שבועי, ולא נכנס לחישוב התוחלת.
    function offerHrv(weeks) {
      var box = document.createElement('div'); box.className = 'hrvoffer';
      box.innerHTML = L('<p>נמצאו בקובץ ') + weeks.length + L(' שבועות של HRV בשינה. אפשר להוסיף אותם <b>כמגמה בלבד</b>: בלי השוואה לממוצע ובלי השפעה על התוצאה. ערכי HRV משתנים בין מכשירים ואינם ניתנים להשוואה בין שעונים.</p>') +
        L('<button type="button" class="btn ghost" id="hrvadd">הוספת מגמת HRV</button>') + ' <span class="small" id="hrvmsg" aria-live="polite"></span>';
      out.appendChild(box);
      box.querySelector('#hrvadd').onclick = function () {
        data.labDocs = (data.labDocs || []).filter(function (d) { return d.source !== 'garmin-hrv'; });
        weeks.forEach(function (w) { data.labDocs.push({ name: 'Garmin HRV', source: 'garmin-hrv', manual: true, date: w.date, found: [{ id: 'hrv', label: 'HRV', unit: '', value: w.v, line: '' }], other: [] }); });
        save(); this.disabled = true; box.querySelector('#hrvmsg').textContent = L('נוספה מגמת HRV. היא תופיע במסך התוצאה.');
      };
    }
    file.onchange = function () {
      if (!file.files.length) return;
      msg(L('קורא את הקובץ… בקובץ ייצוא גדול זה יכול לקחת כמה שניות.'));
      GarminImport.importFiles(file.files).then(function (r) {
        var parts = [];
        if (r.rhr !== undefined) {
          data.rhr = String(r.rhr); document.getElementById('f_rhr').value = r.rhr;
          parts.push(L('דופק במנוחה: <b dir="ltr">') + r.rhr + L('</b>, ממוצע של ') + r.rhrDays + L(' הימים האחרונים שנמדדו') + fmtD(r.rhrDate));
        }
        if (r.vo2 !== undefined) {
          data.vo2max = String(r.vo2); document.getElementById('f_vo2max').value = r.vo2;
          parts.push('VO2max: <b dir="ltr">' + r.vo2 + L('</b>, המדידה האחרונה') + fmtD(r.vo2Date));
        }
        save();
        if (r.hrvWeeks && r.hrvWeeks.length >= 3) hrvOffer = r.hrvWeeks;
        if (parts.length) msg(L('<b>יובא מהקובץ ומולא בטופס:</b><ul><li>') + parts.join('</li><li>') + '</li></ul>' +
          (parts.length < 2 ? L('<p>הנתון השני לא נמצא בקובץ; אפשר להזין אותו ידנית.</p>') : ''), 'ok');
        if (hrvOffer) offerHrv(hrvOffer);
        else msg(L('לא נמצאו בקובץ דופק במנוחה או VO2max (נקראו ') + r.filesRead + L(' קבצים). אפשר להעתיק את שני הנתונים ידנית מאפליקציית Garmin Connect.'), 'warn');
      }).catch(function () {
        msg(L('לא הצלחתי לקרוא את הקובץ. ודאו שזה קובץ ה-ZIP המקורי מגרמין, או קובצי JSON / CSV מתוכו.'), 'warn');
      });
      file.value = '';
    };
  }

  // ---------- מגמות בבדיקות הדם ----------

  var TREND_DIR = { tc: -1, ldl: -1, tg: -1, glucose: -1, hba1c: -1, crp: -1, creatinine: -1, ggt: -1, acr: -1, rdw: -1, hdl: 1, albumin: 1 };

  function spark(vals, cls) {
    var W = 110, H = 30, p = 4, min = Math.min.apply(null, vals), max = Math.max.apply(null, vals), span = max - min || 1;
    var pts = vals.map(function (v, i) { return [p + i * (W - 2 * p) / (vals.length - 1), H - p - (v - min) / span * (H - 2 * p)]; });
    var col = cls === 'pos' ? 'var(--pos)' : cls === 'neg' ? 'var(--neg)' : 'var(--muted)';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="spark" aria-hidden="true"><polyline fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" points="' +
      pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '"/>' +
      pts.map(function (q) { return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="2.5" fill="' + col + '"/>'; }).join('') + '</svg>';
  }

  /** ערכים שנמצאו במסמכים ואינם חלק מהמודל — הערך העדכני ביותר לכל בדיקה. אותה בדיקה עם שמות שונים במעבדות שונות נספרת פעם אחת. ערך ישן (מעל 24 חודשים) מסומן ואינו נספר כחריג */
  function otherKey(name) {
    var n = String(name).toLowerCase();
    if (/\balt\b|\bgpt\b/.test(n)) return 'alt';
    if (/\bast\b|\bgot\b/.test(n)) return 'ast';
    return n.replace(/[^a-z0-9֐-׿]+/g, ' ').trim();
  }
  function othersHTML() {
    var docs = (data.labDocs || []).slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? -1 : 1; });
    var map = {}, cut = LabParser.monthsBefore(todayISO(), 24);
    docs.forEach(function (d) { (d.other || []).forEach(function (o) { map[otherKey(o.name)] = { o: o, date: d.date, old: !!d.date && d.date < cut }; }); });
    var list = Object.keys(map).map(function (k) { return map[k]; });
    if (!list.length) return '';
    var rank = { high: 0, low: 0, ok: 1 };
    list.sort(function (a, b) { return (a.old ? 2 : 0) + rank[a.o.status] - ((b.old ? 2 : 0) + rank[b.o.status]); });
    var out = list.filter(function (x) { return x.o.status !== 'ok' && !x.old; }).length, oldN = list.filter(function (x) { return x.old; }).length;
    return L('<h3>ערכים נוספים מהבדיקות</h3><details class="others"') + (out ? ' open' : '') + '><summary>' + list.length + L(' ערכים נוספים נמצאו במסמכים') +
      (out ? L(', מתוכם <b class="neg">') + out + L(' מחוץ לטווח</b>') : L(', כולם בטווח')) + (oldN ? L('. ערכים ישנים (מעל 24 חודשים) מסומנים ואינם נספרים.') : '') + '</summary>' +
      L('<p class="small muted">הערכים האלה אינם נכללים בחישוב תוחלת החיים. הטווח הוא זה שמופיע במסמך עצמו, והקריאה אוטומטית ועלולה לטעות; ערך מחוץ לטווח הוא סיבה לשאול את הרופא או הרופאה, לא אבחנה.</p>') +
      list.map(function (x) {
        var o = x.o, st = x.old ? L('<span class="chip">ערך ישן</span>') : o.status === 'ok' ? L('<span class="chip">בטווח</span>') : '<span class="chip bad">' + (o.status === 'high' ? L('גבוה') : L('נמוך')) + '</span>';
        return '<div class="orow"' + (x.old ? ' style="opacity:.6"' : '') + '><span class="oname" dir="auto">' + esc(o.name) + (x.date ? ' <span class="small muted" dir="ltr">' + esc(heDate(x.date)) + '</span>' : '') + '</span><b dir="ltr">' + o.value + '</b><span class="small muted" dir="ltr">' + o.lo + ' – ' + o.hi + '</span>' + st + '</div>';
      }).join('') + '</details>';
  }

  function shortDate(iso) { var p = String(iso).split('-'); return p[1] + '/' + p[0].slice(2); }

  /** גרף של מדד אחד על ציר תאריכים אמיתי (המרחק בין נקודות לפי הזמן), עם קו מגמה משלוש נקודות וקו הגבול כשמוגדר. */
  function trendChart(id, pts, cls) {
    var W = 190, H = 70, pl = 6, pr = 6, pt = 8, pb = 16, lim = Trends.METRICS[id] && Trends.METRICS[id].limits;
    var t0 = Date.parse(pts[0].date + 'T00:00:00Z'), t1 = Date.parse(pts[pts.length - 1].date + 'T00:00:00Z'), tspan = (t1 - t0) || 1;
    var vals = pts.map(function (p) { return p.v; });
    if (lim) { if (lim.hi !== undefined) vals.push(lim.hi); if (lim.lo !== undefined) vals.push(lim.lo); }
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), sp = (mx - mn) || 1;
    function x(d) { return pl + (Date.parse(d + 'T00:00:00Z') - t0) / tspan * (W - pl - pr); }
    function y(v) { return pt + (1 - (v - mn) / sp) * (H - pt - pb); }
    var col = cls === 'pos' ? 'var(--pos)' : cls === 'neg' ? 'var(--neg)' : 'var(--muted)', s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="tchart" role="img" aria-label="' + esc(shortDate(pts[0].date) + ' – ' + shortDate(pts[pts.length - 1].date)) + '">';
    if (lim) ['hi', 'lo'].forEach(function (k) { if (lim[k] !== undefined) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(lim[k]).toFixed(1) + '" y2="' + y(lim[k]).toFixed(1) + '" stroke="var(--neg)" stroke-width="1" stroke-dasharray="4 3" opacity=".7"/>'; });
    if (pts.length >= 3) {
      var ln = Trends.line(pts); if (ln) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(ln.y0).toFixed(1) + '" y2="' + y(ln.y0 + ln.slope * (t1 - t0) / 31557600000).toFixed(1) + '" stroke="' + col + '" stroke-width="1.5" stroke-dasharray="2 3" opacity=".8"/>';
    }
    s += '<polyline fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" points="' + pts.map(function (p) { return x(p.date).toFixed(1) + ',' + y(p.v).toFixed(1); }).join(' ') + '"/>';
    pts.forEach(function (p) { s += '<circle cx="' + x(p.date).toFixed(1) + '" cy="' + y(p.v).toFixed(1) + '" r="3" fill="' + col + '"><title>' + esc(p.v + ' · ' + heDate(p.date)) + '</title></circle>'; });
    s += '<text x="' + pl + '" y="' + (H - 3) + '" font-size="9" fill="var(--muted)">' + shortDate(pts[0].date) + '</text><text x="' + (W - pr) + '" y="' + (H - 3) + '" font-size="9" text-anchor="end" fill="var(--muted)">' + shortDate(pts[pts.length - 1].date) + '</text>';
    return s + '</svg>';
  }

  function trendItems(dates) {
    var ids = LabParser.TESTS.map(function (T) { return T.id; }).concat(bodyMetrics().map(function (b) { return b.id; })), items = [];
    ids.forEach(function (id) {
      var pts = dates.filter(function (d) { return d.values[id] !== undefined; }).map(function (d) { return { date: d.date, v: d.values[id] }; });
      if (pts.length < 2) return;
      var m = metricInfo(id), TM = Trends.METRICS[id], first = pts[0].v, last = pts[pts.length - 1].v, it = { id: id, label: m.label, unit: m.unit || '', pts: pts, n: pts.length };
      if (TM && (TM.rcvPct !== undefined || TM.rcvAbs !== undefined)) {
        var a = Trends.analyze(id, pts), g = Trends.goodness(id, a); it.a = a;
        it.cls = g > 0 ? 'pos' : g < 0 ? 'neg' : '';
        if (a.status === 'stable') it.word = L('יציב');
        else {
          var amt = TM.rcvAbs !== undefined ? fmt(Math.abs(a.change)) + ' ' + it.unit : Math.round(Math.abs(a.change) / Math.abs(first) * 100) + '%';
          it.word = (a.status === 'rising' ? L('עלייה') : L('ירידה')) + L(' של ') + amt;
          if (a.n >= 3) it.rate = L('בערך ') + signed(Math.round(a.slope * 10) / 10) + ' ' + it.unit + L(' לשנה');
        }
        if (a.near) it.alert = a.near === 'hi' ? L('הערך עולה ומתקרב לגבול העליון של הטווח, כדאי לבדוק עם הרופא או הרופאה.') : L('הערך יורד ומתקרב לגבול התחתון של הטווח, כדאי לבדוק עם הרופא או הרופאה.');
        it.rank = a.near ? 0 : a.status === 'stable' ? 2 : 1;
        it.est = TM.verified === false;
      } else {
        // מדד בלי סף רעש מוגדר: השוואה פשוטה כמו קודם (סף 3%), בלי התראות
        var rel = first ? (last - first) / Math.abs(first) : 0, dir = TREND_DIR[id] || 0;
        it.cls = Math.abs(rel) < 0.03 || !dir ? '' : (rel * dir > 0 ? 'pos' : 'neg');
        it.word = Math.abs(rel) < 0.03 ? L('יציב') : (rel > 0 ? L('עלייה') : L('ירידה')) + L(' של ') + Math.round(Math.abs(rel) * 100) + '%';
        it.rank = Math.abs(rel) < 0.03 ? 2 : 1;
      }
      items.push(it);
    });
    return items.sort(function (a, b) { return a.rank - b.rank; });
  }

  function trendsHTML(inp, r) {
    var dates = labsByDate().filter(function (d) { return d.date; }); // מגמה בלי תאריכים מטעה: בדיקה בלי תאריך לא נכנסת
    if (dates.length < 2) return '';
    var items = trendItems(dates), rows = '';
    if (!items.length) return '';
    var better = items.filter(function (i) { return i.cls === 'pos'; }).length, worse = items.filter(function (i) { return i.cls === 'neg'; }).length;
    var steady = items.length - better - worse;
    items.forEach(function (it) {
      var first = it.pts[0].v, last = it.pts[it.pts.length - 1].v;
      rows += '<div class="trowwrap"><div class="trow"><div class="name">' + esc(it.label) + '<div class="det"><span dir="ltr">' + dlabel(it.pts[0].date) + ' – ' + dlabel(it.pts[it.pts.length - 1].date) + '</span> · ' + it.n + L(' מדידות') + '</div></div>' +
        '<div dir="ltr">' + trendChart(it.id, it.pts, it.cls) + '</div>' +
        '<div class="tval"><span dir="ltr">' + first + ' → ' + last + ' ' + esc(it.unit) + '</span><div class="det ' + it.cls + '">' + it.word + '</div>' + (it.rate ? '<div class="det">' + it.rate + '</div>' : '') + '</div></div>' +
        (it.alert ? '<div class="talert">' + it.alert + '</div>' : '') + '</div>';
    });
    var anyEst = items.some(function (i) { return i.est; });

    // ההערכה לפי כל בדיקה: משתנים רק הערכים שנמדדו בכל התאריכים, וכל השאר קבוע
    var common = Object.keys(dates[0].values).filter(function (id) { return dates.every(function (d) { return d.values[id] !== undefined; }); });
    var est = '';
    if (common.length) {
      var ages = dates.map(function (d) {
        var x = Object.assign({}, inp);
        common.forEach(function (id) { x[id] = d.values[id]; });
        return LifeModel.estimate(x);
      });
      var diff = ages[ages.length - 1] - ages[0];
      // כשכל ההערכות זהות כי הגורמים כבר ברצפה, שורת מספרים זהים נראית כמו תקלה: מציגים רק את ההסבר
      var flatFloor = ages.every(function (a) { return Math.abs(a - ages[0]) < 0.05; }) && LifeModel.limitsOf(inp).lower;
      est = flatFloor ? '<div class="trendest"><div>' + L('הגורמים שהזנת טובים עד כדי כך שהמודל מגיע לגבול התחתון של הסיכון, ולכן שינויים בערכי הבדיקות לא משנים את ההערכה. זה לא אומר שהבדיקות לא חשובות.') + '</div></div>' : L('<div class="trendest"><div class="small muted">ההערכה לפי כל בדיקה, בגילך הנוכחי וכשכל שאר הנתונים קבועים</div><div class="estrow">') +
        dates.map(function (d, i) { return '<div><b>' + fmt(ages[i]) + '</b><span>' + dlabel(d.date) + '</span></div>'; }).join('<i aria-hidden="true">←</i>') + '</div>' +
        '<div>' + (Math.abs(diff) < 0.05 ? (LifeModel.limitsOf(inp).lower ? L('הגורמים שהזנת טובים עד כדי כך שהמודל מגיע לגבול התחתון של הסיכון, ולכן שינויים בערכי הבדיקות לא משנים את ההערכה. זה לא אומר שהבדיקות לא חשובות.') : L('הבדיקות לא שינו את ההערכה.')) : L('השינוי בבדיקות ') + (diff > 0 ? L('הוסיף') : L('הוריד')) +
          ' <b class="' + (diff > 0 ? 'pos' : 'neg') + '" dir="ltr">' + signed(diff) + L('</b> שנים להערכה.')) + '</div></div>';
    }
    return L('<h3>מגמות בבדיקות ובמדידות</h3><p class="small muted">השוואה בין ') + dates.length + L(' תאריכים. ירוק מסמן שינוי לכיוון שקשור בסיכון נמוך יותר, אדום לכיוון ההפוך. שינוי קטן מרעש המדידה של אותה בדיקה מוצג כיציב, גם אם המספר זז. הקווים האדומים המקווקווים בגרפים הם גבולות טווח מקובלים, וקו מקווקו בצבע המדד הוא קו המגמה משלוש מדידות ומעלה.</p>') +
      '<p class="trsum">' + L('לכיוון שקשור בסיכון נמוך יותר: ') + '<b class="pos">' + better + '</b> · ' + L('לכיוון ההפוך: ') + '<b class="neg">' + worse + '</b> · ' + L('יציבים או בלי כיוון: ') + '<b>' + steady + '</b></p>' +
      rows + (anyEst ? L('<p class="small muted">הסף לשינוי אמיתי במשקל, בהיקף מותניים, בלחץ דם, בדופק ובמדד הכושר הוא הערכה שמרנית ולא נגזר ממאגר שונות ביולוגית. ההתראות הן הערכה סטטיסטית בלבד ואינן אבחנה או המלצת טיפול.</p>') : '') + backupHTML() + est;
  }

  function validate(s) {
    var ok = true, first = null;
    flat(s.fields).forEach(function (f) {
      var e = document.getElementById('e_' + f.id); if (!e) return;
      var msg = '';
      if (f.showIf && !f.showIf()) { e.textContent = ''; return; }
      if (f.type === 'num') {
        var raw = data[f.id], n = num(raw);
        if (f.required && n === undefined) msg = L('שדה חובה');
        else if (raw !== undefined && String(raw).trim() !== '' && n === undefined) msg = L('יש להזין מספר');
        else if (n !== undefined && (n < f.min || n > f.max)) msg = L('הערך צריך להיות בין ') + f.min + L(' ל-') + f.max;
        if (f.id === 'quitAge' && n !== undefined && num(data.age) !== undefined && n > num(data.age)) msg = L('גיל ההפסקה לא יכול להיות גבוה מהגיל שלך');
      } else if (f.type === 'choice' && f.required && !data[f.id]) msg = L('יש לבחור אחת מהאפשרויות');
      else if (f.type === 'person') {
        var p = data[f.id];
        if (p && p.status && p.age !== undefined && (p.age < 0 || p.age > 120)) msg = L('הגיל צריך להיות בין 0 ל-120');
      }
      e.textContent = msg;
      if (msg) { ok = false; first = first || e; }
    });
    if (first) first.parentNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return ok;
  }

  // ---------- איסוף הקלט למודל ----------

  var staleLabs = [], expiredLabs = [], undatedLabs = [];
  function collect() {
    var inp = { country: data.country, sex: data.sex, age: num(data.age) };
    ['height', 'weight', 'eduYears', 'quitAge', 'fruitveg', 'sbp', 'tc', 'hdl', 'ldl', 'glucose', 'hba1c', 'creatinine', 'crp', 'albumin', 'alp', 'wbc', 'lymph', 'mcv', 'rdw', 'waist', 'sitting', 'rhr', 'vo2max', 'dbp', 'tg', 'ggt', 'acr', 'lpa']
      .forEach(function (k) { inp[k] = num(data[k]); });
    ['smoking', 'alcohol', 'activity', 'walkPace', 'sleep', 'lonely', 'isolated', 'diabetes', 'famHeart', 'srh', 'marital'].forEach(function (k) { inp[k] = data[k] || undefined; });
    // גיל ביולוגי: כל תשעת הערכים צריכים להיות מחלון של 12 חודשים. ערך שהוקלד ידנית (שונה מהערך מהקובץ) נחשב עדכני.
    // תוקף מול היום: ערך בדיקה שתאריכו ידוע ומוקדם מ-24 חודשים לא נכנס לחישוב בכלל (גם לא גיל ביולוגי).
    expiredLabs = LabParser.expiredValues(data, todayISO(), 24);
    expiredLabs.forEach(function (x) { inp[x.id] = undefined; });
    undatedLabs = LabParser.undatedValues(data);
    var expiredIds = expiredLabs.map(function (x) { return x.id; });
    var ph = ['albumin', 'creatinine', 'glucose', 'crp', 'lymph', 'mcv', 'rdw', 'alp', 'wbc'], dated = [], ref = '';
    ph.forEach(function (k) {
      if (expiredIds.indexOf(k) >= 0) return;
      var d = data.labDates && data.labDates[k];
      if (d && data.labVals && String(data[k]) === data.labVals[k]) { dated.push({ id: k, date: d }); if (d > ref) ref = d; }
    });
    staleLabs = [];
    if (ref) { var cut = (parseInt(ref.slice(0, 4), 10) - 1) + ref.slice(4); dated.forEach(function (x) { if (x.date < cut) staleLabs.push(x); }); }
    inp.phenoExclude = staleLabs.map(function (x) { return x.id; });
    inp.conditions = data.conditions || [];
    inp.mother = data.mother; inp.father = data.father;
    // סבים וסבתות: הזנה לכל אחד בנפרד, או (כקיצור) שאלה אחת על הגיל הממוצע.
    var gpa = num(data.gpAvg);
    // קודם הזנה לכל אחד בנפרד (לפחות שניים עם גיל); אחרת התשובה הממוצעת
    var gps = [data.gp0, data.gp1, data.gp2, data.gp3].filter(function (g) { return g && g.status && num(g.age) !== undefined; });
    inp.grandparents = gps.length >= 2 ? gps
      : gpa !== undefined ? [{ status: 'dead', age: gpa, cause: 'natural' }, { status: 'dead', age: gpa, cause: 'natural' }] : gps;
    return inp;
  }

  // ---------- מסך התוצאה ----------

  // רוחב התרשים בפיקסלים אמיתיים, כדי שהטקסט לא יתכווץ במסכים צרים
  function chartW() { return Math.max(280, Math.min(680, app.clientWidth - 50)); }

  function rangeChart(r) {
    var p = r.personal, W = chartW(), H = 92, padX = 24;
    var lo = Math.floor(Math.min(p.p10, r.baseline.expectedAge) / 5) * 5 - 5, hi = Math.ceil(Math.max(p.p90, r.baseline.expectedAge) / 5) * 5 + 5;
    function x(a) { return padX + (a - lo) / (hi - lo) * (W - 2 * padX); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + L('" role="img" aria-label="טווח גילים: 80% מהמקרים בין ') + Math.round(p.p10) + L(' ל-') + Math.round(p.p90) + '">';
    s += '<rect x="' + padX + '" y="30" width="' + (W - 2 * padX) + '" height="18" rx="9" fill="var(--track)"/>';
    s += '<rect x="' + x(p.p10) + '" y="30" width="' + (x(p.p90) - x(p.p10)) + '" height="18" rx="9" fill="var(--accent)" opacity=".3"/>';
    s += '<rect x="' + x(p.p25) + '" y="30" width="' + (x(p.p75) - x(p.p25)) + '" height="18" rx="9" fill="var(--accent)"/>';
    s += '<line x1="' + x(p.expectedAge) + '" x2="' + x(p.expectedAge) + '" y1="22" y2="56" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>';
    s += '<text x="' + x(p.expectedAge) + '" y="15" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:14px">' + fmt(p.expectedAge) + '</text>';
    for (var a = lo; a <= hi; a += 5) s += '<text x="' + x(a) + '" y="80" text-anchor="middle">' + a + '</text><line x1="' + x(a) + '" x2="' + x(a) + '" y1="60" y2="65" stroke="var(--line)"/>';
    return s + '</svg>';
  }

  function survivalChart(r) {
    var W = chartW(), H = W < 450 ? 240 : 300, PL = 46, R = 12, T = 12, B = 34, a0 = r.age, a1 = 110;
    function x(a) { return PL + (a - a0) / (a1 - a0) * (W - PL - R); }
    function y(p) { return T + (1 - p) * (H - T - B); }
    function path(curve) {
      var d = '';
      for (var i = 0; i < curve.length && a0 + i <= a1; i++) d += (i ? 'L' : 'M') + x(a0 + i).toFixed(1) + ' ' + y(curve[i]).toFixed(1);
      return d;
    }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + L('" role="img" aria-label="עקומת הישרדות: הסיכוי להגיע לכל גיל">');
    [0, 0.25, 0.5, 0.75, 1].forEach(function (p) {
      s += '<line x1="' + PL + '" x2="' + (W - R) + '" y1="' + y(p) + '" y2="' + y(p) + '" stroke="var(--line)"/>' +
        '<text x="' + (PL - 8) + '" y="' + (y(p) + 4) + '" text-anchor="end">' + Math.round(p * 100) + '%</text>';
    });
    for (var a = Math.ceil(a0 / 10) * 10; a <= a1; a += 10) s += '<text x="' + x(a) + '" y="' + (H - 10) + '" text-anchor="middle">' + a + '</text>';
    s += '<path d="' + path(r.baseline.curve) + '" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="6 5"/>';
    s += '<path d="' + path(r.personal.curve) + '" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>';
    return s + '</svg>';
  }

  function factorRows(r) {
    var list = r.contributions;
    if (!list.length) return L('<p class="muted">לא הוזנו נתונים מעבר לגיל, מין ומדינה, ולכן ההערכה זהה לממוצע. חזרו לטופס והוסיפו פרטים כדי לקבל הערכה אישית.</p>');
    var max = Math.max.apply(null, list.map(function (c) { return Math.abs(c.years); }).concat([0.5]));
    function row(c) {
      var w = Math.abs(c.years) / max * 50, pos = c.years >= 0;
      var cls = Math.abs(c.years) < 0.05 ? '' : pos ? 'pos' : 'neg';
      var bar = '<div class="bar ' + (pos ? 'pos' : 'neg') + '" style="' + (pos ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(1) + '%"></div>';
      return '<div class="frow"><div class="name">' + esc(c.label) + '<div class="det">' + esc(c.detail) + '</div></div>' +
        '<div class="track">' + bar + '</div><div class="val ' + cls + '">' + signed(c.years) + L(' שנים</div></div>');
    }
    // גורמים עם השפעה זניחה (פחות מ-0.15 שנה, כלומר מוצגים כ-0.0 או 0.1) מקופלים, כדי לא להציף את הרשימה
    var big = list.filter(function (c) { return Math.abs(c.years) >= 0.15; }), small = list.filter(function (c) { return Math.abs(c.years) < 0.15; });
    if (!small.length || !big.length) return list.map(row).join('');
    return big.map(row).join('') + '<details class="frowmore"><summary>' + (small.length === 1 ? L('גורם אחד עם השפעה קטנה (עד 0.1 שנה)') : small.length + L(' גורמים עם השפעה קטנה (עד 0.1 שנה כל אחד)')) + '</summary>' + small.map(row).join('') + '</details>';
  }

  // מפל: מהממוצע אל התוצאה שלך, גורם אחרי גורם, בקבוצות. הסכום שווה להפרש הכולל (גורמים קטנים מאוד מסוכמים לשורה אחת).
  var WF_GROUPS = [
    { t: L('הרגלים שאפשר לשנות'), ids: ['smoking', 'alcohol', 'activity', 'sleep', 'sitting', 'fruitveg', 'bmi', 'waist', 'fitness', 'rhr'] },
    { t: L('בדיקות ומדדים'), ids: ['bp', 'chol', 'tg', 'ggt', 'acr', 'bioage', 'cardiomet', 'srh'] },
    { t: L('חיים ורקע'), ids: ['marital', 'social', 'education'] }
  ];
  function waterfallHTML(r) {
    var list = r.contributions;
    if (!list.length) return factorRows(r);
    var avg = r.baseline.expectedAge, you = r.personal.expectedAge;
    var big = list.filter(function (c) { return Math.abs(c.years) >= 0.15; }), small = list.filter(function (c) { return Math.abs(c.years) < 0.15; });
    var groups = WF_GROUPS.map(function (g) { return { t: g.t, rows: big.filter(function (c) { return g.ids.indexOf(c.id) >= 0; }) }; });
    var known = {}; WF_GROUPS.forEach(function (g) { g.ids.forEach(function (i) { known[i] = 1; }); });
    var other = big.filter(function (c) { return !known[c.id]; });
    if (other.length) groups[1].rows = groups[1].rows.concat(other);
    groups.forEach(function (g) { g.rows.sort(function (a, b) { return Math.abs(b.years) - Math.abs(a.years); }); });
    if (small.length) {
      var sum = small.reduce(function (s, c) { return s + c.years; }, 0);
      groups[groups.length - 1].rows.push({ id: '_small', label: L('גורמים נוספים עם השפעה קטנה'), detail: small.map(function (c) { return c.label; }).join(', '), years: sum });
    }
    var run = avg, pts = [avg, you];
    groups.forEach(function (g) { g.rows.forEach(function (c) { c.from = run; run += c.years; c.to = run; pts.push(run); }); });
    var lo = Math.min.apply(null, pts) - 0.8, hi = Math.max.apply(null, pts) + 0.8;
    function w(v) { return ((v - lo) / (hi - lo) * 100).toFixed(2); }
    var s = '<div class="wf"><div class="wf-row base"><div class="wf-n">' + L('ממוצע') + '</div><div class="wf-t" dir="ltr"><div class="wf-bar tot" style="left:0;width:' + w(avg) + '%"></div></div><b class="wf-v" dir="ltr">' + fmt(avg) + '</b></div>';
    groups.forEach(function (g) {
      if (!g.rows.length) return;
      s += '<div class="wf-g">' + g.t + '</div>';
      g.rows.forEach(function (c) {
        var cl = c.years >= 0 ? 'pos' : 'neg', a = Math.min(c.from, c.to), b = Math.max(c.from, c.to);
        s += '<div class="wf-row"><div class="wf-n">' + esc(c.label) + (c.detail ? '<div class="det">' + esc(c.detail) + '</div>' : '') + '</div>' +
          '<div class="wf-t" dir="ltr"><div class="wf-bar ' + cl + '" style="left:' + w(a) + '%;width:' + Math.max(0.8, w(b) - w(a)).toFixed(2) + '%"></div></div>' +
          '<b class="wf-v ' + cl + '" dir="ltr">' + signed(c.years) + '</b></div>';
      });
    });
    return s + '<div class="wf-row res"><div class="wf-n">' + L('התוצאה שלך') + '</div><div class="wf-t" dir="ltr"><div class="wf-bar tot you" style="left:0;width:' + w(you) + '%"></div></div><b class="wf-v" dir="ltr">' + fmt(you) + '</b></div></div>';
  }

  // ---------- סימולטור "מה אם" ----------

  function fieldById(id) {
    for (var i = 0; i < STEPS.length; i++) { var fs = flat(STEPS[i].fields); for (var j = 0; j < fs.length; j++) if (fs[j].id === id) return fs[j]; }
  }

  /** השינויים האפשריים בהרגלים, עם ההשפעה של כל אחד בשנים. מחזיר רשימה ממוינת מהגדול לקטן. */
  function improvements(inp, r) {
    var c = [], bmi = inp.height && inp.weight ? inp.weight / Math.pow(inp.height / 100, 2) : null;
    function add(id, label, over) { c.push({ id: id, label: label, over: over }); }
    if (inp.smoking === 'current') add('smoking', L('להפסיק לעשן'), { smoking: 'former', quitAge: r.age });
    // מותניים בטווח התקין (WHO: פחות מ-94 ס"מ בגברים, 80 בנשים) עם BMI מתחת ל-30 מרמזים על מסת שריר, לא על עודף שומן
    var leanWaist = inp.waist !== undefined && inp.waist < (inp.sex === 'f' ? 80 : 94);
    if (bmi !== null && bmi > 25.5 && !(leanWaist && bmi < 30)) { var w = Math.round(24 * Math.pow(inp.height / 100, 2)); add('bmi', L('לרדת למשקל ') + w + L(' ק"ג (BMI 24)'), { weight: w }); }
    if (bmi !== null && bmi < 18.5) { var w2 = Math.round(20 * Math.pow(inp.height / 100, 2)); add('bmi', L('לעלות למשקל ') + w2 + L(' ק"ג (BMI 20)'), { weight: w2 }); }
    if (inp.activity === 'none' || inp.activity === 'low') add('activity', L('להגיע ל-150–300 דקות פעילות גופנית בשבוע'), { activity: 'rec' });
    else if (inp.activity === 'rec') add('activity', L('להגדיל את הפעילות ל-300–450 דקות בשבוע'), { activity: 'high' });
    if (inp.alcohol === 'mod' || inp.alcohol === 'heavy' || inp.alcohol === 'vheavy') add('alcohol', L('להפחית אלכוהול לעד 7 מנות בשבוע'), { alcohol: 'light' });
    if (inp.sleep === 'short' || inp.sleep === 'long') add('sleep', L('לישון 6 עד 9 שעות בלילה'), { sleep: 'normal' });
    if (inp.fruitveg !== undefined && inp.fruitveg < 5) add('fruitveg', L('לאכול 5 מנות פירות וירקות ביום'), { fruitveg: 5 });
    if (inp.sitting !== undefined && inp.sitting > 5.5) add('sitting', L('להפחית ישיבה ל-4–7 שעות ביום'), { sitting: 5.5 });
    if (inp.lonely === 'yes' || inp.isolated === 'rarely') add('social', L('לחזק קשרים חברתיים'), { lonely: inp.lonely && 'no', isolated: inp.isolated && 'weekly' });
    if (inp.sbp !== undefined && inp.sbp > 122) add('bp', L('להוריד לחץ דם סיסטולי ל-120'), inp.dbp !== undefined ? { sbp: 120, dbp: Math.min(inp.dbp, 80) } : { sbp: 120 });
    if (inp.tc !== undefined && inp.tc > 185) add('chol', L('להוריד כולסטרול כללי ל-180'), { tc: 180 });
    if (inp.vo2max === undefined && (inp.walkPace === 'slow' || inp.walkPace === 'average')) add('walkpace', L('לשפר את הכושר עד הליכה בקצב מהיר'), { walkPace: 'brisk' });
    var g = inp.glucose, h = inp.hba1c;
    if (inp.diabetes !== 'yes' && !(g >= 126) && !(h >= 6.5) && (g >= 100 || h >= 5.7)) {
      add('glucose', L('להחזיר את הסוכר בדם לטווח התקין'), { glucose: g !== undefined ? Math.min(g, 95) : undefined, hba1c: h !== undefined ? Math.min(h, 5.5) : undefined });
    }
    var base = r.personal.expectedAge;
    c.forEach(function (x) { x.gain = LifeModel.estimate(Object.assign({}, inp, x.over)) - base; });
    return c.filter(function (x) { return x.gain >= 0.1; }).sort(function (a, b) { return b.gain - a.gain; });
  }

  // ---------- מדריך: שינה, תזונה ולחץ ----------

  function guideHTML(inp, r) {
    if (typeof GUIDE === 'undefined') return '';
    var standalone = !inp; // דף המדריך העצמאי: בלי נתונים אישיים
    var gain = {}; if (!standalone) improvements(inp, r).forEach(function (x) { gain[x.id] = x.gain; });
    var sleepLbl = { short: L('פחות מ-6 שעות'), normal: L('6 עד 9 שעות'), long: L('מעל 9 שעות') };
    // שורה אישית לכל נושא, ודירוג: מה שרלוונטי לתשובות של המשתמש קודם
    var personal = standalone ? {} : {
      sleep: !inp.sleep ? { rank: 1, text: L('לא הזנת שעות שינה, ולכן הנושא הזה לא נכלל בהערכה שלך.') }
        : gain.sleep ? { rank: 2, text: L('דיווחת על שינה של ') + sleepLbl[inp.sleep] + L('. לפי החישוב, שינה של 6 עד 9 שעות שווה כ-<b class="pos" dir="ltr">') + signed(gain.sleep) + L('</b> שנים.') }
        : { rank: 0, text: L('דיווחת על שינה של ') + sleepLbl[inp.sleep] + L(', בטווח שהחישוב מניח.') },
      nutrition: inp.fruitveg === undefined ? { rank: 1, text: L('לא הזנת צריכת ירקות ופירות, ולכן הנושא הזה לא נכלל בהערכה שלך.') }
        : gain.fruitveg ? { rank: 2, text: L('דיווחת על ') + inp.fruitveg + L(' מנות ירקות ופירות ביום. הגעה לחמש מנות שווה לפי החישוב כ-<b class="pos" dir="ltr">') + signed(gain.fruitveg) + L('</b> שנים.') }
        : { rank: 0, text: L('דיווחת על חמש מנות ירקות ופירות ביום או יותר, וזה כבר המקסימום שהחישוב מביא בחשבון.') },
      stress: { rank: 1, text: L('הנושא הזה לא נכלל בחישוב, ולכן אין כאן הערכה בשנים.') }
    };
    var topics = GUIDE.map(function (g, i) { return { g: g, i: i, rank: (personal[g.id] || { rank: 1 }).rank }; })
      .sort(function (a, b) { return b.rank - a.rank || a.i - b.i; });

    return (standalone ? '' : L('<h3>מדריך: שינה, תזונה ולחץ</h3>')) +
      L('<p class="small muted">מידע כללי על שלושה נושאים שמשפיעים על הבריאות, עם מקורות לקריאה. זה אינו ייעוץ רפואי.') + (standalone ? '' : L(' הנושאים שרלוונטיים לתשובות שלך מופיעים קודם.')) + '</p>' +
      topics.map(function (t, k) {
        var g = t.g, p = personal[g.id];
        return '<details class="gtopic"' + (k === 0 ? ' open' : '') + '><summary>' + esc(g.title) +
          (p && p.rank === 2 ? L(' <span class="chip">כדאי לשים לב</span>') : '') + '</summary>' +
          (p ? '<div class="gpersonal">' + p.text + '</div>' : '') +
          '<p>' + esc(g.lead) + '</p>' +
          '<p class="small muted">' + esc(g.model) + '</p>' +
          '<ol class="gacts">' + g.actions.map(function (a) {
            return '<li><b>' + esc(a.t) + '</b><div>' + esc(a.h) + '</div></li>';
          }).join('') + '</ol>' +
          L('<div class="small"><b>מקורות לקריאה</b> (נפתחים בלשונית חדשה, ויוצאים מהאפליקציה):<ul class="gsrc">') +
          g.sources.map(function (s) { return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener noreferrer">' + esc(s.l) + '</a></li>'; }).join('') +
          '</ul></div></details>';
      }).join('');
  }

  // ---------- תוכנית פעולה: הצעדים הראשונים ----------

  // מתי כדאי לפנות לרופא/ה לפני כל דבר אחר. ספים לפי ההנחיות המקובלות.
  function referrals(inp, r) {
    var out = [], s = inp.sbp, d = inp.dbp, bpTxt = s && d ? s + '/' + d : String(s || d);
    if (s >= 180 || d >= 120) out.push(L('לחץ הדם שהזנת (') + bpTxt + L(') גבוה מאוד. כדאי לפנות לרופא או לרופאה בהקדם.'));
    else if (s >= 140 || d >= 90) out.push(L('לחץ הדם שהזנת (') + bpTxt + L(') בטווח של יתר לחץ דם. כדאי למדוד שוב בבית כמה ימים, ולהראות את התוצאות לרופא או לרופאת המשפחה.'));
    if (inp.diabetes !== 'yes' && (inp.glucose >= 126 || inp.hba1c >= 6.5)) out.push(L('ערך הסוכר שהזנת בטווח של סוכרת. אבחנה דורשת בדיקה חוזרת, ולכן כדאי לפנות לרופא או לרופאת המשפחה.'));
    if (inp.ldl >= 190 || (inp.ldl === undefined && inp.tc >= 300)) out.push(L('ערך הכולסטרול שהזנת גבוה מאוד, ומתאים לבירור של כולסטרול גבוה משפחתי. כדאי לפנות לרופא או לרופאת המשפחה.'));
    if (r.derived.egfr !== undefined && r.derived.egfr < 60) out.push(L('תפקוד הכליות המחושב (eGFR ') + Math.round(r.derived.egfr) + L(') נמוך מ-60. כדאי לחזור על הבדיקה ולהראות אותה לרופא או לרופאה.'));
    if (inp.acr >= 30) out.push(L('יש חלבון בשתן (מעל 30 מ"ג/ג). כדאי לחזור על הבדיקה ולהראות אותה לרופא או לרופאה.'));
    return out;
  }

  // צעד ראשון וקונקרטי לכל שינוי, והמדריך באתר שמרחיב עליו
  var FIRST = {
    smoking: [L('לקבוע תאריך הפסקה בשבועיים הקרובים, ולפנות לרופא או לרופאת המשפחה, או לקו לגמילה. טיפול תרופתי ותמיכה מעלים מאוד את סיכויי ההצלחה.'), 'habits'],
    bmi: [L('לרשום שבוע אחד מה אוכלים, בלי לשנות כלום. אחר כך להחליף משקה ממותק או חטיף אחד ביום במשהו פשוט יותר.'), 'nutrition'],
    activity: [L('הליכה מהירה של 30 דקות, חמישה ימים בשבוע. אפשר להתחיל ב-10 דקות אחרי כל ארוחה.'), 'movement'],
    walkpace: [L('בהליכה היומית, להגביר את הקצב עד שקשה לשיר אבל עדיין אפשר לדבר.'), 'movement'],
    alcohol: [L('לקבוע ימים קבועים בשבוע בלי אלכוהול, ולהחליף כוס אחת במים מוגזים.'), 'habits'],
    sleep: [L('שעת קימה קבועה כל יום, גם בסוף השבוע. אם הקושי נמשך, יש טיפול יעיל בלי תרופות (CBT-I).'), 'sleep'],
    fruitveg: [L('להוסיף ירק לכל ארוחה ופרי אחד כנשנוש. זה כבר ארבע מנות ביום.'), 'nutrition'],
    sitting: [L('לקום לשתיים-שלוש דקות כל חצי שעה עד שעה, למשל בכל שיחת טלפון.'), 'movement'],
    social: [L('לקבוע שיחה או מפגש קבועים עם אדם אחד, ביום ובשעה קבועים בשבוע.'), 'social'],
    bp: [L('למדוד לחץ דם בבית כמה ימים, לרשום ולהראות לרופא או לרופאת המשפחה.'), 'numbers'],
    chol: [L('לקבוע תור לרופא או לרופאת המשפחה כדי לדבר על הערכים. בינתיים, להחליף שומן מן החי בשמן זית ואגוזים.'), 'numbers'],
    glucose: [L('לוותר על משקאות ממותקים ולהוסיף הליכה של 10–15 דקות אחרי ארוחות. לחזור על הבדיקה בעוד כמה חודשים.'), 'sugar']
  };

  function planHTML(inp, r) {
    var refs = referrals(inp, r), all = improvements(inp, r);
    // פעילות גופנית היא הדרך המעשית לשפר את קצב ההליכה, ולכן כששניהם ברשימה מציגים רק אותה
    var hasAct = all.some(function (x) { return x.id === 'activity'; });
    var top = all.filter(function (x) { return !(hasAct && x.id === 'walkpace'); }).slice(0, 3);
    var arrow = LANGS[LANG].dir === 'rtl' ? ' ←' : ' →';
    var h = L('<div class="plan"><h3>הצעדים הראשונים שלך</h3>');
    if (refs.length) {
      h += L('<div class="planref"><b>לפני הכול: שווה לדבר עם רופא או רופאה</b><ul>') + refs.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    }
    if (top.length) {
      h += L('<p class="small muted">שלושת השינויים שהמודל מעריך שישפיעו אצלך הכי הרבה, ולכל אחד צעד ראשון שאפשר להתחיל כבר השבוע.</p><ol class="plansteps">') +
        top.map(function (x) {
          var f = FIRST[x.id] || ['', 'numbers'];
          return '<li><div class="imptop"><span class="implbl">' + esc(x.label) + '</span><b class="pos" dir="ltr">' + signed(x.gain) + L(' שנים</b></div>') +
            (f[0] ? '<div class="planfirst">' + esc(f[0]) + '</div>' : '') +
            '<a class="small" href="' + SiteURL('topic', f[1]) + '">' + L('למדריך המלא ולרשימת הצעדים') + arrow + '</a></li>';
        }).join('') + '</ol>';
    } else {
      h += L('<p>לפי מה שהזנת, ההרגלים שלך כבר בטווח הטוב, ואין שינוי שהמודל מעריך שיוסיף יותר מעשירית שנה. הצעד הבא: לשמור עליהם, ולבדוק את המספרים שלך (לחץ דם, סוכר ושומנים) פעם בשנה.</p>') +
        '<a class="small" href="' + SiteURL('topic', 'numbers') + '">' + L('למדריך: המספרים שלך') + arrow + '</a>';
    }
    return h + '</div>';
  }

  // איורי קו סכמטיים לדוגמאות התרגילים בכרטיס האימונים. דמות מקלות, בלי טקסט בתוך התמונה; הכיתוב נשלף מ-L().
  var EXFIG = {
    sit: '<circle cx="34" cy="20" r="7"/><path d="M34 28V54L52 54V80M34 34L48 44"/><path class="ctx" d="M22 30V56H46M24 56V82M44 56V82"/><circle cx="100" cy="16" r="7"/><path d="M100 24V52L96 82M100 52L104 82M100 30L116 38"/><path class="ctx" d="M62 48H78M73 43L78 48L73 53"/>',
    wall: '<circle cx="94" cy="25" r="7"/><path d="M30 82L90 36M90 36L111 40"/><path class="ctx" d="M114 8V82M10 82H110"/>',
    bridge: '<circle cx="12" cy="71" r="6"/><path d="M20 74L92 36L106 80M22 77L50 78"/><path class="ctx" d="M6 82H118"/>',
    row: '<circle cx="50" cy="28" r="7"/><path d="M50 36V76H100M50 44L38 52L54 58"/><path class="ctx" d="M100 74L54 58" stroke-dasharray="4 4"/><path class="ctx" d="M6 82H118"/>',
    leg: '<circle cx="60" cy="16" r="7"/><path d="M60 24V52L60 82M60 52L76 58L74 74M60 32L98 40"/><path class="ctx" d="M102 28V82"/>',
    heel: '<circle cx="66" cy="16" r="7"/><path d="M66 24V52L52 82M66 52L64 82M66 34L46 38M66 34L86 38M50 82H62M64 82H76"/><path class="ctx" d="M6 82H118"/>'
  };
  var EXIMG = { sit: [455, 560], wall: [560, 533], bridge: [560, 245], row: [560, 398], leg: [492, 560], heel: [499, 560] }; // איורים חדשים (img/ex-*.webp)
  function exFig(key, cap) {
    if (EXIMG[key]) return '<figure class="exfig"><img src="/img/ex-' + key + '.webp" width="' + EXIMG[key][0] + '" height="' + EXIMG[key][1] + '" alt="' + esc(cap) + '" loading="lazy"><figcaption>' + esc(cap) + '</figcaption></figure>';
    return '<figure class="exfig"><svg viewBox="0 0 120 90" role="img" aria-label="' + esc(cap) + '" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + EXFIG[key] + '</svg><figcaption>' + esc(cap) + '</figcaption></figure>';
  }

  // נקודת התחלה לאימונים לפי גיל ורמת הפעילות שהוזנה. הכמויות (150–300 דקות, שני ימי כוח, איזון וכוח בשלושה ימים מגיל 65)
  // הן של WHO 2020 (Bull); דוגמאות התרגילים הן הצעות כלליות. בכוונה לא תכנית אישית ולא ייעוץ רפואי.
  function trainingHTML(inp) {
    var a = inp.age, act = inp.activity, old = a >= 65, meds = data.meds || [];
    var chronic = inp.diabetes === 'yes' || meds.indexOf('bp') >= 0 || inp.sbp >= 140 || inp.dbp >= 90;
    var arrow = LANGS[LANG].dir === 'rtl' ? ' ←' : ' →';
    var li = function (t) { return '<li>' + esc(t) + '</li>'; };
    var aer = act === 'high' || act === 'vhigh'
      ? L('אירובי: הנפח שלך כבר מעל המינימום המומלץ. אין צורך להגדיל אותו, ועדיף לשים לב לשני הסעיפים הבאים.')
      : act === 'rec'
        ? L('אירובי: להמשיך ב-150–300 דקות בשבוע של פעילות בעצימות בינונית, למשל הליכה מהירה חמישה ימים בשבוע.')
        : L('אירובי: להתחיל בשלוש הליכות של 10–15 דקות בשבוע, ולהוסיף כמה דקות מדי שבוע או שבועיים, עד 150 דקות בשבוע בעצימות בינונית.');
    var items = [aer,
      L('כוח: לפחות שני ימים בשבוע, לכל קבוצות השרירים הגדולות, בעצימות בינונית ומעלה. אפשר גם בלי משקולות: קימה וישיבה מכיסא, שכיבות סמיכה על קיר או שולחן, גשר עכוז, חתירה עם גומיית התנגדות.')];
    if (old) items.push(L('איזון: מגיל 65 כדאי לשלב פעילות מגוונת שמדגישה איזון וכוח, בשלושה ימים בשבוע לפחות. למשל עמידה על רגל אחת ליד משענת, הליכה עקב-אגודל, וקימה מכיסא בלי עזרת הידיים.'));
    return L('<div class="tests train"><h3>נקודת התחלה לאימונים</h3><p class="small muted">לפי הגיל והפעילות שהזנת. הכמויות הן של ארגון הבריאות העולמי (2020); הדוגמאות הן הצעות כלליות, לא תכנית אישית.</p><ul>') +
      items.map(li).join('') + '</ul>' +
      '<details class="exfigs"><summary>' + L('איורים לדוגמאות') + '</summary><div class="exgrid">' +
        exFig('sit', L('קימה וישיבה מכיסא')) + exFig('wall', L('שכיבות סמיכה על קיר')) + exFig('bridge', L('גשר עכוז')) + exFig('row', L('חתירה עם גומיית התנגדות')) +
        (old ? exFig('leg', L('עמידה על רגל אחת ליד משענת')) + exFig('heel', L('הליכה עקב-אגודל')) : '') +
        '</div>' + L('<p class="small muted">איורים סכמטיים, לא הדרכה לביצוע. אם משהו לא ברור או כואב, שווה לשאול מאמן או מאמנת או פיזיותרפיסט או פיזיותרפיסטית.</p>') + '</details>' +
      chairTestHTML(a) +
      (chronic ? L('<p class="small">יש לך מצב כרוני (סוכרת או לחץ דם), ולכן כדאי לשאול את הרופא או הרופאה איזו עצימות מתאימה לך לפני שמגבירים.</p>') : '') +
      L('<p class="small muted">כאב בחזה, סחרחורת או קוצר נשימה חריג באמצע מאמץ הם סימן לעצור ולפנות לרופא או לרופאה. זה מידע כללי ולא ייעוץ רפואי.</p>') +
      '<a class="small" href="' + SiteURL('topic', 'movement') + '">' + L('למדריך: תנועה וכושר') + arrow + '</a></div>';
  }

  // בדיקה עצמית של כוח הרגליים (28.11.2026, החלטת דן): מבחן קימה מכיסא ל-30 שניות. לא נכנס לחישוב.
  // מקורות: Cooper, BMJ 2010 (מטא-אנליזה; קימה איטית מול מהירה HR 1.96, בעיקר בגיל 70+), Tromsø, BMC Med 2023 (גילאי 40-84).
  // בכוונה בלי נורמות או ספים: לא אומתו מול מקור (research/physical-function-2026-11-28.md).
  function chairTestHTML(age) {
    if (!(age >= 40)) return '';
    return '<details class="exfigs"><summary>' + L('בדיקה עצמית: כוח הרגליים בחצי דקה') + '</summary>' +
      L('<p class="small"><b>איך עושים:</b> כיסא יציב בלי ידיות, צמוד לקיר. יושבים באמצע הכיסא, כפות הרגליים על הרצפה והידיים משוכלות על החזה. קמים לעמידה מלאה ומתיישבים, שוב ושוב, כמה שיותר פעמים ב-30 שניות, וסופרים.</p>') +
      L('<p class="small"><b>מה זה אומר:</b> הבדיקה מודדת כוח ותפקוד של הרגליים. במחקרים, מי שקם לאט יותר היה בסיכון גבוה יותר למות, בעיקר בגיל 70 ומעלה. בגילים צעירים יותר יש פחות מחקר. זה קשר ולא הוכחה, והתוצאה לא נכנסת לחישוב כאן.</p>') +
      L('<p class="small"><b>מה עושים עם המספר:</b> רושמים וחוזרים על הבדיקה כל כמה חודשים, באותו כיסא. המגמה אצלך חשובה יותר ממספר אחד. אימוני כוח, כמו קימה וישיבה מכיסא, משפרים את כוח הרגליים.</p>') +
      L('<p class="small muted">אם יש בעיה בשיווי המשקל, בברכיים או בגב, עושים את הבדיקה רק עם מישהו לידך, או לא עושים אותה בכלל. כאב, סחרחורת או קוצר נשימה הם סימן לעצור ולהתייעץ עם רופא או רופאה או פיזיותרפיסט או פיזיותרפיסטית.</p>') +
      '</details>';
  }

  // בדיקות ששווה לשאול עליהן את הרופא/ה: רק מה שחסר ומתאים לגיל ולמה שהוזן, לפי ההנחיות המקובלות
  // (USPSTF, ESC/EAS, ADA). בכוונה בלי בדיקות שאין לגביהן המלצה לכלל האוכלוסייה.
  function testsHTML(inp) {
    var a = inp.age, fem = inp.sex === 'f', meds = data.meds || [], labs = [], screen = [];
    var bmi = inp.height && inp.weight ? inp.weight / Math.pow(inp.height / 100, 2) : null;
    var dm = inp.diabetes === 'yes', htn = meds.indexOf('bp') >= 0 || inp.sbp >= 140 || inp.dbp >= 90;
    if (inp.sbp === undefined && meds.indexOf('bp') < 0) labs.push(L('מדידת לחץ דם: לא הזנת ערך. כדאי למדוד לפחות פעם בשנה מגיל 40, ופעם בכמה שנים לפני כן.'));
    if (inp.tc === undefined && inp.ldl === undefined && (a >= 40 || inp.famHeart === 'yes')) labs.push(L('פרופיל שומנים (כולסטרול, LDL, HDL וטריגליצרידים): בדיקה שגרתית מגיל 40, ומוקדם יותר כשיש היסטוריה משפחתית. היא גם מדייקת את ההערכה כאן.'));
    if (dm) { if (inp.hba1c === undefined) labs.push(L('HbA1c: למי שיש סוכרת, בדרך כלל כל שלושה עד שישה חודשים.')); }
    else if (inp.glucose === undefined && inp.hba1c === undefined && (a >= 35 || (bmi !== null && bmi >= 25))) labs.push(L('סוכר בצום או HbA1c: לגילוי טרום-סוכרת, שלב שבו עוד אפשר לעצור את ההתפתחות לסוכרת.'));
    if ((dm || htn) && (inp.creatinine === undefined || inp.acr === undefined)) labs.push(L('תפקוד כליות (קריאטינין) וחלבון בשתן (יחס אלבומין לקריאטינין): מומלץ פעם בשנה למי שיש סוכרת או יתר לחץ דם.'));
    if (inp.lpa === undefined) labs.push(L('Lp(a), פעם אחת בחיים: ערך שנקבע בעיקר גנטית ולא משתנה, ורוב האנשים מעולם לא בדקו אותו. ההנחיות האירופיות ממליצות לבדוק אותו פעם אחת.'));
    if (a >= 45 && a <= 75) screen.push(L('סקר לסרטן המעי הגס: בגילים 45–75 (בחלק מהמדינות מגיל 50), בדיקת דם סמוי בצואה או קולונוסקופיה.'));
    if (fem && a >= 40 && a <= 74) screen.push(L('ממוגרפיה: לנשים בגילים 40–74 (בחלק מהמדינות מגיל 50), כל שנה עד שנתיים.'));
    if (fem && a >= 25 && a <= 65) screen.push(L('סקר לסרטן צוואר הרחם (בדיקת HPV או פאפ): לנשים בגילים 25–65 בערך, לפי ההנחיות במדינה.'));
    if ((inp.smoking === 'current' || (inp.smoking === 'former' && !(inp.quitAge < a - 15))) && a >= 50 && a <= 80) screen.push(L('CT במינון נמוך לסרטן ריאה: לפי העישון והגיל שהזנת (בגילים 50–80, בהווה או ב-15 השנים האחרונות). ההנחיות מיועדות למי שעישן הרבה לאורך שנים, וכמות העישון לא נשאלת כאן, ולכן כדאי לברר עם הרופא או הרופאה אם זה מתאים לך.'));
    if (!labs.length && !screen.length) return '';
    var li = function (t) { return '<li>' + esc(t) + '</li>'; };
    return L('<div class="tests"><h3>בדיקות שכדאי להעלות מול הרופא או הרופאה</h3><p class="small muted">לפי הגיל שלך ומה שהזנת. ההנחיות משתנות בין מדינות, וזו רשימה לשיחה עם הרופא או הרופאה, לא הפניה.</p>') +
      (labs.length ? L('<h4>בדיקות דם ומדידות</h4>') + '<ul>' + labs.map(li).join('') + '</ul>' : '') +
      (screen.length ? L('<h4>גילוי מוקדם של סרטן</h4>') + '<ul>' + screen.map(li).join('') + '</ul>' : '') +
      L('<p class="small muted">בכוונה לא כללנו בדיקות שאין לגביהן המלצה לכלל האוכלוסייה, כמו ויטמין D או טסטוסטרון.</p></div>');
  }

  // ---------- דוח הכנה לרופא/ה: דף להדפסה, בלי תוחלת חיים, רק מה שהוזן ומה כדאי לשאול ----------

  /** מגמות לדוח הרופא: רק מדדים עם לפחות שתי מדידות מתוארכות. ניסוח מידעי, בלי אבחנה. */
  function doctorTrendsHTML() {
    var dates = labsByDate().filter(function (d) { return d.date; });
    if (dates.length < 2) return '';
    var items = trendItems(dates); if (!items.length) return '';
    var rng = function (it) { return '<span dir="ltr">' + heDate(it.pts[0].date) + ' – ' + heDate(it.pts[it.pts.length - 1].date) + '</span>'; };
    return L('<h3>מגמות לאורך זמן</h3><p class="small muted">שינוי קטן מרעש המדידה של אותה בדיקה מוצג כיציב. הקו המקווקו הוא קו מגמה (משלוש מדידות), והקו האדום המקווקו הוא גבול הטווח.</p>') +
      '<div class="dtrends">' + items.map(function (it) {
        return '<figure class="dtrend' + (it.alert ? ' alert' : '') + '"><figcaption><b>' + esc(it.label) + '</b> <span class="dword">' + it.word + '</span></figcaption>' +
          '<div dir="ltr">' + trendChart(it.id, it.pts, it.cls) + '</div>' +
          '<p class="small"><span dir="ltr">' + it.pts[0].v + ' → ' + it.pts[it.pts.length - 1].v + '</span> ' + esc(it.unit) + ' · ' + rng(it) + ' · ' + it.pts.length + L(' מדידות') + (it.rate ? ' · ' + it.rate : '') + '</p>' +
          (it.alert ? '<p class="small dalert">' + it.alert + '</p>' : '') + '</figure>';
      }).join('') + '</div>';
  }

  function doctorReport(inp, r) {
    var rows = [];
    function add(label, val) { if (val !== undefined && val !== '') rows.push('<tr><td>' + esc(label) + '</td><td dir="auto">' + esc(val) + '</td></tr>'); }
    function numRow(id) { var f = F(id); if (inp[id] !== undefined && f) add(f.label, dec(String(inp[id])) + ' ' + (f.unit || '')); }
    var bmi = inp.height && inp.weight ? inp.weight / Math.pow(inp.height / 100, 2) : null;
    add(L('גיל'), String(inp.age));
    add(L('מין'), inp.sex === 'f' ? L('אישה') : L('גבר'));
    if (bmi !== null) add('BMI', fmt(bmi) + ' (' + inp.weight + ' ' + L('ק"ג') + ', ' + inp.height + ' ' + L('ס"מ') + ')');
    numRow('waist');
    if (inp.sbp !== undefined || inp.dbp !== undefined) add(L('לחץ דם'), (inp.sbp || '?') + '/' + (inp.dbp || '?') + ' ' + L('ממ"כ'));
    ['tc', 'ldl', 'hdl', 'tg', 'glucose', 'hba1c', 'creatinine'].forEach(numRow);
    if (r.derived.egfr !== undefined) add(L('eGFR (מחושב מהקריאטינין)'), String(Math.round(r.derived.egfr)));
    ['acr', 'crp', 'lpa', 'rhr'].forEach(numRow);
    if (inp.diabetes === 'yes') add(L('סוכרת'), L('כן'));
    if (inp.smoking) { var so = F('smoking').options.filter(function (o) { return o[0] === inp.smoking; })[0]; if (so) add(L('עישון'), so[1]); }
    var cf = F('conditions'), cs = (inp.conditions || []).map(function (c) { var o = cf.options.filter(function (x) { return x[0] === c; })[0]; return o ? o[1] : c; });
    if (cs.length) add(L('מחלות שאובחנו'), cs.join(', '));
    var mf = F('meds'), ms = ((data.meds) || []).map(function (c) { var o = mf.options.filter(function (x) { return x[0] === c; })[0]; return o ? o[1] : c; });
    if (ms.length) add(L('תרופות קבועות'), ms.join(', '));
    if (inp.famHeart === 'yes') add(L('היסטוריה משפחתית'), L('התקף לב או אירוע מוחי בגיל צעיר אצל הורה'));
    var refs = referrals(inp, r);
    var li = function (t) { return '<li>' + esc(t) + '</li>'; };
    var blank = '<div class="docline"></div><div class="docline"></div><div class="docline"></div><div class="docline"></div>';
    return '<div class="card docreport">' +
      L('<h2>דוח הכנה לפגישה עם הרופא או הרופאה</h2>') +
      '<p class="small muted">' + new Date().toLocaleDateString(LANGS[LANG].locale) + ' · myyearsleft.com</p>' +
      L('<p class="small muted">הנתונים הוזנו על ידי מי שמילא את הטופס ולא אומתו. זה אינו אבחנה רפואית, אלא דף להכנת השיחה. הוא נוצר בדפדפן שלך בלבד.</p>') +
      L('<h3>הנתונים שהזנתי</h3>') + '<table class="doctable">' + rows.join('') + '</table>' +
      L('<h3>ערכים שכדאי לדון בהם</h3>') +
      (refs.length ? '<ul>' + refs.map(li).join('') + '</ul>' : L('<p class="small">לא זוהו ערכים חריגים לפי ספי ההפניה הרגילים, על סמך מה שהוזן.</p>')) +
      testsHTML(inp) + doctorTrendsHTML() +
      L('<h3>השאלות שלי</h3>') + blank +
      L('<h3>הערות מהפגישה</h3>') + blank +
      L('<div class="nav"><button id="docback">חזרה לתוצאות</button><button class="primary" id="docprint">הדפסה / שמירה כ-PDF</button></div>') +
      '</div>';
  }

  // ---------- החוברת האישית (29.11.2026, החלטת דן): כל התוצאה במסמך אחד להדפסה, לפי התשובות ----------
  // נבנית מאותם חלקים של מסך התוצאה, בדפדפן בלבד. בלי אבחנה ובלי המלצה על טיפול. sample = דוגמה בדויה.
  var SAMPLE = { country: DEF_COUNTRY, sex: 'm', age: '50', height: '176', weight: '78', smoking: 'never', alcohol: 'light', activity: 'none', sleep: 'short', fruitveg: '1', _mode: 'quick' };
  function optLabel(id, v) { var f = F(id), o = f && f.options ? f.options.filter(function (x) { return x[0] === v; })[0] : null; return o ? o[1] : ''; }
  // ---------- מיתוג החוברת לאנשי מקצוע (22.12.2026, החלטת דן): לוגו, שם העסק ושם הלקוח, במכשיר בלבד ----------
  // שם הלקוח לא נשמר בכלל (רק בזיכרון עד רענון). הלוגו מוקטן בדפדפן ונשמר כתמונה ב-localStorage.
  var BRAND = 'ofek-brand-v1', clientName = '';
  function getBrand() {
    var ls = storage();
    try { var b = JSON.parse((ls && ls.getItem(BRAND)) || 'null'); return b && typeof b === 'object' && (b.name || b.logo) ? b : null; } catch (e) { return null; }
  }
  function setBrand(b) {
    var ls = storage(); if (!ls) return;
    try { if (b && (b.name || b.logo)) ls.setItem(BRAND, JSON.stringify(b)); else ls.removeItem(BRAND); } catch (e) { /* אחסון מלא או חסום */ }
  }
  function safeLogo(u) { return typeof u === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(u) ? u : ''; }
  function brandHead(br, big) {
    if (!br) return '';
    var logo = safeLogo(br.logo);
    return '<div class="bk-brand' + (big ? ' big' : '') + '">' + (logo ? '<img src="' + logo + '" alt="">' : '') +
      '<div>' + (br.name ? '<b>' + esc(br.name) + '</b>' : '') + (big && br.contact ? '<span dir="auto">' + esc(br.contact) + '</span>' : '') + '</div></div>';
  }
  function brandPanel(br, open) {
    br = br || {};
    return '<details class="bk-pro"' + (open ? ' open' : '') + '><summary>' + L('מכינים את החוברת ללקוח? הוספת לוגו ושם העסק') + '</summary>' +
      '<p class="small muted">' + L('הפרטים והלוגו נשמרים רק במכשיר הזה ולא נשלחים לשום מקום. שם הלקוח לא נשמר בכלל.') + '</p>' +
      '<div class="field"><label for="bk_name">' + L('שם העסק') + '</label><input type="text" id="bk_name" maxlength="60" value="' + esc(br.name || '') + '"></div>' +
      '<div class="field"><label for="bk_contact">' + L('טלפון, אתר או אינסטגרם (לא חובה)') + '</label><input type="text" id="bk_contact" dir="auto" maxlength="80" value="' + esc(br.contact || '') + '"></div>' +
      '<div class="field"><label for="bk_client">' + L('שם הלקוח (לא חובה, לא נשמר)') + '</label><input type="text" id="bk_client" maxlength="60" value="' + esc(clientName) + '"></div>' +
      '<div class="field"><div class="lbl">' + L('לוגו (PNG או JPG)') + '</div><label class="filebtn"><input type="file" id="bk_logo" accept="image/png,image/jpeg,image/webp"><span>' + L('בחירת לוגו') + '</span></label> ' +
      '<span class="small muted" id="bk_logomsg">' + (safeLogo(br.logo) ? L('יש לוגו שמור.') : '') + '</span></div>' +
      '<div class="nav"><button id="bk_clear">' + L('הסרת המיתוג') + '</button><button class="primary" id="bk_apply">' + L('עדכון החוברת') + '</button></div></details>';
  }
  function wireBrand(inp, r) {
    var g = function (id) { return document.getElementById(id); }, pending = null;
    if (!g('bk_apply')) return;
    g('bk_logo').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { g('bk_logomsg').textContent = L('צריך קובץ PNG או JPG.'); return; }
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var s = Math.min(1, 400 / im.width, 160 / im.height), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          pending = c.toDataURL('image/png'); g('bk_logomsg').textContent = L('הלוגו מוכן. לחצו על "עדכון החוברת".');
        };
        im.onerror = function () { g('bk_logomsg').textContent = L('לא הצלחנו לקרוא את התמונה.'); };
        im.src = fr.result;
      };
      fr.readAsDataURL(f);
    };
    g('bk_apply').onclick = function () {
      var old = getBrand() || {};
      clientName = g('bk_client').value.trim().slice(0, 60);
      setBrand({ name: g('bk_name').value.trim().slice(0, 60), contact: g('bk_contact').value.trim().slice(0, 80), logo: pending || old.logo || '' });
      openBooklet(inp, r, true);
    };
    g('bk_clear').onclick = function () { setBrand(null); clientName = ''; openBooklet(inp, r, true); };
  }
  function bookletHTML(inp, r, sample, panelOpen) {
    var br = sample ? null : getBrand(), forWho = sample ? '' : clientName;
    var p = r.personal, b = r.baseline, diff = p.expectedAge - b.expectedAge;
    var who = (inp.sex === 'f' ? L('אישה בת ') : L('גבר בן ')) + r.age + L(' ב') + LIFE_TABLES[inp.country].name;
    var arrow = LANGS[LANG].dir === 'rtl' ? ' ←' : ' →';
    var li = function (t) { return '<li>' + esc(t) + '</li>'; };
    var all = improvements(inp, r), hasAct = all.some(function (x) { return x.id === 'activity'; });
    var top = all.filter(function (x) { return !(hasAct && x.id === 'walkpace'); }).slice(0, 5);
    var total = 0;
    if (all.length) { var o = {}; all.forEach(function (x) { Object.assign(o, x.over); }); total = LifeModel.estimate(Object.assign({}, inp, o)) - p.expectedAge; }
    var pos = r.contributions.filter(function (c) { return c.years >= 0.15; }).sort(function (a, c) { return c.years - a.years; }).slice(0, 3);
    var neg = r.contributions.filter(function (c) { return c.years <= -0.15; }).sort(function (a, c) { return a.years - c.years; }).slice(0, 3);
    var refs = referrals(inp, r);
    var yrs = function (x) { return '<b class="' + (x >= 0 ? 'pos' : 'neg') + '" dir="ltr">' + signed(x) + '</b> ' + L('שנים'); };
    var frow = function (c) { return '<li>' + esc(c.label) + ': ' + yrs(c.years) + '</li>'; };
    var date = new Date().toLocaleDateString(LANGS[LANG].locale);
    var lines = function (n) { var h = ''; for (var i = 0; i < n; i++) h += '<div class="docline"></div>'; return h; };

    // עמוד 1: תקציר
    var s1 = '<section class="sheet">' + brandHead(br, true) + '<p class="eyebrow">' + L('עמוד 1 · התקציר') + '</p><h2>' + L('החוברת האישית שלך') + '</h2>' +
      (forWho ? '<p class="bk-for">' + L('הוכן עבור:') + ' <b>' + esc(forWho) + '</b>' + (br && br.name ? ' · ' + L('על ידי') + ' ' + esc(br.name) : '') + '</p>' : '') +
      '<p class="small muted">' + esc(who) + ' · ' + date + ' · myyearsleft.com</p>' +
      '<div class="bk-kpis">' +
        '<div><span>' + L('הגיל המשוער') + '</span><b>' + fmt(p.expectedAge) + '</b></div>' +
        '<div><span>' + L('חצי מהאנשים כמוך חיים עד גיל') + '</span><b dir="ltr">' + Math.round(p.p25) + '–' + Math.round(p.p75) + '</b></div>' +
        '<div><span>' + L('לעומת הממוצע') + '</span><b dir="ltr" class="' + (diff >= 0 ? 'pos' : 'neg') + '">' + signed(diff) + '</b></div>' +
        (total >= 0.1 ? '<div><span>' + L('מה אפשר להוסיף בשינוי הרגלים') + '</span><b dir="ltr" class="pos">' + signed(total) + '</b></div>' : '') +
      '</div>' +
      tenYearHTML(r, who) +
      (pos.length ? '<h3>' + L('מה עובד לטובתך') + '</h3><ul class="notes">' + pos.map(frow).join('') + '</ul>' : '') +
      (neg.length ? '<h3>' + L('מה מוריד שנים') + '</h3><ul class="notes">' + neg.map(frow).join('') + '</ul>' : '') +
      '<p class="small muted">' + L('המספרים הם הערכה סטטיסטית לאנשים עם נתונים כמו שלך, לא תחזית לאדם מסוים. בעמודים הבאים: מה משפיע אצלך, התוכנית שלך, מה לשאול את הרופא או הרופאה, ודף מעקב.') + '</p></section>';

    // עמוד 2: כל הגורמים
    var s2 = '<section class="sheet"><p class="eyebrow">' + L('עמוד 2 · מה משפיע אצלך') + '</p><h2>' + L('כל גורם, ובכמה שנים') + '</h2>' +
      '<p class="small muted">' + L('ההשפעה של כל גורם בשנים, ביחס לממוצע האוכלוסייה. הסכום שווה להפרש הכולל מהממוצע. אלה קשרים סטטיסטיים, לא בהכרח סיבתיים.') + '</p>' +
      factorRows(r).replace('<details class="frowmore">', '<details class="frowmore" open>') + '</section>';

    // עמוד 3: התוכנית
    var plan = '';
    if (refs.length) plan += '<div class="planref"><b>' + L('לפני הכול: שווה לדבר עם רופא או רופאה') + '</b><ul>' + refs.map(li).join('') + '</ul></div>';
    if (top.length) {
      plan += '<p class="small muted">' + L('השינויים שהמודל מעריך שישפיעו אצלך הכי הרבה, מהגדול לקטן. לכל אחד: צעד ראשון לשבוע הקרוב, ועוד רעיונות מהמדריך באתר.') + '</p>' +
        top.map(function (x, k) {
          var f = FIRST[x.id] || ['', 'numbers'], t = typeof SiteRender !== 'undefined' && SiteRender.byId ? SiteRender.byId(f[1]) : null;
          var more = t && t.actions ? t.actions.slice(0, 3) : [];
          return '<div class="bk-step"><h3>' + (k + 1) + '. ' + esc(x.label) + ' <span class="small pos" dir="ltr">' + signed(x.gain) + '</span></h3>' +
            (f[0] ? '<p><b>' + L('צעד ראשון:') + '</b> ' + esc(f[0]) + '</p>' : '') +
            (more.length ? '<p class="small"><b>' + L('עוד רעיונות מהמדריך:') + '</b></p><ul class="small">' + more.map(function (a) { return '<li><b>' + esc(a.t) + '.</b> ' + esc(a.h) + '</li>'; }).join('') + '</ul>' : '') +
            '<a class="small" href="' + SiteURL('topic', f[1]) + '">' + L('למדריך המלא') + arrow + '</a></div>';
        }).join('') +
        (all.length > 1 ? '<p><b>' + L('כל השינויים יחד:') + '</b> ' + yrs(total) + '. <span class="small muted">' + L('הסכום קטן מחיבור השורות, כי ההשפעות חופפות זו לזו.') + '</span></p>' : '');
    } else {
      plan += '<p>' + L('לפי מה שהזנת, ההרגלים שלך כבר בטווח הטוב, ואין שינוי שהמודל מעריך שיוסיף יותר מעשירית שנה. הצעד הבא: לשמור עליהם, ולבדוק את המספרים שלך (לחץ דם, סוכר ושומנים) פעם בשנה.') + '</p>';
    }
    var s3 = '<section class="sheet"><p class="eyebrow">' + L('עמוד 3 · התוכנית שלך') + '</p><h2>' + L('מה לשנות, ובאיזה סדר') + '</h2>' + plan + healthspanHTML(inp) +
      '<p class="small muted">' + L('אלה קשרים ממחקרי תצפית. הם מראים שאנשים עם ההרגלים האלה חיים בממוצע יותר, לא שהשינוי מבטיח את התוספת לאדם מסוים.') + '</p></section>';

    // עמוד 4: תנועה
    var s4 = '<section class="sheet"><p class="eyebrow">' + L('עמוד 4 · תנועה וכוח') + '</p>' + trainingHTML(inp).replace(/<details class="exfigs">/g, '<details class="exfigs" open>') + '</section>';

    // עמוד 5: לרופא/ה
    var q = [L('האם יש בדיקה שחסרה לי, לפי הגיל וההיסטוריה המשפחתית שלי?')];
    var ids = top.map(function (x) { return x.id; });
    if (ids.indexOf('bp') >= 0) q.push(L('מה היעד המתאים לי בלחץ הדם, ואיך כדאי לעקוב אחריו?'));
    if (ids.indexOf('chol') >= 0) q.push(L('מה היעד המתאים לי בכולסטרול, ומתי לבדוק שוב?'));
    if (ids.indexOf('glucose') >= 0) q.push(L('ערך הסוכר שלי מעט מעל הטווח. מתי לחזור על הבדיקה, ומה כדאי לעשות בינתיים?'));
    if (inp.famHeart === 'yes') q.push(L('יש לי היסטוריה משפחתית של מחלת לב בגיל צעיר. האם זה משנה משהו בבדיקות או ביעדים שלי?'));
    if (inp.smoking === 'current') q.push(L('איזה טיפול או תמיכה יכולים לעזור לי להפסיק לעשן?'));
    if (inp.activity === 'none' || inp.activity === 'low') q.push(L('אני רוצה להתחיל להתאמן. יש משהו שכדאי לבדוק לפני כן, או עצימות שעדיף להימנע ממנה?'));
    var s5 = '<section class="sheet"><p class="eyebrow">' + L('עמוד 5 · לפגישה עם הרופא או הרופאה') + '</p><h2>' + L('מה להביא לשיחה') + '</h2>' +
      '<h3>' + L('ערכים שכדאי לדון בהם') + '</h3>' +
      (refs.length ? '<ul>' + refs.map(li).join('') + '</ul>' : '<p class="small">' + L('לא זוהו ערכים חריגים לפי ספי ההפניה הרגילים, על סמך מה שהוזן.') + '</p>') +
      '<h3>' + L('שאלות שאפשר לשאול') + '</h3><ol>' + q.map(li).join('') + '</ol>' +
      '<p class="small muted">' + L('השאלות הן הצעה לשיחה, לא המלצה על טיפול.') + '</p>' +
      testsHTML(inp) +
      '<h3>' + L('השאלות שלי') + '</h3>' + lines(3) + '</section>';

    // עמוד 6: מעקב
    var bmi = inp.height && inp.weight ? inp.weight / Math.pow(inp.height / 100, 2) : null, rows = [];
    var tr = function (label, today) { rows.push('<tr><td>' + esc(label) + '</td><td dir="auto">' + esc(today) + '</td><td></td><td></td></tr>'); };
    tr(L('משקל (ק"ג)'), inp.weight !== undefined ? String(inp.weight) + (bmi !== null ? ' (BMI ' + fmt(bmi) + ')' : '') : '');
    tr(L('היקף מותניים (ס"מ)'), inp.waist !== undefined ? String(inp.waist) : '');
    tr(L('לחץ דם'), inp.sbp !== undefined ? inp.sbp + '/' + (inp.dbp || '?') : '');
    tr(L('פעילות גופנית בשבוע'), inp.activity ? optLabel('activity', inp.activity) : '');
    tr(L('שעות שינה בלילה'), inp.sleep ? optLabel('sleep', inp.sleep) : '');
    tr(L('מנות פירות וירקות ביום'), inp.fruitveg !== undefined ? String(inp.fruitveg) : '');
    if (inp.age >= 40) tr(L('קימות מכיסא ב-30 שניות'), '');
    var s6 = '<section class="sheet"><p class="eyebrow">' + L('עמוד 6 · מעקב') + '</p><h2>' + L('איפה אני היום, ואיפה בעוד כמה חודשים') + '</h2>' +
      '<p class="small muted">' + L('העמודה הראשונה היא מה שהזנת היום. את האחרות ממלאים ביד. אחרי שלושה חודשים אפשר למלא שוב את המחשבון ולראות מה השתנה.') + '</p>' +
      '<table class="doctable bk-track"><thead><tr><th></th><th>' + L('היום') + '</th><th>' + L('בעוד 3 חודשים') + '</th><th>' + L('בעוד 6 חודשים') + '</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>' +
      '<h3>' + L('הערות') + '</h3>' + lines(3) + '</section>';

    // עמוד 7: חשוב לדעת
    var s7 = '<section class="sheet"><p class="eyebrow">' + L('עמוד 7 · חשוב לדעת') + '</p>' + DISCLAIMER +
      '<p class="small">' + L('החוברת נוצרה בדפדפן שלך, מהתשובות שהזנת. הנתונים שהזנת לא נשלחים לשום מקום. התשובות לא אומתו, וזו אינה אבחנה רפואית.') + '</p>' +
      (br && br.name ? '<p class="small">' + L('החוברת הוכנה על ידי ') + esc(br.name) + L(' בעזרת המחשבון של אופק. ההערכה וההמלצות נוצרו במחשבון, לפי התשובות שהוזנו.') + '</p>' : '') +
      '<p class="small">' + L('השיטה והמקורות לכל גורם מופיעים באתר:') + ' <a href="' + SiteURL('sources') + '">' + L('מקורות ושיטה') + '</a></p></section>';

    var banner = sample ? '<div class="welcome"><b>' + L('דוגמה בדויה.') + '</b> ' + L('כך נראית החוברת שמקבלים בסוף המחשבון. כל הנתונים כאן בדויים: גבר בן 50 שלא עושה פעילות גופנית, ישן פחות מ-6 שעות ואוכל מעט פירות וירקות. החוברת שלך תיבנה מהתשובות שלך.') + '</div>' : '';
    var nav = '<div class="nav">' + (sample ? '<button id="bkback">' + L('חזרה') + '</button><button class="primary" id="bkstart">' + L('למילוי השאלון') + '</button>'
      : '<button id="bkback">' + L('חזרה לתוצאות') + '</button><button class="primary" id="bkprint">' + L('הדפסה / שמירה כ-PDF') + '</button>') + '</div>';
    var rest = s2 + s3 + s4 + s5 + s6 + s7;
    if (br) rest = rest.split('<section class="sheet">').join('<section class="sheet">' + brandHead(br, false));
    return '<div class="card booklet">' + banner + s1 + rest + (sample ? '' : brandPanel(br, panelOpen)) + nav + '</div>';
  }

  function trackBooklet(sample) { try { if (window.gtag) window.gtag('event', 'booklet_open', { sample: sample ? 1 : 0 }); } catch (e) { /* */ } }

  function openBooklet(inp, r, again) {
    app.innerHTML = bookletHTML(inp, r, false, !!again); window.scrollTo(0, 0); if (!again) trackBooklet(false);
    document.getElementById('bkback').onclick = renderResult;
    document.getElementById('bkprint').onclick = function () { window.print(); };
    wireBrand(inp, r);
  }

  // הדוגמה לא נוגעת בנתונים השמורים: מחליפים את data רק לזמן הבנייה, בלי save()
  function openSample() {
    var real = data, html;
    data = Object.assign({}, SAMPLE);
    try { var inp = collect(), r = LifeModel.compute(inp); html = bookletHTML(inp, r, true); } finally { data = real; }
    app.innerHTML = html; window.scrollTo(0, 0); trackBooklet(true);
    var clear = function () { history.replaceState(null, '', location.pathname); };
    document.getElementById('bkback').onclick = function () { clear(); step = 0; render(); };
    document.getElementById('bkstart').onclick = function () {
      clear(); var ret = num(data.age) !== undefined && !!data.sex;
      if (!ret) setMode('quick'); step = ret ? steps().length + 1 : 1; render();
    };
  }

  // ---------- שיתוף התוצאה: כרטיס תמונה בלי שום נתון בריאות, רק המספר ----------

  function shareGain(inp, r) {
    var all = improvements(inp, r);
    if (!all.length) return 0;
    var x = Object.assign.apply(null, [{}, inp].concat(all.map(function (i) { return i.over; })));
    return Math.max(0, LifeModel.estimate(x) - LifeModel.estimate(inp));
  }

  function drawShare(range, gain) {
    var W = 1080, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), rtl = LANGS[LANG].dir === 'rtl', sx = rtl ? 230 : W - 230;
    var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fde7c8'); bg.addColorStop(0.7, '#f7f1e6'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(sx, 230, 120, 0, 7); g.fill();
    g.fillStyle = '#f39a4a'; g.beginPath(); g.arc(sx, 230, 86, 0, 7); g.fill();
    [['#9fcfc6', 760, 700, 780], ['#4e9f97', 830, 790, 850], ['#0e6b68', 890, 870, 905]].forEach(function (h) {
      g.fillStyle = h[0]; g.beginPath(); g.moveTo(0, h[1]); g.bezierCurveTo(300, h[2], 700, h[3] + 40, W, h[2]); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    });
    g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    function txt(t, font, color, y) { g.font = font; g.fillStyle = color; g.fillText(t, W / 2, y, W - 120); }
    txt(L('אופק'), '700 44px Rubik, Heebo, sans-serif', '#0e6b68', 120);
    var lbl = L('חצי מהאנשים עם נתונים כמו שלי חיים עד גיל שבין'), words = lbl.split(' '), mid = Math.ceil(words.length / 2);
    txt(words.slice(0, mid).join(' '), '500 44px Heebo, sans-serif', '#3a4a4e', 345);
    txt(words.slice(mid).join(' '), '500 44px Heebo, sans-serif', '#3a4a4e', 400);
    g.direction = 'ltr'; txt(range, '700 230px Rubik, Heebo, sans-serif', '#1c2a2e', 630); g.direction = rtl ? 'rtl' : 'ltr';
    txt(gain >= 0.3 ? L('ואפשר להוסיף עוד כ-') + fmt(gain) + L(' שנים') : L('וההרגלים שלי כבר בטווח הטוב'), '500 46px Heebo, sans-serif', '#2c7a57', 705);
    txt(L('ומה איתך? בדיקה של דקה'), '500 40px Heebo, sans-serif', '#ffffff', 965);
    g.direction = 'ltr'; txt('myyearsleft.com', '700 54px Rubik, sans-serif', '#ffffff', 1035);
    return c;
  }

  // סרגל קפיצה בין חלקי התוצאה (קישורי עוגן, לא מסתיר תוכן: ההדפסה והנגישות נשארות כמו שהיו)
  function resultTabsHTML() {
    var t = [['rs-pic', L('התמונה שלך')], ['rs-cmp', L('השוואה')], ['rs-change', L('מה אפשר לשנות')], ['rs-why', L('מה משפיע')]];
    return '<nav class="rc-tabs" aria-label="' + esc(L('חלקי התוצאה')) + '">' + t.map(function (x, i) { return '<a href="#' + x[0] + '"' + (i ? '' : ' class="on"') + '>' + x[1] + '</a>'; }).join('') + '</nav>';
  }
  function wireResultTabs() {
    var nav = document.querySelector('.rc-tabs'); if (!nav) return;
    var top = document.querySelector('.site-top'), links = [].slice.call(nav.querySelectorAll('a'));
    function setTop() { var h = top ? top.offsetHeight : 0; nav.style.top = h + 'px'; document.documentElement.style.setProperty('--rs-off', (h + nav.offsetHeight + 8) + 'px'); }
    function mark() {
      var cur = links[0], line = (top ? top.offsetHeight : 0) + nav.offsetHeight + 120;
      links.forEach(function (a) { var el = document.getElementById(a.getAttribute('href').slice(1)); if (el && el.getBoundingClientRect().top <= line) cur = a; });
      links.forEach(function (a) { a.classList.toggle('on', a === cur); });
    }
    links.forEach(function (a) { a.onclick = function (e) { var el = document.getElementById(a.getAttribute('href').slice(1)); if (!el) return; e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    setTop(); mark(); window.addEventListener('resize', setTop);
    window.addEventListener('scroll', mark, { passive: true });
  }

  // ---------- חזרה לאתר (25.12.2026, החלטת דן): היסטוריית תוצאות במכשיר ותזכורת ביומן ----------
  // ההיסטוריה נשמרת רק אם "לזכור את הנתונים" פעיל. לכל רשומה: תאריך, ההערכה, ומפתח גס של מין ושנת לידה משוערת,
  // כדי שבמכשיר משותף (למשל אצל מאמן) לא יוצגו שינויים בין שני אנשים שונים. רשומה אחת ליום, עד 80 רשומות.
  var HIST = 'ofek-history-v1';
  function personKey(inp) { return inp.sex + ':' + (new Date().getFullYear() - Math.round(inp.age)); }
  function samePerson(a, b) { var x = String(a).split(':'), y = String(b).split(':'); return x[0] === y[0] && Math.abs(+x[1] - +y[1]) <= 1; }
  function loadHist() {
    var ls = storage();
    try { var h = JSON.parse((ls && ls.getItem(HIST)) || '[]'); return Array.isArray(h) ? h.filter(function (x) { return x && typeof x.d === 'string' && typeof x.e === 'number' && typeof x.k === 'string'; }) : []; } catch (e) { return []; }
  }
  function recordHist(inp, r) {
    var h = loadHist(), k = personKey(inp), d = todayISO(), e = Math.round(r.personal.expectedAge * 10) / 10;
    var past = h.filter(function (x) { return x.d < d && samePerson(x.k, k); });
    if (remember) {
      h = h.filter(function (x) { return !(x.d === d && samePerson(x.k, k)); });
      h.push({ d: d, k: k, e: e }); if (h.length > 80) h = h.slice(-80);
      var ls = storage(); try { if (ls) ls.setItem(HIST, JSON.stringify(h)); } catch (err) { /* אחסון מלא או חסום */ }
    }
    return { prev: past.length ? past[past.length - 1] : null, series: past.concat([{ d: d, e: e }]) };
  }
  function dateTxt(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(LANGS[LANG].locale); }
  function histLineHTML(hist, now) {
    if (!hist.prev) return '';
    var d = now - hist.prev.e;
    return '<div class="sub hist-line">' + L('בפעם הקודמת') + ' (' + dateTxt(hist.prev.d) + '): <b dir="ltr">' + fmt(hist.prev.e) + '</b> · ' + L('שינוי:') + ' ' +
      (Math.abs(d) < 0.05 ? L('ללא שינוי') : '<b class="' + (d > 0 ? 'pos' : 'neg') + '" dir="ltr">' + signed(d) + '</b> ' + L('שנים')) + '</div>';
  }
  function histChartHTML(hist) {
    var s = hist.series; if (s.length < 2) return '';
    var W = chartW(), H = 130, px = 34, py = 24;
    var t = s.map(function (x) { var p = x.d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); });
    var t0 = t[0], t1 = t[t.length - 1] === t0 ? t0 + 1 : t[t.length - 1];
    var lo = Math.min.apply(null, s.map(function (x) { return x.e; })) - 1, hi = Math.max.apply(null, s.map(function (x) { return x.e; })) + 1;
    var X = function (i) { return px + (t[i] - t0) / (t1 - t0) * (W - 2 * px); }, Y = function (v) { return py + (hi - v) / (hi - lo) * (H - 2 * py); };
    var pts = s.map(function (x, i) { return X(i).toFixed(1) + ',' + Y(x.e).toFixed(1); }).join(' ');
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(s.map(function (x) { return dateTxt(x.d) + ' ' + fmt(x.e); }).join(', ')) + '">' +
      '<polyline points="' + pts + '" fill="none" stroke="var(--accent)" stroke-width="2.5"/>' +
      s.map(function (x, i) { return '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(x.e).toFixed(1) + '" r="4" fill="var(--accent)"/>'; }).join('') +
      [0, s.length - 1].map(function (i) {
        return '<text x="' + X(i).toFixed(1) + '" y="' + (Y(s[i].e) - 10).toFixed(1) + '" text-anchor="' + (i ? 'end' : 'start') + '" font-size="13" fill="var(--ink)">' + fmt(s[i].e) + '</text>' +
          '<text x="' + X(i).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="' + (i ? 'end' : 'start') + '" font-size="11" fill="var(--muted)">' + esc(dateTxt(s[i].d)) + '</text>';
      }).join('') + '</svg>';
    return '<div class="hist-card"><h3>' + L('ההערכה שלך לאורך זמן') + '</h3><div dir="ltr">' + svg + '</div>' +
      '<p class="small muted">' + L('השינוי יכול לנבוע גם מפרטים שהוספת או שינית, או מעדכון של המחשבון, ולא רק משינוי בהרגלים. ההיסטוריה נשמרת רק במכשיר הזה.') + '</p></div>';
  }
  // תזכורת: קובץ יומן (ics) שנוצר בדפדפן. יש בו רק תאריך, כותרת וקישור לאתר, בלי שום נתון שהוזן.
  function icsText(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function reminderICS(days) {
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var ymd = function (d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); };
    var now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days), end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    var url = new URL(SiteURL('calc'), location.href).href;
    var stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var title = L('אופק: לבדוק שוב את ההערכה'), desc = L('עברו שלושה חודשים. אפשר למלא שוב את המחשבון ולראות מה השתנה:') + ' ' + url;
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//myyearsleft.com//Ofek//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + stamp + '-' + Math.random().toString(36).slice(2, 10) + '@myyearsleft.com', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + ymd(start), 'DTEND;VALUE=DATE:' + ymd(end), 'SUMMARY:' + icsText(title), 'DESCRIPTION:' + icsText(desc), 'URL:' + url,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(title), 'TRIGGER;RELATED=START:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }
  function wireReminder() {
    var b = document.getElementById('remind'); if (!b) return;
    b.onclick = function () {
      var blob = new Blob([reminderICS(90)], { type: 'text/calendar;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'myyearsleft-reminder.ics'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      var st = document.getElementById('sharestat');
      if (st) st.textContent = L('נוצר קובץ יומן. פתחו אותו כדי להוסיף את התזכורת. יש בו רק תאריך וקישור, בלי הנתונים שלך.');
    };
  }

  function wireShare(inp, r) {
    var btn = document.getElementById('share'); if (!btn) return;
    btn.onclick = function () {
      var range = Math.round(r.personal.p25) + '–' + Math.round(r.personal.p75), gain = shareGain(inp, r);
      var url = new URL(SiteURL('calc'), location.href).href;
      var text = L('לפי המחשבון, חצי מהאנשים עם נתונים כמו שלי חיים עד גיל שבין ') + range + L('. ומה איתך?');
      var fontsReady = document.fonts && document.fonts.load ? Promise.all(['700 230px Rubik', '500 48px Heebo']
        .map(function (f) { return document.fonts.load(f); })).catch(function () {}) : Promise.resolve();
      fontsReady.then(function () {
        drawShare(range, gain).toBlob(function (blob) {
          var file = new File([blob], 'myyearsleft.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], text: text + ' ' + url }).catch(function () {});
            return;
          }
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'myyearsleft.png'; a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
          var st = document.getElementById('sharestat');
          var done = function () { if (st) st.textContent = L('התמונה נשמרה והטקסט עם הקישור הועתק. אפשר להדביק אותם בכל מקום.'); };
          if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(done, done); else done();
        }, 'image/png');
      });
    };
  }

  function refineHTML() {
    if (mode !== 'quick') return '';
    return L('<div class="refine"><div><b>ההערכה מבוססת על השאלות העיקריות.</b> <span class="small muted">היסטוריה משפחתית, הרגלים נוספים ובדיקות דם ידייקו אותה ויצמצמו את הטווח.</span></div><button type="button" id="refine">לדייק את ההערכה</button></div>');
  }

  // שנים ללא מחלה כרונית (אב-טיפוס, לא לפרסום): Stenholm 2016, IJE 45:1260-70, גילאי 50 עד 75, שלושה גורמים.
  // הערכים (גברים / נשים): ללא גורמים: 15.1 / 16.1 מתוך 25 שנים; הפרש לגורם בודד: עישון 2.2 / 2.3, חוסר פעילות 2.6 / 2.2, השמנה 4.6 / 4.5; שניים ומעלה: 5.7 / 5.2 (ההשפעות אינן חיבוריות).
  function healthspanHTML(inp) {
    var a = inp.age;
    if (!(a >= 50 && a <= 75) || (inp.sex !== 'm' && inp.sex !== 'f')) return '';
    var cnd = inp.conditions || [];
    if (inp.diabetes === 'yes' || ['mi', 'stroke', 'cancer', 'copd', 'other'].some(function (c) { return cnd.indexOf(c) >= 0; })) return '';
    if (!inp.smoking || !inp.activity || !(inp.height > 0) || !(inp.weight > 0)) return '';
    var bmi = inp.weight / Math.pow(inp.height / 100, 2), m = inp.sex === 'm';
    var f = [];
    if (inp.smoking === 'current') f.push({ n: L('עישון'), d: m ? 2.2 : 2.3 });
    if (inp.activity === 'none') f.push({ n: L('חוסר פעילות גופנית'), d: m ? 2.6 : 2.2 });
    if (bmi >= 30) f.push({ n: L('השמנה (BMI 30 ומעלה)'), d: m ? 4.6 : 4.5 });
    if (!f.length) return '';
    var diff = f.length === 1 ? f[0].d : (m ? 5.7 : 5.2);
    return L('<p class="small muted"><b>שנים ללא מחלה כרונית, בין גיל 50 ל-75:</b> במחקר בארבע מדינות באירופה (Stenholm, Int J Epidemiol 2016), אנשים עם גורמי הסיכון האלה (') +
      f.map(function (x) { return x.n; }).join(', ') + L(') חיו בממוצע כ-') + Math.round(diff) + L(' שנים פחות ללא מחלה כרונית עיקרית (לב, שבץ, סרטן, סוכרת, מחלת ריאות), בהשוואה לאנשים בלי אף אחד מהם, שחיו כ-') + Math.round(m ? 15.1 : 16.1) + L(' שנים ללא מחלה מתוך 25. ההשפעה של כמה גורמים אינה מצטברת בפשטות, ולכן זו השוואה בין פרופילים ולא ערך לכל גורם בנפרד. זה קשר תצפיתי ולא הבטחה, והוא אינו נוסף למספר תוחלת החיים.</p>');
  }

  function improveHTML(inp, r, noTotal) {
    var list = improvements(inp, r);
    var head = L('<h3>איך אפשר לשפר את ההערכה</h3>');
    var hsNote = healthspanHTML(inp);
    var healthNote = hsNote + L('<p class="small muted"><b>ומה לגבי שנים בריאות?</b> המחשבון מחשב תוחלת חיים בלבד, לא תוחלת בריאות. בכמה מחקרי מעקב גדולים באירופה ובארצות הברית (Li, BMJ 2020; Stenholm, Int J Epidemiol 2016; Nyberg, JAMA Intern Med 2020), הרגלים בריאים כמו אי-עישון, משקל תקין ופעילות גופנית היו קשורים לכ-5 עד 11 שנים נוספות ללא מחלה כרונית עיקרית, בהשוואה בין ההרגלים הטובים ביותר לגרועים ביותר. אלה קשרים תצפיתיים, בחלקם בקרב עובדים, ואינם הבטחה לאדם מסוים. איכות חיים במובן הרחב לא נבדקה בהם, והמספר כאן אינו כולל אותם.</p>');
    if (!list.length) {
      return head + L('<p class="muted">לפי הנתונים שהזנת, אין שינוי בהרגלים שהמודל מעריך שיוסיף יותר מעשירית שנה. אפשר לבדוק תרחישים בעצמך בסרגלים שלמטה.</p>') + healthNote;
    }
    var all = {}; list.forEach(function (x) { Object.assign(all, x.over); });
    var total = LifeModel.estimate(Object.assign({}, inp, all)), max = list[0].gain;
    return head + L('<p class="small muted">השינויים שהמודל מעריך שישפיעו הכי הרבה, מהגדול לקטן. כל שורה מחושבת בנפרד, כשכל השאר נשאר כמו שהוא.') + L(' המספרים מבוססים על קשרים סטטיסטיים, ואינם מבטיחים שהשינוי יניב את מלוא ההפרש.</p>') +
      list.map(function (x, i) {
        return '<div class="imp' + (i < 3 && list.length > 3 ? ' top' : '') + '"><div class="imptop"><span class="implbl">' + (i < 3 && list.length > 3 ? '<i class="rk">' + (i + 1) + '</i>' : '') + esc(x.label) + '</span><b class="pos" dir="ltr">' + signed(x.gain) + L(' שנים</b></div>') +
          '<div class="impbar"><div style="width:' + (x.gain / max * 100).toFixed(1) + '%"></div></div>' +
          (TIPS[x.id] ? '<div class="small muted">' + esc(TIPS[x.id]) + '</div>' : '') + '</div>';
      }).join('') +
      (list.length > 1 && !noTotal ? L('<div class="impall"><div>כל השינויים יחד: <b class="pos" dir="ltr">') + signed(total - r.personal.expectedAge) + L(' שנים</b>, עד גיל <b>') + fmt(total) + '</b>' +
        L('<div class="small muted">הסכום קטן מחיבור השורות, כי ההשפעות חופפות זו לזו.</div></div><button type="button" id="simAll">הצגה בסרגלים</button></div>') : '') +
      L('<p class="small muted">אלה קשרים סטטיסטיים ממחקרי תצפית. הם מראים שאנשים עם ההרגלים האלה חיים בממוצע יותר, לא שהשינוי מבטיח את התוספת לאדם מסוים.</p>') +
      healthNote;
  }

  // ---------- סרגלים: "נסו בעצמכם" ----------

  var SIM_ORD = { activity: 1, alcohol: 1, fruitveg: 1, sitting: 1 }; // גורמים עם סדר טבעי — מוצגים כסרגל

  function simHTML(inp, r) {
    function opts(id) { return fieldById(id).options.filter(function (o) { return o[0] !== ''; }); }
    function sel(id, label) {
      var cur = data[id] || '', o = opts(id), idx = o.map(function (x) { return x[0]; }).indexOf(cur);
      if (SIM_ORD[id] && idx >= 0) {
        return '<div class="simrow"><label for="s_' + id + '">' + esc(label) + '</label><div class="rng"><input type="range" id="s_' + id + '" data-sim="' + id +
          '" data-ord="1" min="0" max="' + (o.length - 1) + '" step="1" value="' + idx + '"><output id="o_' + id + '"></output></div>' +
          '<div class="rends small muted" dir="ltr" aria-hidden="true"><span dir="auto">' + esc(o[0][1]) + '</span><span dir="auto">' + esc(o[o.length - 1][1]) + '</span></div></div>';
      }
      return '<div class="simrow"><label for="s_' + id + '">' + esc(label) + '</label><select id="s_' + id + '" data-sim="' + id + '">' +
        (cur ? '' : L('<option value="">לא צוין</option>')) +
        o.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') +
        '</select></div>';
    }
    function range(id, label, min, max, val, unit) {
      return '<div class="simrow"><label for="s_' + id + '">' + esc(label) + '</label><div class="rng"><input type="range" id="s_' + id + '" data-sim="' + id +
        '" min="' + min + '" max="' + max + '" step="1" value="' + val + '"><output id="o_' + id + '" dir="ltr"></output><span>' + esc(unit) + '</span></div></div>';
    }
    var rows = '';
    if (inp.smoking === 'current') rows += L('<div class="simrow"><label for="s_quit">עישון</label><select id="s_quit" data-sim="quit"><option value="">ממשיכים לעשן</option><option value="1">מפסיקים לעשן עכשיו</option></select></div>');
    if (inp.height && inp.weight) rows += range('weight', L('משקל'), Math.max(35, Math.round(inp.weight - 50)), Math.round(inp.weight + 30), Math.round(inp.weight), L('ק"ג'));
    rows += sel('activity', L('פעילות גופנית בשבוע')) + sel('alcohol', L('אלכוהול בשבוע')) + sel('fruitveg', L('פירות וירקות ביום')) + sel('sitting', L('שעות ישיבה ביום')) + sel('sleep', L('שעות שינה')) + sel('isolated', L('מפגשים חברתיים')) + sel('lonely', L('תחושת בדידות תכופה')) + (inp.vo2max ? '' : sel('walkPace', L('קצב הליכה')));
    if (inp.sbp) rows += range('sbp', L('לחץ דם סיסטולי'), 100, 200, Math.round(inp.sbp), L('ממ"כ'));
    if (inp.tc) rows += range('tc', L('כולסטרול כללי'), 120, 350, Math.round(inp.tc), L('מ"ג/ד"ל'));
    return L('<h3>נסו בעצמכם</h3><p class="small muted">הזיזו את הסרגלים וראו מיד איך כל שינוי משפיע על תוחלת החיים.</p>') +
      L('<div class="sim" id="simBox"><div class="simout" aria-live="polite"><div><span class="muted small">תוחלת החיים בתרחיש זה</span><b id="simAge">') + fmt(r.personal.expectedAge) + '</b></div>' +
      L('<div id="simDelta" class="simdelta">ללא שינוי</div></div>') + rows + '<p class="small muted" id="simFloor" hidden></p>' +
      (LifeModel.limitsOf(inp).lower ? L('<button type="button" id="simWorse">מה אם ההרגלים יחמירו? (צעד אחד לרעה בכל גורם)</button> ') : '') +
      L('<button type="button" id="simReset">איפוס</button></div>');
  }

  function wireSim(inp, r) {
    var ctrls = app.querySelectorAll('[data-sim]'), uBase = LifeModel.estimateUncapped(inp);
    function optsOf(id) { return fieldById(id).options.filter(function (o) { return o[0] !== ''; }); }
    function update() {
      var x = Object.assign({}, inp);
      ctrls.forEach(function (c) {
        var id = c.dataset.sim, v = c.value, o = document.getElementById('o_' + id);
        if (c.dataset.ord) { var op = optsOf(id)[+v]; v = op[0]; o.textContent = op[1]; }
        if (c.type === 'range' && !c.dataset.ord) {
          x[id] = Number(v);
          o.textContent = id === 'weight' ? v + ' (BMI ' + dec((v / Math.pow(inp.height / 100, 2)).toFixed(1)) + ')' : v;
        } else if (id === 'quit') { if (v) { x.smoking = 'former'; x.quitAge = r.age; } }
        else if (id === 'fruitveg' || id === 'sitting') x[id] = v === '' ? undefined : Number(v);
        else x[id] = v || undefined;
      });
      var e = LifeModel.estimate(x), d = e - r.personal.expectedAge;
      var fl = document.getElementById('simFloor'), lim = LifeModel.limitsOf(x);
      fl.hidden = !lim.lower;
      if (lim.lower) {
        var u = LifeModel.estimateUncapped(x), du = u - uBase;
        fl.innerHTML = esc(L('שימו לב: הגורמים שהזנת טובים במיוחד, והמודל מגביל את היחס המשולב לרצפה (0.4, הנחה שלנו שנתמכת בנתוני NHANES). לכן שינויים בסרגלים משפיעים כאן פחות מהרגיל, ואל תסיקו מכך שהם לא חשובים.')) + ' ' +
          esc(L('בלי הרצפה (תיאורטי ולא מכויל, רק להמחשת הכיוון) השינוי היה')) + ' <b dir="ltr">' + signed(du) + '</b> ' + esc(L('שנים.'));
      }
      document.getElementById('simAge').textContent = fmt(e);
      var el = document.getElementById('simDelta');
      if (Math.abs(d) < 0.05) { el.className = 'simdelta'; el.textContent = L('ללא שינוי'); }
      else { el.className = 'simdelta ' + (d > 0 ? 'pos' : 'neg'); el.innerHTML = '<b dir="ltr">' + signed(d) + L('</b> שנים לעומת ההערכה שלך'); }
    }
    ctrls.forEach(function (c) { c.addEventListener(c.type === 'range' ? 'input' : 'change', update); });
    document.getElementById('simReset').onclick = function () {
      ctrls.forEach(function (c) { c.value = c.type === 'range' ? c.defaultValue : (c.querySelector('[selected]') || c.options[0]).value; });
      update();
    };
    // "מה אם ההרגלים יחמירו": מי שנמצא על הרצפה לא רואה תגובה לשיפור, אז מזיזים כל גורם צעד אחד לרעה (לפי המודל, בלי הרצפה)
    var worseBtn = document.getElementById('simWorse');
    if (worseBtn) worseBtn.onclick = function () {
      ctrls.forEach(function (c) {
        var id = c.dataset.sim;
        if (id === 'quit' || (c.type === 'range' && !c.dataset.ord)) return;
        var os = optsOf(id).map(function (o) { return o[0]; }), cur = c.dataset.ord ? os[+c.value] : c.value, scored = [];
        os.forEach(function (v) {
          var y = Object.assign({}, inp);
          y[id] = (id === 'fruitveg' || id === 'sitting') ? Number(v) : v;
          scored.push({ v: v, e: LifeModel.estimateUncapped(y) });
        });
        scored.sort(function (a, b) { return b.e - a.e; });
        var i = -1; scored.forEach(function (o, k) { if (o.v === String(cur)) i = k; });
        if (i < 0) i = 0;
        var nxt = scored[Math.min(i + 1, scored.length - 1)].v;
        c.value = c.dataset.ord ? os.indexOf(nxt) : nxt;
      });
      update();
    };
    // "הצגה בסרגלים": מעביר את כל השינויים המומלצים לסרגלים
    var allBtn = document.getElementById('simAll');
    if (allBtn) allBtn.onclick = function () {
      var all = {}; improvements(inp, r).forEach(function (x) { Object.assign(all, x.over); });
      ctrls.forEach(function (c) {
        var id = c.dataset.sim;
        if (id === 'quit') { if (all.smoking) c.value = '1'; return; }
        if (all[id] === undefined) return;
        if (c.dataset.ord) c.value = optsOf(id).map(function (o) { return o[0]; }).indexOf(String(all[id]));
        else c.value = all[id];
      });
      update();
      document.getElementById('simBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    update();
  }

  var TIPS = {
    smoking: L('הפסקת עישון היא השינוי היחיד בעל ההשפעה הגדולה ביותר. לפי Jha 2013, מי שמפסיק לפני גיל 40 נמנע מכ-90% מעודף הסיכון.'),
    bmi: L('ירידה לכיוון טווח BMI של 20–25 קשורה בתמותה נמוכה יותר.'),
    activity: L('גם מעט פעילות עוזר: לפי Arem 2015, פחות מ-150 דקות בשבוע כבר קשורות בירידה של כ-20% בסיכון לעומת חוסר פעילות.'),
    alcohol: L('לפי Wood 2018, הסיכון הנמוך ביותר הוא בצריכה של עד כ-100 גרם אלכוהול בשבוע (כ-7 מנות).'),
    sleep: L('שינה קצרה מאוד או ארוכה מאוד קשורה בתמותה גבוהה יותר; לעיתים היא סימן לבעיה אחרת ששווה לבדוק.'),
    fruitveg: L('כל מנה נוספת של פירות וירקות ביום, עד חמש, קשורה בירידה של כ-5% בסיכון.'),
    bp: L('לחץ דם גבוה ניתן לטיפול יעיל. שווה למדוד שוב ולדבר עם רופא או רופאת המשפחה.'),
    chol: L('ערכי כולסטרול גבוהים ניתנים לאיזון בתזונה ובטיפול. שווה להתייעץ עם רופא או רופאת המשפחה.'),
    sitting: L('ישיבה ממושכת קשורה בתמותה גבוהה יותר, בעיקר מעל 7 שעות ביום. פעילות גופנית מקזזת חלק מההשפעה.'),
    social: L('קשרים חברתיים הם גורם בריאותי של ממש, בסדר גודל דומה לגורמי סיכון מוכרים אחרים.'),
    walkpace: L('קצב הליכה הוא בעיקר מדד לכושר. הוא משתפר עם פעילות אירובית קבועה, כמו הליכה מהירה, אופניים או שחייה.'),
    glucose: L('סוכר בטווח שבין התקין לסוכרת. בניסוי DPP, ירידה קטנה במשקל ופעילות קבועה הפחיתו ב-58% את המעבר לסוכרת.')
  };

  function bioAgeHTML(r) {
    var ph = r.derived.phenoAge; if (ph === undefined) return '';
    var d = ph - r.age;
    var txt = Math.abs(d) < 0.5 ? L('זהה כמעט לגילך בפועל')
      : '<b class="' + (d < 0 ? 'pos' : 'neg') + '">' + (d < 0 ? L('צעיר') : L('מבוגר')) + L(' ב-') + dec(Math.abs(d).toFixed(1)) + L(' שנים</b> מגילך בפועל (') + r.age + ')';
    return L('<div class="bioage"><div><div class="muted small">הגיל הביולוגי שלך</div><div class="bionum">') + dec(ph.toFixed(1)) + '</div></div>' +
      '<div class="biotxt">' + txt + L('<div class="small muted">מחושב מתשעה ערכים בבדיקות הדם לפי נוסחת Phenotypic Age (Levine 2018). אנשים בריאים מקבלים לעיתים קרובות גיל ביולוגי נמוך בכמה שנים מגילם.</div></div></div>');
  }

  function buildNotes(r) {
    var n = r.notes.slice();
    var flagged = flaggedInputs();
    if (flagged.length) n.unshift(L('ערכים חריגים שכדאי לוודא שהוזנו נכון: ') + flagged.join(', ') + L('. אם יש טעות, אפשר לתקן ב"עריכת הנתונים".'));
    var h = data.hered || [], o = data.origin || [];
    var cnd = data.conditions || [], meds = data.meds || [];
    if (cnd.indexOf('cancer') >= 0 || cnd.indexOf('copd') >= 0 || cnd.indexOf('other') >= 0) n.unshift(L('ציינת סרטן, מחלת ריאות כרונית או מחלה קשה אחרת. אלה לא נכללו במספר: ההשפעה שלהן תלויה מאוד בסוג, בשלב ובטיפול, והמודל בנוי על האוכלוסייה הכללית. לכן ההערכה כאן כנראה אופטימית מדי עבורך, והרופא או הרופאה המטפלים הוא הכתובת.'));
    if (cnd.indexOf('mi') >= 0 || cnd.indexOf('stroke') >= 0) n.push(L('התקף לב ואירוע מוחי נכללו במספר לפי ממוצע של כל מי שעבר אירוע כזה (ERFC 2015). המצב האישי, הזמן שעבר מאז והטיפול יכולים לשנות את התמונה במידה רבה.'));
    if (meds.indexOf('bp') >= 0 && r.contributions.some(function (c) { return c.id === 'bp'; })) n.push(L('לחץ הדם שהזנת נמדד תחת טיפול תרופתי. המודל משתמש בערך הנמדד; מי שמאוזן בעזרת תרופות נמצא בדרך כלל בסיכון מעט גבוה יותר ממי שיש לו אותו ערך ללא טיפול.'));
    if (meds.indexOf('statin') >= 0 && r.contributions.some(function (c) { return c.id === 'chol'; })) n.push(L('ערכי הכולסטרול שהזנת נמדדו תחת טיפול בסטטינים, והמודל משתמש בערך הנמדד.'));
    var hN = num(data.height), wN = num(data.weight), wa = num(data.waist), bmiN = hN && wN ? wN / Math.pow(hN / 100, 2) : null;
    if (bmiN !== null && bmiN > 25 && bmiN < 30 && wa !== undefined && wa < (data.sex === 'f' ? 80 : 94)) n.push(L('ה-BMI שלך מעל 25, אבל היקף המותניים בטווח התקין. זה מתאים יותר למסת שריר מאשר לעודף שומן, ולכן לא מוצגת המלצה לרדת במשקל. היקף המותניים כבר מקזז חלק מההשפעה של ה-BMI בחישוב.'));
    if (r.limits && r.limits.upper) n.push(L('השילוב שהזנת מגיע לגבול העליון של המודל, ולכן ההערכה פחות בטוחה. כדאי לדבר על כך עם רופא או רופאה.'));
    // הודעת רצפה הוסרה (20.11.2026): הרצפה 0.40 נפגשת כבר אצל לא-מעשן בכושר טוב, והיא לא מכוילת. הדגל limits.lower נשאר ב-compute למידע.
    if (expiredLabs.length) {
      n.unshift(L('ערכי בדיקות שהתאריך שלהם מוקדם מ-24 חודשים לא נכללו בחישוב: ') + expiredLabs.map(function (x) { return LabParser.nameOf(x.id) + ' (' + heDate(x.date) + ')'; }).join(', ') +
        L('. כדי שייכללו, אפשר להעלות בדיקה עדכנית או להזין ערך עדכני ידנית.'));
    }
    if (undatedLabs.length) {
      n.push(L('לערכי הבדיקות האלה אין תאריך ידוע (הוקלדו או נשארו מהזנה קודמת): ') + undatedLabs.map(function (id) { return LabParser.nameOf(id); }).join(', ') +
        L('. הם נכללו בחישוב. אם הם ישנים, ההערכה פחות מדויקת. העלאת הבדיקה מהקובץ שומרת את התאריך שלה.'));
    }
    if (staleLabs.length && r.derived.phenoAge === undefined) {
      n.push(L('הגיל הביולוגי לא חושב, כי הערכים שהועלו אינם מאותה תקופה (חלון של 12 חודשים). ערכים ישנים: ') + staleLabs.map(function (x) {
        var T = LabParser.TESTS.filter(function (t) { return t.id === x.id; })[0];
        return (T ? T.label : x.id) + ' (' + heDate(x.date) + ')';
      }).join(', ') + L('. אפשר להזין ערך עדכני ידנית בשדה המתאים, או להעלות בדיקה חדשה.'));
    }
        if (r.derived.phenoMissing) n.push(L('כדי לחשב גיל ביולוגי חסרים עוד: ') + r.derived.phenoMissing.join(', ') + '.');
    if (r.derived.phenoAge !== undefined) n.push(L('כשמחושב גיל ביולוגי, CRP ותפקוד הכליות כבר כלולים בו, ולכן הם לא מופיעים כגורמים נפרדים.'));
    if (r.derived.egfr !== undefined && r.derived.egfr < 60) n.push(L('ה-eGFR המחושב מהקריאטינין שלך (') + Math.round(r.derived.egfr) + L(') נמוך מ-60. תוצאה בודדת אינה אבחנה, אבל כדאי להראות אותה לרופא או לרופאה.'));
    if (r.derived.cholRatio !== undefined) n.push(L('יחס כולסטרול כללי ל-HDL שלך: ') + fmt(r.derived.cholRatio) + L('. לפי Prospective Studies Collaboration, היחס הזה הוא המנבא הטוב ביותר מבין מדדי הכולסטרול לתמותה ממחלת לב.'));
    if (h.indexOf('breast') >= 0 || h.indexOf('colon') >= 0) n.push(L('סיפור משפחתי של סרטן שד, שחלה או מעי גס לא נכלל בחישוב. הוא נוגע בעיקר לסיכון האישי למחלה עצמה, ופחות לתוחלת החיים הממוצעת. אם קרוב מדרגה ראשונה אובחן לפני גיל 50, זו סיבה חזקה יותר לשאול רופא או רופאה על בדיקות סקר מוקדמות ועל ייעוץ גנטי.'));
    if (h.indexOf('fh') >= 0) n.push(L('כולסטרול גבוה משפחתי (FH) הוא מצב תורשתי שמעלה מאוד את הסיכון למחלת לב מוקדמת, והוא ניתן לטיפול. אם לא נבדקת, שווה לבדוק.'));
    if (h.indexOf('t2d') >= 0 || h.indexOf('alz') >= 0) n.push(L('סוכרת סוג 2 ואלצהיימר במשפחה מעלים את הסיכון האישי למחלות אלה, אך לא מצאתי להם יחס סיכונים מבוסס לתמותה כללית, ולכן הם לא נכללו במספר.'));
    var earlyP = ['mother', 'father'].some(function (k) { var p = data[k]; return p && p.status === 'dead' && p.cause !== 'external' && num(p.age) !== undefined && num(p.age) < 70; });
    if (earlyP) n.push(L('ציינת שהורה נפטר בגיל צעיר (לפני 70) מסיבה שאינה חיצונית. המחשבון סופר רק אריכות ימים של הורים (הורה שחי מעל 80), ולא מוות מוקדם, ולכן הנתון הזה לא שינה את המספר. יש עדויות לקשר בין גיל הפטירה של הורה לבין תמותת הילדים, אבל לא אימתנו גודל השפעה שאפשר לשלב בחישוב. ייתכן שההערכה כאן מעט אופטימית. הסיבה למוות חשובה יותר מהגיל: כדאי לספר עליה לרופא או לרופאה.'));
    if (o.length) {
      n.push(L('מוצא: המוצא לא שינה את המספר. ההבדלים בתוחלת החיים בין קבוצות מוצא נובעים בעיקר ממדינת המגורים, מהשכלה ומאורח חיים, שכבר נכללים בחישוב, ואין יחס סיכונים עצמאי ומבוסס למוצא עצמו.'));
      if (o.indexOf('ashk') >= 0) n.push(L('בקרב יהודים אשכנזים, כ-1 מכל 40 נושאים מוטציה בגנים BRCA1/2, שמעלה את הסיכון לסרטן שד, שחלה וערמונית. אפשר לשאול את רופא או רופאת המשפחה על בדיקה גנטית.'));
    }
    return n;
  }

  // "מה הלאה?": הכפתורים התחתונים היו רחוקים ונסתרים; כאן הם בולטים ליד "איך אפשר לשפר". החוברת: עברית בלבד, בדיקת ביקוש (ראו דף "בקרוב").
  // 10 השנים הקרובות (28.11.2026, בקשת דן): סיכון לטווח קצר בתדירויות טבעיות ("מתוך 100"), מעקומת ההישרדות הקיימת. בלי שינוי בחישוב.
  // זה הפלט שנבדק ישירות בתיקוף (תמותה ל-5 ול-10 שנים ב-NHANES וב-NHIS; research/validation/RESULTS.md).
  function tenYearHTML(r, who) {
    var pc = r.personal.curve, bc = r.baseline.curve;
    if (!pc || pc.length <= 10 || !bc || bc.length <= 10) return '';
    function per100(s) { var d = (1 - s) * 100; return d < 1 ? L('פחות מ-1') : String(Math.round(d)); }
    return L('<h3>10 השנים הקרובות</h3>') +
      '<p>' + L('מתוך 100 אנשים עם נתונים כמו שלך, כ-') + '<b>' + per100(pc[10]) + '</b>' + L(' ימותו בעשר השנים הקרובות. אצל ') + who + L(' בממוצע: כ-') + per100(bc[10]) + L(' מתוך 100.') + '</p>' +
      '<p class="small muted">' + L('זה החלק שנבדק הכי ישירות: על נתוני תמותה אמריקאיים, מספר מקרי המוות ל-5 ול-10 שנים שהמודל צפה היה קרוב לנצפה, בהפרש של 3 עד 4 אחוזים. זו עדיין הערכה לקבוצה של אנשים דומים, לא לאדם מסוים.') + '</p>';
  }

  function nextStepsHTML() {
    return '<h3>' + L('מה הלאה?') + '</h3><p class="small muted">' + L('החוברת האישית מרכזת את כל התוצאה במסמך אחד להדפסה: מה משפיע אצלך, התוכנית שלך, שאלות לרופא או לרופאה ודף מעקב.') + '</p>' +
      '<div class="nav" style="justify-content:flex-start;flex-wrap:wrap;gap:10px"><button type="button" class="primary" id="nsbook">' + L('החוברת האישית שלי') + '</button><button type="button" id="nsdoc">' + L('דוח הכנה לרופא או לרופאה') + '</button><button type="button" id="nsprint">' + L('הדפסה / שמירה כ-PDF') + '</button></div>';
  }

  // סקר מיקרו אנונימי (גרסת פיתוח): שתי לחיצות שנספרות ב-GA כאירועים, בלי שמירת מידע ובלי מזהה.
  function microSurveyHTML() {
    function row(q, label, opts) {
      return '<p style="margin:12px 0 6px"><b>' + label + '</b></p><div class="nav" style="justify-content:flex-start;flex-wrap:wrap;gap:10px">' +
        opts.map(function (o) { return '<button type="button" data-q="' + q + '" data-a="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
    }
    return '<div id="msurvey"><h3>' + L('שתי שאלות קצרות') + '</h3><p class="small muted">' + L('התשובה נספרת רק אם הסכמת למדידה, בלי קשר למה שהזנת במחשבון. לא נשמרים שם או פרטים אישיים.') + '</p>' +
      row('understood', L('האם הבנת את התוצאה?'), [['yes', L('כן')], ['partly', L('חלקית')], ['no', L('לא')]]) +
      row('first', L('מה היית רוצה לראות קודם?'), [['number', L('את המספר')], ['improve', L('מה אפשר לשפר')]]) +
      '<p class="small muted" id="msthanks" hidden>' + L('תודה!') + '</p></div>';
  }

  function wireMicroSurvey() {
    var ms = document.getElementById('msurvey'); if (!ms) return;
    var answered = {};
    ms.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-q]') : null; if (!b || b.disabled) return;
      var q = b.getAttribute('data-q'), a = b.getAttribute('data-a');
      try { if (window.gtag) window.gtag('event', 'survey_' + q, { answer: a }); } catch (x) { /* */ }
      Array.prototype.forEach.call(ms.querySelectorAll('button[data-q="' + q + '"]'), function (x) { x.disabled = true; x.style.opacity = x === b ? '1' : '0.45'; if (x === b) x.style.fontWeight = '700'; });
      answered[q] = true;
      if (answered.understood && answered.first) document.getElementById('msthanks').hidden = false;
    });
  }

  // שורת "כמה אפשר להוסיף" בתצוגה שבה ההערכה מוסתרת: מהתרחיש הקיים, בלי חישוב חדש
  function hiddenGainHTML(inp, r) {
    var sc = scenario(inp, r); if (!sc) return '';
    return '<p style="margin:10px 0 0">' + L('לפי המודל, שינויים בהרגלים יכולים להוסיף כ-') + '<b dir="ltr">' + fmt(sc.res.personal.expectedAge - r.personal.expectedAge) + '</b>' + L(' שנים. זו הערכה סטטיסטית ולא הבטחה.') + '</p>';
  }

  function renderResultHidden() {
    var inp = collect(), r = LifeModel.compute(inp);
    app.innerHTML = '<div class="card"><div class="rc-grid"><div class="rc-top">' +
      '<div class="hero"><div class="muted">' + L('ההערכה מוכנה') + '</div>' +
      '<p style="margin:8px 0 0">' + L('ההערכה כוללת גיל משוער. אצל חלק מהאנשים מספר כזה מעורר חרדה, ולכן הוא מוסתר כרגע. הוא סטטיסטי, נכון לקבוצות ולא לאדם מסוים. אפשר להציג אותו בכל רגע, או לדלג עליו.') + '</p>' + hiddenGainHTML(inp, r) +
      '<div class="sharerow"><button type="button" class="primary" id="shownum">' + L('הצגת ההערכה') + '</button></div></div></div>' +
      '<div class="rc-disc">' + DISCLAIMER + '</div>' +
      '<div class="rc-left">' + improveHTML(inp, r, true) + '</div>' +
      '<div class="rc-foot">' + guideHTML(inp, r) +
      '<div class="nav"><button id="back">' + L('עריכת הנתונים') + '</button></div></div></div></div>';
    document.getElementById('back').onclick = function () { hideNum = false; step = 1; render(); };
    document.getElementById('shownum').onclick = function () { hideNum = false; render(); };
  }

  // ---------- תוצאה: שלוש נקודות מבט (ממוצע, התוצאה שלך, עם השינויים) ----------

  // תרחיש "עם שינויים": כל השיפורים שהמודל מציע, יחד, כמו "כל השינויים יחד" ב"איך אפשר לשפר". בלי מספרים חדשים, רק המודל הקיים.
  function scenario(inp, r) {
    var list = improvements(inp, r);
    if (!list.length) return null;
    var all = {}; list.forEach(function (x) { Object.assign(all, x.over); });
    var res = LifeModel.compute(Object.assign({}, inp, all));
    return res.personal.expectedAge - r.personal.expectedAge >= 0.1 ? { res: res } : null;
  }
  function reachPct(curve, age0, a) {
    var v = curve[a - age0];
    return v === undefined || v < 0.005 ? L('פחות מ-1%') : Math.round(v * 100) + '%';
  }

  // ציר גילאים אחד עם הטווח (50% ו-80%) ושלושה סמנים. תוויות קרובות עוברות לשורה שנייה, כדי שלא יידרסו.
  function heroScaleHTML(r, sc) {
    var p = r.personal, avg = r.baseline.expectedAge, pot = sc ? sc.res.personal.expectedAge : null;
    var lo = Math.floor((Math.min(p.p10, avg) - 2) / 10) * 10, hi = Math.ceil((Math.max(p.p90, pot || 0) + 2) / 10) * 10;
    function pos(a) { return ((a - lo) / (hi - lo) * 100).toFixed(2); }
    var marks = [{ k: 'avg', v: avg, t: L('ממוצע') }, { k: 'you', v: p.expectedAge, t: L('התוצאה שלך') }];
    if (pot !== null) marks.push({ k: 'pot', v: pot, t: L('עם שינויים') });
    // הרווח המינימלי בין תוויות באותה שורה, לפי רוחב הציר בפיקסלים (תווית רחבה בכ-80 פיקסלים). 25.12.2026: תוויות נדרסו כשהערכים קרובים.
    var axisW = Math.max(240, (app.clientWidth || 600) - 100), minGap = 88 / axisW;
    var last = {}, placed = [], maxRow = 0;
    marks.slice().sort(function (a, b) { return a.v - b.v; }).forEach(function (m) {
      var row = 0; while (last[row] !== undefined && (m.v - last[row]) / (hi - lo) < minGap) row++;
      last[row] = m.v; placed.push({ m: m, row: row }); if (row > maxRow) maxRow = row;
    });
    var s = '<div class="hs" dir="ltr"' + (maxRow ? ' style="height:' + (104 + (maxRow + 1) * 46) + 'px"' : '') + ' role="img" aria-label="' + esc(L('ממוצע') + ' ' + fmt(avg) + ', ' + L('התוצאה שלך') + ' ' + fmt(p.expectedAge) + (pot !== null ? ', ' + L('עם שינויים') + ' ' + fmt(pot) : '')) + '">' +
      '<div class="hs-b80" style="left:' + pos(p.p10) + '%;width:' + (pos(p.p90) - pos(p.p10)).toFixed(2) + '%"></div>' +
      '<div class="hs-b50" style="left:' + pos(p.p25) + '%;width:' + (pos(p.p75) - pos(p.p25)).toFixed(2) + '%"></div>';
    placed.forEach(function (x) {
      s += '<div class="hs-m ' + x.m.k + '" style="left:' + pos(x.m.v) + '%"><i></i><span class="r' + x.row + '">' + esc(x.m.t) + '<br><b>' + fmt(x.m.v) + '</b></span></div>';
    });
    s += '<div class="hs-ax">';
    for (var a = lo; a <= hi; a += 10) s += '<em style="left:' + pos(a) + '%">' + a + '</em>';
    return s + '</div></div>' +
      '<div class="hs-lg"><span><i class="b80"></i>' + L('80% מהאנשים עם נתונים כמו שלך') + ': ' + Math.round(p.p10) + '–' + Math.round(p.p90) + '</span><span><i class="b50"></i>' + L('חצי מהם') + ': ' + Math.round(p.p25) + '–' + Math.round(p.p75) + '</span></div>';
  }

  function trioHTML(r, sc, who) {
    var a0 = r.age;
    function card(cls, lbl, sub, res) {
      return '<div class="tc ' + cls + '"><div class="tc-l">' + lbl + '</div><div class="tc-n">' + fmt(res.expectedAge) + '</div><div class="tc-s">' + sub + '</div>' +
        [90, 100].filter(function (t) { return t > a0; }).map(function (t) {
          return '<div class="tc-r"><span>' + L('סיכוי להגיע לגיל ') + t + '</span><b>' + reachPct(res.curve, a0, t) + '</b></div>';
        }).join('') + '</div>';
    }
    return '<h3 class="tc-h" id="rs-cmp">' + L('שלוש נקודות מבט') + '</h3>' +
      '<p class="small muted">' + L('אותו אדם בשלושה מצבים: הממוצע באוכלוסייה, הנתונים שהזנת, והנתונים אם ישתנו ההרגלים שבהמשך. זו הערכה סטטיסטית ולא הבטחה.') + '</p>' +
      '<div class="trio' + (sc ? '' : ' two') + '">' +
      card('avg', L('ממוצע'), esc(who), r.baseline) +
      card('you', L('התוצאה שלך'), L('לפי מה שהזנת'), r.personal) +
      (sc ? card('pot', L('עם שינויים'), L('כל השיפורים שהמודל מציע, יחד'), sc.res.personal) : '') +
      '</div>';
  }

  function renderResult() {
    if (hideNum) { renderResultHidden(); return; }
    var inp = collect(), r = LifeModel.compute(inp);
    var p = r.personal, b = r.baseline, diff = p.expectedAge - b.expectedAge;
    var year = new Date().getFullYear() + Math.round(p.remaining);
    var who = (inp.sex === 'f' ? L('אישה בת ') : L('גבר בן ')) + r.age + L(' ב') + LIFE_TABLES[inp.country].name;
    var deltaTxt = Math.abs(diff) < 0.05 ? L('זהה לממוצע של ') + who + ' (' + fmt(b.expectedAge) + ')'
      : '<b class="' + (diff > 0 ? 'pos' : 'neg') + '" dir="ltr">' + signed(diff) + L('</b> שנים לעומת הממוצע של ') + who + ' (' + fmt(b.expectedAge) + ')';
    var tips = r.contributions.filter(function (c) { return c.years < -0.3 && TIPS[c.id]; }).reverse().map(function (c) { return TIPS[c.id]; });
    var notes = buildNotes(r), sc = scenario(inp, r), hist = recordHist(inp, r);
    function pct(x) { return x < 0.005 ? L('פחות מ-1%') : Math.round(x * 100) + '%'; }
    var stats = [80, 90, 100].filter(function (t) { return t > r.age; }).map(function (t) {
      return '<div class="stat"><b>' + pct(p['reach' + t]) + L('</b><span>סיכוי להגיע לגיל ') + t + '</span></div>';
    }).join('');

    app.innerHTML = '<div class="card"><div class="rc-grid">' +
      '<div class="rc-top" id="rs-pic">' +
      '<div class="hero"><div class="muted">' + L('חצי מהאנשים עם נתונים כמו שלך חיים עד גיל שבין') + '</div><div class="big" dir="ltr">' + Math.round(p.p25) + '–' + Math.round(p.p75) + '</div>' +
      '<div class="sub">' + L('הערכה ממוצעת: ') + '<b dir="ltr">' + fmt(p.expectedAge) + '</b></div>' +
      L('<div class="sub">בממוצע, אנשים עם נתונים כמו שלך חיים עוד כ-') + Math.round(p.remaining) + L(' שנים, עד סביבות שנת ') + year + '</div>' +
      '<div class="delta">' + deltaTxt + '</div>' + histLineHTML(hist, p.expectedAge) +
      (sc ? '<div class="sub" style="margin-top:6px">' + L('לפי המודל, שינויים בהרגלים יכולים להוסיף כ-') + '<b dir="ltr">' + fmt(sc.res.personal.expectedAge - p.expectedAge) + '</b>' + L(' שנים. זו הערכה סטטיסטית ולא הבטחה.') + '</div>' : '') +
      L('<div class="sharerow"><button type="button" class="sharebtn" id="share">שיתוף התוצאה</button><button type="button" class="remindbtn" id="remind">תזכורת ביומן בעוד 3 חודשים</button><span class="small muted" id="sharestat" role="status"></span></div>') + '</div>' +
      heroScaleHTML(r, sc) + trioHTML(r, sc, who) +
      refineHTML() + '</div>' + resultTabsHTML() +
      '<div class="rc-disc">' + DISCLAIMER + '</div>' +
      '<div class="rc-left">' +
      '<span id="rs-change"></span>' + improveHTML(inp, r) +
      nextStepsHTML() +
      microSurveyHTML() +
      bioAgeHTML(r) +

      L('<h3>הטווח, לא רק המספר</h3>') +
      L('<p>אף מודל לא יודע לנבא תאריך. מתוך אנשים עם נתונים כמו שלך, <b>חצי</b> חיים עד גיל שבין <b>') + Math.round(p.p25) + L(' ל-') + Math.round(p.p75) +
      L('</b>, ו-<b>80%</b> עד גיל שבין <b>') + Math.round(p.p10) + L(' ל-') + Math.round(p.p90) + '</b>.</p>' +
      '<div dir="ltr">' + rangeChart(r) + '</div>' +
      L('<div class="legend"><span><i class="band"></i>50% מהמקרים</span><span><i class="band wide"></i>80% מהמקרים</span></div>') +
      (stats ? '<div class="stats" style="margin-top:18px">' + stats + '</div>' : '') +
      tenYearHTML(r, who) +

      planHTML(inp, r) +
      trainingHTML(inp) +
      testsHTML(inp) +

      '<span id="rs-why"></span>' + L('<h3>מה מוסיף ומה מוריד שנים</h3>') +
      L('<p class="small muted">השפעת כל גורם בשנים, ביחס לממוצע האוכלוסייה. הסכום שווה להפרש הכולל מהממוצע.') + L(' הקשרים סטטיסטיים ולא בהכרח סיבתיים, ולכן זו אינה הבטחה לרווח בפועל.</p>') +
      waterfallHTML(r) +
      (typeof SiteRender !== 'undefined' && SiteRender.byId && SiteRender.byId('brain') ? '<p class="small muted">' + L('רוב ההרגלים כאן, כמו לחץ דם, עישון, פעילות ובדידות, קשורים גם לסיכון לירידה קוגניטיבית.') + ' <a href="' + SiteURL('topic', 'brain') + '">' + L('למדריך: בריאות המוח') + '</a></p>' : '') +
      '</div>' +
      '<div class="rc-right">' +
      histChartHTML(hist) +
      trendsHTML(inp, r) +
      othersHTML() +

      L('<h3>הסיכוי להגיע לכל גיל</h3><div dir="ltr">') + survivalChart(r) + '</div>' +
      L('<div class="legend"><span><i></i>ההערכה שלך</span><span><i class="base"></i>ממוצע: ') + esc(who) + '</span></div>' +

      (notes.length ? L('<h3>הערות</h3><ul class="notes">') + notes.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +

      simHTML(inp, r) +
      '</div>' +
      '<div class="rc-foot">' +
      guideHTML(inp, r) +
      '<p style="margin-top:14px"><a href="' + SiteURL('topics') + '">' + L('לכל המדריכים באתר: תזונה, צום, סוכר, תנועה, קשרים חברתיים ועוד') + (LANGS[LANG].dir === 'rtl' ? ' ←' : ' →') + '</a></p>' +

      L('<h3>איך זה מחושב</h3>') +
      L('<details><summary>השיטה בקצרה</summary><p class="small" style="margin-top:8px">נקודת הבסיס היא לוח התמותה של ארגון הבריאות העולמי לשנת ') + LIFE_TABLE_YEAR + L(' (השנה האחרונה לפני הקורונה), לפי מדינה ומין. כל גורם סיכון מתורגם ליחס סיכונים (Hazard Ratio) מתוך מחקר מפורסם, מנורמל לממוצע האוכלוסייה, ומכפיל את קצב התמותה בכל גיל. יחסי הסיכון נחלשים בגיל מבוגר, כפי שנמצא במחקרים. מכיוון שגורמי הסיכון מתואמים זה עם זה, הגורם החזק ביותר נספר במלואו והאחרים במשקל מופחת, והיחס המשולב מוגבל לטווח 0.4–8.</p>') +
      L('טבלת התמותה משקפת את התמותה של היום, ולא שיפורים עתידיים ברפואה. לכן ההערכה לצעירים כנראה שמרנית, כלומר נמוכה מדי.') +
      L('<details><summary>המקורות ויחסי הסיכון ששימשו</summary><p class="small muted" style="margin-top:8px">ליד כל מקור מופיע יחס הסיכון (HR) ששימש במודל. מעל 1 פירושו סיכון גבוה יותר, ומתחת ל-1 נמוך יותר. אלה הערכים מהמחקר, לפני הנרמול לממוצע האוכלוסייה ולפני ההיחלשות בגיל מבוגר.</p><ol>') + SOURCES.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol></details></details>' +

      L('<div class="nav"><button id="back">עריכת הנתונים</button><button class="primary" id="print">הדפסה / שמירה כ-PDF</button></div></div></div></div>');

    wireSim(inp, r);
    wireShare(inp, r); wireReminder(); wireResultTabs(); wireBackup(app, function () { renderResult(); });
    document.getElementById('back').onclick = function () { step = 1; render(); };
    var rf = document.getElementById('refine'); if (rf) rf.onclick = function () { setMode('full'); step = 1; render(); };
    document.getElementById('print').onclick = function () { window.print(); };
    var pb = document.getElementById('print'), db = document.createElement('button');
    db.textContent = L('דוח הכנה לרופא או לרופאה'); db.id = 'docrep'; pb.parentNode.insertBefore(db, pb);
    db.onclick = function () {
      app.innerHTML = doctorReport(inp, r); window.scrollTo(0, 0);
      document.getElementById('docback').onclick = renderResult;
      document.getElementById('docprint').onclick = function () { window.print(); };
    };
    wireMicroSurvey();
    var nsd = document.getElementById('nsdoc'); if (nsd) nsd.onclick = function () { db.onclick(); };
    var nsb = document.getElementById('nsbook'); if (nsb) nsb.onclick = function () { openBooklet(inp, r); };
    var nsp = document.getElementById('nsprint'); if (nsp) nsp.onclick = function () { window.print(); };
  }

  var SOURCES = [
    L('<b>בסיס:</b> WHO Global Health Observatory, Life tables by country, 2019 (nqx, ex).'),
    L('<b>עישון:</b> Jha P. et al. 21st-Century Hazards of Smoking and Benefits of Cessation in the United States. <i>NEJM</i> 2013;368:341–50. <span class="hrnote">במודל: עישון כיום: 2.8 בגברים, 3.0 בנשים. הפסקת עישון: 1.0 בגיל 25–34, 1.2 ב-35–44, 1.5 ב-45–54, 1.7 ב-55–64; מעל 65: 1.9 (הנחה)</span>'),
    L('<b>BMI:</b> Global BMI Mortality Collaboration. Body-mass index and all-cause mortality: individual-participant-data meta-analysis of 239 prospective studies. <i>Lancet</i> 2016;388:776–86. <span class="hrnote">במודל: מתחת ל-18.5: 1.51 · 18.5–20: 1.13 · 25–27.5: 1.07 · 27.5–30: 1.20 · 30–35: 1.45 · 35–40: 1.94 · 40+: 2.76 (ייחוס: 20–25). העקומה קרובה לזו של נשים; לגברים ההשפעה מעל BMI 21 מוגברת פי 1.43 בלוג, כי במאמר הסיכון בגברים גבוה יותר (השמנה דרגה 1: 1.70 לעומת 1.37 בנשים)</span>'),
    L('<b>פעילות גופנית:</b> Arem H. et al. Leisure Time Physical Activity and Mortality. <i>JAMA Intern Med</i> 2015;175:959–67. <span class="hrnote">במודל: פחות מ-150 דק׳ בשבוע: 0.80 · 150–300: 0.69 · 300–450: 0.63 · מעל 450: 0.61 (ייחוס: ללא פעילות)</span>'),
    L('<b>אלכוהול:</b> Wood A.M. et al. Risk thresholds for alcohol consumption. <i>Lancet</i> 2018;391:1513–23. <span class="hrnote">במודל: 8–14 מנות בשבוע: 1.05 · 15–25: 1.16 · מעל 25: 1.57 (נגזר מהפרשי תוחלת החיים במחקר)</span>'),
    L('<b>שינה:</b> Cappuccio F.P. et al. Sleep Duration and All-Cause Mortality. <i>Sleep</i> 2010;33:585–92. <span class="hrnote">במודל: פחות מ-6 שעות: 1.12 · מעל 9 שעות: 1.30</span>'),
    L('<b>פירות וירקות:</b> Wang X. et al. Fruit and vegetable consumption and mortality. <i>BMJ</i> 2014;349:g4490. <span class="hrnote">במודל: 0.95 לכל מנה ביום, עד 5 מנות</span>'),
    L('<b>בידוד חברתי ובדידות:</b> Wang F. et al. A systematic review and meta-analysis of 90 cohort studies of social isolation, loneliness and mortality. <i>Nat Hum Behav</i> 2023;7:1307–19. <span class="hrnote">במודל: מעט מפגשים: 1.32 · בדידות: 1.14</span>'),
    L('<b>קצב הליכה:</b> Yates T. et al. Association of walking pace and handgrip strength with all-cause, cardiovascular, and cancer mortality: a UK Biobank observational study. <i>Eur Heart J</i> 2017;38:3232–40. <span class="hrnote">במודל, לעומת הליכה מהירה: ממוצע 1.09 / 1.17, איטי 1.56 / 1.63 (נשים / גברים); רק כשאין VO2max</span>'),
    L('<b>השכלה:</b> IHME-CHAIN Collaborators. Effects of education on adult mortality. <i>Lancet Public Health</i> 2024;9:e155–65. <span class="hrnote">במודל: לכל שנת לימוד: 2.9% פחות סיכון עד גיל 50, 1.9% בגיל 50–69, 0.8% מגיל 70</span>'),
    L('<b>סוכרת:</b> Emerging Risk Factors Collaboration. Diabetes Mellitus, Fasting Glucose, and Risk of Cause-Specific Death. <i>NEJM</i> 2011;364:829–41. <span class="hrnote">במודל: סוכרת: 1.80. בלי סוכרת: 1.10 לכל 18 מ"ג/ד"ל גלוקוז בצום מעל 100</span>'),
    L('<b>לחץ דם:</b> Prospective Studies Collaboration. Age-specific relevance of usual blood pressure to vascular mortality. <i>Lancet</i> 2002;360:1903–13. <span class="hrnote">במודל: פי 2 בתמותה ממחלות לב וכלי דם לכל 20 ממ"כ סיסטולי (או 10 דיאסטולי), מוחל על 30% מהתמותה</span>'),
    L('<b>כולסטרול:</b> Prospective Studies Collaboration. Blood cholesterol and vascular mortality by age, sex, and blood pressure. <i>Lancet</i> 2007;370:1829–39. <span class="hrnote">במודל: לכל 1 mmol/L (כ-39 מ"ג/ד"ל): 2.27 עד גיל 50, 1.52 בגיל 50–69, 1.20 מגיל 70, לתמותה ממחלת לב איסכמית, מוחל על 15% מהתמותה</span>'),
    L('<b>כליות:</b> CKD Prognosis Consortium. Association of eGFR and albuminuria with all-cause and cardiovascular mortality. <i>Lancet</i> 2010;375:2073–81. חישוב eGFR: Inker L.A. et al. <i>NEJM</i> 2021;385:1737–49 (CKD-EPI 2021). <span class="hrnote">במודל: eGFR 60: 1.18 · 45: 1.57 · 15: 3.14 (ייחוס: 75 ומעלה). חלבון בשתן (ACR) 10: 1.20 · 30: 1.63 · 300: 2.22 (ייחוס: 5)</span>'),
    L('<b>CRP:</b> Emerging Risk Factors Collaboration. C-reactive protein concentration and risk of coronary heart disease, stroke, and mortality. <i>Lancet</i> 2010;375:132–40. <span class="hrnote">במודל: 1.34 לכל עלייה של פי 3 בערך</span>'),
    L('<b>אריכות ימים של ההורים:</b> Atkins J.L. et al. Longer-Lived Parents and Cardiovascular Outcomes. <i>JACC</i> 2016;68:874–5. <span class="hrnote">במודל: 0.83 לכל עשור שהורה חי מעבר לגיל 80. סבים וסבתות: חצי מזה (הנחה)</span>'),
    L('<b>מחלת לב מוקדמת במשפחה:</b> Lloyd-Jones D.M. et al. Parental Cardiovascular Disease as a Risk Factor for Cardiovascular Disease in Middle-aged Adults. <i>JAMA</i> 2004;291:2204–11. <span class="hrnote">במודל: 2.0 בגברים, 1.7 בנשים לאירועי לב וכלי דם, מוחל על 30% מהתמותה (כ-1.25 לתמותה הכוללת)</span>'),
    L('<b>גיל ביולוגי:</b> Levine M.E. et al. An epigenetic biomarker of aging for lifespan and healthspan. <i>Aging</i> 2018;10:573–91; Liu Z. et al. A new aging measure captures morbidity and mortality risk across diverse subpopulations from NHANES IV. <i>PLoS Med</i> 2018;15:e1002718 (והתיקון לנוסחה, 2019). <span class="hrnote">במודל: 1.09 לכל שנה של גיל ביולוגי מעל הגיל בפועל</span>'),
    L('<b>הערכה עצמית של הבריאות:</b> DeSalvo K.B. et al. Mortality Prediction with a Single General Self-Rated Health Question. <i>J Gen Intern Med</i> 2006;21:267–75. <span class="hrnote">במודל: טובה: 1.23 · בינונית: 1.44 · גרועה: 1.92 (ייחוס: מצוינת)</span>'),
    L('<b>התקף לב, שבץ וסוכרת יחד:</b> Emerging Risk Factors Collaboration. Association of Cardiometabolic Multimorbidity With Mortality. <i>JAMA</i> 2015;314:52–60. <span class="hrnote">במודל: התקף לב: 2.0 · שבץ: 2.1 · אחד מהם עם סוכרת: 3.7–3.8 · שניהם: 3.5 · שלושתם: 6.9</span>'),
    L('<b>דופק במנוחה:</b> Zhang D. et al. Resting heart rate and all-cause and cardiovascular mortality in the general population. <i>CMAJ</i> 2016;188:E53–63. <span class="hrnote">במודל: 1.09 לכל 10 פעימות בדקה</span>'),
    L('<b>היקף מותניים:</b> Cerhan J.R. et al. A Pooled Analysis of Waist Circumference and Mortality in 650,000 Adults. <i>Mayo Clin Proc</i> 2014;89:335–45. <span class="hrnote">במודל: 1.07 בגברים, 1.09 בנשים, לכל 5 ס"מ</span>'),
    L('<b>כושר אירובי:</b> Kodama S. et al. Cardiorespiratory Fitness as a Quantitative Predictor of All-Cause Mortality. <i>JAMA</i> 2009;301:2024–35. ערכי ייחוס: Kaminsky L.A. et al. (FRIEND Registry). <i>Mayo Clin Proc</i> 2015;90:1515–23. <span class="hrnote">במודל: 0.87 לכל MET (3.5 מ"ל/ק"ג/דקה) של VO2max מעל החציון לגיל ולמין</span>'),
    L('<b>ישיבה:</b> Chau J.Y. et al. Daily Sitting Time and All-Cause Mortality: A Meta-Analysis. <i>PLoS One</i> 2013;8:e80000. <span class="hrnote">במודל: 1.02 לכל שעה ביום בין 3 ל-7 שעות, 1.05 לכל שעה מעל 7</span>'),
    L('<b>מצב משפחתי:</b> Wang Y. et al. Sex differences in the association between marital status and the risk of cardiovascular, cancer, and all-cause mortality. <i>Glob Health Res Policy</i> 2020;5:4. <span class="hrnote">במודל: ללא בן או בת זוג: 1.46 בגברים, 1.22 בנשים</span>'),
    L('<b>טריגליצרידים:</b> Liu J. et al. Effects of blood triglycerides on cardiovascular and all-cause mortality. <i>Lipids Health Dis</i> 2013;12:159. <span class="hrnote">במודל: 1.12 לכל 88.6 מ"ג/ד"ל (1 mmol/L)</span>'),
    L('<b>Lp(a):</b> Langsted A. et al. High lipoprotein(a) and high risk of mortality. <i>Eur Heart J</i> 2019;40:2760–70. <span class="hrnote">במודל: 1.05 לכל 50 מ"ג/ד"ל</span>'),
    L('<b>GGT:</b> Kunutsor S.K. et al. Liver enzymes and risk of all-cause mortality in general populations. <i>Int J Epidemiol</i> 2014;43:187–201. <span class="hrnote">במודל: 1.07 לכל 5 יחידות, עד 1.6 לכל היותר</span>'),
    L('<b>שנים בריאות (לא נכלל במודל):</b> Li Y. et al. Healthy lifestyle and life expectancy free of cancer, cardiovascular disease, and type 2 diabetes: prospective cohort study. <i>BMJ</i> 2020;368:l6669. <span class="hrnote">בגיל 50, ארבעה או חמישה הרגלים בריאים: 31.1 שנים ללא מחלה בגברים (לעומת 23.5 ללא הרגלים), 34.4 בנשים (לעומת 23.7). לא משמש בחישוב</span>'),
    L('<b>שנים בריאות (לא נכלל במודל):</b> Stenholm S. et al. Smoking, physical inactivity and obesity as predictors of healthy and disease-free life expectancy between ages 50 and 75: a multicohort study. <i>Int J Epidemiol</i> 2016;45:1260–70. <span class="hrnote">ללא גורמי סיכון מול שניים ומעלה: כ-7.6 (גברים) ו-7.2 (נשים) שנים נוספות בבריאות טובה, ו-5.7 ו-5.2 שנים ללא מחלה כרונית, בין הגילים 50 ל-75. לא משמש בחישוב</span>'),
    L('<b>שנים בריאות (לא נכלל במודל):</b> Nyberg S.T. et al. Association of Healthy Lifestyle With Years Lived Without Major Chronic Diseases. <i>JAMA Intern Med</i> 2020;180:760–8. <span class="hrnote">ציון אורח חיים הטוב ביותר מול הגרוע ביותר: 9.9 שנים נוספות ללא מחלה כרונית בגברים ו-9.4 בנשים, בין הגילים 40 ל-75 (לפי התקציר). לא משמש בחישוב</span>'),
    L('<b>בדיקת סבירות לשילוב הגורמים:</b> Li Y. et al. Impact of Healthy Lifestyle Factors on Life Expectancies in the US Population. <i>Circulation</i> 2018;138:345–55.'),
    L('<b>בדיקה עצמית של כוח הרגליים (לא נכלל במודל):</b> Cooper R. et al. Objectively measured physical capability levels and mortality: systematic review and meta-analysis. <i>BMJ</i> 2010;341:c4467. <span class="hrnote">קימה מכיסא, האיטיים מול המהירים: 1.96 (1.56–2.46), במחקרים שבהם הגיל הממוצע מעל 70. לא בשימוש בחישוב</span>')
  ];

  function renderGuide() {
    var hasData = num(data.age) !== undefined && !!data.sex;
    app.innerHTML = L('<div class="card"><h1 style="font-size:clamp(26px,5vw,36px)">שינה, תזונה ולחץ</h1>') +
      L('<p class="muted">שלושה נושאים שאפשר לשפר, עם צעדים מעשיים ומקורות. אפשר לקרוא בלי להזין שום נתון.</p>') +
      guideHTML() +
      L('<div class="nav"><button id="gback">חזרה</button><button class="primary" id="gcalc">') + (hasData ? L('לתוצאה שלי, עם התאמה אישית') : L('לחישוב תוחלת החיים שלי')) + '</button></div></div>';
    document.getElementById('gback').onclick = function () { step = 0; render(); };
    document.getElementById('gcalc').onclick = function () { step = hasData ? steps().length + 1 : 1; render(); };
  }

  // ---------- קישור ממולא מראש, למשל מסוכן בינה מלאכותית (23.12.2026, החלטת דן) ----------
  // #age=50&sex=m&country=USA&smoking=never. החלק שאחרי # לא נשלח לשרת; מוחקים אותו מהכתובת מיד אחרי הקריאה.
  // הקישור מחליף את התשובות השמורות (לא ממזגים, כדי לא לערבב נתונים של אדם אחר). ערך לא מוכר או מחוץ לטווח לא נכנס.
  var prefillNote = null;
  var PREFILL_TYPES = { num: 1, select: 1, choice: 1, multi: 1 };
  var LAB_IDS = ['sbp', 'dbp', 'tc', 'hdl', 'ldl', 'tg', 'glucose', 'hba1c', 'creatinine', 'crp', 'ggt', 'acr', 'lpa', 'albumin', 'alp', 'wbc', 'lymph', 'mcv', 'rdw'];
  function parsePrefill(h) {
    var vals = {}, bad = [];
    String(h || '').replace(/^#/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('='), k, v;
      try { k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i)).trim(); v = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')).trim(); }
      catch (e) { bad.push((i < 0 ? kv : kv.slice(0, i)).slice(0, 20)); return; }
      var f = /^[A-Za-z]\w{0,20}$/.test(k) ? fieldById(k) : null, ok = false;
      if (f && PREFILL_TYPES[f.type] && v !== '') {
        if (f.type === 'num') { var n = num(v); if (n !== undefined && n >= f.min && n <= f.max) { vals[k] = String(n); ok = true; } }
        else if (f.type === 'select') { v = v.toUpperCase(); if (LIFE_TABLES[v]) { vals[k] = v; ok = true; } }
        else {
          var allowed = f.options.map(function (o) { return o[0]; }).filter(function (x) { return x !== ''; });
          if (f.type === 'choice') { if (allowed.indexOf(v) >= 0) { vals[k] = v; ok = true; } }
          else {
            var list = v.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
            if (list.length && list.every(function (x) { return allowed.indexOf(x) >= 0; })) { vals[k] = list.filter(function (x, j) { return list.indexOf(x) === j; }); ok = true; }
          }
        }
      }
      if (!ok) bad.push(k.slice(0, 20));
    });
    return { vals: vals, bad: bad };
  }
  function applyPrefill(h) {
    var p = parsePrefill(h), ids = Object.keys(p.vals);
    history.replaceState(null, '', location.pathname + location.search);
    if (!ids.length) { step = 0; render(); return; }
    data = Object.assign({ country: DEF_COUNTRY }, p.vals);
    if (ids.some(function (k) { return LAB_IDS.indexOf(k) >= 0; })) data.hasLabs = 'yes';
    var quick = [];
    QUICK[0].fields.forEach(function (f) { (f.row || [f]).forEach(function (x) { if (x && x.id) quick.push(x.id); }); });
    setMode(ids.every(function (k) { return quick.indexOf(k) >= 0; }) ? 'quick' : 'full');
    var ready = num(data.age) !== undefined && !!data.sex;
    prefillNote = { bad: p.bad, ready: ready };
    step = ready ? steps().length + 1 : 1;
    render();
  }
  function showPrefillNote() {
    var n = prefillNote; prefillNote = null;
    var box = app.querySelector('.card') || app;
    box.insertAdjacentHTML('afterbegin', '<div class="welcome" id="prefillnote">' +
      L('מילאנו את המחשבון מהנתונים שהגיעו בקישור. כדאי לבדוק שהם נכונים, ואפשר לעדכן אותם בכל שלב.') +
      (n.ready ? '' : ' ' + L('חסרים גיל ומין, ולכן נפתח הטופס.')) +
      (n.bad.length ? ' ' + L('שדות שלא זוהו ולא נכנסו לחישוב: ') + '<span dir="ltr">' + esc(n.bad.join(', ')) + '</span>' : '') + '</div>');
  }

  function render() {
    save();
    if (step === 'guide') renderGuide();
    else if (step <= 0) renderIntro();
    else if (step <= steps().length) renderStep();
    else renderResult();
    if (prefillNote) showPrefillNote();
    window.scrollTo(0, 0);
  }

  app.addEventListener('input', saveSoon);
  app.addEventListener('change', saveSoon);
  document.getElementById('wipe').onclick = function () {
    if (!window.confirm(L('למחוק את כל הנתונים שהוזנו ונשמרו במכשיר הזה?'))) return;
    wipe(); step = 0;
    if (document.body.getAttribute('data-page') === 'calc') render(); else location.reload();
  };

  // האתר (site.js) מנתב בין העמודים, ומבקש מהמחשבון להציג את עצמו כשעוברים אליו
  window.Calc = {
    open: function (s) { if (s !== undefined) step = s; render(); },
    hasData: function () { return num(data.age) !== undefined && !!data.sex; },
    sample: openSample,
    prefill: applyPrefill
  };
})();
