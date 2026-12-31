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
})();
