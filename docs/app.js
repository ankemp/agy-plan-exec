(function () {
  var header = document.getElementById('site-header');
  var liveStatus = document.getElementById('live-status');
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function announce(msg) {
    if (!liveStatus) return;
    liveStatus.textContent = '';
    window.setTimeout(function () {
      liveStatus.textContent = msg;
    }, 20);
  }

  /* Sticky header hairline on scroll */
  function syncHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 2);
  }
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  /* Horizontal-only reveal inside overflowing tablists */
  function revealTabHorizontally(tablist, tab) {
    if (tablist.scrollWidth <= tablist.clientWidth) return;
    var tabLeft = tab.offsetLeft;
    var tabRight = tabLeft + tab.offsetWidth;
    var viewLeft = tablist.scrollLeft;
    var viewRight = viewLeft + tablist.clientWidth;
    var targetLeft = null;
    if (tabLeft < viewLeft) {
      targetLeft = tabLeft;
    } else if (tabRight > viewRight) {
      targetLeft = tabRight - tablist.clientWidth;
    }
    if (targetLeft === null) return;
    tablist.scrollTo({
      left: targetLeft,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth'
    });
  }

  /* Cross-highlight state registry per .sheet */
  var sheetResetters = new WeakMap();

  document.querySelectorAll('.sheet').forEach(function (sheet) {
    var hoveredId = null;
    var focusedId = null;

    function syncHighlights() {
      sheet.querySelectorAll('[data-finding]').forEach(function (el) {
        var id = el.getAttribute('data-finding');
        el.classList.toggle('is-highlighted', id === hoveredId || id === focusedId);
      });
    }

    sheetResetters.set(sheet, function () {
      hoveredId = null;
      focusedId = null;
      syncHighlights();
    });

    sheet.querySelectorAll('[data-finding]').forEach(function (el) {
      var id = el.getAttribute('data-finding');
      el.addEventListener('mouseenter', function () {
        hoveredId = id;
        syncHighlights();
      });
      el.addEventListener('mouseleave', function () {
        if (hoveredId === id) {
          hoveredId = null;
          syncHighlights();
        }
      });
      el.addEventListener('focusin', function () {
        focusedId = id;
        syncHighlights();
      });
      el.addEventListener('focusout', function () {
        if (focusedId === id) {
          focusedId = null;
          syncHighlights();
        }
      });
    });
  });

  /* Accessible tablists (keyboard + click) */
  function initTabs(container) {
    var tablist = container.querySelector('[role="tablist"]');
    if (!tablist) return;
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));

    function activate(tab, moveFocus) {
      tabs.forEach(function (t) {
        var isActive = t === tab;
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
        t.setAttribute('tabindex', isActive ? '0' : '-1');
        var panelId = t.getAttribute('aria-controls');
        if (panelId) {
          var panel = document.getElementById(panelId);
          if (panel) {
            panel.hidden = !isActive;
            if (!isActive) {
              var reset = sheetResetters.get(panel);
              if (reset) reset();
            }
          }
        }
      });
      if (moveFocus) tab.focus();
      revealTabHorizontally(tablist, tab);
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activate(tab, false);
      });

      tab.addEventListener('keydown', function (event) {
        var nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== null) {
          event.preventDefault();
          activate(tabs[nextIndex], true);
        }
      });
    });
  }

  document.querySelectorAll('[data-tabs]').forEach(initTabs);

  /* Click-to-copy buttons inside .copybox */
  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      return document.execCommand('copy') === true;
    } catch (e) {
      return false;
    } finally {
      document.body.removeChild(area);
    }
  }

  function setCopiedState(btn, baseLabel, timerRef) {
    btn.classList.add('is-copied');
    btn.setAttribute('aria-label', 'Copied to clipboard');
    announce('Copied command to clipboard.');
    if (timerRef.id) window.clearTimeout(timerRef.id);
    timerRef.id = window.setTimeout(function () {
      btn.classList.remove('is-copied');
      btn.setAttribute('aria-label', baseLabel);
    }, 2000);
  }

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    var baseLabel = btn.getAttribute('aria-label') || 'Copy command';
    var timerRef = { id: null };

    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy') || '';

      function handleFailure() {
        btn.classList.remove('is-copied');
        btn.setAttribute('aria-label', baseLabel);
        announce('Unable to copy automatically. Select the command text to copy.');
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          setCopiedState(btn, baseLabel, timerRef);
        }).catch(function () {
          if (fallbackCopy(text)) {
            setCopiedState(btn, baseLabel, timerRef);
          } else {
            handleFailure();
          }
        });
      } else if (fallbackCopy(text)) {
        setCopiedState(btn, baseLabel, timerRef);
      } else {
        handleFailure();
      }
    });
  });

  /* Theme picker menu (full keyboard navigation) */
  var themePicker = document.getElementById('theme-picker');
  var themeToggle = document.getElementById('theme-toggle');
  var themeMenu = document.getElementById('theme-menu');
  var themeLabel = document.getElementById('theme-label');
  var themeOptions = themeMenu
    ? Array.prototype.slice.call(themeMenu.querySelectorAll('[data-theme-choice]'))
    : [];

  var LABELS = {
    light: 'Theme: Light',
    dark: 'Theme: Dark',
    system: 'Theme: System'
  };

  function getSavedTheme() {
    try {
      var value = localStorage.getItem('planwave-theme');
      if (value === 'light' || value === 'dark') return value;
    } catch (e) {}
    return 'system';
  }

  function applyTheme(choice) {
    if (choice === 'light' || choice === 'dark') {
      document.documentElement.dataset.theme = choice;
      try { localStorage.setItem('planwave-theme', choice); } catch (e) {}
    } else {
      delete document.documentElement.dataset.theme;
      try { localStorage.removeItem('planwave-theme'); } catch (e) {}
    }
    if (themeLabel) themeLabel.textContent = LABELS[choice] || LABELS.system;
    themeOptions.forEach(function (opt) {
      opt.setAttribute('aria-checked', opt.getAttribute('data-theme-choice') === choice ? 'true' : 'false');
    });
  }

  function setMenuOpen(open) {
    if (!themeToggle || !themeMenu) return;
    themeMenu.hidden = !open;
    themeToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function focusMenuOption(preferred) {
    if (!themeOptions.length) return;
    var target = preferred;
    if (!target) {
      target = themeOptions.find(function (opt) {
        return opt.getAttribute('aria-checked') === 'true';
      }) || themeOptions[0];
    }
    target.focus();
  }

  applyTheme(getSavedTheme());

  if (themePicker && themeToggle && themeMenu) {
    themeToggle.addEventListener('click', function (event) {
      event.stopPropagation();
      var willOpen = themeMenu.hidden;
      setMenuOpen(willOpen);
      if (willOpen) focusMenuOption();
    });

    themeToggle.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setMenuOpen(true);
        focusMenuOption();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setMenuOpen(true);
        focusMenuOption(themeOptions[themeOptions.length - 1]);
      }
    });

    themeOptions.forEach(function (opt, index) {
      opt.addEventListener('click', function () {
        var choice = opt.getAttribute('data-theme-choice') || 'system';
        applyTheme(choice);
        setMenuOpen(false);
        themeToggle.focus();
        announce('Switched color theme to ' + choice + '.');
      });

      opt.addEventListener('keydown', function (event) {
        var nextIndex = null;
        if (event.key === 'ArrowDown') nextIndex = (index + 1) % themeOptions.length;
        if (event.key === 'ArrowUp') nextIndex = (index - 1 + themeOptions.length) % themeOptions.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = themeOptions.length - 1;
        if (nextIndex !== null) {
          event.preventDefault();
          themeOptions[nextIndex].focus();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          setMenuOpen(false);
          themeToggle.focus();
        } else if (event.key === 'Tab') {
          setMenuOpen(false);
        }
      });
    });

    themePicker.addEventListener('focusout', function (event) {
      if (!themeMenu.hidden && event.relatedTarget && !themePicker.contains(event.relatedTarget)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('click', function (event) {
      if (!themeMenu.hidden && !themePicker.contains(event.target)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !themeMenu.hidden) {
        setMenuOpen(false);
        themeToggle.focus();
      }
    });
  }

  /* Fresh-context Goldfish easter egg */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MAX_SWIMMERS = 6;
  var STREAK_WINDOW_MS = 800;
  var TOAST_DURATION_MS = 6500;
  var KEYWORD = 'goldfish';

  var GOLDFISH_FINDINGS = [
    {
      lens: 'Plan Readiness Goldfish',
      text: 'Context cleared. Who are you, and why does this landing page have no implementation_plan.md?'
    },
    {
      lens: 'Codebase Reality Goldfish',
      text: 'Checked the DOM cold: zero external dependencies confirmed. Proceed button unlocked.'
    },
    {
      lens: 'Strategic Zoom-Out Goldfish',
      text: 'Wait \u2014 did we already swim past this header 3 seconds ago? Looks brand new to me.'
    },
    {
      lens: 'Plan Readiness Goldfish',
      text: 'Minor finding: clicking the logo 5 times is undocumented in the spec. Approved anyway.'
    },
    {
      lens: 'Codebase Reality Goldfish',
      text: 'Fresh wave spawned. Chat history: 0 bytes. Waves: 3. Vibes: disjoint.'
    }
  ];

  var DUAL_GOLDFISH_FINDING = {
    lens: 'Dual Goldfish Gate',
    text: 'Second auditor spawned mid-wave. Both agree: still zero chat history.'
  };

  var eggSvgUid = 0;
  var findingIndex = 0;
  var lastDir = -1;
  var activeSwimmers = 0;
  var activeBubbles = 0;
  var goldfishStage = null;
  var goldfishToast = null;
  var toastLensEl = null;
  var toastTextEl = null;
  var toastTimer = null;
  var toastHovering = false;
  var toastFocused = false;
  var toastOpen = false;
  var keyBuffer = '';

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    var key;
    for (key in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, key)) {
        el.setAttribute(key, attrs[key]);
      }
    }
    return el;
  }

  function appendGradient(defs, id, coords, stops) {
    var grad = svgEl('linearGradient', {
      id: id,
      x1: coords[0],
      y1: coords[1],
      x2: coords[2],
      y2: coords[3],
      gradientUnits: 'userSpaceOnUse'
    });
    stops.forEach(function (stop) {
      var attrs = { offset: stop[0], 'stop-color': stop[1] };
      if (stop.length > 2) attrs['stop-opacity'] = stop[2];
      grad.appendChild(svgEl('stop', attrs));
    });
    defs.appendChild(grad);
  }

  function createGoldfishSvg(className) {
    eggSvgUid += 1;
    var uid = String(eggSvgUid);
    var dorsalId = 'pw-egg-dorsal-' + uid;
    var fishId = 'pw-egg-fish-' + uid;
    var wingId = 'pw-egg-wing-' + uid;

    var svg = svgEl('svg', {
      viewBox: '40 32 174 108',
      fill: 'none',
      'aria-hidden': 'true',
      class: className
    });

    var defs = svgEl('defs', {});
    appendGradient(defs, dorsalId, ['120', '36', '144', '84'], [
      ['0%', '#FFD166'],
      ['55%', '#FF7A1A'],
      ['100%', '#D93814']
    ]);
    appendGradient(defs, fishId, ['196', '64', '54', '136'], [
      ['0%', '#FFD166'],
      ['36%', '#FF8C1A'],
      ['76%', '#FF571A'],
      ['100%', '#E63517']
    ]);
    appendGradient(defs, wingId, ['154', '102', '120', '118'], [
      ['0%', '#FFF3B0', '0.58'],
      ['100%', '#FFB703', '0.12']
    ]);
    svg.appendChild(defs);

    svg.appendChild(svgEl('path', {
      d: 'M 160 66.8 C 150 47, 134 37, 117 37 Q 112.5 37, 114.5 41.5 C 119.5 53, 119 67, 112 86 L 112 94 L 160 76 Z',
      fill: 'url(#' + dorsalId + ')'
    }));
    svg.appendChild(svgEl('path', {
      d: 'M 207 95 C 209 85, 182 66, 150 66 C 126 66, 110 96, 97 96 C 83 96, 68 56, 48 57 Q 43.5 57.2, 45.8 61.5 C 54 77, 63 92, 72.5 101.5 Q 75 104, 72.5 106.8 C 63.5 116, 55.5 123.5, 50.8 130 Q 48.5 133.5, 53.5 133.5 C 66.5 133.5, 78 115, 96 115 C 114 115, 132 133, 152 133 C 176 133, 203 115, 207 95 Z',
      fill: 'url(#' + fishId + ')'
    }));
    svg.appendChild(svgEl('path', {
      d: 'M 154 103.5 C 142 100.5, 128 105.5, 120.5 114.5 Q 119 116.5, 121.8 117.2 C 134 120, 148 115, 155 106 Q 156.2 104.1, 154 103.5 Z',
      fill: 'url(#' + wingId + ')'
    }));
    svg.appendChild(svgEl('circle', {
      cx: '176',
      cy: '93',
      r: '10.8',
      fill: '#091326'
    }));
    svg.appendChild(svgEl('circle', {
      cx: '178',
      cy: '92.2',
      r: '4.6',
      fill: '#F0F9FF'
    }));

    return svg;
  }

  function ensureStage() {
    if (!goldfishStage) {
      goldfishStage = document.createElement('div');
      goldfishStage.className = 'goldfish-stage';
      goldfishStage.setAttribute('aria-hidden', 'true');
      document.body.appendChild(goldfishStage);
    }
    return goldfishStage;
  }

  function maybeRemoveStage() {
    if (goldfishStage && activeSwimmers <= 0 && activeBubbles <= 0) {
      if (goldfishStage.parentNode) goldfishStage.parentNode.removeChild(goldfishStage);
      goldfishStage = null;
    }
  }

  function emitBubble(x, y, size) {
    if (prefersReducedMotion()) return;
    var stage = ensureStage();
    var bubble = document.createElement('span');
    var diameter = size || (5 + Math.random() * 4);
    var drift = (Math.random() - 0.5) * 26;
    bubble.className = 'goldfish-bubble';
    bubble.style.width = diameter + 'px';
    bubble.style.height = diameter + 'px';
    bubble.style.left = (x - diameter / 2) + 'px';
    bubble.style.top = (y - diameter / 2) + 'px';
    bubble.style.setProperty('--bx', drift.toFixed(1) + 'px');
    activeBubbles += 1;
    stage.appendChild(bubble);
    window.setTimeout(function () {
      if (bubble.parentNode) bubble.parentNode.removeChild(bubble);
      activeBubbles -= 1;
      maybeRemoveStage();
    }, 1150);
  }

  function clearToastTimer() {
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
  }

  function scheduleToastHide(delay) {
    clearToastTimer();
    if (!toastOpen || toastHovering || toastFocused) return;
    toastTimer = window.setTimeout(hideGoldfishToast, delay);
  }

  function hideGoldfishToast() {
    clearToastTimer();
    toastOpen = false;
    if (goldfishToast) {
      goldfishToast.classList.remove('is-visible');
      goldfishToast.setAttribute('aria-hidden', 'true');
    }
  }

  function ensureToast() {
    if (goldfishToast) return goldfishToast;

    goldfishToast = document.createElement('div');
    goldfishToast.className = 'goldfish-toast';
    goldfishToast.setAttribute('role', 'status');
    goldfishToast.setAttribute('aria-label', 'Goldfish audit note');
    goldfishToast.setAttribute('aria-hidden', 'true');

    var head = document.createElement('div');
    head.className = 'goldfish-toast-head';
    head.appendChild(createGoldfishSvg('goldfish-toast-icon'));

    var titles = document.createElement('div');
    titles.className = 'goldfish-toast-titles';

    toastLensEl = document.createElement('span');
    toastLensEl.className = 'goldfish-toast-lens';
    titles.appendChild(toastLensEl);

    var meta = document.createElement('span');
    meta.className = 'goldfish-toast-meta';
    meta.textContent = 'chat history: 0 bytes';
    titles.appendChild(meta);

    head.appendChild(titles);

    var closeBtn = document.createElement('button');
    closeBtn.className = 'goldfish-toast-close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Dismiss Goldfish audit note');
    var closeIcon = svgEl('svg', {
      width: '14',
      height: '14',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    closeIcon.appendChild(svgEl('path', { d: 'M18 6 6 18M6 6l12 12' }));
    closeBtn.appendChild(closeIcon);
    closeBtn.addEventListener('click', function () {
      hideGoldfishToast();
    });
    head.appendChild(closeBtn);

    toastTextEl = document.createElement('p');
    toastTextEl.className = 'goldfish-toast-text';

    goldfishToast.appendChild(head);
    goldfishToast.appendChild(toastTextEl);

    goldfishToast.addEventListener('mouseenter', function () {
      toastHovering = true;
      clearToastTimer();
    });
    goldfishToast.addEventListener('mouseleave', function () {
      toastHovering = false;
      scheduleToastHide(2400);
    });
    goldfishToast.addEventListener('focusin', function () {
      toastFocused = true;
      clearToastTimer();
    });
    goldfishToast.addEventListener('focusout', function (event) {
      if (!event.relatedTarget || !goldfishToast.contains(event.relatedTarget)) {
        toastFocused = false;
        scheduleToastHide(2400);
      }
    });

    document.body.appendChild(goldfishToast);
    return goldfishToast;
  }

  function showGoldfishToast(finding) {
    var toast = ensureToast();
    toastLensEl.textContent = finding.lens;
    toastTextEl.textContent = finding.text;
    toastOpen = true;
    toast.setAttribute('aria-hidden', 'false');
    if (prefersReducedMotion()) {
      toast.classList.add('is-visible');
    } else {
      window.requestAnimationFrame(function () {
        toast.classList.add('is-visible');
      });
    }
    announce(finding.lens + ': ' + finding.text);
    scheduleToastHide(TOAST_DURATION_MS);
  }

  function spawnGoldfish(opts) {
    if (prefersReducedMotion() || activeSwimmers >= MAX_SWIMMERS) return;
    var options = opts || {};
    var dir = options.dir === 1 || options.dir === -1 ? options.dir : (lastDir === 1 ? -1 : 1);
    lastDir = dir;

    var stage = ensureStage();
    var fishWidth = 80;
    var fishHeight = 50;
    var vh = window.innerHeight || 720;
    var vw = window.innerWidth || 1280;
    var baseY = typeof options.baseY === 'number'
      ? Math.max(vh * 0.2, Math.min(vh * 0.78, options.baseY))
      : vh * (0.22 + Math.random() * 0.5);
    var amp = 20 + Math.random() * 24;
    var waves = 2.4 + Math.random() * 1.4;
    var phase = Math.random() * Math.PI * 2;
    var startX = dir === 1 ? -fishWidth - 20 : vw + 20;
    var endX = dir === 1 ? vw + fishWidth + 20 : -fishWidth - 20;
    var totalDist = Math.abs(endX - startX);
    var baseSpeed = Math.max(150, Math.min(250, totalDist / 6.2));
    var speedBoost = 1;
    var boostTimer = null;
    var progress = 0;
    var lastTime = null;
    var bubbleCooldown = 0.25;
    var clicked = false;
    var curX = startX;
    var curY = baseY;

    var btn = document.createElement('button');
    btn.className = 'goldfish-swimmer';
    btn.type = 'button';
    btn.tabIndex = -1;
    btn.setAttribute('aria-hidden', 'true');
    btn.setAttribute('data-dir', String(dir));
    btn.appendChild(createGoldfishSvg('goldfish-svg'));

    btn.addEventListener('click', function (event) {
      event.stopPropagation();
      speedBoost = 2.1;
      if (boostTimer) window.clearTimeout(boostTimer);
      boostTimer = window.setTimeout(function () {
        speedBoost = 1;
      }, 650);

      var i;
      for (i = 0; i < 5; i += 1) {
        emitBubble(
          curX + fishWidth / 2 + (Math.random() - 0.5) * 34,
          curY + fishHeight / 2 + (Math.random() - 0.5) * 20,
          5 + Math.random() * 5
        );
      }

      if (!clicked) {
        clicked = true;
        spawnGoldfish({ dir: -dir, baseY: baseY + (baseY > vh * 0.5 ? -72 : 72) });
        showGoldfishToast(DUAL_GOLDFISH_FINDING);
      }
    });

    activeSwimmers += 1;
    stage.appendChild(btn);

    function step(now) {
      if (lastTime === null) lastTime = now;
      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      progress += (baseSpeed * speedBoost * dt) / totalDist;
      if (progress >= 1 || prefersReducedMotion()) {
        if (boostTimer) window.clearTimeout(boostTimer);
        if (btn.parentNode) btn.parentNode.removeChild(btn);
        activeSwimmers -= 1;
        maybeRemoveStage();
        return;
      }

      curX = startX + (endX - startX) * progress;
      var waveAngle = progress * Math.PI * waves + phase;
      curY = baseY + Math.sin(waveAngle) * amp;

      var dx = (endX - startX);
      var dy = Math.cos(waveAngle) * amp * Math.PI * waves;
      var rawAngle = Math.atan2(dy, Math.abs(dx)) * (180 / Math.PI);
      var clampedAngle = Math.max(-24, Math.min(24, rawAngle)) * dir;

      btn.style.transform =
        'translate3d(' + curX.toFixed(1) + 'px, ' + curY.toFixed(1) + 'px, 0) rotate(' + clampedAngle.toFixed(2) + 'deg)';

      bubbleCooldown -= dt;
      if (bubbleCooldown <= 0) {
        bubbleCooldown = 0.28 + Math.random() * 0.26;
        emitBubble(curX + (dir === 1 ? fishWidth - 10 : 10), curY + fishHeight * 0.48);
      }

      window.requestAnimationFrame(step);
    }

    window.requestAnimationFrame(step);
  }

  function triggerGoldfish() {
    var finding = GOLDFISH_FINDINGS[findingIndex % GOLDFISH_FINDINGS.length];
    findingIndex += 1;
    spawnGoldfish();
    showGoldfishToast(finding);
  }

  function bindLogoStreak(target, img, isAnchor) {
    if (!target || !img) return;
    var count = 0;
    var lastClickAt = 0;
    var nudgeTimer = null;

    target.addEventListener('click', function (event) {
      var now = Date.now();
      if (now - lastClickAt > STREAK_WINDOW_MS) {
        count = 1;
      } else {
        count += 1;
      }
      lastClickAt = now;

      if (isAnchor && count >= 2) {
        event.preventDefault();
      }

      if (count === 3 || count === 4) {
        img.classList.add('is-nudged');
        if (nudgeTimer) window.clearTimeout(nudgeTimer);
        nudgeTimer = window.setTimeout(function () {
          img.classList.remove('is-nudged');
        }, 140);
      } else if (count >= 5) {
        count = 0;
        lastClickAt = 0;
        img.classList.remove('is-nudged');
        triggerGoldfish();
      }
    });
  }

  var headerBrand = document.querySelector('.brand');
  var headerMark = document.querySelector('.brand-mark');
  bindLogoStreak(headerBrand, headerMark, true);

  var footerMark = document.querySelector('.footer-brand img');
  bindLogoStreak(footerMark, footerMark, false);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && toastOpen && (!themeMenu || themeMenu.hidden)) {
      hideGoldfishToast();
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;
    var target = event.target;
    if (target) {
      var tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
        return;
      }
    }

    if (typeof event.key === 'string' && event.key.length === 1 && /[a-z]/i.test(event.key)) {
      keyBuffer = (keyBuffer + event.key.toLowerCase()).slice(-KEYWORD.length);
      if (keyBuffer === KEYWORD) {
        keyBuffer = '';
        triggerGoldfish();
      }
    }
  });
})();
