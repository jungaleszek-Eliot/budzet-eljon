/* Korona – obrotowa nawigacja dla Budżetu Eljon.
   Użycie: dodaj znacznik script z src="./korona.js" tuż przed zamknięciem body w index.html.
   Moduł niczego nie zmienia w danych – tylko wywołuje istniejące funkcje aplikacji. */
(function () {
  'use strict';
  var EMO = { home: '🏠', 'shopping-cart': '🛒', car: '🚗', zap: '⚡', sparkles: '✨', 'heart-pulse': '❤️', coffee: '☕', plane: '✈️', gift: '🎁', 'graduation-cap': '🎓', dumbbell: '🏋️', dog: '🐶', phone: '📱', package: '📦', layers: '🗂️' };
  var KEEP = !!window.KORONA_KEEP_OPEN;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = [
    '.kr-fab{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 88px);z-index:45;padding:10px 20px;border:0;border-radius:999px;background:#fff;color:#0f172a;font:800 14px Inter,system-ui,sans-serif;box-shadow:0 4px 18px rgba(15,23,42,.25),inset 0 0 0 1px #e2e8f0;cursor:pointer}',
    '@media(min-width:768px){.kr-fab{bottom:20px}}',
    '.kr-ov{position:fixed;inset:0;z-index:45;display:none;flex-direction:column;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 12px) 12px calc(env(safe-area-inset-bottom,0px) + 12px);background:var(--kr-bg,rgba(241,245,249,.88));-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:var(--kr-ink,#0f172a);font-family:Inter,system-ui,sans-serif;user-select:none;-webkit-user-select:none}',
    '.kr-ov.on{display:flex}',
    '.kr-top{width:100%;max-width:560px;display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.kr-top b{font-size:16px;font-weight:900}',
    '.kr-btn{border:0;border-radius:12px;padding:10px 14px;font-weight:800;font-size:13px;font-family:inherit;background:var(--kr-card,#fff);color:inherit;box-shadow:inset 0 0 0 1px rgba(100,116,139,.35);cursor:pointer}',
    '.kr-btn:focus-visible,.kr-item:focus-visible,.kr-fab:focus-visible{outline:3px solid #2563eb;outline-offset:3px}',
    '.kr-stage{position:relative;flex:1;width:100%;max-width:560px;min-height:300px;cursor:grab;touch-action:none}',
    '.kr-item{position:absolute;left:50%;top:42%;width:96px;margin:-52px 0 0 -48px;display:flex;flex-direction:column;align-items:center;border:0;background:none;padding:0;cursor:pointer;color:inherit;font-family:inherit;will-change:transform}',
    '.kr-tile{width:76px;height:76px;border-radius:22px;display:flex;align-items:center;justify-content:center;font-size:36px;border-bottom:6px solid rgba(0,0,0,.28);box-shadow:0 10px 20px rgba(15,23,42,.28)}',
    '.kr-lab{margin-top:8px;max-width:96px;padding:3px 9px;border-radius:9px;background:#0f172a;color:#fff;font-weight:800;font-size:11px;line-height:1.25;box-shadow:0 3px 8px rgba(0,0,0,.3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.kr-item.front .kr-lab{background:#2563eb}',
    '.kr-item.front .kr-tile{box-shadow:0 0 0 4px rgba(37,99,235,.35),0 12px 24px rgba(15,23,42,.35)}',
    '.kr-info{min-height:48px;text-align:center;font-weight:700;font-size:13px;padding:0 8px;max-width:420px}',
    '.kr-info b{display:block;font-size:17px;font-weight:900;margin-bottom:2px}',
    '.kr-nav{display:flex;gap:10px;margin:8px 0 4px}',
    '.kr-in{animation:krin .28s ease-out}',
    '@keyframes krin{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:none}}',
    '@media(prefers-reduced-motion:reduce){.kr-in{animation:none}}'
  ].join('\n');

  var ov, stage, infoEl, titleEl, backBtn;
  var list = [], els = [], stack = [], n = 0, wrap = true, step = 72;
  var rot = 0, target = 0, raf = 0, drag = null, moved = false, lastFr = -1, lastWheel = 0;

  /* ---------- pomocnicze ---------- */
  function fmt(v) { return typeof formatPLN === 'function' ? formatPLN(v) : v + ' zł'; }
  function hex(c, d) { try { return COLOR_PALETTES[c].hex; } catch (e) { return d || '#64748b'; } }
  function shade(h, p) {
    var v = parseInt(h.slice(1), 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255, t = p < 0 ? 0 : 255, a = Math.abs(p);
    return 'rgb(' + Math.round((t - r) * a + r) + ',' + Math.round((t - g) * a + g) + ',' + Math.round((t - b) * a + b) + ')';
  }
  function planned(id) { var b = appState.budgets[appState.selectedMonth] || {}; return Number(b[id]) || 0; }
  function spent(id) {
    var m = appState.selectedMonth;
    return appState.transactions.filter(function (t) { return t.date && t.date.indexOf(m) === 0 && t.type === 'expense' && t.categoryId === id; })
      .reduce(function (s, t) { return s + Number(t.amount); }, 0);
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ---------- zawartość koron ---------- */
  function root() {
    var s = typeof calculateStats === 'function' ? calculateStats() : { totalBudgeted: 0, totalSpent: 0 };
    return [
      { label: 'Pudełka', emoji: '📦', color: '#10b981', info: 'Plan ' + fmt(s.totalBudgeted) + ' · wydano ' + fmt(s.totalSpent), sub: boxes },
      { label: 'Kalendarz', emoji: '📅', color: '#0ea5e9', info: 'Dni i wpisy miesiąca', sub: cal },
      { label: 'Cele', emoji: '🎯', color: '#a855f7', info: 'Cele oszczędnościowe: ' + appState.savings.length, sub: goals },
      { label: 'Długi', emoji: '🔥', color: '#dc2626', info: 'Zobowiązania: ' + appState.debts.length, sub: debts },
      { label: 'Rejestr', emoji: '📋', color: '#f59e0b', info: 'Wszystkie transakcje', sub: reg },
      { label: 'Nowy wpis', emoji: '➕', color: '#059669', info: 'Dodaj wydatek lub przychód', go: function () { openTxModal(); } },
      { label: 'Sync', emoji: '🔄', color: '#64748b', info: 'Synchronizacja i kopia danych', go: function () { openSyncModal(); } }
    ];
  }
  function boxes() {
    var a = appState.categories.map(function (c) {
      var p = planned(c.id), sp = spent(c.id);
      return { label: c.name, emoji: EMO[c.icon] || '📦', color: hex(c.color), info: 'Plan ' + fmt(p) + ' · zostało ' + fmt(p - sp), go: function () { openFilteredList('category', c.id); } };
    });
    a.push({ label: 'Nowe pudełko', emoji: '➕', color: '#10b981', info: 'Utwórz nowe pudełko', go: function () { openCategoryModal(); } });
    a.push({ label: 'Plan kwot', emoji: '🧮', color: '#6366f1', info: 'Ustaw kwoty we wszystkich pudełkach', go: function () { openEnvelopeConfigModal(); } });
    return a;
  }
  function cal() {
    return [
      { label: 'Cały kalendarz', emoji: '🗓️', color: '#0ea5e9', info: 'Widok całego miesiąca', go: function () { switchTab('calendar'); } },
      { label: 'Dziś', emoji: '📍', color: '#10b981', info: 'Wpisy z dzisiejszego dnia', go: function () { openDayModal(today()); } },
      { label: 'Poprzedni miesiąc', emoji: '⏪', color: '#64748b', info: 'Przejdź do poprzedniego miesiąca', go: function () { changeMonth(-1); switchTab('calendar'); } },
      { label: 'Następny miesiąc', emoji: '⏩', color: '#64748b', info: 'Przejdź do następnego miesiąca', go: function () { changeMonth(1); switchTab('calendar'); } }
    ];
  }
  function goals() {
    var a = appState.savings.map(function (g) {
      var p = g.target > 0 ? Math.round(g.current / g.target * 100) : 0;
      return { label: g.name, emoji: '🐷', color: hex(g.color, '#10b981'), info: fmt(g.current) + ' z ' + fmt(g.target) + ' (' + p + '%) · dotknij, by wpłacić', go: function () { openQuickAdjust('goal', g.id); } };
    });
    a.push({ label: 'Nowy cel', emoji: '➕', color: '#10b981', info: 'Dodaj cel oszczędnościowy', go: function () { openGoalModal(); } });
    a.push({ label: 'Wszystkie cele', emoji: '🎯', color: '#a855f7', info: 'Pełny widok celów i długów', go: function () { switchTab('goals-debts'); } });
    return a;
  }
  function debts() {
    var a = appState.debts.slice().sort(function (x, y) { return x.remainingAmount - y.remainingAmount; }).map(function (d, i) {
      return { label: d.name, emoji: i === 0 ? '🔥' : '💳', color: hex(d.color, '#dc2626'), info: 'Do spłaty ' + fmt(d.remainingAmount) + ' · dotknij, by nadpłacić', go: function () { openQuickAdjust('debt', d.id); } };
    });
    a.push({ label: 'Nowy dług', emoji: '➕', color: '#dc2626', info: 'Dodaj zobowiązanie', go: function () { openDebtModal(); } });
    a.push({ label: 'Wszystkie długi', emoji: '🔥', color: '#a855f7', info: 'Pełny widok celów i długów', go: function () { switchTab('goals-debts'); } });
    return a;
  }
  function reg() {
    return [
      { label: 'Wszystkie wpisy', emoji: '📋', color: '#f59e0b', info: 'Rejestr transakcji miesiąca', go: function () { switchTab('transactions'); } },
      { label: 'Przychody', emoji: '💰', color: '#10b981', info: 'Wpływy w tym miesiącu', go: function () { openFilteredList('income'); } },
      { label: 'Wydatki', emoji: '🧾', color: '#f43f5e', info: 'Wydatki w tym miesiącu', go: function () { openFilteredList('spent'); } },
      { label: 'Historia konta', emoji: '🏦', color: '#6366f1', info: 'Pełna historia i saldo', go: function () { openFilteredList('account'); } }
    ];
  }

  /* ---------- obracanie ---------- */
  function clamp(v) { return wrap ? v : Math.max(0, Math.min(n - 1, v)); }
  function idx(v) { var f = Math.round(v); return wrap ? ((f % n) + n) % n : Math.max(0, Math.min(n - 1, f)); }

  function place() {
    var R = Math.min(stage.clientWidth * 0.36, 170), fr = idx(rot);
    els.forEach(function (el, i) {
      var a = (i - rot) * step * Math.PI / 180, z = Math.cos(a), k = (z + 1) / 2;
      el.style.transform = 'translate(' + (Math.sin(a) * R).toFixed(1) + 'px,' + (z * 34).toFixed(1) + 'px) scale(' + (0.58 + 0.42 * k).toFixed(3) + ')';
      el.style.zIndex = Math.round(k * 100);
      el.style.opacity = (0.55 + 0.45 * k).toFixed(2);
      el.classList.toggle('front', i === fr);
    });
    if (fr !== lastFr) {
      lastFr = fr;
      infoEl.innerHTML = '<b></b><span></span>';
      infoEl.firstChild.textContent = list[fr].label;
      infoEl.lastChild.textContent = list[fr].info || '';
    }
  }
  function loop() {
    var d = target - rot;
    if (Math.abs(d) < 0.002 || reduce) { rot = target; raf = 0; place(); return; }
    rot += d * 0.18; place(); raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function rotate(dir) { target = clamp(Math.round(target) + dir); kick(); }
  function goTo(i) {
    if (wrap) { var d = ((i - idx(target)) % n + n) % n; if (d > n / 2) d -= n; target = Math.round(target) + d; }
    else target = i;
    kick();
  }

  /* ---------- poziomy (korona i podkorony) ---------- */
  function show(items, title) {
    list = items; n = items.length; wrap = n >= 5; step = 360 / Math.max(n, 5); lastFr = -1;
    titleEl.textContent = title;
    stage.innerHTML = '';
    els = items.map(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'kr-item'; b.setAttribute('aria-label', it.label);
      b.innerHTML = '<span class="kr-tile" style="background:linear-gradient(150deg,' + shade(it.color, 0.35) + ',' + it.color + ')">' + it.emoji + '</span><span class="kr-lab"></span>';
      b.lastChild.textContent = it.label;
      b.addEventListener('click', function () {
        if (moved) return;
        if (i === idx(rot)) activate(it); else goTo(i);
      });
      stage.appendChild(b);
      return b;
    });
    backBtn.style.visibility = stack.length ? 'visible' : 'hidden';
    stage.classList.remove('kr-in'); void stage.offsetWidth; stage.classList.add('kr-in');
    place();
  }
  function activate(it) {
    if (it.sub) {
      stack.push({ list: list, title: titleEl.textContent, pos: idx(target) });
      rot = target = 0;
      show(it.sub(), it.label);
    } else {
      if (!KEEP) close();
      it.go();
    }
  }
  function back() {
    var s = stack.pop();
    if (!s) return close();
    rot = target = s.pos;
    show(s.list, s.title);
  }
  function open() { stack = []; rot = target = 0; show(root(), 'Korona'); ov.classList.add('on'); }
  function close() { ov.classList.remove('on'); }

  /* ---------- budowa interfejsu ---------- */
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'kr-fab'; fab.textContent = '🧭 Korona'; fab.addEventListener('click', open);
    document.body.appendChild(fab);

    ov = document.createElement('div');
    ov.className = 'kr-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Korona nawigacji');
    ov.innerHTML = '<div class="kr-top"><button type="button" class="kr-btn" data-k="back">‹ Wstecz</button><b></b><button type="button" class="kr-btn" data-k="x">✕ Zamknij</button></div>' +
      '<div class="kr-stage"></div><div class="kr-info" aria-live="polite"></div>' +
      '<div class="kr-nav"><button type="button" class="kr-btn" data-k="l" aria-label="Obróć w lewo">◀</button><button type="button" class="kr-btn" data-k="r" aria-label="Obróć w prawo">▶</button></div>';
    document.body.appendChild(ov);
    stage = ov.querySelector('.kr-stage'); infoEl = ov.querySelector('.kr-info'); titleEl = ov.querySelector('.kr-top b'); backBtn = ov.querySelector('[data-k=back]');

    ov.addEventListener('click', function (e) {
      var k = e.target.closest && e.target.closest('[data-k]'); if (!k) return;
      var a = k.getAttribute('data-k');
      if (a === 'back') back(); else if (a === 'x') close(); else if (a === 'l') rotate(-1); else if (a === 'r') rotate(1);
    });
    stage.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, r: target }; moved = false; });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) moved = true;
      if (moved) { target = rot = clamp(drag.r - dx / 90); place(); }
    });
    window.addEventListener('pointerup', function () {
      if (!drag) return;
      drag = null;
      if (moved) { target = clamp(Math.round(target)); kick(); setTimeout(function () { moved = false; }, 60); }
    });
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var t = Date.now(); if (t - lastWheel < 140) return; lastWheel = t;
      rotate((e.deltaY + e.deltaX) > 0 ? 1 : -1);
    }, { passive: false });
    document.addEventListener('keydown', function (e) {
      if (!ov.classList.contains('on')) return;
      if (e.key === 'Escape') back(); else if (e.key === 'ArrowRight') rotate(1); else if (e.key === 'ArrowLeft') rotate(-1);
    });
    window.Korona = { open: open, close: close };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
