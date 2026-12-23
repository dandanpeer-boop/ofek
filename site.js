/*
 * האתר: עמוד בית, עמודי נושא ו"איך זה עובד". כל עמוד הוא קובץ HTML אמיתי בכתובת משלו
 * (למשל en/sleep/), שנבנה מראש ב-build-site.js, כדי שמנועי חיפוש יוכלו לקרוא אותו.
 * בדפדפן, הקובץ הזה מצייר את העמוד מחדש (אותו תוכן) ומחבר את החלקים האינטראקטיביים.
 * SiteRender — פונקציות טהורות שמחזירות HTML, משמשות גם את build-site.js ב-Node.
 */
var SiteRender = (function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  /* [[פרטים סטטיסטיים]] בטקסט הופך לסמל ⓘ עם הסבר בריחוף או במגע */
  function rich(s) {
    return esc(s).replace(/\[\[([^\]]+)\]\]/g, function (_, t) {
      return '<span class="ci" tabindex="0" role="note" aria-label="' + L('פרטים סטטיסטיים') + ': ' + t + '"><span aria-hidden="true">ⓘ</span><span class="ci-tip" aria-hidden="true">' + t + '</span></span>';
    });
  }
  function byId(id) { for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) return TOPICS[i]; return null; }
  function hasData() {
    if (typeof window === 'undefined') return false;
    if (window.Calc) return window.Calc.hasData();
    try { var d = JSON.parse(localStorage.getItem('ofek-data-v1') || 'null'); return !!(d && d.age && d.sex); } catch (e) { return false; }
  }
  var FWD = function () { return LANGS[LANG].dir === 'rtl' ? '←' : '→'; };

  /* אייקונים בקו, 24x24, בצבע הטקסט */
  var ICONS = {
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-4 6-7 10-9"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    run: '<circle cx="14" cy="4.5" r="1.8"/><path d="M8 21l3-6 3 2v5M6 11l3-3h4l3 4 3 1M11 15l-1-5"/>',
    wave: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/><path d="M3 17c2-3 4-3 6 0s4 3 6 0 4-3 6 0" opacity=".5"/>',
    people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M3.5 19c.8-3.5 3-5 5.5-5s4.7 1.5 5.5 5M15 14.2c2.6-.4 4.6 1 5.4 4.3"/>',
    glass: '<path d="M7 3h10l-1 8a4 4 0 0 1-8 0z"/><path d="M12 15v5M8.5 20h7"/><path d="M4 4l16 16" opacity=".55"/>',
    pulse: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    pill: '<path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l9-9a4.95 4.95 0 0 1 7 7z"/><path d="M8.5 8.5l7 7"/>',
    arrow: '<path d="M15 6l-6 6 6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h1M12 12h1M15.5 12h0M8.5 16h1M12 16h1M15.5 16h0"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    watch: '<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3M12 10v2.5l1.5 1"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* כרטיס המוצר בדף הבית: עקומת הישרדות כללית (בלי מספרים) ושלוש תגיות בידול */
  // דף הבית: איור + שלושה צעדים פשוטים (28.11.2026, בחירת דן: "להאכיל בכפית"). האיור נוצר בג'מיני על ידי דן (img/hero-horizon*.webp).
  function heroArt() {
    var steps = [L('עונים על כמה שאלות, בערך דקה'), L('מקבלים הערכה אישית, כטווח של שנים'), L('רואים מה אפשר לשפר, ובכמה שנים')];
    return '<div class="hero-art pic">' +
      '<img src="/img/hero-horizon.webp" srcset="/img/hero-horizon-720.webp 720w, /img/hero-horizon.webp 1200w" sizes="(max-width: 900px) 92vw, 480px" width="1200" height="896" alt="' + L('איור: אדם יושב על גבעה ומביט בזריחה באופק') + '" fetchpriority="high">' +
      '<ol class="hero-steps">' + steps.map(function (t, i) { return '<li><i>' + (i + 1) + '</i><span>' + t + '</span></li>'; }).join('') + '</ol></div>';
  }

  /* ---------- עמוד הבית ---------- */
  function topicCard(t) {
    return '<a class="tcard" href="' + SiteURL('topic', t.id) + '" style="--h:' + t.hue + '">' +
      '<span class="tcard-ic">' + icon(t.icon) + '</span>' +
      '<span class="tcard-title">' + esc(t.title) + '</span>' +
      '<span class="tcard-text">' + esc(t.short) + '</span>' +
      '<span class="tcard-meta">' + t.mins + ' ' + L('דקות קריאה') + ' ' + icon('arrow', 'sm fwd') + '</span></a>';
  }

  function week() {
    return [
      { d: L('יום ראשון'), t: L('שעת קימה קבועה לכל השבוע'), topic: 'sleep' },
      { d: L('יום שני'), t: L('להחליף משקה ממותק אחד במים'), topic: 'sugar' },
      { d: L('יום שלישי'), t: L('הליכה מהירה של 30 דקות'), topic: 'movement' },
      { d: L('יום רביעי'), t: L('ירק בכל ארוחה'), topic: 'nutrition' },
      { d: L('יום חמישי'), t: L('שיחה עם אדם קרוב'), topic: 'social' },
      { d: L('יום שישי'), t: L('למדוד לחץ דם ולרשום'), topic: 'numbers' },
      { d: L('שבת'), t: L('שלוש דקות של קרקוע ונשימה'), topic: 'stress' }
    ];
  }

  function calcLabel(fresh) { return hasData() ? L('לתוצאה שלי') : fresh; }

  // דף הבית: שישה מדריכים מומלצים, והשאר מאחורי כפתור (28.11.2026, החלטת דן). כל הכרטיסים נמצאים ב-HTML, בשביל מנועי חיפוש.
  var FEATURED = ['sleep', 'nutrition', 'movement', 'habits', 'weight', 'brain'];
  function topicsGrid() {
    var feat = FEATURED.map(byId).filter(Boolean), rest = TOPICS.filter(function (t) { return FEATURED.indexOf(t.id) < 0; });
    if (!rest.length) return '<div class="tgrid">' + feat.map(topicCard).join('') + '</div>';
    return '<div class="tgrid collapsed" id="tgridAll">' + feat.map(topicCard).join('') +
      rest.map(function (t) { return topicCard(t).replace('<a class="tcard"', '<a class="tcard more"'); }).join('') + '</div>' +
      '<div class="alltopics"><button type="button" class="btn ghost" data-alltopics>' + icon('book') + L('כל המדריכים') + ' (' + (feat.length + rest.length) + ')</button></div>';
  }

  function home() {
    var myths = [];
    TOPICS.forEach(function (t) { if (t.myths && t.myths[0]) myths.push({ t: t, m: t.myths[0] }); });
    myths = myths.slice(0, 6);

    return '' +
      '<section class="hero"><div class="hero-in">' +
        '<div class="hero-text">' +
          '<p class="eyebrow">' + L('מדע פשוט לחיים ארוכים') + '</p>' +
          '<h1>' + L('כמה שנים עוד לפניך?') + '<br><span class="h1sub">' + L('מחשבון שמעריך כמה שנים צפויות לך, ומה אפשר לשנות כדי להוסיף עוד.') + '</span>' + '</h1>' +
          '<p class="hero-lead">' + L('מחקרים רבים מראים מה מקצר חיים ומה מאריך אותם. המחשבון מראה איך זה נוגע לך, והמדריכים מסבירים מה אפשר לשנות.') + '</p>' +
          '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '" data-calc-cta>' + icon('calc') + '<span>' + calcLabel(L('לחישוב, כדקה')) + '</span></a>' +
          '<a class="btn ghost" href="' + SiteURL('topics') + '">' + icon('book') + L('למדריכים') + '</a></div>' +
          '<ul class="trust"><li>' + icon('lock', 'sm') + L('בלי הרשמה, הנתונים נשארים במכשיר') + '</li><li>' + icon('check', 'sm') + L('כל מספר עם מקור מחקרי') + '</li></ul>' +
        '</div>' + heroArt() +
      '</div></section>' +

      '<section class="sec ask-home"><form class="ask-home-in" role="search" method="get" action="' + SiteURL('ask') + '">' +
        '<label for="homeq">' + L('שאל את אופק') + '</label>' +
        '<div class="ask-row"><input id="homeq" name="q" type="search" autocomplete="off" placeholder="' + esc(L('לדוגמה: כמה שעות שינה צריך?')) + '"><button class="btn primary" type="submit">' + L('חיפוש') + '</button></div></form></section>' +

      '<section class="band"><div class="band-in">' +
        '<div class="bignum"><b>14</b><span>' + L('שנים') + '</span></div>' +
        '<div class="band-text"><h2>' + L('חמישה הרגלים, יותר מעשור של חיים') + '</h2>' +
          '<p>' + L('במחקר של אוניברסיטת הרווארד שעקב אחרי יותר מ-120 אלף איש עד 34 שנים, נשים בגיל 50 שאימצו את כל חמשת ההרגלים צפויות לחיות 14 שנים יותר מאלה שלא אימצו אף אחד. אצל גברים: 12.2 שנים.') + '</p>' +
          '<ol class="habits">' + FIVE_HABITS.items.map(function (h, i) {
            var t = byId(h.topic);
            return '<li><a href="' + SiteURL('topic', h.topic) + '" style="--h:' + t.hue + '"><i>' + (i + 1) + '</i>' + esc(h.t) + '</a></li>';
          }).join('') + '</ol>' +
          '<p class="src">' + L('מקור:') + ' <a href="' + FIVE_HABITS.source.u + '" target="_blank" rel="noopener">' + esc(FIVE_HABITS.source.l) + '</a></p>' +
        '</div>' +
      '</div></section>' +

      '<section class="sec" id="topics"><div class="sec-head"><p class="eyebrow">' + L('המדריכים') + '</p><h2>' + L('מה משפיע על אורך החיים, ומה עושים עם זה') + '</h2>' +
        '<p class="trustline">' + L('כל מספר כאן מגיע ממחקר, עם קישור למקור.') + '</p>' +
        '<p class="muted">' + L('אין כאן דעות מהמותן. כל מספר נכתב בעברית פשוטה, ומי שרוצה יכול לפתוח את המחקר עצמו. כשהראיות חלשות או סותרות, כותבים את זה בגלוי. בכל מדריך: מה המחקר מצא, צעדים קטנים שאפשר לסמן, מיתוסים נפוצים ומקורות.') + '</p></div>' +
        topicsGrid() + '</section>' +

      '<section class="sec calc-promo"><div class="promo">' +
        '<div class="promo-text"><p class="eyebrow">' + L('הכלי המרכזי') + '</p><h2>' + L('מחשבון תוחלת חיים אישי') + '</h2>' +
          '<p>' + L('מתחיל מלוח התמותה של ארגון הבריאות העולמי לפי גיל, מין ומדינה, ומתקן אותו לפי עשרות גורמים מתוך מחקרים גדולים. התוצאה היא טווח, לא תאריך, עם פירוט של מה מוסיף ומה מוריד שנים.') + '</p>' +
          '<ul class="feat">' +
            '<li>' + icon('doc') + '<div><b>' + L('בדיקות דם מקובץ') + '</b><span>' + L('מעלים PDF של תוצאות, והערכים מתמלאים לבד') + '</span></div></li>' +
            '<li>' + icon('watch') + '<div><b>' + L('ייבוא משעון Garmin') + '</b><span>' + L('דופק במנוחה ו-VO2max מהקובץ של השעון') + '</span></div></li>' +
            '<li>' + icon('sliders') + '<div><b>' + L('סימולטור "מה אם"') + '</b><span>' + L('מזיזים סרגל ורואים כמה שנים שינוי מסוים שווה') + '</span></div></li>' +
            '<li>' + icon('lock') + '<div><b>' + L('פרטי לגמרי') + '</b><span>' + L('החישוב כולו בדפדפן, והתשובות שלך לא נשלחות לשום מקום') + '</span></div></li>' +
          '</ul>' +
          '<a class="btn primary" href="' + SiteURL('calc') + '" data-calc-cta>' + icon('calc') + '<span>' + calcLabel(L('בואו נתחיל, כ-3 דקות')) + '</span></a>' +
        '</div>' +
        '<div class="mock" aria-hidden="true"><div class="mock-card">' +
          '<span class="mock-tag">' + L('דוגמה להמחשה') + '</span>' +
          '<div class="mock-k">' + L('הגיל המשוער') + '</div><div class="mock-big">86</div>' +
          '<div class="mock-range"><i class="w"></i><i class="n"></i><b></b></div>' +
          '<div class="mock-legend"><span>78</span><span>94</span></div>' +
          '<div class="mock-row pos"><span>' + L('פעילות גופנית') + '</span><em>+2.1</em><i style="width:62%"></i></div>' +
          '<div class="mock-row pos"><span>' + L('בלי עישון') + '</span><em>+1.4</em><i style="width:42%"></i></div>' +
          '<div class="mock-row neg"><span>' + L('לחץ דם') + '</span><em>−0.9</em><i style="width:28%"></i></div>' +
          '<div class="mock-row neg"><span>' + L('שינה') + '</span><em>−0.5</em><i style="width:16%"></i></div>' +
        '</div></div>' +
      '</div></section>' +


      '<section class="sec"><div class="sec-head"><p class="eyebrow">' + L('מה מקבלים בסוף') + '</p><h2>' + L('חוברת אישית, מהתשובות שלך') + '</h2>' +
        '<p>' + L('בסוף המחשבון מקבלים חוברת להדפסה: מה משפיע אצלך, תוכנית צעדים לפי סדר החשיבות, שאלות לרופא או לרופאה ודף מעקב. בחינם, והכול נבנה בדפדפן שלך.') + '</p>' +
        '<p><a class="btn ghost" href="' + SiteURL('calc') + '#booklet-sample">' + L('לראות דוגמה לחוברת') + '</a></p></div></section>' +

      '<section class="sec"><div class="sec-head"><p class="eyebrow">' + L('להתחיל השבוע') + '</p><h2>' + L('שבעה צעדים קטנים לשבוע הקרוב') + '</h2>' +
        '<p class="muted">' + L('צעד אחד ביום. כל אחד מהם מוביל למדריך המלא.') + '</p></div>' +
        '<ol class="week">' + week().map(function (w) {
          var t = byId(w.topic);
          return '<li style="--h:' + t.hue + '"><a href="' + SiteURL('topic', t.id) + '"><span class="day">' + w.d + '</span><span class="wt">' + esc(w.t) + '</span><span class="wtopic">' + icon(t.icon, 'sm') + esc(t.title) + '</span></a></li>';
        }).join('') + '</ol></section>' +

      '<section class="sec"><div class="sec-head"><p class="eyebrow">' + L('מיתוס או עובדה') + '</p><h2>' + L('מה שכולם יודעים, ומה המחקר באמת מצא') + '</h2>' +
        '<p class="muted">' + L('לחצו על כרטיס כדי לראות את התשובה.') + '</p></div>' +
        '<div class="myths">' + myths.map(function (x) {
          return '<details class="myth" style="--h:' + x.t.hue + '"><summary><span class="myth-tag">' + esc(x.t.title) + '</span><span class="myth-m">"' + esc(x.m.m) + '"</span><span class="myth-cta">' + L('מה ידוע?') + '</span></summary>' +
            '<p><b class="known">' + L('מה ידוע:') + '</b> ' + esc(x.m.f) + '</p><a href="' + SiteURL('topic', x.t.id) + '">' + L('למדריך') + ' ' + esc(x.t.title) + ' ' + FWD() + '</a></details>';
        }).join('') + '</div></section>';
  }

  /* ---------- עמוד נושא ---------- */
  function topic(t, checks) {
    checks = checks || [];
    var idx = TOPICS.indexOf(t);
    var related = [TOPICS[(idx + 1) % TOPICS.length], TOPICS[(idx + 2) % TOPICS.length], TOPICS[(idx + 3) % TOPICS.length]];

    function srcLink(s) {
      var src = t.sources[s];
      return src ? ' <a class="fact-src" href="' + esc(src.u) + '" target="_blank" rel="noopener" title="' + esc(src.l) + '">[' + (s + 1) + ']</a>' : '';
    }

    return '<article class="topic" style="--h:' + t.hue + '">' +
      '<header class="topic-hero"><div class="topic-hero-in">' +
        '<a class="crumb" href="' + SiteURL('topics') + '">' + icon('arrow', 'sm back') + L('כל המדריכים') + '</a>' +
        '<div class="topic-title"><span class="topic-ic">' + icon(t.icon) + '</span><h1>' + esc(t.title) + '</h1></div>' +
        (t.answer ? '<p class="topic-answer"><b>' + L('התשובה הקצרה:') + '</b> ' + esc(t.answer) + '</p>' : '') +
        '<p class="topic-lead">' + esc(t.lead) + '</p>' +
        (t.id === 'sleep' ? '<p><a class="btn ghost" href="' + SiteURL('coach', 'sleep') + '">' + L('למאמן השינה: תוכנית אישית') + '</a></p>' : '') +
        (t.id === 'weight' ? '<p><a class="btn ghost" href="' + SiteURL('coach', 'weight') + '">' + L('למאמן המשקל והתזונה: תוכנית אישית') + '</a></p>' : '') +
        (t.id === 'habits' ? '<p><a class="btn ghost" href="' + SiteURL('coach', 'alcohol') + '">' + L('למאמן הפחתת האלכוהול: תוכנית אישית') + '</a></p>' : '') +
        (t.id === 'habits' ? '<p><a class="btn ghost" href="' + SiteURL('coach', 'smoking') + '">' + L('למאמן הגמילה מעישון: תוכנית אישית') + '</a></p>' : '') +
        '<p class="topic-meta">' + t.mins + ' ' + L('דקות קריאה') + ' · ' + t.sources.length + ' ' + L('מקורות') + ' · ' + L('עודכן לאחרונה:') + ' ' + new Date(GUIDES_UPDATED + 'T12:00:00').toLocaleDateString(LANGS[LANG].locale, { month: 'long', year: 'numeric' }) + '</p>' +
      '</div></header>' +

      '<div class="topic-body">' +
        '<div class="facts">' + t.facts.map(function (f) {
          return '<div class="fact"><b>' + esc(f.n) + '</b>' + (f.u ? '<span class="fu">' + esc(f.u) + '</span>' : '') + '<p>' + rich(f.t) + srcLink(f.s) + '</p></div>';
        }).join('') + '</div>' +

        '<div class="topic-cols"><div class="topic-main">' +
          t.sections.map(function (s) { return '<section><h2>' + esc(s.h) + '</h2>' + s.p.map(function (p) { return '<p>' + rich(p) + '</p>'; }).join('') + (s.table ? '<table class="dtable"><thead><tr>' + s.table.head.map(function (x) { return '<th scope="col">' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + s.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '') + '</section>'; }).join('') +
          (t.myths && t.myths.length ? '<section><h2>' + L('מיתוס או עובדה') + '</h2><div class="myths one">' + t.myths.map(function (m) {
            return '<details class="myth"><summary><span class="myth-m">"' + esc(m.m) + '"</span><span class="myth-cta">' + L('מה ידוע?') + '</span></summary><p><b class="known">' + L('מה ידוע:') + '</b> ' + esc(m.f) + '</p></details>';
          }).join('') + '</div></section>' : '') +
          '<section><h2>' + L('המקורות') + '</h2><ol class="srcs">' + t.sources.map(function (s) {
            return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.l) + '</a></li>';
          }).join('') + '</ol></section>' +
        '</div>' +

        '<aside class="topic-side">' +
          '<div class="todo"><h2>' + L('מה עושים מחר בבוקר') + '</h2>' +
            '<p class="todo-prog" id="todoProg"></p>' +
            '<ul>' + t.actions.map(function (a, i) {
              var on = checks.indexOf(i) >= 0;
              return '<li><label><input type="checkbox" data-i="' + i + '"' + (on ? ' checked' : '') + '><span class="box">' + icon('check', 'sm') + '</span><span><b>' + esc(a.t) + '</b><em>' + esc(a.h) + '</em></span></label></li>';
            }).join('') + '</ul>' +
            '<p class="small muted">' + L('הסימון נשמר רק בדפדפן הזה.') + '</p>' +
          '</div>' +
          '<div class="inmodel"><h3>' + icon('calc', 'sm') + L('במחשבון') + '</h3><p>' + esc(t.model) + '</p><a class="btn primary sm" href="' + SiteURL('calc') + '">' + L('לחשב את שלי') + '</a></div>' +
        '</aside></div>' +

        '<p class="disclaimer">' + L('מידע כללי מבוסס מחקר, לא ייעוץ רפואי ולא תחליף לרופא או לרופאה. לפני שינוי משמעותי, במיוחד עם מחלה או תרופות, כדאי להתייעץ.') + L(' האתר נבנה בעזרת בינה מלאכותית ולא נבדק עדיין על ידי רופא, אקטואר או עורך דין.') + '</p>' +

        '<section class="related"><h2>' + L('להמשיך לקרוא') + '</h2><div class="tgrid three">' + related.map(topicCard).join('') + '</div></section>' +
      '</div></article>';
  }

  /* ---------- וידאו (נטען רק בלחיצה, בלי בקשה ליוטיוב לפני כן) ---------- */
  // תמונת התצוגה של כל סרטון שמורה באתר (img/video-he.webp, img/video-en.webp, חיתוך של התמונה הממוזערת של יוטיוב), כדי שלא תישלח בקשה ליוטיוב לפני הלחיצה.
  // מזהי YouTube (11 תווים). עברית = he; en משמש אנגלית, ספרדית וצרפתית. ריק = הבלוק לא מוצג בשפות האלה.
  var VIDEOS = { he: 'WJw5Fs7ixhk', en: 'Bm5xFWMFuFE' };
  function videoHTML() {
    var id = LANG === 'he' ? VIDEOS.he : VIDEOS.en; // לא מציגים סרטון בשפה אחרת מהעמוד
    if (!/^[\w-]{11}$/.test(id || '')) return '';
    return '<section class="video"><h2>' + L('הסבר קצר בווידאו') + '</h2>' +
      '<button type="button" class="video-play" data-yt="' + id + '" aria-label="' + L('הפעלת הסרטון') + '">' +
        '<img src="/img/video-' + (LANG === 'he' ? 'he' : 'en') + '.webp" width="404" height="720" alt="" loading="lazy">' +
        '<span class="vp-btn">' + icon('play') + '</span><span class="vp-label">' + L('הפעלת הסרטון') + '</span></button>' +
      '<p class="small muted video-note">' + L('ההפעלה טוענת את הנגן מיוטיוב. עד הלחיצה לא נשלח דבר.') + '</p></section>';
  }

  /* ---------- איך זה עובד ---------- */
  function about() {
    return '<article class="page"><p class="eyebrow">' + L('על האתר') + '</p><h1>' + L('איך זה עובד') + '</h1>' + videoHTML() +
      '<section><h2>' + L('המדריכים') + '</h2><p>' + L('כל מדריך נשען על מחקרים מכתבי עת רפואיים ועל הנחיות של גופים כמו ארגון הבריאות העולמי. לכל מספר יש קישור למקור, והמספרים נבדקו מול התקציר של המחקר. כשמחקר רק מראה קשר ולא מוכיח סיבה (מחקר תצפיתי), זה כתוב.') + '</p></section>' +
      '<section><h2>' + L('המחשבון') + '</h2><p>' + L('נקודת ההתחלה היא טבלת התמותה של ארגון הבריאות העולמי לפי מדינה, גיל ומין. כל גורם סיכון, למשל עישון, מתורגם ליחס סיכונים: מספר ממחקר גדול שאומר בכמה הגורם מכפיל או מקטין את הסיכון למות בכל גיל. ההשפעה נחלשת בגיל מבוגר. גורמים שקשורים זה לזה נספרים במשקל קטן יותר, כדי לא לספור אותו דבר פעמיים. התוצאה מוצגת כטווח, כי אף אחד לא יכול לדעת תאריך.') + '</p></section>' +
      '<section><h2>' + L('מגבלות המודל') + '</h2><ul class="notes">' + '<li>' + L('המודל מחבר ממצאים ממחקרים נפרדים, ואין מאחוריו מחקר אחד שנבדק מול נתוני אמת. הוא אינו מודל מאומת.') + '</li>' + '<li>' + L('גורמים שקשורים זה לזה, כמו משקל, סוכר ולחץ דם, משפיעים בחלקם על אותו דבר. הטיפול בכך הוא קירוב, והוא עלול להגזים או להמעיט, בעיקר אצל מי שיש לו הרבה גורמי סיכון.') + '</li>' + '<li>' + L('טבלת התמותה משקפת את התמותה של היום, ולא שיפורים עתידיים ברפואה. לכן ההערכה לצעירים כנראה שמרנית, כלומר נמוכה מדי.') + '</li>' + '<li>' + L('הטווח המוצג מראה כמה אנשים עם אותו פרופיל יכולים להיות שונים זה מזה. הוא לא מראה את אי-הוודאות של המודל עצמו.') + '</li>' + '<li>' + L('רוב המחקרים הם תצפיתיים: הם מראים קשר, ולא תמיד אפשר לדעת כמה ממנו הוא סיבה ותוצאה. לכן "כמה שנים תרוויח" הוא הערכה, לא הבטחה.') + '</li>' + '<li>' + L('חלק גדול מהמחקרים נערכו במדינות מערביות. המודל לא מכיר מחלות נדירות, גנטיקה או סיכונים חריפים, כלומר פתאומיים.') + '</li>' + '<li>' + L('בבדיקה שערכנו על נתוני NHANES האמריקאיים (כ-23,500 מבוגרים, מעקב של 10 שנים) המודל הבחין היטב בין אנשים בסיכון גבוה לנמוך, אבל כשהוזנו בדיקות דם ולחץ דם הוא ניבא בממוצע כ-15 עד 20 אחוז יותר מקרי מוות ממה שנצפה בפועל. לכן הוספנו כיול: היחס המשולב מוכפל ב-0.75, בהדרגה לפי מספר הגורמים הקליניים שהוזנו (בדיקות דם ולחץ דם). בלי גורם קליני אין כיול, ומארבעה ומעלה הכיול מלא. הכיול נאמד על נתוני 1999 עד 2008, ונבדק על נתונים שלא שימשו לאמידה: NHANES 2009 עד 2014 (כ-16,700 איש) ו-NHIS, סקר שאלון של כ-90,000 איש. בשניהם מספר מקרי המוות שהמודל צפה היה קרוב לנצפה, בהפרש של 3 עד 4 אחוזים. כל הנתונים אמריקאיים: הכיול לא נבדק על ידי אקטואר ולא על אוכלוסייה ישראלית. הוא מעלה את ההערכה בכשנה עד שנתיים למי שהזין בדיקות דם או לחץ דם, ולכן ההערכה המוחלטת פחות בטוחה מההשוואה בין הרגלים.') + '</li>' + '</ul></section>' +
      '<section><h2>' + L('מה לא נכלל במספר') + '</h2><ul class="notes">' +
        '<li>' + L('היסטוריה משפחתית של סרטן שד, שחלה, מעי גס, סוכרת או אלצהיימר מופיעה בהערות בלבד. היא נוגעת בעיקר לסיכון האישי למחלה עצמה.') + '</li>' +
        '<li>' + L('הורה שנפטר צעיר (לפני גיל 70) מסיבה שאינה חיצונית אינו נספר. המחשבון סופר רק אריכות ימים של הורים. ייתכן שההערכה מעט אופטימית.') + '</li>' +
        '<li>' + L('כמות סיגריות ומשך העישון אינם נשאלים, והמחשבון מניח מעשן ממוצע.') + '</li>' +
        '<li>' + L('המספר הוא תוחלת חיים, לא תוחלת בריאות ולא איכות חיים.') + '</li>' +
        '<li>' + L('ערכי בדיקות דם ישנים מ-24 חודשים אינם נכללים, וגיל ביולוגי מחושב רק מבדיקות שנלקחו בטווח של 12 חודשים.') + '</li></ul></section>' +
      '<section><h2>' + L('מי בדק') + '</h2><p>' + L('האתר נבנה בעזרת כלי בינה מלאכותית. כל ערך שנלקח ממחקר נבדק מול התקציר או הטקסט המלא שלו, וזה כתוב ליד כל מקור. כדי לבדוק את האתר הפעלנו גם ועדות מדומות של בינה מלאכותית, בתפקידי אקטואר, רופא, ביוסטטיסטיקאי ועורך דין. אלה אינן אנשים: זה מודל שממלא תפקידים, והוא עלול לטעות. המחשבון עדיין לא נבדק על ידי רופא, אקטואר או עורך דין. ההערכות הן סטטיסטיות, לקבוצות גדולות ולא לאדם בודד, ואינן אבחנה, ייעוץ רפואי, ייעוץ פיננסי או המלצה על מוצר. לכל החלטה בריאותית כדאי להתייעץ עם רופא או רופאה.') + '</p></section>' +
      '<section><h2>' + L('עדכון שוטף') + '</h2><p>' + L('כל שבוע נסרק PubMed, מאגר המאמרים הרפואיים, לאיתור מחקרים חדשים על תמותה ותוחלת חיים: סיכומים של כמה מחקרים, ניסויים מבוקרים ומחקרי מעקב גדולים. כל מחקר שנמצא נבדק מול התקציר שלו ומול המספרים שכבר באתר. רק מחקר חזק שמשנה את התמונה מעדכן מספר במחשבון או במדריך.') + ' ' + L('לא כל מחקר חדש משנה משהו, וזה בכוונה: מחקר בודד שיוצא דופן לא אמור להזיז את ההערכה שלך.') + '</p></section>' +
      '<section><h2>' + L('פרטיות') + '</h2><p>' + L('התשובות שלך לא נשלחות לשום מקום. החישוב וקריאת קובצי בדיקות הדם והשעון נעשים כולם בדפדפן שלך. אם בחרת לזכור את הנתונים, הם נשמרים רק בדפדפן הזה, ואפשר למחוק אותם בכל רגע בכפתור "מחיקת הנתונים" בתחתית העמוד.') + ' ' + L('כדי לדעת כמה אנשים מבקרים באתר ובאילו עמודים, אנחנו משתמשים ב-Google Analytics. הוא מקבל את כתובת העמוד ופרטים כלליים כמו סוג המכשיר והמדינה, ולא את מה שהזנת במחשבון.') + ' ' + L('אפשר לבדוק בעצמך: אחרי שהעמוד נטען, מתנתקים מהאינטרנט או עוברים למצב טיסה, והמחשבון ממשיך לעבוד, גם עם קובץ בדיקות דם.') + '</p></section>' +
      '<section><h2>' + L('מי בנה את האתר') + '</h2><p>' + L('האתר נבנה על ידי אדם פרטי. אין מאחוריו חברת ביטוח או חברת תוספי תזונה, ואין בו פרסומות. המחשבון והמדריכים חינמיים וימשיכו להיות כאלה. אנחנו בודקים אם יש עניין במסמך אישי בתשלום קטן, אבל זה עדיין לא קיים ולא גובים כלום.') + '</p><p>' + L('הסיבה: אחרי מותה של אמי בגיל 77, וכשהתגלה סרטן אצל אבי בגיל 77, החלטתי לעזור לאנשים לשפר את תוחלת חייהם.') + '</p><p>' + L('האתר נכתב בעזרת כלי בינה מלאכותית. כל מספר נבדק מול התקציר או הטקסט המלא של המחקר המקורי.') + '</p></section>' +
      '<section><h2>' + L('מה זה לא') + '</h2><p>' + L('זו לא אבחנה ולא ייעוץ רפואי. המחקרים מתארים ממוצעים של קבוצות גדולות, לא את העתיד של אדם מסוים. בכל שאלה על הבריאות שלך, הכתובת היא רופא או רופאת המשפחה.') + '</p></section>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + L('למחשבון') + '</a><a class="btn ghost" href="' + SiteURL('topics') + '">' + icon('book') + L('למדריכים') + '</a></div>' +
      '</article>';
  }

  /* ---------- שאלות נפוצות (28.11.2026). כל תשובה נשענת על מה שכבר כתוב באתר ובתיקוף (research/validation/RESULTS.md) ---------- */
  function faqItems() {
    return [
      [L('מה המחשבון מחשב?'), L('הערכה סטטיסטית של הגיל הצפוי לאנשים עם פרופיל כמו שלך: גיל, מין, מדינה, הרגלים, ואם הזנת, גם מדדים ובדיקות דם. נקודת ההתחלה היא לוח התמותה של ארגון הבריאות העולמי, וכל גורם מתורגם ליחס סיכונים ממחקר גדול. זו הערכה לקבוצה של אנשים דומים, לא תחזית לאדם מסוים.'), 'calc'],
      [L('כמה מדויק המחשבון?'), L('אף מחשבון לא יודע מתי אדם ימות. מה שאפשר לבדוק הוא אם ההערכות נכונות לקבוצות גדולות. בדקנו את המודל על נתונים אמריקאיים של יותר מ-100,000 איש עם מעקב תמותה (NHANES ו-NHIS). בנתונים שלא שימשו לכיול המודל, מספר מקרי המוות שהמודל צפה היה קרוב לנצפה, בהפרש של 3 עד 4 אחוזים, והמודל הבחין בין אנשים באותו גיל טוב בהרבה מגיל ומין בלבד. כל הנתונים אמריקאיים, ואקטואר עוד לא בדק את המודל.'), 'about'],
      [L('למה מוצג טווח ולא מספר אחד?'), L('כי אנשים עם אותו פרופיל בדיוק חיים מספר שנים שונה מאוד. הטווח מראה את הפיזור הזה. הוא לא כולל את אי-הוודאות של המודל עצמו, ולכן אי-הוודאות בפועל גדולה יותר.'), ''],
      [L('למה התוצאה שלי גבוהה מתוחלת החיים הממוצעת שמתפרסמת?'), L('תוחלת החיים שמתפרסמת בחדשות היא מהלידה. מי שכבר הגיע לגיל 40 או 60 עבר את הסיכונים של השנים הקודמות, ולכן הגיל הצפוי שלו גבוה יותר. המחשבון מחשב לפי הגיל הנוכחי שלך.'), ''],
      [L('האם הנתונים שלי נשלחים לאנשהו?'), L('לא. החישוב, וגם קריאת קובצי בדיקות הדם והשעון, נעשים כולם בדפדפן שלך. אם בחרת לזכור את הנתונים, הם נשמרים רק בדפדפן הזה, ואפשר למחוק אותם בכל רגע. כדי לספור ביקורים אנחנו משתמשים ב-Google Analytics, שמקבל את כתובת העמוד ופרטים כלליים כמו סוג המכשיר, ולא את מה שהזנת. אפשר לבדוק בעצמך: אחרי שהעמוד נטען, מתנתקים מהאינטרנט, והמחשבון ממשיך לעבוד.'), 'about'],
      [L('האם המחשבון מתאים לישראלים?'), L('נקודת ההתחלה היא לוח התמותה של ארגון הבריאות העולמי לישראל, ויש לוחות גם למדינות אחרות. יחסי הסיכון מגיעים ממחקרים גדולים, רובם ממדינות מערביות, והבדיקה מול נתוני תמותה אמיתיים נעשתה על נתונים אמריקאיים. המודל עוד לא נבדק על אוכלוסייה ישראלית.'), ''],
      [L('כדאי להזין בדיקות דם?'), L('כן, אם יש לך בדיקות מהשנתיים האחרונות. הן מדייקות את ההערכה ומאפשרות לחשב גיל ביולוגי. אפשר להעלות את קובץ התוצאות, והקריאה נעשית בדפדפן. ערכים ישנים מ-24 חודשים אינם נכללים.'), 'calc'],
      [L('מה זה גיל ביולוגי?'), L('הערכה של גיל הגוף לפי תשע בדיקות דם שגרתיות, בשיטה שפרסמו Levine ועמיתיו ב-2018 (PhenoAge). גיל ביולוגי גבוה מהגיל בפועל קשור לסיכון גבוה יותר למות. הוא מחושב רק מבדיקות שנלקחו בטווח של 12 חודשים, והוא מדד סטטיסטי ולא אבחנה.'), ''],
      [L('כמה שנים אפשר להוסיף בשינוי הרגלים?'), L('המחשבון מראה לכל גורם כמה שנים הוא מוסיף או מוריד בהערכה, ומה אפשר לשפר. רוב המחקרים הם תצפיתיים: הם מראים קשר, ולא תמיד אפשר לדעת כמה ממנו הוא סיבה ותוצאה. לכן "כמה שנים תרוויח" הוא הערכה, לא הבטחה.'), 'calc'],
      [L('מה לא נכלל בחישוב?'), L('היסטוריה משפחתית של סרטן, סוכרת או אלצהיימר מופיעה בהערות בלבד. הורה שנפטר צעיר מסיבה שאינה חיצונית אינו נספר. כמות הסיגריות ומשך העישון אינם נשאלים. מחלות נדירות וגנטיקה אינן במודל. והמספר הוא תוחלת חיים, לא תוחלת בריאות.'), 'about'],
      [L('מי בדק את המספרים?'), L('כל מספר נבדק מול התקציר או הטקסט המלא של המחקר, וזה כתוב ליד כל מקור בעמוד המקורות. המודל נבדק מול נתוני תמותה אמריקאיים. עוד לא נעשתה ביקורת של רופא או רופאה או של אקטואר.'), 'sources'],
      [L('האם זה תחליף לרופא?'), L('לא. זו לא אבחנה ולא ייעוץ רפואי. בסוף התוצאה אפשר להדפיס דוח הכנה לפגישה עם הרופא או הרופאה, עם הנתונים שהזנת ומקום לשאלות.'), ''],
      [L('מי עומד מאחורי האתר, וכמה זה עולה?'), L('האתר נבנה על ידי אדם פרטי. אין מאחוריו חברת ביטוח או חברת תוספי תזונה, ואין בו פרסומות. המחשבון והמדריכים חינמיים וימשיכו להיות כאלה.'), 'about']
    ];
  }
  function faq() {
    var link = { calc: [SiteURL('calc'), L('למחשבון')], about: [SiteURL('about'), L('איך זה עובד')], sources: [SiteURL('sources'), L('מקורות ושיטה')] };
    return '<article class="page"><p class="eyebrow">' + L('על האתר') + '</p><h1>' + L('שאלות נפוצות') + '</h1>' +
      '<div class="faq">' + faqItems().map(function (x) {
        return '<details><summary>' + x[0] + '</summary><p>' + x[1] + (x[2] ? ' <a href="' + link[x[2]][0] + '">' + link[x[2]][1] + '</a>' : '') + '</p></details>';
      }).join('') + '</div>' +
      '<p class="disclaimer">' + L('מידע כללי מבוסס מחקר, לא ייעוץ רפואי ולא תחליף לרופא או לרופאה. לפני שינוי משמעותי, במיוחד עם מחלה או תרופות, כדאי להתייעץ.') + L(' האתר נבנה בעזרת בינה מלאכותית ולא נבדק עדיין על ידי רופא, אקטואר או עורך דין.') + '</p>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + L('למחשבון') + '</a><a class="btn ghost" href="' + SiteURL('about') + '">' + icon('book') + L('איך זה עובד') + '</a><a class="btn ghost" href="' + SiteURL('ask') + '">' + icon('doc') + L('שאל את אופק') + '</a></div>' +
      '</article>';
  }

  /* ---------- שאל את אופק: חיפוש במדריכים (הלוגיקה ב-ask.js) ---------- */
  function ask() {
    return '<article class="page"><p class="eyebrow">' + L('על האתר') + '</p><h1>' + L('שאל את אופק') + '</h1>' +
      '<p class="lead">' + L('הקלידו שאלה ותקבלו את הפסקאות הרלוונטיות מהמדריכים, עם קישור לקריאה ולמקורות. זה חיפוש בתוכן האתר ולא צ\'אט עם בינה מלאכותית: אין כאן תשובות שלא כתובות באתר, ושום דבר שמקלידים לא נשלח ולא נשמר.') + '</p>' +
      '<div id="ask" class="ask"><form role="search"><label class="ask-l" for="askq">' + L('השאלה שלך') + '</label>' +
        '<div class="ask-row"><input id="askq" type="search" autocomplete="off" placeholder="' + esc(L('לדוגמה: כמה שעות שינה צריך?')) + '"><button class="btn primary" type="submit">' + L('חיפוש') + '</button></div></form>' +
        '<p class="ask-h">' + L('דוגמאות לשאלות') + '</p><div class="ask-chips"></div>' +
        '<div class="ask-out" aria-live="polite"></div></div>' +
      '<noscript><p>' + L('החיפוש דורש JavaScript. אפשר לעיין במדריכים ובשאלות הנפוצות.') + '</p></noscript>' +
      '<p class="disclaimer">' + L('מידע כללי מבוסס מחקר, לא ייעוץ רפואי ולא תחליף לרופא או לרופאה. לפני שינוי משמעותי, במיוחד עם מחלה או תרופות, כדאי להתייעץ.') + L(' האתר נבנה בעזרת בינה מלאכותית ולא נבדק עדיין על ידי רופא, אקטואר או עורך דין.') + '</p>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + L('למחשבון') + '</a><a class="btn ghost" href="' + SiteURL('faq') + '">' + icon('book') + L('שאלות נפוצות') + '</a></div>' +
      '</article>';
  }

  /* ---------- מקורות ושיטה ---------- */
  function news() {
    var d = new Date(NEWS_UPDATED + 'T12:00:00');
    var ext = function (u, l) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + l + '</a>'; };
    var items = NEWS.map(function (x) {
      var tp = byId(x.g);
      return '<article class="news-item"><p class="eyebrow">' + x.d + ' · ' + x.lv + '</p><h3>' + x.t + '</h3>' +
        '<p>' + x.f + '</p>' +
        '<p><b class="known">' + L('מה זה לא אומר:') + '</b> ' + x.no + '</p>' +
        '<p class="small muted">' + L('מקור:') + ' ' + ext(x.s.u, x.s.l) + (tp ? ' · <a href="' + SiteURL('topic', tp.id) + '">' + L('למדריך') + ' ' + esc(tp.title) + '</a>' : '') + '</p></article>';
    }).join('');
    var clocks = CLOCK_SOURCES.map(function (x) { return '<li>' + ext(x.u, x.l) + '</li>'; }).join('');
    return '<article class="page"><p class="eyebrow">' + L('מחקר') + '</p><h1>' + L('Longevity: מה חדש במחקר') + '</h1>' +
      '<p class="lead">' + L('כאן מרוכזים מחקרים חדשים בתחום אריכות החיים, בשפה פשוטה. לכל מחקר כתוב מתי פורסם, כמה אפשר לסמוך עליו, ומה הוא לא מוכיח. אנחנו לא כותבים על תוספים או תרופות נגד הזדקנות שלא נבדקו בבני אדם.') + '</p>' +
      '<p class="muted">' + L('עודכן לאחרונה:') + ' <time datetime="' + NEWS_UPDATED + '">' + d.toLocaleDateString(LANGS[LANG].locale) + '</time></p>' +
      '<section><h2>' + L('שעון אפיגנטי: מה זה, ולמה לא כדאי להתרשם מתוצאה אחת') + '</h2>' +
        '<p>' + L('שעון אפיגנטי הוא בדיקה שמנסה להעריך את הגיל הביולוגי שלך, כלומר עד כמה הגוף שלך נראה צעיר או מבוגר מהגיל בתעודת הזהות. הבדיקה מודדת סימנים כימיים קטנים על ה-DNA בדגימת דם. יש כמה שעונים, ולכל אחד שיטה אחרת: חלקם בנויים כדי לנחש גיל (Horvath ו-Hannum, 2013), אחד משלב סימנים של חלבונים בדם ושל עישון ומנסה לחזות תמותה (GrimAge, 2019), ואחד מודד כמה מהר הגוף מזדקן (DunedinPACE, 2022).') + '</p>' +
        '<p>' + L('הבעיה: הנתונים על כמה השעונים מדויקים הם בעיקר של הקבוצות שפיתחו אותם. מחקר מ-2022 מצא שאותה דגימה בדיוק יכולה לתת תוצאות שונות בעד 9 שנים בגלל רעש במעבדה, ושאפשר לצמצם את זה לשנה וחצי בערך בשיטה חדשה. מחקר מ-2026 מצא שגם כשבודקים אותו אדם כמה פעמים בתנאים שונים, למשל אחרי ארוחה או ביום לחוץ, התוצאה לא יציבה. לכן תוצאה אחת מבדיקה מסחרית לא אומרת הרבה על הגוף שלך.') + '</p>' +
        '<p>' + L('המחשבון באתר לא משתמש בשעון אפיגנטי. הוא מחשב גיל פנוטיפי (PhenoAge) מבדיקות דם רגילות, כמו אלה שעושים בקופת החולים.') + ' <a href="' + SiteURL('topic', 'bioage') + '">' + L('למדריך גיל ביולוגי') + '</a></p>' +
        '<ul class="notes">' + clocks + '</ul></section>' +
      '<section><h2>' + L('מחקרים חדשים') + '</h2>' + items + '</section>' +
      '<p class="disclaimer">' + L('מידע כללי מבוסס מחקר, לא ייעוץ רפואי ולא תחליף לרופא או לרופאה. לפני שינוי משמעותי, במיוחד עם מחלה או תרופות, כדאי להתייעץ.') + L(' האתר נבנה בעזרת בינה מלאכותית ולא נבדק עדיין על ידי רופא, אקטואר או עורך דין.') + '</p>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + L('למחשבון') + '</a><a class="btn ghost" href="' + SiteURL('topics') + '">' + icon('book') + L('למדריכים') + '</a></div>' +
      '</article>';
  }
  function sources() {
    var lv = { full: L('נבדק מול הטקסט המלא'), abs: L('נבדק מול התקציר'), doc: L('מתועד, לא נבדק מחדש') };
    var rows = SOURCES.map(function (x) {
      var cite = x.u ? '<a href="' + esc(x.u) + '" target="_blank" rel="noopener noreferrer">' + esc(x.s) + '</a>' : esc(x.s);
      return '<tr><td>' + esc(x.f) + '</td><td dir="ltr">' + cite + '</td><td dir="ltr">' + esc(x.v) + '</td><td><span class="lvl lvl-' + x.l + '">' + lv[x.l] + '</span></td></tr>';
    }).join('');
    var d = new Date(SOURCES_UPDATED + 'T12:00:00');
    return '<article class="page"><p class="eyebrow">' + L('על האתר') + '</p><h1>' + L('מקורות ושיטה') + '</h1>' +
      '<p class="muted">' + L('עודכן לאחרונה:') + ' <time datetime="' + SOURCES_UPDATED + '">' + d.toLocaleDateString(LANGS[LANG].locale) + '</time></p>' +
      '<section><h2>' + L('איך המחשבון עובד, בקצרה') + '</h2><ul class="notes">' +
        '<li>' + L('נקודת הבסיס היא לוח התמותה של ארגון הבריאות העולמי לפי מדינה, גיל ומין.') + '</li>' +
        '<li>' + L('כל גורם סיכון מתורגם ליחס סיכונים (HR) ממחקר: מספר שאומר בכמה הגורם מכפיל או מקטין את הסיכון למות בכל גיל. ההשפעה נחלשת בגיל מבוגר.') + '</li>' +
        '<li>' + L('גורמים קשורים נספרים במשקל מופחת (1 / 0.85 / 0.7), והיחס המשולב מוגבל לטווח 0.4–8.') + '</li>' +
        '<li>' + L('התוצאה מוצגת כטווח. זו הערכה סטטיסטית ולא תחזית אישית.') + '</li></ul></section>' +
      '<section><h2>' + L('מה המשמעות של רמת האימות') + '</h2><ul class="notes">' +
        '<li><b>' + lv.full + '</b>: ' + L('המספר שבמחשבון הושווה לטקסט המלא של המאמר.') + '</li>' +
        '<li><b>' + lv.abs + '</b>: ' + L('הושווה לתקציר המאמר בלבד, כי הטקסט המלא לא היה זמין לנו.') + '</li>' +
        '<li><b>' + lv.doc + '</b>: ' + L('נלקח מתיעוד קודם ועוד לא נבדק מחדש. מסומן בגלוי.') + '</li></ul></section>' +
      '<section><h2>' + L('הגורמים והמקורות') + '</h2><div class="srcwrap"><table class="srctable"><thead><tr><th>' + L('גורם') + '</th><th>' + L('מחקר') + '</th><th>' + L('ערך במודל') + '</th><th>' + L('רמת אימות') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small muted">' + L('הערכים בטבלה הם יחסי סיכון (HR) למות מכל סיבה, אלא אם כתוב אחרת. יחס סיכון הוא מספר שמשווה את הסיכון בין שתי קבוצות: מעל 1 אומר שהסיכון גבוה יותר, ומתחת ל-1 שהוא נמוך יותר. בחלק מהמחקרים המודל משתמש רק בחלק מהמספרים, והטבלה מציגה את העיקריים.') + '</p></section>' +
      '<section><h2>' + L('מגבלות ובדיקות חיצוניות') + '</h2><p>' + L('המודל לא נבדק עדיין על ידי אקטואר או רופא. הבדיקה הראשונית על נתוני NHANES מתוארת בעמוד "איך זה עובד", יחד עם המגבלות.') + '</p></section>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + L('למחשבון') + '</a><a class="btn ghost" href="' + SiteURL('about') + '">' + icon('book') + L('איך זה עובד') + '</a></div>' +
      '</article>';
  }

  /* ---------- מאמן שינה: הקליפה הסטטית; השאלון עצמו נבנה ב-coach.js ---------- */
  function coach(id) {
    var C = {
      sleep: { eb: L('שינה'), h1: L('מאמן שינה'), lead: L('כמה שאלות על השינה שלך, ותוכנית מבוססת מחקר. כל הפסקאות לקוחות ממדריך השינה, עם קישור לכל מקור.'),
        trust: L('זה לא אבחנה ולא ייעוץ רפואי. אנחנו לא ממליצים על תרופות מרשם או מינונים. בכל ספק, רופא או רופאה.'), ns: L('המאמן דורש JavaScript. אפשר לקרוא את מדריך השינה במקומו.'), r1: L('המדריך נשען על כך שמבוגרים צריכים לפחות 7 שעות שינה בלילה (לפי הצהרת ההסכמה של AASM ו-SRS), ועל כך שלקשיי שינה כרוניים יש טיפול יעיל בלי תרופות: טיפול קוגניטיבי-התנהגותי (CBT-I) קיצר את הזמן עד ההירדמות בכ-19 דקות, בסיכום של 20 ניסויים (Trauer 2015).'), r2: L('התוכנית היא רשימת צעדים קטנים להתחלה, ולא תחליף לבדיקה רפואית. אם הקושי נמשך שבועות או פוגע בתפקוד, כדאי לפנות לרופא או לרופאה.'), topic: 'sleep', link: L('למדריך השינה המלא, עם כל המקורות') },
      smoking: { eb: L('עישון'), h1: L('מאמן גמילה מעישון'), lead: L('כמה שאלות עליך, ותוכנית מבוססת מחקר לגמילה מעישון, עם מקורות. בלי שיפוט.'),
        trust: L('זה לא אבחנה ולא ייעוץ רפואי. אנחנו לא ממליצים על תרופת מרשם מסוימת או על מינונים. בכל ספק, רופא או רופאה.'), ns: L('המאמן דורש JavaScript. אפשר לקרוא את מדריך ההרגלים במקומו.'), r1: L('במחקר תצפיתי אמריקאי של Jha (NEJM 2013), מי שהפסיק לעשן בגיל 25–34 חי בממוצע כ-10 שנים יותר ממי שהמשיך, ומי שהפסיק בגיל 45–54 כ-6 שנים. תחליפי ניקוטין העלו את הסיכוי להפסיק בכ-1.5 פעמים, ושילוב של מדבקה עם צורה מהירת פעולה עבד טוב יותר מצורה אחת.'), r2: L('המאמן לא ממליץ על תרופת מרשם מסוימת או על מינונים. את זה קובעים יחד עם רופא או רופאה.'), topic: 'habits', link: L('למדריך ההרגלים המלא, עם כל המקורות') },
      alcohol: { eb: L('אלכוהול'), h1: L('מאמן הפחתת אלכוהול'), lead: L('כמה שאלות עליך, ותוכנית מבוססת מחקר להפחתת שתייה, עם מקורות. בלי שיפוט. זה כלי להפחתה ולא תוכנית גמילה.'),
        trust: L('זה לא אבחנה ולא ייעוץ רפואי. אנחנו לא נותנים הוראות גמילה, תרופות או מינונים. מי ששותה הרבה מופנה לרופא או לרופאה. בכל ספק, רופא או רופאה.'), ns: L('המאמן דורש JavaScript. אפשר לקרוא את מדריך ההרגלים במקומו. אם אתם שותים הרבה כל יום, אל תפסיקו בבת אחת בלי רופא או רופאה. רעד חזק, בלבול, הזיות או פרכוס הם מצב חירום: פנו למיון או למד"א.'), r1: L('בניתוח של כ-600 אלף שותים (Wood, Lancet 2018), הסיכון הנמוך ביותר למות היה עד כ-100 גרם אלכוהול טהור בשבוע. סיכום מעודכן אחרי תיקון להטיות (Zhao 2023) לא מצא יתרון בסיכון למות לשתייה מועטה בהשוואה להימנעות.'), r2: L('זה כלי להפחתה ולא תוכנית גמילה. מי ששותה הרבה כל יום לא צריך להפסיק בבת אחת בלי רופא או רופאה. רעד חזק, בלבול, הזיות או פרכוס הם מצב חירום: פנו למיון או למד״א.'), topic: 'habits', link: L('למדריך ההרגלים המלא, עם כל המקורות') },
      weight: { eb: L('משקל'), h1: L('מאמן משקל ותזונה'), lead: L('כמה שאלות עליך, ותוכנית מבוססת מחקר לתזונה ולירידה מתונה במשקל, עם מקורות. בלי שיפוט ובלי הבטחות.'),
        trust: L('זה לא אבחנה ולא ייעוץ רפואי או תזונתי. אנחנו לא נותנים יעדי קלוריות, תרופות או מינונים. בכל ספק, רופא או דיאטן.'), ns: L('המאמן דורש JavaScript. אפשר לקרוא את מדריך המשקל במקומו.'), r1: L('לפי איחוד של 239 מחקרי עוקבה ביותר מ-10 מיליון איש (Global BMI Mortality Collaboration, Lancet 2016), BMI בטווח 18.5–25 נקשר לסיכון הנמוך ביותר למות, והסיכון עולה בהשמנה.'), r2: L('המאמן לא נותן יעדי קלוריות, תרופות או מינונים, ולא מבטיח תוצאה. התוכנית מתמקדת בשינויים קטנים ובירידה מתונה.'), topic: 'weight', link: L('למדריך המשקל המלא, עם כל המקורות') }
    }[id === 'smoking' || id === 'weight' || id === 'alcohol' ? id : 'sleep'];
    return '<article class="page"><p class="eyebrow">' + C.eb + '</p><h1>' + C.h1 + '</h1>' +
      '<p class="lead">' + C.lead + '</p><p class="trustline">' + C.trust + '</p>' +
      '<div id="coach" class="coach"></div><noscript><p>' + C.ns + '</p></noscript>' +
      '<section class="coach-how"><h2>' + L('איך המאמן עובד') + '</h2><p>' + L('המאמן שואל כמה שאלות קצרות ובונה לפי התשובות תוכנית אישית. הכול רץ בדפדפן שלך: התשובות לא נשמרות ולא נשלחות לשום מקום. כל המלצה נשענת על מדריך באתר, עם קישור למקור המחקר.') + '</p><p>' + C.r1 + '</p><p>' + C.r2 + '</p></section>' +
      '<p><a href="' + SiteURL('topic', C.topic) + '">' + C.link + '</a></p></article>';
  }

  /* ---------- דפי נחיתה למקצוענים (עברית בלבד): יועצי ויועצות תזונה, מדריכי ומדריכות כושר ----------
     טקסט ישיר, בלי הבטחות וטענות שלא נבדקו. כל טענה על המחשבון מתייחסת למה שקיים בו בפועל. */
  var PRO = {
    nutrition: {
      who: 'יועצי ויועצות תזונה', h1: 'מחשבון אופק ליועצי ויועצות תזונה',
      lead: 'כלי חינמי, בלי הרשמה, שעוזר להסביר ללקוח או ללקוחה במספרים ובמקורות איך ההרגלים שלהם, ובהם תזונה ומשקל, קשורים לתוחלת החיים הסטטיסטית. החישוב כולו בדפדפן והנתונים שהוזנו לא נשלחים לאתר.',
      gives: [
        ['תמונה אחת ברורה', 'מספר שנים משוער בטווח, ומפת גורמים שמראה אילו הרגלים וערכים משפיעים הכי הרבה על ההערכה, לפי ממצאי מחקר.'],
        ['שינוי אחד בכל פעם', 'כרטיסי "מה אפשר לשנות" מראים את ההשפעה המשוערת של שינויים כמו פירות וירקות ומשקל, כל אחד עם המקור שלו. כך קל לבחור עם הלקוח יעד אחד ולא עשרה.'],
        ['מקור לכל גורם', 'לכל גורם יש מחקר, ערך וקישור, וכתוב אם נבדק מול הטקסט המלא או התקציר. אפשר להראות ללקוח מאיפה זה בא ולא רק "כך כתוב".'],
        ['בדיקות דם בלי הקלדה', 'אפשר להעלות קובץ PDF של בדיקות דם, והערכים שזוהו מוצגים לאישור ולתיקון לפני שהם נכנסים לחישוב. לא כל פורמט מזוהה, ולכן כדאי לעבור על הערכים. הקובץ נקרא בדפדפן ולא נשלח.']
      ],
      steps: ['יושבים עם הלקוח ומזינים יחד. אפשר לדלג על כל שאלה שלא יודעים.', 'פותחים את "מה אפשר לשנות" ובוחרים שינוי אחד שהלקוח מוכן אליו.', 'מדפיסים חוברת אישית או שומרים אותה כ-PDF, כדי שיישאר משהו ביד אחרי הפגישה.'],
      guides: [['nutrition', 'תזונה'], ['sugar', 'סוכר'], ['weight', 'משקל ו-BMI'], ['waist', 'היקף מותניים'], ['fasting', 'צום לסירוגין'], ['supplements', 'תוספי תזונה']],
      not: ['זה לא תפריט אישי ולא תוכנית תזונה. המחשבון לא מכיר את הלקוח, את ההיסטוריה הרפואית המלאה שלו ואת העדפותיו.', 'זו הערכה סטטיסטית על קבוצות גדולות, לא תחזית לאדם אחד.', 'רוב המחקרים הם תצפיתיים: הם מראים קשר ולא הוכחה שהשינוי עצמו יגרום לתוצאה.']
    },
    fitness: {
      who: 'מדריכי ומדריכות כושר', h1: 'מחשבון אופק למדריכי ומדריכות כושר',
      lead: 'כלי חינמי, בלי הרשמה, שמראה ללקוח או ללקוחה איך פעילות גופנית, כושר וישיבה קשורים לתוחלת החיים הסטטיסטית, ומאפשר לעקוב אחרי מדדים לאורך זמן. החישוב כולו בדפדפן והנתונים שהוזנו לא נשלחים לאתר.',
      gives: [
        ['תמונה אחת ברורה', 'מספר שנים משוער בטווח, ומפת גורמים שמראה כמה פעילות, שינה, משקל ועוד תורמים להערכה, לפי ממצאי מחקר.'],
        ['שינוי אחד בכל פעם', 'כרטיסי "מה אפשר לשנות" מראים את ההשפעה המשוערת של שינוי אחד, למשל יותר פעילות גופנית שבועית או פחות שעות ישיבה, עם המקור. אפשר לבחור עם הלקוח יעד אחד.'],
        ['דופק במנוחה ו-VO2max מהשעון', 'אפשר לייבא קובץ ייצוא מ-Garmin ולמלא את שני המדדים בלחיצה. הקובץ נקרא בדפדפן ולא נשלח.'],
        ['מעקב לאורך זמן', 'מזינים מדידות עם תאריך (משקל, היקף מותניים, לחץ דם, דופק במנוחה, VO2max) ומקבלים גרף לכל מדד, עם סימון של שינוי שגדול מרעש המדידה. הנתונים נשמרים רק במכשיר, ואפשר לגבות אותם לקובץ.']
      ],
      steps: ['יושבים עם הלקוח ומזינים יחד. אפשר לדלג על כל שאלה שלא יודעים.', 'פותחים את "מה אפשר לשנות" ובוחרים שינוי אחד שהלקוח מוכן אליו.', 'מדפיסים חוברת אישית או שומרים אותה כ-PDF. בפגישה הבאה אפשר להוסיף מדידות חדשות ולראות את הגרף.'],
      guides: [['movement', 'תנועה וכושר'], ['sleep', 'שינה'], ['stress', 'לחץ ונפש'], ['weight', 'משקל ו-BMI'], ['waist', 'היקף מותניים'], ['bioage', 'גיל ביולוגי']],
      not: ['זו לא תוכנית אימונים ולא בדיקת כושר. המחשבון לא מעריך טכניקה, עומסים או התאמה לפציעות.', 'זו הערכה סטטיסטית על קבוצות גדולות, לא תחזית לאדם אחד.', 'רוב המחקרים הם תצפיתיים: הם מראים קשר ולא הוכחה שהשינוי עצמו יגרום לתוצאה.', 'ערכי VO2max ודופק משעון משתנים בין מכשירים ובין ימים, ולכן הם מתאימים יותר למגמה אישית מאשר להשוואה בין אנשים.']
    }
  };
  /* דף לסוכני ביטוח: טיוטה לבדיקה אקטוארית ומשפטית. נסתר (noindex, בלי קישורים), ולא לשימוש מול לקוחות עד אישור. */
  function proInsurance() {
    var li = function (t) { return '<li>' + esc(t) + '</li>'; };
    return '<article class="page pro"><div class="draftbar" role="note"><b>טיוטה לבדיקה אקטוארית ומשפטית.</b> הדף לא אושר על ידי אקטואר או יועץ משפטי, ולא נועד לשימוש מול לקוחות.</div><div class="draftbar" role="note">הדף אינו כלי חיתום או תמחור ואינו המלצה על מוצר ביטוחי או פיננסי. הוא נבנה בעזרת בינה מלאכותית ולא נבדק על ידי אקטואר או עורך דין. אין להציג אותו ללקוחות.</div>' +
      '<p class="eyebrow">' + esc('למקצוענים · סוכנים וסוכנות ביטוח') + '</p><h1>' + esc('מחשבון אופק לסוכנים וסוכנות ביטוח') + '</h1>' +
      '<p class="lead">' + esc('כלי חינמי, בלי הרשמה, להמחשת הרעיון שאי אפשר לדעת כמה זמן אדם יחיה, ושלכן מדברים על טווחים ולא על גיל אחד. החישוב כולו בדפדפן, והנתונים שהוזנו לא נשלחים לאתר.') + '</p>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + 'לנסות את המחשבון' + '</a><a class="btn ghost" href="' + SiteURL('about') + '">' + icon('book') + 'איך זה עובד' + '</a></div>' +
      '<section><h2>מה המחשבון מציג</h2><div class="pro-grid">' +
        [['טווח ולא מספר בודד', 'לצד הערכה אחת מוצג טווח שבו נמצאים 80% מהאנשים עם נתונים דומים, כדי להמחיש כמה גדול הפיזור בין אנשים.'],
         ['מה משנה את ההערכה', 'שינויים בהרגלים, כמו פעילות גופנית, עישון או שינה, והשפעתם המשוערת בשנים, כל אחד עם המקור המחקרי שלו.'],
         ['מקור לכל גורם', 'לכל גורם יש מחקר, ערך וקישור, וכתוב אם נבדק מול הטקסט המלא או התקציר.']]
        .map(function (g) { return '<div class="pro-card"><h3>' + esc(g[0]) + '</h3><p>' + esc(g[1]) + '</p></div>'; }).join('') + '</div></section>' +
      '<section><h2>למה זה מתאים, ולמה לא</h2><h3>מתאים</h3><ul class="notes">' + [
        'להמחיש ללקוח למה אי אפשר לדעת, ולמה כדאי לחשוב על טווח.',
        'לפתוח שיחה על הרגלים ועל מה אפשר לשנות.'].map(li).join('') +
      '</ul><h3>לא מתאים</h3><ul class="notes">' + [
        'זה אינו כלי חיתום ואינו מעריך זכאות או סיכון לצורך ביטוח.',
        'זה אינו כלי תמחור ואינו חישוב של פרמיה, חיסכון או כיסוי.',
        'זה אינו המלצה על מוצר פיננסי או ביטוחי, ואינו תחליף לייעוץ מקצועי מורשה.',
        'אין להציג את ההערכה כהבטחה או כתחזית על אדם מסוים.'].map(li).join('') + '</ul></section>' +
      '<section><h2>מגבלות שחשוב להכיר</h2><ul class="notes">' + [
        'זו הערכה סטטיסטית לקבוצות גדולות, לא תחזית לאדם אחד.',
        'נקודת ההתחלה היא לוח תמותה תקופתי של ארגון הבריאות העולמי, ללא התחשבות בשיפור עתידי בתמותה.',
        'המודל מחבר ממצאים ממחקרים נפרדים, רובם תצפיתיים. הם מראים קשר ולא הוכחה לסיבה ותוצאה, ושילוב הגורמים מבוסס על כלל שהגדרנו, לא על מחקר אחד.',
        'הבדיקה מול נתונים נעשתה על נתונים אמריקאיים. לא נבדק מול נתונים ישראליים.',
        'המחשבון עדיין לא נבדק על ידי אקטואר או רופא. בדיקה כזו עדיין לא נעשתה.'].map(li).join('') +
        '<li>פירוט נוסף בדפים <a href="' + SiteURL('about') + '">איך זה עובד</a> ו<a href="' + SiteURL('sources') + '">מקורות ושיטה</a>.</li></ul></section>' +
      '<section><h2>פרטיות</h2><p>' + esc('התשובות לא נשלחות לשום מקום, ואין חשבונות ורשימת לקוחות. אם בוחרים לזכור את הנתונים, הם נשמרים רק בדפדפן של המכשיר שבו הוזנו, ולכן כדאי להשתמש במכשיר שלכם, ולמחוק את הנתונים בסוף הפגישה בכפתור "מחיקת הנתונים" שבתחתית האתר. הדף הזה אינו נמדד, אבל המחשבון והאתר מודדים כניסות באמצעות Google Analytics, רק אם הגולש הסכים (כתובת עמוד, סוג מכשיר ומדינה, בלי מה שהוזן).') + '</p></section>' +
      '<section class="reviewbox"><h2>למי שבודק את הדף</h2><p class="small">' + esc('החלק הזה לא יופיע בגרסה הסופית. נשמח להערות על כל משפט בדף, ובעיקר על:') + '</p><ol>' + [
        'המחשבון הראשי מציג את הסיכוי להגיע לגיל 90 ו-100, והדף הזה אינו מזכיר זאת בכוונה. האם נכון להציג הסתברות כזו בכלל, ואם כן, עד איזה גיל ובאיזה ניסוח?',
        'האם הטווח (80% מהאנשים עם נתונים דומים) הוא דרך נכונה להציג אי-ודאות?',
        'האם הניסוח "אינו כלי חיתום, תמחור או המלצה" מספיק, או שנדרש גילוי נוסף או הסתייגות אחרת?',
        'האם יש דרישה או הגבלה (רגולטורית או מקצועית) על כלי כזה כשהוא מוצג על ידי סוכן ללקוח?',
        'האם יש משפט שעלול להתפרש כהבטחה או כהמלצה, ושצריך לשנות?',
        'האם הניסוח של המגבלות מדויק, וחסר בו משהו מהותי?'].map(li).join('') + '</ol></section>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + 'למחשבון' + '</a><a class="btn ghost" href="' + SiteURL('sources') + '">' + icon('doc') + 'מקורות ושיטה' + '</a></div>' +
      '</article>';
  }
  // תנאי שימוש ומדיניות פרטיות: {{CONTACT}} מוחלף בזמן הבנייה בפרטי המפעיל (operator.json)
  function policy(id) {
    var secs = id === 'privacy' ? [{ h: L('בקצרה'), ul: [L('החישוב נעשה כולו בדפדפן שלך. מה שהזנת במחשבון, כולל קובצי בדיקות דם וייצוא מהשעון, לא נשלח לאתר ולא נשמר אצלנו.'), L('אין חשבונות ואין רשימת משתמשים.'), L('מדידת כניסות באמצעות Google Analytics מופעלת רק אם הסכמת לכך (בעברית ובאנגלית בלבד).'), L('האתר מתארח ב-GitHub Pages, והדומיין מנוהל ב-Cloudflare.')] },
      { h: L('מה לא נשלח'), p: [L('התשובות שהזנת, קובצי PDF של בדיקות דם, קובצי ייצוא מ-Garmin, מדידות ומגמות נקראים ומעובדים בדפדפן בלבד. אנחנו לא מקבלים אותם ולא שומרים אותם.')] },
      { h: L('קישור ממולא מראש'), p: [L('אפשר לפתוח את המחשבון בקישור שכבר כולל תשובות, למשל קישור שסוכן בינה מלאכותית בנה בשבילך. התשובות נמצאות בחלק של הכתובת שאחרי הסימן #, והדפדפן לא שולח אותו לשרת. המחשבון קורא אותן, מוחק אותן מהכתובת ומחשב בדפדפן. הקישור עצמו עשוי להישאר במקום שממנו הגיע, למשל בשיחה עם הסוכן או בהודעה.')] },
      { h: L('מה נשמר במכשיר שלך'), p: [L('אם בחרת "לזכור את הנתונים", או הזנת מדידות לאורך זמן, הם נשמרים בזיכרון הדפדפן (localStorage) במכשיר שלך בלבד. כך גם בחירת ההסכמה למדידה, ועותק של האתר לשימוש בלי חיבור (מטמון). אפשר למחוק הכול בכפתור "מחיקת הנתונים" שבתחתית האתר, או במחיקת נתוני האתר בדפדפן. כדאי להשתמש במכשיר שלך ולא במחשב משותף.')] },
      { h: L('מדידת כניסות (Google Analytics)'), p: [L('בעברית ובאנגלית, אם הסכמת בבאנר, האתר טוען את Google Analytics של Google. הוא מקבל מידע טכני על הביקור, כמו כתובת הדף, סוג המכשיר והדפדפן, מדינה ומיקום משוער לפי כתובת ה-IP, ואירועים בודדים כמו פתיחת החוברת האישית או תשובה לשאלת משוב קצרה ("האם הבנת את התוצאה?"). לא נשלח מה שהזנת במחשבון. המידע מעובד על ידי Google, ועשוי לעבור לשרתים מחוץ לישראל, כולל בארה"ב. בלי הסכמה לא נטען שום סקריפט של Google.'), L('אפשר לשנות את הבחירה בכל עת בקישור "הגדרות מדידה" בתחתית האתר. שלילת הסכמה עוצרת מדידה מעתה והלאה, אך אינה מוחקת עוגיות שכבר נשמרו בדפדפן, ואפשר למחוק אותן בהגדרות הדפדפן. בצרפתית, בספרדית ובדפים למקצוענים לא פועלת מדידה כזו.')] },
      { h: L('אחסון ושרתים'), p: [L('האתר מתארח ב-GitHub Pages (GitHub, חברת Microsoft). בעת טעינת דף, GitHub מקבל כתובת IP ונתוני בקשה טכניים לצורך הפעלת השירות ואבטחתו, לפי מדיניות הפרטיות שלו. הדומיין רשום ומנוהל ב-Cloudflare.')] },
      { h: L('סרטונים מ-YouTube'), p: [L('בדפים שיש בהם סרטון, נגן YouTube נטען רק אחרי שלחצת על הפעלה, מהדומיין youtube-nocookie.com. עד הלחיצה לא נשלח אל YouTube דבר. אחרי הלחיצה חלה על הנגן מדיניות הפרטיות של Google ושל YouTube.')] },
      { h: L('חיפוש ושיחה עם בינה מלאכותית'), p: [L('החיפוש "שאל את אופק" רץ בדפדפן ושום דבר לא נשלח. כרגע אין באתר שיחה עם בינה מלאכותית. אם תתווסף, נעדכן את המדיניות לפני כן.')] },
      { h: L('ילדים'), p: [L('האתר אינו מיועד לילדים מתחת לגיל 18.')] },
      { h: L('הזכויות שלך'), p: [L('לפי החוק, כולל חוק הגנת הפרטיות בישראל ובמקרים מסוימים ה-GDPR באיחוד האירופי, יש לך זכות לבקש לעיין במידע אישי עליך, לתקן אותו או למחוק אותו, ולהתנגד לעיבודו. מכיוון שאיננו שומרים את מה שהזנת, בדרך כלל אין לנו מידע כזה. אפשר לפנות אלינו בכל שאלה, ואפשר גם להגיש תלונה לרשות להגנת הפרטיות בישראל או לרשות הגנת המידע המקומית שלך.')] },
      { h: L('שינויים'), p: [L('ייתכן שנעדכן את המדיניות. הגרסה העדכנית תופיע כאן, עם תאריך העדכון.')] },
      { h: L('יצירת קשר'), contact: true }] : [{ h: L('מה האתר הזה'), p: [L('אתר אופק מציע מדריכים מבוססי מחקר ומחשבון להערכת תוחלת חיים. האתר חינמי, ללא פרסומות, ומופעל על ידי אדם פרטי. בשימוש באתר אתם מסכימים לתנאים האלה.')] },
      { h: L('מידע כללי, לא ייעוץ'), p: [L('כל מה שבאתר הוא מידע כללי לצורכי הבנה וסקרנות. הוא אינו אבחנה, ייעוץ רפואי, ייעוץ תזונתי, ייעוץ פיננסי או ביטוחי, או המלצה על טיפול או על מוצר, והוא אינו תחליף לרופא או לרופאה. אל תשנו טיפול או תרופות על סמך האתר. במצב חירום יש לפנות מיד לשירותי חירום (בישראל: מד"א 101).')] },
      { h: L('הערכה סטטיסטית'), p: [L('המחשבון מחשב הערכה סטטיסטית לקבוצות גדולות של אנשים, לא תחזית לאדם מסוים. הוא נשען על מחקרי תצפית שמראים קשר ולא בהכרח סיבה ותוצאה, ועל הנחות חישוב שלנו שמוסברות בדף "איך זה עובד". ההערכה עלולה להיות שגויה, ואין להסתמך עליה להחלטות בריאותיות, כספיות או משפטיות.')] },
      { h: L('בינה מלאכותית ובדיקות'), p: [L('האתר נבנה בעזרת כלי בינה מלאכותית. בדיקות שנעשו על ידי ועדות מדומות של בינה מלאכותית אינן ביקורת של אנשים. נכון לתאריך העדכון, האתר עדיין לא נבדק על ידי רופא, אקטואר או עורך דין.')] },
      { h: L('שימוש על ידי אנשי מקצוע'), p: [L('אנשי מקצוע, כמו דיאטנים, מדריכי כושר או סוכני ביטוח, יכולים להשתמש בכלי כעזר להמחשה ולשיחה. האחריות על האופן שבו הם מציגים אותו ללקוח, ועל שימוש לפי דיני המקצוע שלהם, היא שלהם בלבד. הכלי אינו כלי חיתום או תמחור, אינו המלצה על מוצר ביטוחי או פיננסי, ואינו כלי רפואי. מומלץ לא לשמור נתוני לקוחות במכשיר משותף.')] },
      { h: L('שימוש הוגן'), p: [L('מותר להשתמש באתר לשימוש אישי ולשיחות מקצועיות. אסור להציג את האתר או את תוצאותיו כמאושרים על ידי גוף רשמי כלשהו, ובכלל זה ארגון הבריאות העולמי, לנסות לפגוע בפעולת האתר, או לסרוק אותו בצורה שמעמיסה עליו.')] },
      { h: L('אחריות'), p: [L('האתר ניתן כמות שהוא ("as is"), בלי הבטחה לדיוק, לשלמות או לזמינות. ככל שהדין מתיר, מפעיל האתר לא יישא באחריות לנזק שנגרם משימוש באתר או מהסתמכות עליו. אין בתנאים האלה כדי לשלול אחריות שאי אפשר לשלול לפי דין.')] },
      { h: L('קישורים ומקורות חיצוניים'), p: [L('האתר מפנה לאתרים ולמחקרים של אחרים. אין לנו שליטה עליהם ואנחנו לא אחראים לתוכנם או לפרטיות בהם. נתוני התמותה מבוססים על נתוני ארגון הבריאות העולמי (WHO). השימוש בהם אינו מעיד על תמיכה או שיוך של הארגון באתר.')] },
      { h: L('זכויות יוצרים וציטוט'), p: [L('הטקסטים והעיצוב באתר שייכים למפעיל האתר. מותר לצטט קטעים קצרים עם קישור לדף המקורי. מחקרים ונתונים של אחרים שייכים לבעליהם, ומקורם מצוין באתר.')] },
      { h: L('גיל'), p: [L('האתר אינו מיועד לילדים מתחת לגיל 18.')] },
      { h: L('שינויים בתנאים'), p: [L('ייתכן שנעדכן את התנאים. הגרסה העדכנית תופיע כאן, עם תאריך העדכון. המשך שימוש באתר אחרי עדכון מהווה הסכמה לנוסח החדש.')] },
      { h: L('דין חל'), p: [L('על התנאים האלה יחול הדין הישראלי, ולבתי המשפט המוסמכים בישראל תהיה סמכות השיפוט.')] },
      { h: L('יצירת קשר'), contact: true }];
    return '<article class="page legal"><h1>' + (id === 'privacy' ? L('מדיניות פרטיות') : L('תנאי שימוש')) + '</h1>' +
      '<p class="small muted">' + L('עודכן לאחרונה: 18 בדצמבר 2026') + '</p><p class="disclaimer">' + L('מסמך זה נכתב בעזרת בינה מלאכותית ועדיין לא נבדק על ידי עורך דין. הוא מנוסח בשפה פשוטה, ואם משהו לא ברור, אפשר לפנות אלינו.') + '</p>' +
      secs.map(function (s) {
        return '<section><h2>' + esc(s.h) + '</h2>' + (s.contact ? '<p>{{CONTACT}}</p>' : s.ul ? '<ul class="notes">' + s.ul.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : s.p.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('')) + '</section>';
      }).join('') + '</article>';
  }
  function pro(id) {
    if (id === 'insurance') return proInsurance();
    var P = PRO[id === 'fitness' ? 'fitness' : 'nutrition'], li = function (t) { return '<li>' + esc(t) + '</li>'; };
    return '<article class="page pro"><div class="draftbar" role="note">' + esc('הכלי נועד להמחשה ולשיחה, ואינו תפריט, תוכנית אימונים או כלי רפואי. הוא נבנה בעזרת בינה מלאכותית ועדיין לא נבדק על ידי רופא או אקטואר. האחריות על האופן שבו מציגים אותו ללקוח היא של איש או אשת המקצוע.') + '</div><p class="eyebrow">' + esc('למקצוענים · ' + P.who) + '</p><h1>' + esc(P.h1) + '</h1><p class="lead">' + esc(P.lead) + '</p>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + 'לנסות את המחשבון' + '</a><a class="btn ghost" href="' + SiteURL('about') + '">' + icon('book') + 'איך זה עובד' + '</a></div>' +
      '<section><h2>מה זה נותן לשיחה</h2><div class="pro-grid">' + P.gives.map(function (g) { return '<div class="pro-card"><h3>' + esc(g[0]) + '</h3><p>' + esc(g[1]) + '</p></div>'; }).join('') + '</div></section>' +
      '<section><h2>איך משתמשים בפגישה</h2><ol class="pro-steps">' + P.steps.map(li).join('') + '</ol></section>' +
      '<section><h2>מדריכים שאפשר לשלוח ללקוח</h2><p>כל מדריך מסביר בשפה פשוטה מה המחקר מצא ומה הוא לא מוכיח, עם קישור לכל מקור.</p><p class="pro-links">' +
        P.guides.map(function (g) { return '<a class="chip" href="' + SiteURL('topic', g[0]) + '">' + esc(g[1]) + '</a>'; }).join(' ') + '</p></section>' +
      '<section><h2>מה חשוב לדעת, ושווה להגיד ללקוח</h2><ul class="notes">' + P.not.map(li).join('') +
        '<li>' + esc('המחשבון אינו אבחנה רפואית ואינו תחליף לרופא או לרופאה. הוא עדיין לא עבר ביקורת של איש או אשת מקצוע בתחום הבריאות; פרטים על כך ועל מגבלות המודל בדף') + ' <a href="' + SiteURL('about') + '">' + esc('איך זה עובד') + '</a>.</li></ul></section>' +
      '<section><h2>פרטיות הלקוחות</h2><p>' + esc('התשובות לא נשלחות לשום מקום, ואין חשבונות ורשימת לקוחות. אם בוחרים לזכור את הנתונים, הם נשמרים רק בדפדפן של המכשיר שבו הוזנו, ולכן כדאי להשתמש במכשיר שלכם ולא במחשב משותף, ולמחוק את הנתונים בסוף הפגישה בכפתור "מחיקת הנתונים" שבתחתית האתר. הדף הזה אינו נמדד, אבל המחשבון והאתר מודדים כניסות באמצעות Google Analytics, רק אם הגולש הסכים (כתובת עמוד, סוג מכשיר ומדינה, בלי מה שהוזן).') + '</p></section>' +
      '<section><h2>עלות</h2><p>' + esc('האתר והמחשבון חינמיים, בלי פרסומות ובלי חברת ביטוח או תוספים מאחוריהם.') + '</p></section>' +
      '<div class="cta-row"><a class="btn primary" href="' + SiteURL('calc') + '">' + icon('calc') + 'למחשבון' + '</a><a class="btn ghost" href="' + SiteURL('sources') + '">' + icon('doc') + 'מקורות ושיטה' + '</a></div>' +
      '</article>';
  }

  return { policy: policy, pro: pro, home: home, topic: topic, about: about, faq: faq, ask: ask, faqItems: faqItems, news: news, sources: sources, coach: coach, byId: byId, esc: esc };
})();

/* ---------- בדפדפן: ציור העמוד וחיבור הסימונים ---------- */
(function () {
  if (typeof document === 'undefined') return;
  var site = document.getElementById('site');
  if (!site) return;
  var CHECKS = 'ofek-checks';
  function loadChecks() { try { return JSON.parse(localStorage.getItem(CHECKS) || '{}') || {}; } catch (e) { return {}; } }
  function saveChecks(c) { try { localStorage.setItem(CHECKS, JSON.stringify(c)); } catch (e) { /* חסום, מצב פרטי */ } }

  // קישורים ישנים מהגרסה הקודמת (#/topic/sleep וכו')
  var h = location.hash;
  if (/^#\//.test(h)) {
    var m;
    if (/^#\/calc/.test(h)) { location.replace(SiteURL('calc')); return; }
    if (/^#\/about/.test(h)) { location.replace(SiteURL('about')); return; }
    if ((m = h.match(/^#\/topic\/([\w-]+)/)) && SiteRender.byId(m[1])) { location.replace(SiteURL('topic', m[1])); return; }
    if (/^#\/topics/.test(h)) { history.replaceState(null, '', '#topics'); }
    else history.replaceState(null, '', location.pathname);
  }

  var page = document.body.getAttribute('data-page');
  if (page === 'calc') {
    if (window.Calc) {
      if (location.hash === '#booklet-sample' && window.Calc.sample) window.Calc.sample();
      else if (/^#[A-Za-z]\w*=/.test(location.hash) && window.Calc.prefill) window.Calc.prefill(location.hash);
      else window.Calc.open(0);
    }
    return;
  }
  if (page === 'topic') {
    var t = SiteRender.byId(document.body.getAttribute('data-topic'));
    if (!t) return;
    site.innerHTML = SiteRender.topic(t, loadChecks()[t.id]);
    var prog = function () {
      var n = site.querySelectorAll('.todo input:checked').length;
      document.getElementById('todoProg').innerHTML = '<span class="bar"><i style="width:' + Math.round(100 * n / t.actions.length) + '%"></i></span>' +
        (n ? L('סימנת') + ' ' + n + ' ' + L('מתוך') + ' ' + t.actions.length : t.actions.length + ' ' + L('צעדים קטנים. מסמנים מה שעשית.'));
    };
    site.querySelectorAll('.todo input').forEach(function (cb) {
      cb.onchange = function () {
        var all = loadChecks();
        all[t.id] = Array.prototype.map.call(site.querySelectorAll('.todo input:checked'), function (c) { return +c.dataset.i; });
        saveChecks(all); prog();
      };
    });
    prog();
  } else if (page === 'home') {
    // הכפתורים "לתוצאה שלי" תלויים בנתונים השמורים, ולכן מצוירים מחדש בדפדפן
    site.innerHTML = SiteRender.home();
    if (location.hash === '#topics') { var el = document.getElementById('topics'); if (el) el.scrollIntoView(); }
  }
})();

// טווחי מספרים (4–7, 15–25) מתהפכים בטקסט עברי (RTL). עוטפים אותם במבודד LTR, בכל עמוד ובכל שינוי בעמוד. לא נוגע בשפות LTR.
(function () {
  if (typeof document === 'undefined' || typeof LANGS === 'undefined' || LANGS[LANG].dir !== 'rtl') return;
  var RE = /(\d+(?:[.,]\d+)?\s?[–\-]\s?\d+(?:[.,]\d+)?)/g, busy = false;
  function fix(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) {
      var p = n.parentNode && n.parentNode.nodeName;
      if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') continue;
      if (RE.test(n.nodeValue) && n.nodeValue.indexOf('⁦') < 0) list.push(n);
      RE.lastIndex = 0;
    }
    list.forEach(function (t) { t.nodeValue = t.nodeValue.replace(RE, '⁦$1⁩'); });
  }
  function run() { if (busy) return; busy = true; try { fix(document.body); } finally { busy = false; } }
  run();
  new MutationObserver(function () { if (!busy) { busy = true; setTimeout(function () { busy = false; run(); }, 0); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();

// נגן וידאו: נטען מ-youtube-nocookie רק אחרי לחיצה
(function () {
  if (typeof document === 'undefined') return;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.video-play');
    if (!b) return;
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-yt') + '?autoplay=1&rel=0';
    f.title = b.getAttribute('aria-label') || 'video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.setAttribute('allowfullscreen', '');
    f.referrerPolicy = 'strict-origin-when-cross-origin'; // יוטיוב דורש מקור (Referer), אחרת שגיאה 153
    f.className = 'video-frame';
    var note = b.parentNode.querySelector('.video-note'); if (note) note.remove(); // אחרי ההפעלה ההסבר כבר לא רלוונטי
    b.parentNode.replaceChild(f, b);
  });
  // דף הבית: כפתור "כל המדריכים"
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-alltopics]');
    if (!b) return;
    var g = document.getElementById('tgridAll'); if (g) g.classList.remove('collapsed');
    b.parentNode.remove();
  });
})();
