/*
 * keyboard.js — global keyboard shortcuts
 *
 * changed the shortcuts to be more mac-like since the UI
 * is now mac-inspired. cmd+q to quit, cmd+w to close, etc.
 * alt+tab still works the same way though — that's universal.
 *
 * todo: cmd+space for spotlight search
 */

class KeyboardManager {
  constructor() {
    this.altTabActive = false;
    this.altTabIndex = -1;
  }

  init() {
    document.addEventListener('keydown', function(e) {
      // alt+tab: window switcher
      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        this._handleAltTab(e);
        return;
      }

      // alt+F4 / cmd+Q: close window
      if ((e.altKey && e.key === 'F4') || (e.metaKey && e.key === 'q')) {
        e.preventDefault();
        if (window.wm && window.wm.activeId) {
          window.wm.destroy(window.wm.activeId);
        }
        return;
      }

      // cmd+W: close window (mac style)
      if (e.metaKey && e.key === 'w') {
        e.preventDefault();
        if (window.wm && window.wm.activeId) {
          window.wm.destroy(window.wm.activeId);
        }
        return;
      }

      // cmd+M: minimize
      if (e.metaKey && e.key === 'm') {
        e.preventDefault();
        if (window.wm && window.wm.activeId) {
          window.wm.minimize(window.wm.activeId);
        }
        return;
      }

      // ctrl+escape: start menu
      if (e.ctrlKey && e.key === 'Escape') {
        e.preventDefault();
        if (window.taskbar) window.taskbar.toggleStart();
        return;
      }

      // escape: close menus
      if (e.key === 'Escape') {
        var ctx = document.getElementById('context-menu');
        if (ctx && !ctx.classList.contains('hidden')) ctx.classList.add('hidden');

        var altSwitcher = document.getElementById('alt-tab-switcher');
        if (altSwitcher && !altSwitcher.classList.contains('hidden')) {
          altSwitcher.classList.add('hidden');
          this.altTabActive = false;
        }

        if (window.taskbar && window.taskbar.startOpen) {
          window.taskbar.closeStart();
        }
        return;
      }
    }.bind(this));

    document.addEventListener('keyup', function(e) {
      if (e.key === 'Tab' && this.altTabActive) {
        this._finishAltTab();
      }
    }.bind(this));
  }

  _handleAltTab(e) {
    var switcher = document.getElementById('alt-tab-switcher');

    if (!this.altTabActive) {
      this.altTabActive = true;
      var wins = window.wm ? window.wm.getAllWindows().filter(function(w) { return w.state !== 'minimized'; }) : [];
      if (!wins.length) return;

      var html = '<div class="alt-tab-list">';
      for (var i = 0; i < wins.length; i++) {
        var w = wins[i];
        var icon = this._iconFor(w.appId);
        var active = w.id === window.wm.activeId ? ' active' : '';
        html += '<div class="alt-tab-item' + active + '" data-id="' + w.id + '">';
        html += '<div class="alt-icon"><i class="fas fa-' + icon + '"></i></div>';
        html += '<div class="alt-label">' + w.title + '</div>';
        html += '</div>';
      }
      html += '</div>';
      switcher.innerHTML = html;

      switcher.classList.remove('hidden');
      this.altTabIndex = wins.findIndex(function(w) { return w.id === window.wm.activeId; });
      if (this.altTabIndex < 0) this.altTabIndex = 0;
    } else {
      var wins = window.wm ? window.wm.getAllWindows().filter(function(w) { return w.state !== 'minimized'; }) : [];
      if (!wins.length) return;

      var items = switcher.querySelectorAll('.alt-tab-item');
      items.forEach(function(it) { it.classList.remove('active'); });
      this.altTabIndex = (this.altTabIndex + 1) % wins.length;
      if (items[this.altTabIndex]) items[this.altTabIndex].classList.add('active');
    }
  }

  _finishAltTab() {
    if (!this.altTabActive) return;
    var switcher = document.getElementById('alt-tab-switcher');
    var active = switcher.querySelector('.alt-tab-item.active');
    if (active && window.wm) {
      var id = active.dataset.id;
      if (window.wm.getWindow(id)) window.wm.focus(id);
    }
    switcher.classList.add('hidden');
    this.altTabActive = false;
    this.altTabIndex = -1;
  }

  _iconFor(appId) {
    var map = {
      fileManager: 'folder',
      browser: 'globe',
      textEditor: 'file-alt',
      terminal: 'terminal',
      calculator: 'calculator',
      settings: 'cog',
      musicPlayer: 'music',
      notes: 'sticky-note'
    };
    return map[appId] || 'window-maximize';
  }
}

window.keyboardManager = new KeyboardManager();
