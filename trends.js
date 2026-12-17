/*
 * ניתוח מגמה לבדיקות ולמדידות לאורך זמן. לוגיקה טהורה, בלי DOM, בלי רשת, ובלי תלות בשאר הקוד.
 *
 * מה זה עושה:
 *  - סף שינוי אמיתי לכל מדד (RCV): שינוי קטן מהסף נחשב "יציב", גם אם המספר זז.
 *  - קו מגמה עמיד לחריגים (חציון שיפועים, Theil–Sen) משלוש מדידות ומעלה.
 *  - זיהוי "מתקרב לגבול הטווח" לפני שהערך יוצא ממנו. מדובר רק בערך המדד עצמו, לא בתוחלת החיים.
 *
 * מה זה לא עושה: לא מאבחן, לא ממליץ על טיפול, ולא משליך את תוחלת החיים קדימה.
 *
 * מקורות הספים:
 *  - בדיקות דם: CVI (שונות ביולוגית בתוך אדם) ממאגר Ricos המעודכן 2014 (העתק Westgard של המאגר, נבדק 16.12.2026).
 *    הנוסחה: RCV% = 1.96 · √2 · √(CVa² + CVi²), כאשר CVa (טעות המעבדה) הנחה כמחצית מה-CVI (הדרישה "הרצויה" במאגר).
 *    המאגר החדש של EFLM מציג לרוב CVI נמוכים יותר, ולכן הסף כאן שמרני: פחות התראות שווא, לא יותר.
 *  - משקל, מותניים, לחץ דם סיסטולי, דופק ו-VO2max: ערכים שמרניים שלי. לא אומתו מול מקור, ומסומנים verified:false.
 *  - גבולות הטווח (limits), אומתו מול מקורות ב-16.12.2026: HbA1c 5.7 וגלוקוז בצום 100 (ADA Standards of Care, טווח טרום-סוכרת);
 *    כולסטרול כללי 200, LDL 130 וטריגליצרידים 150 (NCEP ATP III); לחץ דם סיסטולי 120 (ACC/AHA 2017, "תקין" מתחת ל-120/80).
 *    אלה גבולות מקובלים לצורך התראה מידעית, לא אבחנה, ומעבדות שונות משתמשות בטווחים קצת שונים.
 */
var Trends = (function () {
  'use strict';

  function rcvPct(cvi) { var cva = cvi / 2; return Math.round(1.96 * Math.SQRT2 * Math.sqrt(cva * cva + cvi * cvi) * 10) / 10; }

  // dir: הכיוון שקשור בסיכון נמוך יותר (-1 = נמוך יותר טוב, 1 = גבוה יותר טוב, 0 = ללא כיוון).
  // rcvPct: סף באחוזים; rcvAbs: סף ביחידות המדד. limits: {hi, lo} בלבד כשיש גבול מקובל.
  var M = {
    hba1c:   { dir: -1, rcvPct: rcvPct(1.9),  src: 'Ricos2014', verified: true,  limits: { hi: 5.7 } },
    glucose: { dir: -1, rcvPct: rcvPct(5.6),  src: 'Ricos2014', verified: true,  limits: { hi: 100 } },
    creatinine: { dir: -1, rcvPct: rcvPct(5.95), src: 'Ricos2014', verified: true },
    tc:      { dir: -1, rcvPct: rcvPct(5.95), src: 'Ricos2014', verified: true,  limits: { hi: 200 } },
    hdl:     { dir: 1,  rcvPct: rcvPct(7.3),  src: 'Ricos2014', verified: true },
    ldl:     { dir: -1, rcvPct: rcvPct(7.8),  src: 'Ricos2014', verified: true,  limits: { hi: 130 } },
    tg:      { dir: -1, rcvPct: rcvPct(19.9), src: 'Ricos2014', verified: true,  limits: { hi: 150 } },
    crp:     { dir: -1, rcvPct: rcvPct(42.2), src: 'Ricos2014', verified: true },
    ggt:     { dir: -1, rcvPct: rcvPct(13.4), src: 'Ricos2014', verified: true },
    albumin: { dir: 1,  rcvPct: rcvPct(3.2),  src: 'Ricos2014', verified: true },
    // בלי שורה ישירה במאגר (הקרוב ביותר הוא שתן, CVI 36%): סף שמרני שלי
    acr:     { dir: -1, rcvPct: 100, src: 'estimate', verified: false },
    weight:  { dir: -1, rcvAbs: 2,  src: 'estimate', verified: false },
    waist:   { dir: -1, rcvAbs: 2,  src: 'estimate', verified: false },
    sbp:     { dir: -1, rcvAbs: 10, src: 'estimate', verified: false, limits: { hi: 120 } },
    dbp:     { dir: -1, src: 'none' },
    rhr:     { dir: -1, rcvAbs: 4,  src: 'estimate', verified: false },
    vo2max:  { dir: 1,  rcvAbs: 2,  src: 'estimate', verified: false },
    // HRV משעון: מגמה אישית בלבד, בלי כיוון טוב/רע ובלי גבול. ממוצע שבועי; הסף הוא הערכה שמרנית שלי (לא אומת).
    hrv:     { dir: 0,  rcvPct: 25, src: 'estimate', verified: false }
  };

  function noise(id, ref) {
    var m = M[id]; if (!m) return null;
    if (m.rcvAbs !== undefined) return m.rcvAbs;
    if (m.rcvPct !== undefined && ref) return Math.abs(ref) * m.rcvPct / 100;
    return null;
  }

  function days(a, b) { return (Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000; }

  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }

  /** שיפוע Theil–Sen (חציון השיפועים בין כל זוג), ביחידות לשנה. pts = [{date, v}] ממוינות לפי תאריך. */
  function slopePerYear(pts) {
    var s = [];
    for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
      var d = days(pts[i].date, pts[j].date); if (d > 0) s.push((pts[j].v - pts[i].v) / (d / 365.25));
    }
    return s.length ? median(s) : 0;
  }

  /**
   * ניתוח מדד אחד. points: [{date:'YYYY-MM-DD', v:number}] (נקודות בלי תאריך נזרקות: מגמה בלי תאריכים מטעה).
   * מחזיר: {n, status, change, slope, rcv, near}
   *  status: 'few' (פחות משתי נקודות), 'stable', 'rising', 'falling'
   *  change: השינוי בין הערך הראשון לאחרון (בשתי נקודות) או לאורך קו המגמה (משלוש ומעלה)
   *  near: 'hi' | 'lo' | null. רק משלוש נקודות, רק כשהשינוי חורג מהרעש, ורק כשהערך האחרון עדיין בתוך הטווח.
   */
  function analyze(id, points) {
    var pts = (points || []).filter(function (p) { return p && p.date && isFinite(p.v); }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var out = { n: pts.length, status: 'few', change: 0, slope: 0, rcv: null, near: null };
    if (pts.length < 2) return out;
    var first = pts[0], last = pts[pts.length - 1], span = days(first.date, last.date);
    if (span <= 0) return out;
    out.rcv = noise(id, first.v);
    if (pts.length >= 3) { out.slope = slopePerYear(pts); out.change = out.slope * span / 365.25; }
    else { out.change = last.v - first.v; out.slope = out.change / (span / 365.25); }
    out.status = (out.rcv === null || Math.abs(out.change) < out.rcv) ? 'stable' : (out.change > 0 ? 'rising' : 'falling');
    var lim = M[id] && M[id].limits;
    if (pts.length >= 3 && lim && out.status !== 'stable') {
      var yr = out.slope, rc = out.rcv;
      // "מתקרב": עדיין בתוך הטווח, נע לכיוון הגבול, ויגיע אליו בתוך שנה בקצב הנוכחי או כבר קרוב אליו במרחק של סף רעש אחד
      if (lim.hi !== undefined && last.v < lim.hi && yr > 0 && ((lim.hi - last.v) / yr <= 1 || lim.hi - last.v <= rc)) out.near = 'hi';
      if (lim.lo !== undefined && last.v > lim.lo && yr < 0 && ((last.v - lim.lo) / -yr <= 1 || last.v - lim.lo <= rc)) out.near = 'lo';
    }
    return out;
  }

  /** קו המגמה לציור: ערך בתאריך הראשון ושיפוע לשנה (Theil–Sen משלוש נקודות, אחרת בין הקצוות). */
  function line(points) {
    var pts = (points || []).filter(function (p) { return p && p.date && isFinite(p.v); }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    if (pts.length < 2) return null;
    var t0 = pts[0].date, last = pts[pts.length - 1], span = days(t0, last.date) / 365.25;
    if (span <= 0) return null;
    var slope = pts.length >= 3 ? slopePerYear(pts) : (last.v - pts[0].v) / span;
    var y0 = median(pts.map(function (p) { return p.v - slope * days(t0, p.date) / 365.25; }));
    return { y0: y0, slope: slope, t0: t0, t1: last.date };
  }

  /** האם השינוי הוא לכיוון שקשור בסיכון נמוך יותר: 1 כן, -1 לא, 0 יציב או ללא כיוון. */
  function goodness(id, a) {
    var m = M[id];
    if (!m || !m.dir || a.status === 'stable' || a.status === 'few') return 0;
    return (a.change > 0 ? 1 : -1) * m.dir;
  }

  return { METRICS: M, rcvPct: rcvPct, noise: noise, slopePerYear: slopePerYear, analyze: analyze, line: line, goodness: goodness };
})();
if (typeof module !== 'undefined') module.exports = Trends;
