/* "שאל את אופק": חיפוש במדריכים ובשאלות הנפוצות. רץ כולו בדפדפן, לא שולח ולא שומר דבר.
   זה לא צ'אט עם בינה מלאכותית: התוצאות הן פסקאות קיימות מהאתר, כפי שהן, עם קישור למדריך.
   אפשר להעתיק את השאלה והפסקאות כדי להדביק אותן בצ'אט של המשתמש (Claude, ChatGPT ואחרים), וההעתקה היא פעולה של המשתמש בלבד. */
var Ask = (function () {
  'use strict';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plain(s) { return String(s).replace(/\[\[([^\]]+)\]\]/g, ' ($1)'); } // [[פרטים]] הופך לטקסט רגיל בסוגריים

  var STOP = {};
  ('את של על עם אני מה איך כמה האם זה זו הוא היא או גם לא כן יש אם מי למה כדאי צריך אפשר הם הן אנחנו אתה את אותו שלי שלך לי לך כל עוד רק ' +
   'the a an of to in on for and or is are do does how what why can i my you your it be this that with about should ' +
   'el la los las de del en y o es son un una que como por para con mi tu ' +
   'le les des du et ou est sont une que comment pourquoi pour avec mon ma ' +
   'much many need does long take get cuanto cuanta cuantos cuantas necesito necesita puedo debo hago combien faut dois puis ai fait').split(' ').forEach(function (w) { STOP[w] = 1; });

  // מילים נרדפות בעברית: מילה בשאלה מתרחבת לשאר הקבוצה (שורשים שונים בין "לישון" ל"שינה" וכדומה)
  var SYN = [
    ['שינה', 'ירדם', 'נרדם', 'לישון', 'ישון', 'ישנים', 'נדודי', 'אינסומניה', 'שנת'],
    ['אלכוהול', 'שתייה', 'לשתות', 'יין', 'בירה', 'אלכוהולי'],
    ['עישון', 'לעשן', 'סיגריות', 'סיגריה', 'ניקוטין', 'גמילה', 'מעשנים'],
    ['משקל', 'השמנה', 'דיאטה', 'לרדת', 'ירידה', 'שמן', 'bmi', 'משקלי'],
    ['הליכה', 'ללכת', 'צעדים', 'ריצה', 'לרוץ', 'ספורט', 'תנועה', 'פעילות', 'כושר', 'אימון'],
    ['תוסף', 'תוספי', 'תוספים', 'ויטמין', 'ויטמינים', 'מולטיוויטמין', 'אומגה'],
    ['דם', 'בדיקות', 'כולסטרול', 'סוכר', 'גלוקוז'],
    ['לחץ', 'מתח', 'חרדה', 'דיכאון', 'נפש', 'סטרס'],
    ['צום', 'לצום', 'סירוגין'],
    ['חברתי', 'בדידות', 'חברים', 'קשרים', 'בודד'],
    ['מוח', 'דמנציה', 'אלצהיימר', 'זיכרון', 'קוגניטיבי'],
    ['פה', 'שיניים', 'חניכיים', 'דנטלי', 'שן'],
    ['מותניים', 'בטן', 'היקף'],
    ['sleep', 'sleeping', 'insomnia', 'sueno', 'dormir', 'sommeil', 'dormer', 'insomnio', 'insomnie'],
    ['alcohol', 'drinking', 'drink', 'alcool', 'beber', 'boire', 'vino', 'vin', 'wine', 'beer'],
    ['smoking', 'smoke', 'cigarettes', 'fumar', 'tabaco', 'fumer', 'tabac', 'cigarillos', 'quit'],
    ['weight', 'obesity', 'diet', 'peso', 'obesidad', 'poids', 'obesite', 'dieta', 'regime'],
    ['steps', 'walking', 'exercise', 'pasos', 'caminar', 'ejercicio', 'marche', 'exercice', 'pas', 'marcher'],
    ['supplements', 'vitamins', 'suplementos', 'vitaminas', 'complements', 'vitamines', 'complementos']
  ];

  // מילות שאלה: לא נספרות כמילות חיפוש, אבל כותרת סעיף שמכילה את אותה מילה ("כמה שעות" לשאלה "כמה שעות שינה צריך") מקבלת עדיפות
  var QW = 'מה כמה למה איך מתי האם how why when what cuanto cuantas por como cuando combien pourquoi quand comment'.split(' ');

  function isHeb(w) { return /[א-ת]/.test(w); }
  function norm(s) {
    return plain(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '').replace(/[^a-z0-9א-ת]+/g, ' ').trim();
  }
  function stem(w) {
    if (isHeb(w)) { for (var i = 0; i < 2; i++) if (w.length > 3 && 'והבכלמש'.indexOf(w.charAt(0)) >= 0) w = w.slice(1); return w; }
    return w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w;
  }
  function tokens(s) {
    return norm(s).split(' ').filter(function (w) { return w.length > 1 && !STOP[w]; }).map(stem);
  }
  function same(a, b) {
    if (a === b) return true;
    var n = Math.min(a.length, b.length);
    return n >= 4 && Math.abs(a.length - b.length) <= 3 && (a.indexOf(b) === 0 || b.indexOf(a) === 0);
  }
  // לכל מילה בשאלה: המילה עצמה, ואחריה מילים נרדפות. בציון נספר המופע הטוב ביותר מבין כולם, כדי שמילה אחת לא תנפח את הציון בעזרת הנרדפות שלה
  function variants(t) {
    var out = [{ w: t, f: 1 }];
    SYN.forEach(function (g) {
      if (g.some(function (w) { return same(stem(w), t); })) g.forEach(function (w) { var s = stem(w); if (!out.some(function (o) { return o.w === s; })) out.push({ w: s, f: 0.6 }); });
    });
    return out;
  }

  /* האינדקס: כל פסקה, מיתוס ועובדה במדריכים, וכל שאלה נפוצה */
  var docs = null;
  function build() {
    docs = [];
    function add(d) { d.hraw = d.head ? norm(d.head).split(' ') : []; d.h = d.head ? tokens(d.head) : []; d.t = tokens(d.text); docs.push(d); }
    TOPICS.forEach(function (tp) {
      var link = SiteURL('topic', tp.id);
      if (tp.answer) add({ kind: 'topic', topic: tp, head: '', sec: '', text: tp.answer, link: link, boost: 1.4 });
      if (tp.lead) add({ kind: 'topic', topic: tp, head: '', sec: '', text: tp.lead, link: link });
      (tp.sections || []).forEach(function (sec) {
        (sec.p || []).forEach(function (p, pi) { add({ kind: 'topic', topic: tp, head: sec.h, sec: sec.h, text: p, link: link, first: pi === 0 }); });
      });
      (tp.myths || []).forEach(function (m) { add({ kind: 'topic', topic: tp, head: m.m, sec: m.m, text: m.f, link: link }); });
    });
    SiteRender.faqItems().forEach(function (f) {
      add({ kind: 'faq', head: f[0], sec: f[0], text: f[1], link: SiteURL('faq') });
    });
  }

  function search(q, max) {
    if (!docs) build();
    var qt = tokens(q).filter(function (t, i, a) { return a.indexOf(t) === i; });
    if (!qt.length) return [];
    var qWords = norm(q).split(' ').filter(function (w) { return QW.indexOf(w) >= 0; });
    var N = docs.length, vs = qt.map(variants), df = {};
    vs.forEach(function (list) { list.forEach(function (v) {
      if (!(v.w in df)) df[v.w] = docs.filter(function (d) { return d.h.concat(d.t).some(function (w) { return same(w, v.w); }); }).length;
    }); });
    var scored = docs.map(function (d) {
      var s = 0, hit = 0;
      vs.forEach(function (list) {
        var best = 0;
        list.forEach(function (v) {
          if (!df[v.w]) return;
          var inH = d.h.some(function (x) { return same(x, v.w); });
          var c = 0; d.t.forEach(function (x) { if (same(x, v.w)) c++; });
          if (!inH && !c) return;
          var sc = Math.log(1 + N / df[v.w]) * v.f * ((inH ? 2.5 : 0) + Math.min(c, 3));
          if (sc > best) best = sc;
        });
        if (best > 0) { hit++; s += best; }
      });
      var qb = qWords.some(function (w) { return d.hraw.indexOf(w) >= 0; }) ? 1.8 : 1; // כותרת שמתחילה באותה מילת שאלה
      return { d: d, s: s * (1 + 0.25 * hit) * (d.boost || 1) * qb * (d.first ? 1.25 : 1) * (qt.every(function (t) { return d.h.some(function (x) { return same(x, t); }); }) ? 1.3 : 1), hit: hit }; // כל מילות השאלה מופיעות בכותרת
    }).filter(function (r) { return r.hit > 0; });
    scored.sort(function (a, b) { return b.s - a.s; });
    // לא יותר משתי פסקאות מאותו מדריך, כדי שהתוצאות יהיו מגוונות
    var per = {}, out = [];
    for (var i = 0; i < scored.length && out.length < max; i++) {
      var k = scored[i].d.topic ? scored[i].d.topic.id : 'faq';
      per[k] = (per[k] || 0) + 1;
      if (per[k] <= 2) out.push(scored[i]);
    }
    // סף: תוצאה חלשה מדי (מילה אחת נפוצה בלבד) לא מוצגת
    if (out.length && out[0].s < 4) return [];
    return out;
  }

  /* הטקסט להעתקה לצ'אט של המשתמש: הוראות, השאלה, והפסקאות עם המקור. לא כולל שום נתון אישי מהמחשבון. */
  function promptText(q, res) {
    var parts = res.map(function (r, i) {
      var d = r.d, where = d.topic ? d.topic.title + (d.sec ? ' / ' + d.sec : '') : L('שאלות נפוצות') + ' / ' + d.sec;
      var srcs = d.topic && d.topic.sources ? d.topic.sources.map(function (s) { return s.l + ' ' + s.u; }).join('; ') : '';
      return (i + 1) + '. [' + where + ']\n' + plain(d.text) + (srcs ? '\n' + L('מקורות המדריך:') + ' ' + srcs : '');
    });
    return L('ענו על השאלה בעברית פשוטה, רק על סמך הפסקאות שלהלן מאתר אופק. ציינו מאיזה מדריך כל מידע. אם הפסקאות לא עונות על השאלה, כתבו שהאתר לא מכסה אותה. אל תאבחנו ואל תמליצו על תרופות או מינונים, ובכל ספק הפנו לרופא או לרופאה.') +
      '\n\n' + L('שאלה:') + ' ' + q + '\n\n' + L('פסקאות מהאתר:') + '\n' + parts.join('\n\n');
  }

  function resultHTML(r) {
    var d = r.d, tag = d.topic ? d.topic.title : L('שאלות נפוצות');
    return '<article class="ask-res"><p class="ask-tag">' + esc(tag) + (d.sec ? ' · ' + esc(d.sec) : '') + '</p>' +
      '<p>' + esc(plain(d.text)) + '</p>' +
      '<a href="' + esc(d.link) + '">' + (d.topic ? L('לקריאת המדריך') : L('לשאלות הנפוצות')) + '</a></article>';
  }

  function init() {
    var root = document.getElementById('ask');
    if (!root) return;
    var form = root.querySelector('form'), input = root.querySelector('input[type=search]'), out = root.querySelector('.ask-out');
    var chips = root.querySelector('.ask-chips');
    SiteRender.faqItems().slice(0, 6).forEach(function (f) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = f[0];
      b.onclick = function () { input.value = f[0]; run(); };
      chips.appendChild(b);
    });
    function run() {
      var q = input.value.trim();
      if (!q) { out.innerHTML = ''; return; }
      var res = search(q, 5);
      if (!res.length) {
        out.innerHTML = '<p class="ask-none">' + L('לא מצאנו פסקה מתאימה לשאלה הזו באתר. נסו ניסוח אחר, או עיינו') + ' <a href="' + SiteURL('topics') + '">' + L('במדריכים') + '</a> ' + L('או') + ' <a href="' + SiteURL('faq') + '">' + L('בשאלות הנפוצות') + '</a>.</p>';
        return;
      }
      out.innerHTML = '<h2>' + L('פסקאות רלוונטיות') + '</h2>' + res.map(resultHTML).join('') +
        '<div class="ask-copy"><p>' + L('רוצים תשובה מנוסחת? העתיקו את השאלה והפסקאות האלה והדביקו אותן בצ\'אט שלכם (Claude, ChatGPT או אחר). ההעתקה נשארת אצלכם: שום דבר לא נשלח מהאתר.') + '</p>' +
        '<button type="button" class="btn ghost" data-copy>' + L('העתקה לצ\'אט שלי') + '</button> <span class="ask-ok" aria-live="polite"></span>' +
        '<p class="small muted">' + L('תשובה של כלי חיצוני עלולה לכלול טעויות, והיא לא באחריות האתר. כדאי לבדוק מול המקור.') + '</p></div>';
      out.querySelector('[data-copy]').onclick = function () {
        var txt = promptText(q, res), ok = out.querySelector('.ask-ok');
        function done() { ok.textContent = L('הועתק'); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallback(txt, done); });
        else fallback(txt, done);
      };
    }
    function fallback(txt, done) {
      var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* הדפדפן חוסם העתקה */ }
      document.body.removeChild(ta);
    }
    form.onsubmit = function (e) { e.preventDefault(); run(); };
    var m = /[?&]q=([^&]*)/.exec(location.search || ''); // מגיע מתיבת החיפוש בדף הבית
    if (m) { try { input.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { /* */ } run(); }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  }
  return { search: search, promptText: promptText, tokens: tokens };
})();
if (typeof module !== 'undefined') module.exports = Ask;
