/* ==========================================================================
   Nightshift — page behaviour
   Vanilla JS, no dependencies, no build step.

   Four things happen here:
     1. The dashboard rows are rendered from a data array (JOBS).
     2. One IntersectionObserver reveals the dashboard and starts the bar
        animation — the single piece of motion on the page.
     3. The theme toggle flips light/dark and remembers the choice.
     4. An easter egg (Konami code) switches the page to "after hours".
   ========================================================================== */

(function () {
  'use strict';

  /* ----------------------------------------------------------------------
     1. DATA
     Run history is written as a 30-character string, oldest run first:
       o = completed   w = ran late   f = never started
     Encoding it this way keeps the data readable in the source instead of
     burying 150 <div> elements in the HTML.
     ---------------------------------------------------------------------- */

  var JOBS = [
    {
      name: 'warehouse-sync',
      cron: '0 2 * * *',
      p50: '11m 04s',
      status: 'fail',
      statusLabel: 'No run',
      runs: 'ooooooooooooooooooooowwwooooof'
    },
    {
      name: 'nightly-billing-rollup',
      cron: '0 2 * * *',
      p50: '4m 12s',
      status: 'ok',
      statusLabel: 'Healthy',
      runs: 'oooooooooooooooooooooooooooooo'
    },
    {
      name: 'search-reindex',
      cron: '*/30 * * * *',
      p50: '58s',
      status: 'warn',
      statusLabel: 'Drifting',
      runs: 'ooooooooooooooooooowowowwowoww'
    },
    {
      name: 'invoice-emails',
      cron: '30 6 * * 1-5',
      p50: '2m 41s',
      status: 'ok',
      statusLabel: 'Healthy',
      runs: 'ooooooooooooooooowoooooooooooo'
    },
    {
      name: 'session-gc',
      cron: '15 * * * *',
      p50: '9s',
      status: 'ok',
      statusLabel: 'Healthy',
      runs: 'oooooooooooooooooooooooooooooo'
    }
  ];

  var BAR_CLASS = { o: '', w: ' bar--warn', f: ' bar--fail' };

  /* ----------------------------------------------------------------------
     2. RENDER THE DASHBOARD
     ---------------------------------------------------------------------- */

  function renderBars(runs, rowIndex) {
    var out = '';
    for (var i = 0; i < runs.length; i++) {
      var cls = BAR_CLASS[runs.charAt(i)] || '';
      out +=
        '<span class="bar' + cls + '" style="--i:' + i + ';--row:' + rowIndex + '"></span>';
    }
    return out;
  }

  function renderJobs() {
    var list = document.getElementById('job-list');
    if (!list) return;

    var html = JOBS.map(function (job, row) {
      return (
        '<li class="job">' +
        '<span class="job__name">' + job.name + '</span>' +
        '<span class="job__cron">' + job.cron + '</span>' +
        '<span class="job__bars"><span class="bars" role="img" aria-label="Last ' +
        job.runs.length + ' runs of ' + job.name + ': ' + job.statusLabel.toLowerCase() +
        '">' + renderBars(job.runs, row) + '</span></span>' +
        '<span class="job__p50">' + job.p50 + '</span>' +
        '<span class="job__status"><span class="badge badge--' + job.status +
        '"><i aria-hidden="true"></i>' + job.statusLabel + '</span></span>' +
        '</li>'
      );
    }).join('');

    list.innerHTML = html;
  }

  /* ----------------------------------------------------------------------
     3. SCROLL REVEAL
     The only motion on the page. Fires once, then disconnects — a reveal
     that replays on every scroll-past is a distraction, not a feature.
     ---------------------------------------------------------------------- */

  function initReveal() {
    var targets = document.querySelectorAll('.reveal');
    if (!targets.length) return;

    // No IntersectionObserver (or reduced motion): show everything immediately.
    var reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!('IntersectionObserver' in window) || reduced) {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.18, rootMargin: '0px 0px -40px 0px' }
    );

    Array.prototype.forEach.call(targets, function (el) {
      io.observe(el);
    });
  }

  /* ----------------------------------------------------------------------
     4. THEME TOGGLE
     The inline script in <head> has already applied any saved choice. This
     only handles the click and keeps the button's label accurate.
     ---------------------------------------------------------------------- */

  function currentTheme() {
    var explicit = document.documentElement.getAttribute('data-theme');
    if (explicit) return explicit;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function initTheme() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;

    function syncLabel() {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      btn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
      btn.setAttribute('title', 'Switch to ' + next + ' theme');
    }

    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('nightshift-theme', next);
      } catch (e) {}
      syncLabel();
    });

    // Follow the OS if the user has never made an explicit choice.
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onChange = function () {
        if (!document.documentElement.getAttribute('data-theme')) syncLabel();
      };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }

    syncLabel();
  }

  /* ----------------------------------------------------------------------
     5. STICKY NAV BORDER
     ---------------------------------------------------------------------- */

  function initNav() {
    var nav = document.querySelector('.nav');
    if (!nav) return;

    var ticking = false;
    function update() {
      nav.classList.toggle('is-stuck', window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  }

  /* ----------------------------------------------------------------------
     6. TOAST
     ---------------------------------------------------------------------- */

  var toastTimer;
  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;

    el.textContent = message;
    el.hidden = false;
    // Force a reflow so the transition runs on a freshly unhidden element.
    void el.offsetWidth;
    el.classList.add('is-shown');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-shown');
      setTimeout(function () {
        el.hidden = true;
      }, 300);
    }, 3200);
  }

  /* ----------------------------------------------------------------------
     7. EASTER EGG — Konami code
     ↑ ↑ ↓ ↓ ← → ← → B A  →  the page goes "after hours": the accent turns
     amber, the dashboard clock stops at 03:00, and the footer admits when
     this was built.
     ---------------------------------------------------------------------- */

  function initEasterEgg() {
    var SEQUENCE = [
      'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
      'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
      'b', 'a'
    ];
    var TARGET = SEQUENCE.join(',');
    var recent = [];

    document.addEventListener('keydown', function (event) {
      var key = event.key;
      if (key.length === 1) key = key.toLowerCase();

      // Keep a rolling window of the last N keys and compare the whole window.
      //
      // The tempting version tracks a single cursor and resets it on mismatch,
      // but that is wrong for any sequence with a repeated prefix. Enter
      // UP UP UP DOWN DOWN ... and a cursor sits at 2, sees UP where it wants
      // DOWN, and resets — when the correct position after three UPs is still
      // 2, because the last two UPs are a valid prefix. Recovering the cursor
      // properly means computing a failure function; comparing a 10-item
      // window costs nothing here and is obviously correct by inspection.
      recent.push(key);
      if (recent.length > SEQUENCE.length) recent.shift();
      if (recent.join(',') !== TARGET) return;

      recent.length = 0;

      var root = document.documentElement;
      var on = root.classList.toggle('after-hours');

      var clock = document.getElementById('dash-clock');
      if (clock) clock.textContent = on ? '03:00 UTC' : '03:14 UTC';

      var egg = document.getElementById('egg-line');
      if (egg) egg.hidden = !on;

      toast(on ? 'After hours. Everything is amber. 🌒' : 'Back to normal hours.');
    });
  }

  /* ----------------------------------------------------------------------
     8. BOOT
     ---------------------------------------------------------------------- */

  function init() {
    renderJobs();
    initReveal();
    initTheme();
    initNav();
    initEasterEgg();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
