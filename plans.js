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
    for (var c = 1; c <= b[1]; c++) ALL.push({ book: b[0], ch: c, code: b[2], nt: i >= 39 });
  });

  function bookName(book, single) {
    return book === 'Psalms' && single ? 'Psalm' : book;
  }

  function link(ch) {
    return 'https://www.bible.com/bible/1/' + ch.code + '.' + ch.ch + '.KJV';
  }

  // Turn a run of chapters into a label like "Genesis 1–3" or "Genesis 50 – Exodus 2"
  function rangeLabel(chs) {
    var a = chs[0], b = chs[chs.length - 1];
    if (chs.length === 1) return bookName(a.book, true) + ' ' + a.ch;
    if (a.book === b.book) return a.book + ' ' + a.ch + '–' + b.ch;
    return bookName(a.book, a.ch === BOOKS.find(function (x) { return x[0] === a.book; })[1]) + ' ' + a.ch +
      ' – ' + bookName(b.book, b.ch === 1) + ' ' + b.ch;
  }

  var nt = ALL.filter(function (c) { return c.nt; }).map(function (c) {
    return { label: rangeLabel([c]), url: link(c) };
  });

  var psalms = ALL.filter(function (c) { return c.book === 'Psalms'; });
  var proverbs = ALL.filter(function (c) { return c.book === 'Proverbs'; });
  var pp = psalms.map(function (ps, i) {
    var pr = proverbs[i % 31];
    return { label: 'Psalm ' + ps.ch + ' & Proverbs ' + pr.ch, url: link(ps) };
  });

  var year = [];
  for (var d = 0; d < 365; d++) {
    var s = Math.floor(d * ALL.length / 365), e = Math.floor((d + 1) * ALL.length / 365);
    var chunk = ALL.slice(s, e);
    year.push({ label: rangeLabel(chunk), url: link(chunk[0]) });
  }

  window.PLANS = {
    nt: { id: 'nt', name: 'New Testament', blurb: 'One chapter a day, starting with the Gospels. 260 days.', days: nt },
    pp: { id: 'pp', name: 'Psalms & Proverbs', blurb: 'A psalm and a proverb each day. 150 days.', days: pp },
    year: { id: 'year', name: 'Bible in a Year', blurb: 'Genesis to Revelation, 3–4 chapters a day. 365 days.', days: year }
  };
})();
