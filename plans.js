/* Reading plans. Each plan is a list of days; each day says what to read
   and gives a link to open the first chapter in the Bible app (bible.com / YouVersion). */
(function () {
  // [name, chapters, YouVersion book code]
  var BOOKS = [
    ['Genesis', 50, 'GEN'], ['Exodus', 40, 'EXO'], ['Leviticus', 27, 'LEV'], ['Numbers', 36, 'NUM'],
    ['Deuteronomy', 34, 'DEU'], ['Joshua', 24, 'JOS'], ['Judges', 21, 'JDG'], ['Ruth', 4, 'RUT'],
    ['1 Samuel', 31, '1SA'], ['2 Samuel', 24, '2SA'], ['1 Kings', 22, '1KI'], ['2 Kings', 25, '2KI'],
    ['1 Chronicles', 29, '1CH'], ['2 Chronicles', 36, '2CH'], ['Ezra', 10, 'EZR'], ['Nehemiah', 13, 'NEH'],
    ['Esther', 10, 'EST'], ['Job', 42, 'JOB'], ['Psalms', 150, 'PSA'], ['Proverbs', 31, 'PRO'],
    ['Ecclesiastes', 12, 'ECC'], ['Song of Solomon', 8, 'SNG'], ['Isaiah', 66, 'ISA'], ['Jeremiah', 52, 'JER'],
    ['Lamentations', 5, 'LAM'], ['Ezekiel', 48, 'EZK'], ['Daniel', 12, 'DAN'], ['Hosea', 14, 'HOS'],
    ['Joel', 3, 'JOL'], ['Amos', 9, 'AMO'], ['Obadiah', 1, 'OBA'], ['Jonah', 4, 'JON'], ['Micah', 7, 'MIC'],
    ['Nahum', 3, 'NAM'], ['Habakkuk', 3, 'HAB'], ['Zephaniah', 3, 'ZEP'], ['Haggai', 2, 'HAG'],
    ['Zechariah', 14, 'ZEC'], ['Malachi', 4, 'MAL'],
    ['Matthew', 28, 'MAT'], ['Mark', 16, 'MRK'], ['Luke', 24, 'LUK'], ['John', 21, 'JHN'], ['Acts', 28, 'ACT'],
    ['Romans', 16, 'ROM'], ['1 Corinthians', 16, '1CO'], ['2 Corinthians', 13, '2CO'], ['Galatians', 6, 'GAL'],
    ['Ephesians', 6, 'EPH'], ['Philippians', 4, 'PHP'], ['Colossians', 4, 'COL'], ['1 Thessalonians', 5, '1TH'],
    ['2 Thessalonians', 3, '2TH'], ['1 Timothy', 6, '1TI'], ['2 Timothy', 4, '2TI'], ['Titus', 3, 'TIT'],
    ['Philemon', 1, 'PHM'], ['Hebrews', 13, 'HEB'], ['James', 5, 'JAS'], ['1 Peter', 5, '1PE'],
    ['2 Peter', 3, '2PE'], ['1 John', 5, '1JN'], ['2 John', 1, '2JN'], ['3 John', 1, '3JN'], ['Jude', 1, 'JUD'],
    ['Revelation', 22, 'REV']
  ];

  // Every chapter of the Bible in order: { book, ch, code, nt }
  var ALL = [];
  BOOKS.forEach(function (b, i) {
    for (var c = 1; c <= b[1]; c++) ALL.push({ book: b[0], ch: c, code: b[2], nt: i >= 39, bi: i });
  });

  function bookName(book, single) {
    return book === 'Psalms' && single ? 'Psalm' : book;
  }

  // Links open the chapter on bible.com, which iPhone hands to the YouVersion Bible app if it's installed.
  // 111 = NIV. (Other versions: 1 KJV, 59 ESV, 116 NLT, 114 NKJV, 1713 CSB.)
  var VERSION_ID = 111, VERSION_ABBR = 'NIV';
  function url(day) {
    return 'https://www.bible.com/bible/' + VERSION_ID + '/' + day.code + '.' + day.ch + '.' + VERSION_ABBR;
  }

  function bookChapters(name) { return BOOKS.find(function (x) { return x[0] === name; })[1]; }

  // Turn a run of chapters into a label like "Genesis 1–3" or "Genesis 50 – Exodus 2"
  function rangeLabel(chs) {
    var a = chs[0], b = chs[chs.length - 1];
    if (chs.length === 1) return bookName(a.book, true) + ' ' + a.ch;
    if (a.book === b.book) return a.book + ' ' + a.ch + '–' + b.ch;
    return bookName(a.book, a.ch === bookChapters(a.book)) + ' ' + a.ch +
      ' – ' + bookName(b.book, b.ch === 1) + ' ' + b.ch;
  }

  // A day of reading = a label plus the first chapter, used for the "Open in Bible app" link
  function day(chs, label) { return { label: label || rangeLabel(chs), code: chs[0].code, ch: chs[0].ch }; }

  // Spread chapters evenly over n days (some days get one more chapter than others)
  function spread(chs, n) {
    n = Math.max(1, Math.min(n, chs.length));
    var out = [];
    for (var d = 0; d < n; d++) {
      var a = Math.floor(d * chs.length / n), b = Math.floor((d + 1) * chs.length / n);
      out.push(day(chs.slice(a, b)));
    }
    return out;
  }
  // A fixed number of chapters every day
  function perDay(chs, k) { return spread(chs, Math.ceil(chs.length / Math.max(1, k))); }

  // Chapters from one book to another (by index in BOOKS), inclusive
  function between(fromIdx, toIdx) {
    var lo = Math.min(fromIdx, toIdx), hi = Math.max(fromIdx, toIdx);
    return ALL.filter(function (c) { return c.bi >= lo && c.bi <= hi; });
  }

  var nt = ALL.filter(function (c) { return c.nt; }).map(function (c) { return day([c]); });

  var psalms = ALL.filter(function (c) { return c.book === 'Psalms'; });
  var proverbs = ALL.filter(function (c) { return c.book === 'Proverbs'; });
  var pp = psalms.map(function (ps, i) { return day([ps], 'Psalm ' + ps.ch + ' & Proverbs ' + proverbs[i % 31].ch); });

  var year = spread(ALL, 365);

  window.BIBLE = {
    books: BOOKS.map(function (b) { return { name: b[0], chapters: b[1] }; }),
    between: between, spread: spread, perDay: perDay, url: url, version: VERSION_ABBR
  };

  window.PLANS = {
    nt: { id: 'nt', name: 'New Testament', blurb: 'One chapter a day, starting with the Gospels. 260 days.', days: nt },
    pp: { id: 'pp', name: 'Psalms & Proverbs', blurb: 'A psalm and a proverb each day. 150 days.', days: pp },
    year: { id: 'year', name: 'Bible in a Year', blurb: 'Genesis to Revelation, 3–4 chapters a day. 365 days.', days: year }
  };
})();
