/* ============================================================
   Daily Walk — app logic
   Everything is saved in this browser (localStorage). Nothing is uploaded.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'dailywalk.v1';
  var HOUR = 3600000, DAY = 86400000;
  var VERSION = '1.5';

  /* ---------- Icons ---------- */
  var I = {
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    restart: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg>',
    open: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 17h.01"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>',
    music: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11"/><path d="M12 9S10.5 4 8 4.5 7 9 12 9zM12 9s1.5-5 4-4.5S17 9 12 9z"/></svg>'
  };

  /* ---------- Small helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fmt(k, o) { return parseKey(k).toLocaleDateString(undefined, o); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  /* ---------- State ---------- */
  function defaults() {
    return {
      version: 1,
      onboarded: false,
      streak: { start: null, longest: 0, banked: 0, resets: [], celebrated: 0 },
      plan: { id: 'nt', progress: {} },
      entries: {},
      verses: [],   // saved verses: { id, ref, text, note, created }
      rewards: [],  // optional rewards: { id, days, title, earnedAt }
      customPlans: [], // your own reading plans: { id, name, blurb, days, endDate, created }
      habits: [],   // { id, name, created }
      habitLog: {}, // { 'YYYY-MM-DD': { habitId: true } }
      flags: {},
      settings: { theme: 'system', journalInApp: false }
    };
  }

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.version === 1) {
        var d = defaults();
        s.streak = Object.assign(d.streak, s.streak);
        s.plan = Object.assign(d.plan, s.plan);
        s.settings = Object.assign(d.settings, s.settings);
        s.entries = s.entries || {};
        s.verses = s.verses || [];
        s.rewards = s.rewards || [];
        s.customPlans = s.customPlans || [];
        s.habits = s.habits || [];
        s.habitLog = s.habitLog || {};
        s.flags = s.flags || {};
        return s;
      }
    } catch (e) { /* fall through */ }
    return defaults();
  }

  var state = load();
  var saveTimer = null;

  function saveNow() {
    clearTimeout(saveTimer);
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('Could not save. Storage may be full.'); }
  }
  function saveSoon(date) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveNow();
      $all('.saved[data-for="' + date + '"]').forEach(function (el) {
        el.textContent = 'Saved';
        el.style.opacity = 1;
        clearTimeout(el._t);
        el._t = setTimeout(function () { el.style.opacity = 0; }, 1400);
      });
    }, 450);
  }

  function getEntry(date, create) {
    var e = state.entries[date];
    if (!e && create) {
      e = state.entries[date] = { date: date, passage: '', planId: '', thoughts: '', questions: [], thankful: '', struggle: '', prayer: '', slips: [], updated: Date.now() };
    }
    if (e && !e.slips) e.slips = [];
    return e || null;
  }
  function hasWriting(e) {
    return !!(e && (e.thoughts || e.thankful || e.struggle || e.prayer || (e.questions && e.questions.length) || (e.slips && e.slips.length)));
  }

  /* ---------- Streak maths ----------
     The ring shows progress you can see build up:
     - with a reward set: from the previous reward (or day 0) to the next reward
     - without rewards: through the current week, then it starts the next week.
     There are no built-in milestones; only rewards you choose yourself. */
  function streakInfo() {
    var s = state.streak;
    var ms = s.start ? Math.max(0, Date.now() - s.start) : 0;
    var exact = ms / DAY;              // e.g. 40.6 days
    var days = Math.floor(exact);
    if (days > s.longest) { s.longest = days; saveNow(); }
    var next = nextReward(days);
    var frac, sub;
    if (next) {
      var prev = state.rewards.reduce(function (m, r) { return r.days <= days && r.days > m ? r.days : m; }, 0);
      frac = (exact - prev) / (next.days - prev);
      sub = Math.floor(Math.min(frac, 1) * 100) + '% of the way to your reward';
    } else {
      frac = (exact % 7) / 7;
      sub = 'Week ' + (Math.floor(days / 7) + 1) + ' · day ' + (days % 7 + 1) + ' of 7';
    }
    return {
      days: days,
      frac: Math.max(0, Math.min(1, frac)),
      sub: sub,
      longest: s.longest,
      total: s.banked + days,
      next: next
    };
  }
  function nextReward(days) {
    return state.rewards.filter(function (r) { return !r.earnedAt && r.days > days; })
      .sort(function (a, b) { return a.days - b.days; })[0] || null;
  }
  function currentDays() { return state.streak.start ? Math.floor(Math.max(0, Date.now() - state.streak.start) / DAY) : 0; }

  /* ---------- Reading plan ---------- */
  function planProg(id) {
    id = id || state.plan.id;
    if (!state.plan.progress[id]) state.plan.progress[id] = { done: 0, last: null };
    return state.plan.progress[id];
  }
  function getPlan(id) {
    return window.PLANS[id] || state.customPlans.find(function (x) { return x.id === id; }) || null;
  }
  function currentPlan() {
    var p = getPlan(state.plan.id);
    if (!p) { state.plan.id = 'nt'; p = window.PLANS.nt; }
    return p;
  }
  function daysUntil(key) { return Math.round((parseKey(key) - parseKey(dateKey())) / DAY) + 1; }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return dateKey(d); }
  function shortDate(key) { return fmt(key, { month: 'short', day: 'numeric' }); }

  // Build a plan from a range of books, either N chapters a day or finishing by a date.
  function buildPlan(o) {
    var chs = window.BIBLE.between(o.from, o.to);
    var days = o.mode === 'date' ? window.BIBLE.spread(chs, daysUntil(o.end)) : window.BIBLE.perDay(chs, o.per);
    var n = days.length;
    var finish = addDays(n - 1);
    var perTxt = chs.length === n ? '1 chapter a day' : (Math.floor(chs.length / n) === Math.ceil(chs.length / n)
      ? Math.round(chs.length / n) + ' chapters a day'
      : Math.floor(chs.length / n) + '\u2013' + Math.ceil(chs.length / n) + ' chapters a day');
    return {
      days: days, chapters: chs.length, finish: finish,
      blurb: chs.length + ' chapters \u00b7 ' + perTxt + ' \u00b7 finishes ' + fmt(finish, { weekday: 'short', month: 'short', day: 'numeric' })
    };
  }
  function christmasEve() {
    var y = new Date().getFullYear();
    if (dateKey() > y + '-12-24') y++;
    return y + '-12-24';
  }
  var PRESETS = {
    luke: function () { return { name: 'Luke before Christmas', from: 41, to: 41, mode: 'date', end: christmasEve(), per: 1 }; },
    gospels: function () { return { name: 'The Gospels in 30 days', from: 39, to: 42, mode: 'date', end: addDays(29), per: 3 }; },
    proverbs: function () { return { name: 'Proverbs in a month', from: 19, to: 19, mode: 'perday', end: addDays(30), per: 1 }; },
    acts: function () { return { name: 'Acts in 2 weeks', from: 43, to: 43, mode: 'date', end: addDays(13), per: 2 }; }
  };
  function createPlan(o) {
    var b = buildPlan(o);
    var plan = { id: 'c' + uid(), name: o.name, blurb: b.blurb, days: b.days, endDate: b.finish, created: Date.now() };
    state.customPlans.push(plan);
    state.plan.id = plan.id;
    state.plan.progress[plan.id] = { done: 0, last: null };
    saveNow();
    return plan;
  }

  function todaysReading() {
    var plan = currentPlan();
    var p = planProg();
    var today = dateKey();
    if (p.last && p.last.date === today) {
      return { plan: plan, index: p.last.index, day: plan.days[p.last.index], done: true };
    }
    if (p.done >= plan.days.length) return { plan: plan, finished: true };
    return { plan: plan, index: p.done, day: plan.days[p.done], done: false };
  }
  function readingsCompleted() {
    return Object.keys(state.plan.progress).reduce(function (n, k) { return n + state.plan.progress[k].done; }, 0);
  }

  /* ---------- Theme ---------- */
  var mq = window.matchMedia('(prefers-color-scheme: light)');
  function applyTheme() {
    var t = state.settings.theme;
    if (t === 'system') t = mq.matches ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    $('#theme-color').setAttribute('content', t === 'light' ? '#e9e4da' : '#121212');
  }
  if (mq.addEventListener) mq.addEventListener('change', applyTheme);

  /* ---------- Toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ---------- Sheets ---------- */
  var sheetOnClose = null;
  function openSheet(html, onClose) {
    closeSheet(true);
    sheetOnClose = onClose || null;
    var root = $('#sheet-root');
    root.innerHTML = '<div class="sheet-backdrop"><div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div>' + html + '</div></div>';
    $('.sheet-backdrop', root).addEventListener('click', function (e) { if (e.target === e.currentTarget) closeSheet(); });
    $all('textarea', root).forEach(autoGrow);
    document.body.style.overflow = 'hidden';
  }
  function closeSheet(silent) {
    var root = $('#sheet-root');
    if (!root.innerHTML) return;
    saveNow();
    root.innerHTML = '';
    document.body.style.overflow = '';
    var cb = sheetOnClose; sheetOnClose = null;
    if (cb && !silent) cb();
  }
  function sheetIsOpen() { return !!$('#sheet-root').innerHTML; }

  /* ---------- Shared pieces ---------- */
  function autoGrow(el) {
    el.style.height = 'auto';
    el.style.height = Math.max(el.scrollHeight + 2, 96) + 'px';
  }

  function textField(date, key, label, hint, placeholder) {
    var e = getEntry(date);
    var id = 'f-' + key + '-' + date;
    return '<div class="field">' +
      '<label class="field-label" for="' + id + '">' + label + '</label>' +
      (hint ? '<span class="field-hint">' + hint + '</span>' : '') +
      '<textarea id="' + id + '" data-date="' + date + '" data-field="' + key + '" rows="3" placeholder="' + esc(placeholder) + '">' + esc(e ? e[key] : '') + '</textarea>' +
      '</div>';
  }

  function questionItems(date) {
    var e = getEntry(date);
    var qs = (e && e.questions) || [];
    if (!qs.length) return '';
    return '<ul class="q-list">' + qs.map(function (q) {
      return '<li class="q-item' + (q.answered ? ' answered' : '') + '">' +
        '<button class="check" data-action="toggle-q" data-date="' + date + '" data-id="' + q.id + '" aria-label="' + (q.answered ? 'Mark unanswered' : 'Mark answered') + '">' + I.check + '</button>' +
        '<div class="q-text">' + esc(q.text) + (q.answer ? '<span class="q-answer found">' + esc(q.answer) + '</span>' : '') + '</div>' +
        '<button class="icon-btn" data-action="del-q" data-date="' + date + '" data-id="' + q.id + '" aria-label="Delete question">' + I.x + '</button>' +
        '</li>';
    }).join('') + '</ul>';
  }

  function questionsField(date) {
    return '<div class="field">' +
      '<label class="field-label" for="qi-' + date + '">Questions</label>' +
      '<span class="field-hint">Anything confusing or worth asking about? Tick it off when you find the answer.</span>' +
      '<div class="q-add">' +
      '<input type="text" id="qi-' + date + '" data-qinput="' + date + '" placeholder="Type a question…" enterkeyhint="done" autocomplete="off">' +
      '<button class="btn btn-ghost" data-action="add-q" data-date="' + date + '" aria-label="Add question">' + I.plus + '</button>' +
      '</div>' +
      '<div data-qblock="' + date + '">' + questionItems(date) + '</div>' +
      '</div>';
  }

  function refreshQBlocks(date) {
    $all('[data-qblock="' + date + '"]').forEach(function (el) { el.innerHTML = questionItems(date); });
  }

  /* ============================================================
     VIEWS
     ============================================================ */
  var tab = 'today';
  var journalSeg = 'entries';
  var renderedDay = dateKey();

  function render() {
    renderedDay = dateKey();
    var view = $('#view');
    $('#tabbar').classList.toggle('hidden', !state.onboarded);
    if (!state.onboarded) { view.innerHTML = onboardingView(); afterRender(); return; }
    $all('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    view.innerHTML = tab === 'today' ? todayView() : tab === 'journal' ? journalView() : tab === 'verses' ? versesView() : settingsView();
    view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
    afterRender();
  }

  function afterRender() {
    $all('#view textarea').forEach(autoGrow);
    // Animate the streak ring from empty to its value
    var fill = $('#ring-fill');
    if (fill) requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.strokeDashoffset = fill.dataset.offset; }); });
    if (tab === 'today' && state.onboarded) maybeCelebrate();
  }

  /* ---------- Onboarding ---------- */
  var ob = { when: 'today', date: dateKey(), plan: 'nt' };

  function onboardingView() {
    var plans = ['nt', 'pp', 'year'].map(function (id) {
      var p = window.PLANS[id];
      return '<button class="plan-option' + (ob.plan === id ? ' on' : '') + '" data-action="ob-plan" data-plan="' + id + '">' +
        '<span class="radio"></span><span class="row-main"><span class="row-title">' + p.name + '</span><br><span class="row-sub">' + p.blurb + '</span></span></button>';
    }).join('');
    return '<div class="onboard">' +
      '<img class="logo" src="icons/icon-192.png" alt="">' +
      '<h1>Walk with God,<br>one day at a time.</h1>' +
      '<p class="lead">Track your streak, read a little Scripture every day, and write down what God is teaching you. Everything stays private on this phone.</p>' +
      '<p class="step-title">When did your current streak start?</p>' +
      '<div class="choice-row">' +
      '<button class="btn btn-ghost' + (ob.when === 'today' ? ' on' : '') + '" data-action="ob-when" data-when="today">Today</button>' +
      '<button class="btn btn-ghost' + (ob.when === 'earlier' ? ' on' : '') + '" data-action="ob-when" data-when="earlier">Earlier</button>' +
      '</div>' +
      (ob.when === 'earlier' ? '<input type="date" id="ob-date" value="' + ob.date + '" max="' + dateKey() + '" style="margin-bottom:10px">' : '') +
      '<p class="step-title" style="margin-top:18px">Pick a reading plan</p>' + plans +
      '<p class="row-sub" style="margin:14px 2px 0">Want rewards to look forward to? You can add them any time in Settings. It’s optional.</p>' +
      '<div class="spacer"></div>' +
      '<button class="btn btn-primary btn-block" data-action="ob-begin" style="margin-top:22px">Begin</button>' +
      '</div>';
  }

  /* ---------- Today ---------- */
  function greeting() {
    var h = new Date().getHours();
    return h < 5 ? 'Still up?' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  }

  function streakCard() {
    var s = streakInfo();
    var R = 92, C = 2 * Math.PI * R;
    var offset = C * (1 - s.frac);
    return '<section class="card streak">' +
      '<div class="card-label"><span class="dot"></span>Streak</div>' +
      '<div class="ring-wrap">' +
      '<svg viewBox="0 0 200 200" aria-hidden="true"><circle class="ring-track" cx="100" cy="100" r="' + R + '" fill="none" stroke-width="12"/>' +
      '<circle id="ring-fill" class="ring-fill" cx="100" cy="100" r="' + R + '" fill="none" stroke-width="12" stroke-dasharray="' + C.toFixed(1) + '" style="stroke-dashoffset:' + C.toFixed(1) + ';opacity:' + (s.frac < 0.01 ? 0 : 1) + '" data-c="' + C.toFixed(1) + '" data-offset="' + offset.toFixed(1) + '"/></svg>' +
      '<div class="ring-center"><div class="ring-num" id="ring-num">' + s.days + '</div>' +
      '<div class="ring-unit" id="ring-unit">' + (s.days === 1 ? 'day' : 'days') + ' clean</div>' +
      '<div class="ring-sub" id="ring-sub">' + ringSub(s) + '</div></div>' +
      '</div>' +
      (s.next
        ? '<div class="next-milestone"><span class="nm-main">' + I.gift + '<span>Next reward: <b>' + esc(s.next.title) + '</b></span></span>' +
          '<span class="nm-sub">' + plural(s.next.days - s.days, 'day') + ' to go</span></div>'
        : '<div class="next-milestone">One day at a time.</div>') +
      '<div class="stats">' +
      '<div class="stat"><div class="stat-num">' + s.longest + '</div><div class="stat-label">Longest</div></div>' +
      '<div class="stat"><div class="stat-num">' + s.total + '</div><div class="stat-label">Total days</div></div>' +
      '<div class="stat"><div class="stat-num">' + readingsCompleted() + '</div><div class="stat-label">Readings</div></div>' +
      '</div>' +
      '<button class="btn btn-quiet" data-action="slip">' + I.restart + 'I slipped</button>' +
      '</section>';
  }
  function ringSub(s) { return s.sub; }

  function dailyVerse() {
    var list = window.VERSES.daily;
    return list[hashStr(dateKey()) % list.length];
  }

  function verseCard() {
    var v = dailyVerse();
    return '<section class="card verse">' +
      '<div class="card-label"><span class="dot"></span>Verse for today</div>' +
      '<p class="verse-text">' + esc(v[0]) + '</p>' +
      '<div class="verse-row"><span class="verse-ref">' + esc(v[1]) + ' · KJV</span>' +
      '<button class="link" data-action="save-daily-verse">' + I.bookmark + 'Save</button></div></section>';
  }

  /* ---------- Worship music ---------- */
  var WORSHIP_DEFAULT = 'https://open.spotify.com/search/worship';
  function worshipUrl() { return state.settings.worshipUrl || WORSHIP_DEFAULT; }
  function musicService(u) {
    if (/spotify\.com|^spotify:/i.test(u)) return 'Spotify';
    if (/music\.apple\.com/i.test(u)) return 'Apple Music';
    if (/youtube\.com|youtu\.be/i.test(u)) return 'YouTube';
    return 'your music app';
  }
  function worshipCard() {
    var u = worshipUrl();
    var sub = state.settings.worshipUrl ? 'Your playlist on ' + musicService(u) : 'Search worship on Spotify';
    return '<a class="card worship" href="' + esc(u) + '" target="_blank" rel="noopener">' +
      '<span class="worship-icon">' + I.music + '</span>' +
      '<span class="row-main"><span class="row-title">Worship music</span><span class="row-sub">' + esc(sub) + '</span></span>' +
      '<span class="worship-play" aria-hidden="true">' + I.play + '</span></a>';
  }

  function readingCard() {
    var r = todaysReading();
    if (r.finished) {
      return '<section class="card"><div class="card-label"><span class="dot"></span>Today’s reading</div>' +
        '<div class="reading-title">Plan complete</div>' +
        '<div class="reading-meta">You finished ' + esc(r.plan.name) + '. Well done, good and faithful servant.</div>' +
        '<div class="reading-actions"><button class="btn btn-primary" data-action="restart-plan">Start it again</button>' +
        '<button class="btn btn-ghost" data-action="goto-settings">Choose another</button></div></section>';
    }
    var total = r.plan.days.length;
    var done = planProg().done;
    var pct = Math.round(done / total * 100);
    return '<section class="card">' +
      '<div class="card-label"><span class="dot"></span>Today’s reading<span class="right">Day ' + (r.index + 1) + ' of ' + total + '</span></div>' +
      '<div class="reading-title">' + esc(r.day.label) + '</div>' +
      '<div class="reading-meta">' + esc(r.plan.name) + ' · ' + done + ' of ' + total + ' read' + (r.plan.endDate ? ' · finish by ' + shortDate(r.plan.endDate) : '') + '</div>' +
      '<div class="progress"><i style="width:' + Math.max(done ? 1.5 : 0, pct) + '%"></i></div>' +
      '<div class="reading-actions">' +
      (r.done
        ? '<span class="done-badge">' + I.check + 'Read today</span><button class="btn btn-quiet" data-action="undo-read">Undo</button>'
        : '<button class="btn btn-primary" data-action="mark-read">' + I.check + 'Mark as read</button>') +
      '<a class="link" href="' + window.BIBLE.url(r.day) + '" target="_blank" rel="noopener" style="margin-left:auto">Open in Bible app</a>' +
      '</div></section>';
  }

  // Paper mode: no writing boxes, just a checkbox
  function paperCard() {
    var r = todaysReading();
    var e = getEntry(dateKey());
    var on = !!(e && e.paper);
    var what = r.done || (!r.finished && r.day) ? esc(r.day.label) : 'today\u2019s reading';
    return '<section class="card">' +
      '<div class="card-label"><span class="dot"></span>Journal</div>' +
      '<p class="collapse-sum" style="margin:0 0 12px">In your notebook, write what stood out to you in ' + what + ', any questions, and a short prayer.</p>' +
      '<button class="plan-option check-row' + (on ? ' on' : '') + '" data-action="toggle-paper">' +
      '<span class="radio"></span><span class="row-main"><span class="row-title">Journaled on paper today</span></span></button>' +
      '</section>';
  }

  /* ---------- Habits ---------- */
  var HABIT_IDEAS = [
    ['Faith', ['Morning prayer', 'Evening prayer', 'Pray for someone by name', 'Memorize a verse', 'Worship music']],
    ['Purity & focus', ['Phone out of my room at night', 'No phone first 30 min after waking', 'No scrolling in bed', 'Social media under 30 min']],
    ['Words & heart', ['No swearing', 'Encouraged someone', 'Honored my parents', 'Thanked God for 3 things']],
    ['Body & discipline', ['Exercise 20 min', 'In bed by 10:30', 'Read 10 pages of a book', 'Homework before screens']]
  ];
  function habitDone(id, key) { return !!(state.habitLog[key] && state.habitLog[key][id]); }
  function habitStreak(id) {
    var d = new Date(), n = 0;
    if (!habitDone(id, dateKey(d))) d.setDate(d.getDate() - 1);
    while (habitDone(id, dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function weekDots(id) {
    var out = '';
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      out += '<i class="' + (habitDone(id, dateKey(d)) ? 'on' : '') + (i === 0 ? ' today' : '') + '"></i>';
    }
    return '<span class="week" aria-hidden="true">' + out + '</span>';
  }
  function habitsCard() {
    var today = dateKey();
    if (!state.habits.length) {
      return '<section class="card" id="habits"><div class="card-label"><span class="dot"></span>Habits</div>' +
        '<p class="collapse-sum" style="margin:0 0 14px">Small daily habits that keep you close to God. Pick a few to start.</p>' +
        '<button class="btn btn-ghost" data-action="open-habits">' + I.plus + 'Choose habits</button></section>';
    }
    var doneCount = state.habits.filter(function (h) { return habitDone(h.id, today); }).length;
    return '<section class="card" id="habits">' +
      '<div class="card-label"><span class="dot"></span>Habits<span class="right">' + doneCount + ' of ' + state.habits.length + ' today</span></div>' +
      state.habits.map(function (h) {
        var st = habitStreak(h.id), done = habitDone(h.id, today);
        return '<button class="habit' + (done ? ' done' : '') + '" data-action="toggle-habit" data-id="' + h.id + '" aria-pressed="' + done + '">' +
          '<span class="check">' + I.check + '</span>' +
          '<span class="habit-main"><span class="habit-name">' + esc(h.name) + '</span>' +
          '<span class="habit-streak">' + (st ? plural(st, 'day') + ' in a row' : 'Not started yet') + '</span></span>' +
          weekDots(h.id) + '</button>';
      }).join('') +
      '<div class="habit-foot"><button class="link" data-action="open-habits">Edit habits</button></div>' +
      '</section>';
  }
  function habitsSheetBody() {
    var have = {};
    state.habits.forEach(function (h) { have[h.name.toLowerCase()] = true; });
    return '<h2>Your habits</h2>' +
      '<p>Tap an idea to add it, or write your own. Keep it to a few you can actually do every day.</p>' +
      (state.habits.length ? '<section class="card">' + state.habits.map(function (h) {
        return '<div class="row"><div class="row-main"><div class="row-title">' + esc(h.name) + '</div></div>' +
          '<button class="icon-btn" data-action="del-habit" data-id="' + h.id + '" aria-label="Remove ' + esc(h.name) + '">' + I.x + '</button></div>';
      }).join('') + '</section>' : '') +
      '<div class="q-add" style="margin-bottom:6px"><input type="text" id="habit-new" placeholder="Add your own habit" autocomplete="off" enterkeyhint="done">' +
      '<button class="btn btn-ghost" data-action="add-habit" aria-label="Add habit">' + I.plus + '</button></div>' +
      HABIT_IDEAS.map(function (g) {
        return '<div class="step-head">' + g[0] + '</div><div class="idea-row">' + g[1].map(function (name) {
          var on = have[name.toLowerCase()];
          return '<button class="idea' + (on ? ' on' : '') + '" data-action="idea-habit" data-name="' + esc(name) + '"' + (on ? ' disabled' : '') + '>' +
            (on ? I.check : I.plus) + esc(name) + '</button>';
        }).join('') + '</div>';
      }).join('') +
      '<div class="sheet-actions"><button class="btn btn-primary" data-action="close-sheet">Done</button></div>';
  }
  function openHabits() { openSheet('<div id="habits-sheet">' + habitsSheetBody() + '</div>', render); }
  function refreshHabitsSheet() { var el = $('#habits-sheet'); if (el) el.innerHTML = habitsSheetBody(); }
  function addHabit(name) {
    name = (name || '').trim();
    if (!name) return;
    if (state.habits.some(function (h) { return h.name.toLowerCase() === name.toLowerCase(); })) { toast('Already in your habits'); return; }
    if (state.habits.length >= 10) { toast('10 habits is plenty. Remove one first.'); return; }
    state.habits.push({ id: uid(), name: name, created: Date.now() });
    saveNow();
    refreshHabitsSheet();
  }

  function reflectionCard() {
    if (!state.settings.journalInApp) return paperCard();
    var r = todaysReading();
    var today = dateKey();
    if (!r.done) {
      var e = getEntry(today);
      if (!(e && (e.thoughts || (e.questions && e.questions.length)))) {
        return '<section class="card"><div class="card-label"><span class="dot"></span>Reflection</div>' +
          '<p class="collapse-sum" style="margin:0">Once you’ve read, mark it as read and this is where you’ll write your thoughts and questions.</p></section>';
      }
    }
    var passage = r.done ? r.day.label : (getEntry(today).passage || 'today');
    return '<section class="card">' +
      '<div class="card-label"><span class="dot"></span>Reflection<span class="right">' + esc(passage) + '</span></div>' +
      textField(today, 'thoughts', 'Thoughts', 'What stood out to you? What might God be saying?', 'Write freely…') +
      questionsField(today) +
      '<div class="saved" data-for="' + today + '"></div>' +
      '</section>';
  }

  function reviewCard() {
    if (!state.settings.journalInApp) return '';
    var today = dateKey();
    var e = getEntry(today);
    var filled = e && (e.thankful || e.struggle || e.prayer);
    var open = reviewOpen === null ? (new Date().getHours() >= 17 || !!filled) : reviewOpen;
    return '<section class="card collapse' + (open ? ' open' : '') + '" id="review">' +
      '<button class="collapse-head" data-action="toggle-review" aria-expanded="' + open + '">' +
      '<span><span class="card-label"><span class="dot"></span>Daily review</span>' +
      '<span class="collapse-sum">' + (filled ? 'Written today. Tap to view.' : 'Three quick questions to close your day.') + '</span></span>' +
      I.chev + '</button>' +
      '<div class="collapse-body">' +
      textField(today, 'thankful', 'What am I thankful for?', '', 'Today I’m grateful for…') +
      textField(today, 'struggle', 'Where did I struggle?', 'Be honest. This is just between you and God.', 'I found it hard when…') +
      textField(today, 'prayer', 'What will I pray about?', '', 'Lord, help me…') +
      '<div class="saved" data-for="' + today + '"></div>' +
      '</div></section>';
  }
  var reviewOpen = null;

  function todayView() {
    return '<header class="header"><div><div class="eyebrow">' + fmt(dateKey(), { weekday: 'long', month: 'long', day: 'numeric' }) + '</div>' +
      '<h1 class="title">' + greeting() + '</h1></div></header>' +
      streakCard() + worshipCard() + verseCard() + readingCard() + reflectionCard() + habitsCard() + reviewCard();
  }

  /* ---------- Journal ---------- */
  function journalView() {
    var openQs = allQuestions().filter(function (q) { return !q.q.answered; }).length;
    var html = '<header class="header"><div><div class="eyebrow">Your walk so far</div><h1 class="title">Journal</h1></div></header>' +
      '<div class="seg" role="tablist">' +
      '<button class="' + (journalSeg === 'entries' ? 'on' : '') + '" data-action="seg" data-seg="entries">Entries</button>' +
      '<button class="' + (journalSeg === 'questions' ? 'on' : '') + '" data-action="seg" data-seg="questions">Questions' + (openQs ? ' (' + openQs + ')' : '') + '</button>' +
      '</div>';
    return html + (journalSeg === 'entries' ? entriesList() : questionsList());
  }

  function entriesList() {
    var keys = Object.keys(state.entries).filter(function (k) {
      var e = state.entries[k]; return hasWriting(e) || e.passage || e.paper;
    }).sort().reverse();
    if (!keys.length) {
      return '<div class="empty">' + I.book + '<h3>Nothing here yet</h3><p>Your reflections and daily reviews will show up here, day by day.</p></div>';
    }
    var out = '', month = '';
    keys.forEach(function (k) {
      var e = state.entries[k];
      var m = fmt(k, { month: 'long', year: 'numeric' });
      if (m !== month) { out += '<div class="month">' + m + '</div>'; month = m; }
      var slips = e.slips || [];
      var snippet = e.thoughts || e.thankful || e.prayer || e.struggle || (e.questions[0] && e.questions[0].text) ||
        (slips.length ? 'Restart reflection' : e.paper ? 'Journaled on paper.' : 'Read, no notes written.');
      var tags = [];
      if (e.thoughts) tags.push('Thoughts');
      if (e.questions.length) tags.push(plural(e.questions.length, 'question'));
      if (e.thankful || e.struggle || e.prayer) tags.push('Review');
      if (slips.length) tags.push('Restart');
      if (e.paper) tags.push('Paper journal');
      out += '<button class="card entry" data-action="open-entry" data-date="' + k + '">' +
        '<div class="entry-top"><span class="entry-date">' + fmt(k, { weekday: 'short', month: 'short', day: 'numeric' }) + '</span>' +
        (e.passage ? '<span class="entry-passage">' + esc(e.passage) + '</span>' : '') + '</div>' +
        '<div class="entry-snippet">' + esc(snippet) + '</div>' +
        (tags.length ? '<div class="entry-tags">' + tags.map(function (t) { return '<span class="tag">' + t + '</span>'; }).join('') + '</div>' : '') +
        '</button>';
    });
    return out;
  }

  function allQuestions() {
    var out = [];
    Object.keys(state.entries).forEach(function (k) {
      (state.entries[k].questions || []).forEach(function (q) { out.push({ date: k, passage: state.entries[k].passage, q: q }); });
    });
    return out.sort(function (a, b) { return (b.q.created || 0) - (a.q.created || 0); });
  }

  function questionsList() {
    var qs = allQuestions();
    if (!qs.length) {
      return '<div class="empty">' + I.help + '<h3>No questions yet</h3><p>When something in your reading confuses you, add it as a question. Come back and tick it off when you find the answer.</p></div>';
    }
    function item(x) {
      return '<li class="q-item' + (x.q.answered ? ' answered' : '') + '">' +
        '<button class="check" data-action="toggle-q" data-date="' + x.date + '" data-id="' + x.q.id + '" aria-label="Toggle answered">' + I.check + '</button>' +
        '<button class="q-text" style="text-align:left" data-action="open-q" data-date="' + x.date + '" data-id="' + x.q.id + '">' + esc(x.q.text) +
        (x.q.answer ? '<span class="q-answer found">' + esc(x.q.answer) + '</span>' : '') +
        '<span class="q-answer meta">' + fmt(x.date, { month: 'short', day: 'numeric' }) + (x.passage ? ' · ' + esc(x.passage) : '') + '</span></button>' +
        '</li>';
    }
    var open = qs.filter(function (x) { return !x.q.answered; });
    var done = qs.filter(function (x) { return x.q.answered; });
    return (open.length ? '<div class="month">Open</div><section class="card"><ul class="q-list" style="margin:0">' + open.map(item).join('') + '</ul></section>' : '') +
      (done.length ? '<div class="month">Answered</div><section class="card"><ul class="q-list" style="margin:0">' + done.map(item).join('') + '</ul></section>' : '');
  }

  function openEntry(date) {
    var e = getEntry(date, true);
    openSheet(
      '<div class="eyebrow">' + (e.passage ? esc(e.passage) : 'Journal entry') + '</div>' +
      '<h2>' + fmt(date, { weekday: 'long', month: 'long', day: 'numeric' }) + '</h2>' +
      '<section class="card">' +
      '<div class="card-label"><span class="dot"></span>Reflection</div>' +
      textField(date, 'thoughts', 'Thoughts', '', 'Write freely…') + questionsField(date) + '</section>' +
      '<section class="card">' +
      '<div class="card-label"><span class="dot"></span>Daily review</div>' +
      textField(date, 'thankful', 'What am I thankful for?', '', '') +
      textField(date, 'struggle', 'Where did I struggle?', '', '') +
      textField(date, 'prayer', 'What will I pray about?', '', '') + '</section>' +
      e.slips.map(slipCard).join('') +
      '<div class="saved" data-for="' + date + '"></div>' +
      '<div class="sheet-actions"><button class="btn btn-primary" data-action="close-sheet">Done</button></div>',
      render);
  }

  // A restart reflection, shown read-only
  function slipCard(sl) {
    var t = new Date(sl.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    return '<section class="card">' +
      '<div class="card-label"><span class="dot"></span>Restart reflection<span class="right">' + t + ' · after ' + plural(sl.days, 'day') + '</span></div>' +
      '<div class="field"><div class="field-label">What led to it</div><p class="plain">' + esc(sl.trigger) + '</p></div>' +
      '<div class="field"><div class="field-label">How I’ll remove the temptation</div><p class="plain">' + esc(sl.plan) + '</p></div>' +
      (sl.prayer ? '<div class="field"><div class="field-label">Prayer</div><p class="plain">' + esc(sl.prayer) + '</p></div>' : '') +
      '</section>';
  }

  /* ---------- Saved verses ---------- */
  var verseQuery = '';

  function versesView() {
    var head = '<header class="header"><div><div class="eyebrow">Words to hold onto</div><h1 class="title">Verses</h1></div>' +
      (state.verses.length ? '<button class="btn btn-primary btn-sm" data-action="add-verse">' + I.plus + 'Add</button>' : '') + '</header>';
    if (!state.verses.length) {
      return head + '<div class="empty">' + I.bookmark + '<h3>No saved verses yet</h3>' +
        '<p>When a verse speaks to you, in your Bible app or your Bible, save it here so you can come back to it.</p>' +
        '<button class="btn btn-primary" data-action="add-verse" style="margin-top:20px">' + I.plus + 'Save a verse</button></div>';
    }
    return head +
      (state.verses.length > 4 ? '<input type="search" id="verse-search" placeholder="Search your verses" value="' + esc(verseQuery) + '" autocomplete="off" style="margin-bottom:14px">' : '') +
      '<div id="verse-list">' + verseItems() + '</div>';
  }

  function verseItems() {
    var q = verseQuery.trim().toLowerCase();
    var list = state.verses.slice().sort(function (a, b) { return b.created - a.created; }).filter(function (v) {
      return !q || (v.ref + ' ' + v.text + ' ' + v.note).toLowerCase().indexOf(q) !== -1;
    });
    if (!list.length) return '<p class="footnote">No verses match “' + esc(verseQuery) + '”.</p>';
    return list.map(function (v) {
      return '<button class="card entry verse saved-verse" data-action="open-verse" data-id="' + v.id + '">' +
        '<p class="verse-text">' + esc(v.text) + '</p>' +
        (v.ref ? '<div class="verse-ref">' + esc(v.ref) + '</div>' : '') +
        (v.note ? '<div class="verse-note">' + esc(v.note) + '</div>' : '') +
        '</button>';
    }).join('');
  }

  function openVerse(id) {
    var v = id ? state.verses.find(function (x) { return x.id === id; }) : null;
    openSheet(
      '<h2>' + (v ? 'Edit verse' : 'Save a verse') + '</h2>' +
      '<div class="field"><label class="field-label" for="v-ref">Reference</label>' +
      '<input type="text" id="v-ref" placeholder="e.g. Psalm 119:11" value="' + esc(v ? v.ref : '') + '" autocomplete="off"></div>' +
      '<div class="field"><label class="field-label" for="v-text">Verse</label>' +
      '<span class="field-hint">Copy it from your Bible app and paste it here, or type it out.</span>' +
      '<textarea id="v-text" placeholder="Type or paste the verse…">' + esc(v ? v.text : '') + '</textarea></div>' +
      '<div class="field"><label class="field-label" for="v-note">Why it matters to me <span class="optional">(optional)</span></label>' +
      '<textarea id="v-note" placeholder="What God showed you through it…">' + esc(v ? v.note : '') + '</textarea></div>' +
      '<div class="sheet-actions">' +
      '<button class="btn btn-primary" data-action="save-verse" data-id="' + (v ? v.id : '') + '">' + I.check + 'Save verse</button>' +
      (v ? '<button class="btn btn-quiet" data-action="del-verse" data-id="' + v.id + '" style="color:var(--danger)">Delete verse</button>'
         : '<button class="btn btn-ghost" data-action="close-sheet">Cancel</button>') +
      '</div>', render);
    if (!v) setTimeout(function () { var r = $('#v-ref'); if (r) r.focus(); }, 350);
  }

  function saveVerse(id) {
    var ref = $('#v-ref').value.trim(), text = $('#v-text').value.trim(), note = $('#v-note').value.trim();
    if (!text && !ref) { toast('Add the verse first'); return; }
    var v = id && state.verses.find(function (x) { return x.id === id; });
    if (v) { v.ref = ref; v.text = text; v.note = note; }
    else state.verses.push({ id: uid(), ref: ref, text: text, note: note, created: Date.now() });
    saveNow();
    closeSheet();
    toast(v ? 'Verse updated' : 'Verse saved');
  }

  function openQuestion(date, id) {
    var e = getEntry(date); if (!e) return;
    var q = e.questions.find(function (x) { return x.id === id; }); if (!q) return;
    openSheet(
      '<div class="eyebrow">' + fmt(date, { month: 'long', day: 'numeric' }) + (e.passage ? ' · ' + esc(e.passage) : '') + '</div>' +
      '<h2>' + esc(q.text) + '</h2>' +
      '<div class="field"><label class="field-label" for="q-ans">What I found out</label>' +
      '<span class="field-hint">An answer, a verse that helped, or what someone told you.</span>' +
      '<textarea id="q-ans" placeholder="Write the answer here…">' + esc(q.answer || '') + '</textarea></div>' +
      '<div class="sheet-actions">' +
      '<button class="btn btn-primary" data-action="save-answer" data-date="' + date + '" data-id="' + id + '" data-answered="1">' + I.check + 'Save as answered</button>' +
      '<button class="btn btn-ghost" data-action="save-answer" data-date="' + date + '" data-id="' + id + '" data-answered="0">Save, still open</button>' +
      '<button class="btn btn-quiet" data-action="del-q" data-date="' + date + '" data-id="' + id + '" style="color:var(--danger)">Delete question</button>' +
      '</div>', render);
  }

  /* ---------- Settings ---------- */
  function settingsView() {
    var th = state.settings.theme;
    function planBtn(p) {
      var prog = planProg(p.id);
      var status = prog.done >= p.days.length ? 'Finished' : prog.done ? 'Day ' + (prog.done + 1) + ' of ' + p.days.length : p.blurb;
      return '<button class="plan-option' + (state.plan.id === p.id ? ' on' : '') + '" data-action="set-plan" data-plan="' + p.id + '">' +
        '<span class="radio"></span><span class="row-main"><span class="row-title">' + esc(p.name) + '</span><br><span class="row-sub">' + esc(status) + '</span></span></button>';
    }
    var plans = state.customPlans.map(function (p) {
      return '<div class="plan-row">' + planBtn(p) +
        '<button class="icon-btn" data-action="del-plan" data-id="' + p.id + '" aria-label="Delete ' + esc(p.name) + '">' + I.x + '</button></div>';
    }).join('') + ['nt', 'pp', 'year'].map(function (id) { return planBtn(window.PLANS[id]); }).join('');
    var start = state.streak.start ? new Date(state.streak.start) : new Date();
    var startVal = dateKey(start) + 'T' + pad(start.getHours()) + ':' + pad(start.getMinutes());
    var standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;

    return '<header class="header"><div><div class="eyebrow">Make it yours</div><h1 class="title">Settings</h1></div></header>' +

      '<div class="group-title">Appearance</div>' +
      '<div class="seg">' + ['system', 'dark', 'light'].map(function (t) {
        return '<button class="' + (th === t ? 'on' : '') + '" data-action="theme" data-value="' + t + '">' + (t === 'system' ? 'Auto' : t[0].toUpperCase() + t.slice(1)) + '</button>';
      }).join('') + '</div>' +

      '<div class="group-title">Reading plan</div>' +
      '<section class="card">' + plans +
      '<button class="btn btn-ghost btn-block" data-action="new-plan" style="margin-top:12px">' + I.plus + 'Create your own plan</button>' +
      '<p class="row-sub" style="margin:12px 2px 0">Switching plans keeps your place in each one. \u201cOpen in Bible app\u201d opens the ' + window.BIBLE.version + '.</p></section>' +

      '<div class="group-title">Worship music</div>' +
      '<section class="card"><div class="field"><label class="field-label" for="worship-url">Playlist link</label>' +
      '<span class="field-hint">In Spotify, open a playlist, tap ⋯, then Share → Copy link, and paste it here. Apple Music and YouTube links work too. Leave it empty to search Spotify for worship.</span>' +
      '<input type="url" id="worship-url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://open.spotify.com/playlist/…" value="' + esc(state.settings.worshipUrl || '') + '"></div></section>' +

      '<div class="group-title">Journal</div>' +
      '<div class="seg">' +
      '<button class="' + (!state.settings.journalInApp ? 'on' : '') + '" data-action="journal-mode" data-value="paper">On paper</button>' +
      '<button class="' + (state.settings.journalInApp ? 'on' : '') + '" data-action="journal-mode" data-value="app">In the app</button>' +
      '</div>' +
      '<p class="row-sub" style="margin:-6px 4px 0">' + (state.settings.journalInApp
        ? 'Thoughts, questions and the daily review are on the Today screen.'
        : 'The Today screen shows a \u201cJournaled on paper\u201d checkbox instead of writing boxes. Your old entries are still in the Journal tab.') + '</p>' +

      '<div class="group-title">Streak</div>' +
      '<section class="card">' +
      '<div class="field"><label class="field-label" for="streak-start">Current streak started</label>' +
      '<span class="field-hint">Change this if you set it up wrong.</span>' +
      '<input type="datetime-local" id="streak-start" value="' + startVal + '" max="' + dateKey() + 'T23:59"></div>' +
      '</section>' +

      '<div class="group-title">Rewards <span class="optional">· optional</span></div>' +
      '<section class="card">' +
      '<p class="row-sub" style="margin:0 0 4px">Give yourself something to look forward to, like a new book or a meal out. Only you decide what and when. Leave this empty if you don’t want rewards.</p>' +
      rewardRows() +
      '<div class="reward-add">' +
      '<input type="number" id="rw-days" inputmode="numeric" min="1" placeholder="Days" aria-label="Days clean">' +
      '<input type="text" id="rw-title" placeholder="Reward" aria-label="Reward" autocomplete="off" enterkeyhint="done">' +
      '<button class="btn btn-ghost" data-action="add-reward" aria-label="Add reward">' + I.plus + '</button>' +
      '</div></section>' +

      '<div class="group-title">Your data</div>' +
      '<section class="card">' +
      '<div class="row"><div class="row-main"><div class="row-title">Back up</div><div class="row-sub">Save a copy of your streak and journal as a file.</div></div>' +
      '<button class="btn btn-ghost" style="height:40px" data-action="export">Export</button></div>' +
      '<div class="row"><div class="row-main"><div class="row-title">Restore</div><div class="row-sub">Load a backup file. This replaces what’s here.</div></div>' +
      '<button class="btn btn-ghost" style="height:40px" data-action="import">Import</button>' +
      '<input type="file" id="import-file" accept="application/json,.json" hidden></div>' +
      '<div class="row"><div class="row-main"><div class="row-title">Erase everything</div><div class="row-sub">Start over from scratch.</div></div>' +
      '<button class="btn btn-danger" style="height:40px" data-action="reset">Erase</button></div>' +
      '</section>' +

      (standalone ? '' :
        '<div class="group-title">Install</div><section class="card"><div class="row-title">Add to your Home Screen</div>' +
        '<div class="row-sub" style="margin-top:4px">In Safari, tap the Share button, then <b>Add to Home Screen</b>. Daily Walk will open full screen like a normal app and work offline.</div></section>') +

      '<p class="footnote">Daily Walk ' + VERSION + ' · Your data stays on this device and is never uploaded.<br>Scripture quotations from the King James Version.</p>';
  }

  /* ---------- Plan builder ---------- */
  var pb = null;
  function bookOptions(sel) {
    return window.BIBLE.books.map(function (b, i) {
      return (i === 0 ? '<optgroup label="Old Testament">' : i === 39 ? '</optgroup><optgroup label="New Testament">' : '') +
        '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + b.name + '</option>';
    }).join('') + '</optgroup>';
  }
  function planSummary() {
    if (pb.mode === 'date' && (!pb.end || pb.end < dateKey())) return 'Pick a finish date from today onward.';
    var b = buildPlan(pb);
    return b.days.length + ' days \u00b7 ' + b.blurb;
  }
  function openPlanBuilder(preset) {
    pb = preset ? PRESETS[preset]() : { name: '', from: 42, to: 42, mode: 'perday', per: 1, end: addDays(29) };
    pb.named = !!preset;
    openSheet(
      '<h2>Create a reading plan</h2>' +
      '<p>Choose a book (or a run of books) and how fast to read.</p>' +
      '<div class="step-head">Quick start</div><div class="idea-row" style="margin-bottom:6px">' +
      Object.keys(PRESETS).map(function (k) { return '<button class="idea" data-action="plan-preset" data-preset="' + k + '">' + esc(PRESETS[k]().name) + '</button>'; }).join('') +
      '</div>' +
      '<div class="step-head">Or build your own</div>' +
      '<div class="field"><label class="field-label" for="pl-name">Name</label><input type="text" id="pl-name" value="' + esc(pb.name) + '" placeholder="e.g. John in 3 weeks" autocomplete="off"></div>' +
      '<div class="field two"><div><label class="field-label" for="pl-from">From</label><select id="pl-from">' + bookOptions(pb.from) + '</select></div>' +
      '<div><label class="field-label" for="pl-to">To</label><select id="pl-to">' + bookOptions(pb.to) + '</select></div></div>' +
      '<div class="field"><span class="field-label">Pace</span><div class="seg" style="margin:6px 0 10px">' +
      '<button class="' + (pb.mode === 'perday' ? 'on' : '') + '" data-action="pl-mode" data-value="perday">Chapters a day</button>' +
      '<button class="' + (pb.mode === 'date' ? 'on' : '') + '" data-action="pl-mode" data-value="date">Finish by a date</button></div>' +
      '<div id="pl-pace">' + paceField() + '</div></div>' +
      '<p class="plan-summary" id="pl-summary">' + esc(planSummary()) + '</p>' +
      '<div class="sheet-actions"><button class="btn btn-primary" data-action="create-plan">' + I.check + 'Create and start</button>' +
      '<button class="btn btn-ghost" data-action="close-sheet">Cancel</button></div>', render);
  }
  function paceField() {
    return pb.mode === 'perday'
      ? '<input type="number" id="pl-per" inputmode="numeric" min="1" max="30" value="' + pb.per + '" aria-label="Chapters a day">'
      : '<input type="date" id="pl-end" min="' + dateKey() + '" value="' + pb.end + '" aria-label="Finish by">';
  }
  function autoName() {
    var bk = window.BIBLE.books;
    var lo = Math.min(pb.from, pb.to), hi = Math.max(pb.from, pb.to);
    return lo === hi ? bk[lo].name : bk[lo].name + ' to ' + bk[hi].name;
  }
  function syncPlanForm() {
    var f = $('#pl-from'), t = $('#pl-to');
    if (!f) return;
    pb.from = +f.value; pb.to = +t.value;
    if (!pb.named) { pb.name = autoName(); $('#pl-name').value = pb.name; }
    $('#pl-summary').textContent = planSummary();
  }

  function rewardRows() {
    var days = currentDays();
    return state.rewards.slice().sort(function (a, b) { return a.days - b.days; }).map(function (r) {
      return '<div class="row">' +
        '<div class="reward-days">' + r.days + '<small>' + (r.days === 1 ? 'day' : 'days') + '</small></div>' +
        '<div class="row-main"><div class="row-title">' + esc(r.title) + '</div>' +
        '<div class="row-sub">' + (r.earnedAt ? '<span class="earned">' + I.check + 'Earned ' + new Date(r.earnedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + '</span>'
          : plural(r.days - days, 'day') + ' to go') + '</div></div>' +
        '<button class="icon-btn" data-action="del-reward" data-id="' + r.id + '" aria-label="Remove reward">' + I.x + '</button>' +
        '</div>';
    }).join('');
  }

  function addReward() {
    var d = parseInt($('#rw-days').value, 10), title = $('#rw-title').value.trim();
    if (!d || d < 1) { toast('Enter how many days'); $('#rw-days').focus(); return; }
    if (!title) { toast('Enter a reward'); $('#rw-title').focus(); return; }
    var reached = d <= currentDays();
    state.rewards.push({ id: uid(), days: d, title: title, earnedAt: reached ? Date.now() : null });
    saveNow();
    render();
    toast(reached ? 'You’ve already reached that one. Enjoy it!' : 'Reward added');
  }

  /* ============================================================
     ACTIONS
     ============================================================ */
  // Celebrate any reward the user set for themselves that they've now reached.
  function maybeCelebrate() {
    if (sheetIsOpen() || !state.rewards.length) return;
    var days = currentDays();
    var hit = state.rewards.filter(function (r) { return !r.earnedAt && r.days <= days; });
    if (!hit.length) return;
    hit.forEach(function (r) { r.earnedAt = Date.now(); });
    saveNow();
    hit.sort(function (a, b) { return b.days - a.days; });
    var v = dailyVerse();
    openSheet(
      '<div class="eyebrow">Reward earned · ' + plural(hit[0].days, 'day') + ' clean</div>' +
      '<h2>' + hit.map(function (r) { return esc(r.title); }).join(' + ') + '</h2>' +
      '<p>You set this for yourself and you got here, with God’s help, one day at a time. Enjoy it.</p>' +
      '<section class="card verse"><p class="verse-text">' + esc(v[0]) + '</p><div class="verse-ref">' + esc(v[1]) + '</div></section>' +
      '<div class="sheet-actions"><button class="btn btn-primary" data-action="close-sheet">Thank you, Lord</button></div>');
  }

  /* ---------- Restart flow: read, reflect, then start again ---------- */
  var slipDraft = null;

  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function lastSlip() {
    var keys = Object.keys(state.entries).sort().reverse();
    for (var i = 0; i < keys.length; i++) {
      var sl = state.entries[keys[i]].slips;
      if (sl && sl.length) return sl[sl.length - 1];
    }
    return null;
  }

  function passageCard(p) {
    return '<section class="card verse"><p class="verse-text">' + esc(p[0]) + '</p>' +
      '<div class="verse-row"><span class="verse-ref">' + esc(p[1]) + '</span>' +
      (p[2] ? '<a class="link" href="' + p[2] + '" target="_blank" rel="noopener">Read chapter</a>' : '') + '</div></section>';
  }

  function openSlip() {
    var s = streakInfo();
    slipDraft = { read: false, trigger: '', plan: '', prayer: '' };
    var passages = shuffled(window.VERSES.slip).slice(0, 3);
    passages.push(shuffled(window.VERSES.grace)[0]);
    var last = lastSlip();
    openSheet(
      '<div class="eyebrow">Restart</div>' +
      '<h2>Let’s get back up.</h2>' +
      '<p>Before you restart, slow down. Read what God says, then be honest with Him about what happened. ' +
      'Your ' + plural(s.days, 'day') + ' still count toward your total, and your longest streak stays.</p>' +

      '<div class="step-head">Step 1 · Read</div>' +
      passages.map(passageCard).join('') +
      '<button class="plan-option" id="slip-read" data-action="slip-read"><span class="radio"></span>' +
      '<span class="row-main"><span class="row-title">I’ve read these slowly</span></span></button>' +

      '<div class="step-head">Step 2 · Reflect</div>' +
      (last ? '<section class="card"><div class="card-label"><span class="dot"></span>Last time you wrote</div>' +
        '<p class="plain"><b>What led to it:</b> ' + esc(last.trigger) + '</p>' +
        '<p class="plain" style="margin-top:6px"><b>Your plan:</b> ' + esc(last.plan) + '</p></section>' : '') +
      '<div class="field"><label class="field-label" for="slip-trigger">What led to it?</label>' +
      '<span class="field-hint">Time, place, mood, what you were looking at or scrolling. Be specific.</span>' +
      '<textarea id="slip-trigger" data-slip="trigger" placeholder="It started when…"></textarea></div>' +
      '<div class="field"><label class="field-label" for="slip-plan">How will I remove this temptation?</label>' +
      '<span class="field-hint">One real step. For example: phone charges outside my room at night.</span>' +
      '<textarea id="slip-plan" data-slip="plan" placeholder="From now on I will…"></textarea></div>' +
      '<div class="field"><label class="field-label" for="slip-prayer">Prayer <span class="optional">(optional)</span></label>' +
      '<textarea id="slip-prayer" data-slip="prayer" placeholder="Lord, forgive me and…"></textarea></div>' +

      '<p class="slip-missing" id="slip-missing"></p>' +
      '<div class="sheet-actions">' +
      '<button class="btn btn-primary" id="slip-go" data-action="do-slip" disabled>Start again today</button>' +
      '<button class="btn btn-ghost" data-action="close-sheet">Not now</button></div>');
    updateSlipGate();
  }

  function slipReady() {
    return slipDraft && slipDraft.read && slipDraft.trigger.trim().length > 2 && slipDraft.plan.trim().length > 2;
  }

  function updateSlipGate() {
    var go = $('#slip-go'), miss = $('#slip-missing');
    if (!go || !slipDraft) return;
    var todo = [];
    if (!slipDraft.read) todo.push('read the passages');
    if (slipDraft.trigger.trim().length < 3) todo.push('write what led to it');
    if (slipDraft.plan.trim().length < 3) todo.push('write your plan');
    go.disabled = !!todo.length;
    miss.textContent = todo.length ? 'To restart: ' + todo.join(', ') + '.' : '';
  }

  function doSlip() {
    if (!slipReady()) return;
    var s = streakInfo();
    var st = state.streak;
    var e = getEntry(dateKey(), true);
    e.slips.push({ at: Date.now(), days: s.days, trigger: slipDraft.trigger.trim(), plan: slipDraft.plan.trim(), prayer: slipDraft.prayer.trim() });
    e.updated = Date.now();
    slipDraft = null;
    st.longest = Math.max(st.longest, s.days);
    st.banked += s.days;
    st.resets.push(Date.now());
    st.start = Date.now();
    saveNow();
    closeSheet(true);
    render();
    window.scrollTo(0, 0);
    toast('New mercies. Day 0 starts now.');
  }

  function markRead() {
    var r = todaysReading();
    if (r.done || r.finished) return;
    var p = planProg();
    var today = dateKey();
    p.last = { date: today, index: r.index };
    p.done = r.index + 1;
    var e = getEntry(today, true);
    e.passage = r.day.label;
    e.planId = r.plan.id;
    saveNow();
    render();
    var refl = $('#f-thoughts-' + today);
    if (refl) setTimeout(function () { refl.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
    toast(p.done >= r.plan.days.length ? 'You finished the whole plan!' : state.settings.journalInApp ? 'Nice. Now write what stood out to you.' : 'Nice. Time to grab your journal.');
  }

  function undoRead() {
    var p = planProg();
    var today = dateKey();
    if (!(p.last && p.last.date === today)) return;
    p.done = p.last.index;
    p.last = null;
    var e = getEntry(today);
    if (e && !hasWriting(e)) delete state.entries[today];
    else if (e) e.passage = '';
    saveNow();
    render();
  }

  function addQuestion(date) {
    var input = $('[data-qinput="' + date + '"]', sheetIsOpen() ? $('#sheet-root') : document);
    if (!input) return;
    var text = input.value.trim();
    if (!text) { input.focus(); return; }
    var e = getEntry(date, true);
    e.questions.push({ id: uid(), text: text, answered: false, answer: '', created: Date.now() });
    e.updated = Date.now();
    input.value = '';
    saveNow();
    refreshQBlocks(date);
  }

  function findQ(date, id) {
    var e = getEntry(date);
    return e ? { e: e, q: e.questions.find(function (x) { return x.id === id; }) } : {};
  }

  function exportData() {
    var json = JSON.stringify(state, null, 2);
    var name = 'daily-walk-backup-' + dateKey() + '.json';
    var file;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'Daily Walk backup' }).catch(function () {});
      return;
    }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast('Backup saved');
  }

  function importData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(reader.result); } catch (e) { data = null; }
      if (!data || data.version !== 1 || !data.streak || !data.entries) { toast('That file isn’t a Daily Walk backup'); return; }
      openSheet('<h2>Restore this backup?</h2><p>It has ' + plural(Object.keys(data.entries).length, 'journal day') +
        '. Everything currently in the app will be replaced.</p>' +
        '<div class="sheet-actions"><button class="btn btn-primary" id="do-import">Restore</button>' +
        '<button class="btn btn-ghost" data-action="close-sheet">Cancel</button></div>');
      $('#do-import').addEventListener('click', function () {
        localStorage.setItem(KEY, JSON.stringify(data));
        state = load();
        applyTheme();
        closeSheet(true);
        tab = 'today';
        render();
        toast('Backup restored');
      });
    };
    reader.readAsText(file);
  }

  function confirmReset() {
    openSheet('<h2>Erase everything?</h2><p>Your streak, reading progress and every journal entry will be deleted from this phone. This can’t be undone, so export a backup first if you might want it.</p>' +
      '<div class="sheet-actions"><button class="btn btn-danger" data-action="do-reset">Erase everything</button>' +
      '<button class="btn btn-ghost" data-action="close-sheet">Cancel</button></div>');
  }

  /* ---------- Event wiring ---------- */
  document.addEventListener('click', function (ev) {
    var tabBtn = ev.target.closest('.tab');
    if (tabBtn) {
      if (tab !== tabBtn.dataset.tab) { tab = tabBtn.dataset.tab; render(); window.scrollTo(0, 0); }
      return;
    }
    var el = ev.target.closest('[data-action]');
    if (!el) return;
    var a = el.dataset.action, d = el.dataset;
    switch (a) {
      case 'ob-when': ob.when = d.when; render(); break;
      case 'ob-plan': ob.plan = d.plan; render(); break;
      case 'ob-begin': {
        var now = new Date(), start = now.getTime();
        if (ob.when === 'earlier') {
          var inp = $('#ob-date');
          if (inp && inp.value) {
            var p = parseKey(inp.value);
            p.setHours(now.getHours(), now.getMinutes());
            start = Math.min(p.getTime(), now.getTime());
          }
        }
        state.streak.start = start;
        var days = Math.floor((Date.now() - start) / DAY);
        state.streak.longest = days;
        state.plan.id = ob.plan;
        state.onboarded = true;
        saveNow();
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
        tab = 'today';
        render();
        break;
      }
      case 'slip': openSlip(); break;
      case 'slip-read': slipDraft.read = !slipDraft.read; el.classList.toggle('on', slipDraft.read); updateSlipGate(); break;
      case 'do-slip': doSlip(); break;
      case 'mark-read': markRead(); break;
      case 'undo-read': undoRead(); break;
      case 'restart-plan': state.plan.progress[state.plan.id] = { done: 0, last: null }; saveNow(); render(); break;
      case 'goto-settings': tab = 'settings'; render(); window.scrollTo(0, 0); break;
      case 'toggle-review': {
        var card = $('#review');
        var open = !card.classList.contains('open');
        reviewOpen = open;
        card.classList.toggle('open', open);
        el.setAttribute('aria-expanded', open);
        if (open) $all('#review textarea').forEach(autoGrow);
        break;
      }
      case 'add-q': addQuestion(d.date); break;
      case 'toggle-q': {
        var f = findQ(d.date, d.id);
        if (f.q) { f.q.answered = !f.q.answered; saveNow(); refreshQBlocks(d.date); if (tab === 'journal' && !sheetIsOpen()) render(); }
        break;
      }
      case 'del-q': {
        var g = findQ(d.date, d.id);
        if (g.q) {
          g.e.questions = g.e.questions.filter(function (x) { return x.id !== d.id; });
          saveNow();
          refreshQBlocks(d.date);
          if (el.closest('.sheet-actions')) closeSheet();
          else if (tab === 'journal' && !sheetIsOpen()) render();
        }
        break;
      }
      case 'open-q': openQuestion(d.date, d.id); break;
      case 'save-answer': {
        var h = findQ(d.date, d.id);
        if (h.q) { h.q.answer = $('#q-ans').value.trim(); h.q.answered = d.answered === '1'; saveNow(); }
        closeSheet();
        break;
      }
      case 'seg': journalSeg = d.seg; render(); break;
      case 'open-entry': openEntry(d.date); break;
      case 'close-sheet': closeSheet(); break;
      case 'theme': state.settings.theme = d.value; saveNow(); applyTheme(); render(); break;
      case 'set-plan': state.plan.id = d.plan; saveNow(); render(); toast(getPlan(d.plan).name + ' selected'); break;
      case 'new-plan': openPlanBuilder(null); break;
      case 'plan-preset': {
        pb = PRESETS[d.preset](); pb.named = true;
        $('#pl-name').value = pb.name; $('#pl-from').value = pb.from; $('#pl-to').value = pb.to;
        $all('[data-action="pl-mode"]').forEach(function (b) { b.classList.toggle('on', b.dataset.value === pb.mode); });
        $('#pl-pace').innerHTML = paceField();
        $('#pl-summary').textContent = planSummary();
        break;
      }
      case 'pl-mode':
        pb.mode = d.value;
        $all('[data-action="pl-mode"]').forEach(function (b) { b.classList.toggle('on', b.dataset.value === pb.mode); });
        $('#pl-pace').innerHTML = paceField();
        $('#pl-summary').textContent = planSummary();
        break;
      case 'create-plan': {
        syncPlanForm();
        pb.name = $('#pl-name').value.trim() || autoName();
        if (pb.mode === 'date' && (!pb.end || pb.end < dateKey())) { toast('Pick a finish date from today onward'); break; }
        var np = createPlan(pb);
        closeSheet(true); tab = 'today'; render(); window.scrollTo(0, 0);
        toast(np.name + ' started');
        break;
      }
      case 'del-plan': {
        var dp = getPlan(d.id);
        if (dp && window.confirm('Delete \u201c' + dp.name + '\u201d? Readings you\u2019ve done still count.')) {
          state.customPlans = state.customPlans.filter(function (x) { return x.id !== d.id; });
          if (state.plan.id === d.id) state.plan.id = 'nt';
          saveNow(); render();
        }
        break;
      }
      case 'journal-mode': state.settings.journalInApp = d.value === 'app'; saveNow(); render(); break;
      case 'toggle-paper': {
        var pe = getEntry(dateKey(), true);
        pe.paper = !pe.paper; pe.updated = Date.now(); saveNow();
        el.classList.toggle('on', pe.paper);
        if (pe.paper) toast('Nice. God sees the time you give Him.');
        break;
      }
      case 'toggle-habit': {
        var hk = dateKey();
        state.habitLog[hk] = state.habitLog[hk] || {};
        if (state.habitLog[hk][d.id]) delete state.habitLog[hk][d.id]; else state.habitLog[hk][d.id] = true;
        saveNow();
        var hc = $('#habits'); if (hc) hc.outerHTML = habitsCard();
        break;
      }
      case 'open-habits': openHabits(); break;
      case 'idea-habit': addHabit(d.name); break;
      case 'add-habit': { var hn = $('#habit-new'); addHabit(hn.value); break; }
      case 'del-habit': state.habits = state.habits.filter(function (x) { return x.id !== d.id; }); saveNow(); refreshHabitsSheet(); break;
      case 'save-daily-verse': {
        var dv = dailyVerse();
        if (state.verses.some(function (x) { return x.ref === dv[1]; })) { toast('Already in your verses'); break; }
        state.verses.push({ id: uid(), ref: dv[1], text: dv[0], note: '', created: Date.now() });
        saveNow();
        toast('Saved to your verses');
        break;
      }
      case 'add-verse': openVerse(null); break;
      case 'open-verse': openVerse(d.id); break;
      case 'save-verse': saveVerse(d.id); break;
      case 'del-verse':
        if (window.confirm('Delete this verse?')) {
          state.verses = state.verses.filter(function (x) { return x.id !== d.id; });
          saveNow(); closeSheet(); toast('Verse deleted');
        }
        break;
      case 'add-reward': addReward(); break;
      case 'del-reward': state.rewards = state.rewards.filter(function (x) { return x.id !== d.id; }); saveNow(); render(); break;
      case 'export': exportData(); break;
      case 'import': $('#import-file').click(); break;
      case 'reset': confirmReset(); break;
      case 'do-reset': localStorage.removeItem(KEY); state = defaults(); closeSheet(true); applyTheme(); tab = 'today'; render(); break;
    }
  });

  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.dataset && t.dataset.field) {
      var e = getEntry(t.dataset.date, true);
      e[t.dataset.field] = t.value;
      e.updated = Date.now();
      saveSoon(t.dataset.date);
    }
    if (t.dataset && t.dataset.slip && slipDraft) { slipDraft[t.dataset.slip] = t.value; updateSlipGate(); }
    if (pb && (t.id === 'pl-per' || t.id === 'pl-end' || t.id === 'pl-name')) {
      if (t.id === 'pl-per') pb.per = Math.max(1, Math.min(30, parseInt(t.value, 10) || 1));
      if (t.id === 'pl-end') pb.end = t.value;
      if (t.id === 'pl-name') { pb.name = t.value; pb.named = !!t.value.trim(); }
      $('#pl-summary').textContent = planSummary();
    }
    if (t.id === 'verse-search') { verseQuery = t.value; $('#verse-list').innerHTML = verseItems(); }
    if (t.tagName === 'TEXTAREA') autoGrow(t);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.qinput) { ev.preventDefault(); addQuestion(ev.target.dataset.qinput); }
    if (ev.key === 'Enter' && ev.target.id === 'rw-title') { ev.preventDefault(); addReward(); }
    if (ev.key === 'Enter' && ev.target.id === 'habit-new') { ev.preventDefault(); addHabit(ev.target.value); }
    if (ev.key === 'Escape' && sheetIsOpen()) closeSheet();
  });

  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.id === 'streak-start' && t.value) {
      var v = new Date(t.value).getTime();
      if (!isNaN(v)) {
        state.streak.start = Math.min(v, Date.now());
        saveNow();
        toast('Streak start updated');
      }
    }
    if (t.id === 'worship-url') {
      var wu = t.value.trim();
      if (wu && !/^(https:\/\/|spotify:)/i.test(wu)) { toast('Paste a link that starts with https://'); t.value = state.settings.worshipUrl || ''; }
      else { state.settings.worshipUrl = wu; saveNow(); toast(wu ? 'Playlist saved' : 'Back to Spotify worship search'); }
    }
    if (t.id === 'pl-from' || t.id === 'pl-to') syncPlanForm();
    if (t.id === 'pl-end' && pb) { pb.end = t.value; $('#pl-summary').textContent = planSummary(); }
    if (t.id === 'import-file' && t.files && t.files[0]) { importData(t.files[0]); t.value = ''; }
  });

  // Keep the counter live, and refresh when a new day starts.
  function typing() { var a = document.activeElement; return a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT'); }
  function tick() {
    if (!state.onboarded) return;
    if (dateKey() !== renderedDay && !typing() && !sheetIsOpen()) { render(); return; }
    var num = $('#ring-num'), sub = $('#ring-sub');
    if (num) {
      var s = streakInfo();
      num.textContent = s.days;
      sub.textContent = ringSub(s);
      $('#ring-unit').textContent = (s.days === 1 ? 'day' : 'days') + ' clean';
      var fill = $('#ring-fill');
      fill.style.strokeDashoffset = (fill.dataset.c * (1 - s.frac)).toFixed(1);
      fill.style.opacity = s.frac < 0.01 ? 0 : 1;
      if (tab === 'today') maybeCelebrate();
    }
  }
  setInterval(tick, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  window.addEventListener('pagehide', saveNow);

  /* ---------- One-time updates ---------- */
  var startToast = '';
  if (state.onboarded && !state.flags.luke2026 && dateKey() <= '2026-12-24') {
    var lp = createPlan(PRESETS.luke());
    state.flags.luke2026 = true;
    saveNow();
    startToast = lp.name + ' is now your reading plan';
  }

  /* ---------- Start ---------- */
  applyTheme();
  render();
  if (startToast) setTimeout(function () { toast(startToast); }, 600);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
