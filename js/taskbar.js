/*
 * taskbar.js — menubar (top) + dock (bottom)
 *
 * ok so i split the old taskbar into two parts because macos
 * has a menu bar at the top and a dock at the bottom. the
 * menubar shows the clock, app name, and notification bell.
 * the dock has all the app icons with running indicators.
 *
 * the start menu now works like launchpad — click the ⌘
 * icon and it shows a grid of apps over the desktop.
 *
 * i wanted the dock icons to magnify on hover like real mac
 * but transform:scale() was fighting with the flex layout
 * so i settled for a simpler translateY + scale. good enough.
 *
 * TODO: drag icons to reorder them in the dock
 */

class Taskbar {
  constructor() {
    this.startOpen = false;
  }

  init() {
    this._setupClock();
    this._setupStartMenu();
    this._setupTray();
    this._renderDock();
    this._updateDock();
  }

  _setupClock() {
    var now = new Date();
    var h = now.getHours();
    var m = String(now.getMinutes()).padStart(2, '0');
    var ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    var el = document.getElementById('menubar-clock');
    if (el) el.textContent = h + ':' + m + ' ' + ampm;

    // update every 30s instead of every 1s — less cpu churn
    var self = this;
    clearInterval(this._clockInterval);
    this._clockInterval = setInterval(function() { self._setupClock(); }, 30000);
  }

  _setupStartMenu() {
    var btn = document.getElementById('start-btn');
    var menu = document.getElementById('start-menu');

    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      this.toggleStart();
    }.bind(this));

    // clicking outside closes launchpad
    document.addEventListener('click', function(e) {
      if (this.startOpen && !menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
        this.closeStart();
      }
    }.bind(this));

    document.getElementById('start-search').addEventListener('input', function(e) {
      this._filterApps(e.target.value);
    }.bind(this));

    document.getElementById('start-settings').addEventListener('click', function() {
      this.closeStart();
      if (window.openApp) window.openApp('settings');
    }.bind(this));

    document.getElementById('start-lock').addEventListener('click', function() {
      this.closeStart();
      this._lock();
    }.bind(this));

    document.getElementById('start-logout').addEventListener('click', function() {
      this.closeStart();
      this._logout();
    }.bind(this));
  }

  _filterApps(q) {
    var items = document.querySelectorAll('#start-menu .start-app-item');
    items.forEach(function(item) {
      var name = item.querySelector('.sai-name').textContent.toLowerCase();
      item.style.display = name.includes(q.toLowerCase()) ? 'flex' : 'none';
    });
  }

  toggleStart() {
    if (this.startOpen) {
      this.closeStart();
    } else {
      this.openStart();
    }
  }

  openStart() {
    this.startOpen = true;
    document.getElementById('start-menu').classList.remove('hidden');
    this._populateApps();
    document.getElementById('start-search').focus();
  }

  closeStart() {
    this.startOpen = false;
    document.getElementById('start-menu').classList.add('hidden');
    document.getElementById('start-search').value = '';
    this._filterApps('');
  }

  _populateApps() {
    var container = document.getElementById('start-apps');
    var apps = [
      { id: 'fileManager', name: 'File Manager', icon: 'fas fa-folder', color: '#007aff' },
      { id: 'browser', name: 'Browser', icon: 'fas fa-globe', color: '#34c759' },
      { id: 'textEditor', name: 'Text Editor', icon: 'fas fa-file-alt', color: '#ff9500' },
      { id: 'terminal', name: 'Terminal', icon: 'fas fa-terminal', color: '#5856d6' },
      { id: 'calculator', name: 'Calculator', icon: 'fas fa-calculator', color: '#ff3b30' },
      { id: 'musicPlayer', name: 'Music', icon: 'fas fa-music', color: '#667eea' },
      { id: 'notes', name: 'Notes', icon: 'fas fa-sticky-note', color: '#00e5bf' },
      { id: 'settings', name: 'Settings', icon: 'fas fa-cog', color: '#5ac8fa' }
    ];

    container.innerHTML = '';
    apps.forEach(function(a) {
      var el = document.createElement('div');
      el.className = 'start-app-item';
      el.innerHTML = '<div class="sai-icon" style="background:' + a.color + '"><i class="' + a.icon + '"></i></div><span class="sai-name">' + a.name + '</span>';
      el.addEventListener('click', function() {
        this.closeStart();
        if (window.openApp) window.openApp(a.id);
      }.bind(this));
      container.appendChild(el);
    }.bind(this));

    var user = window.auth ? window.auth.getCurrentUser() : null;
    if (user) {
      var nameEl = document.getElementById('start-user-name');
      if (nameEl) nameEl.textContent = user.username;
    }
  }

  _setupTray() {
    document.getElementById('menubar-notif').addEventListener('click', function() {
      if (window.notificationManager) window.notificationManager.clearAll();
    });
  }

  _renderDock() {
    var dock = document.getElementById('dock');
    var apps = [
      { id: 'fileManager', name: 'Finder', icon: 'fas fa-folder', color: '#007aff' },
      { id: 'browser', name: 'Safari', icon: 'fas fa-globe', color: '#34c759' },
      { id: 'textEditor', name: 'Notes', icon: 'fas fa-file-alt', color: '#ff9500' },
      { id: 'terminal', name: 'Terminal', icon: 'fas fa-terminal', color: '#5856d6' },
      { id: 'calculator', name: 'Calc', icon: 'fas fa-calculator', color: '#ff3b30' },
      { id: 'musicPlayer', name: 'Music', icon: 'fas fa-music', color: '#667eea' },
      { id: 'notes', name: 'Notes', icon: 'fas fa-sticky-note', color: '#00e5bf' },
      { id: 'settings', name: 'Settings', icon: 'fas fa-cog', color: '#5ac8fa' }
    ];

    dock.innerHTML = '';
    apps.forEach(function(a) {
      var el = document.createElement('div');
      el.className = 'dock-item';
      el.dataset.appId = a.id;
      el.innerHTML = '<div class="dock-icon" style="background:' + a.color + '"><i class="' + a.icon + '"></i></div><div class="dock-label">' + a.name + '</div>';
      el.addEventListener('click', function() {
        if (window.openApp) window.openApp(a.id);
      });
      el.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        var w = window.wm ? window.wm.getWindowsByApp(a.id) : [];
        if (w.length > 0) {
          if (w[0].state === 'minimized') window.wm.restore(w[0].id);
          else window.wm.minimize(w[0].id);
        }
      });
      dock.appendChild(el);
    });

    // divider + trash
    var div = document.createElement('div');
    div.className = 'dock-divider';
    dock.appendChild(div);

    var trash = document.createElement('div');
    trash.className = 'dock-item';
    trash.innerHTML = '<div class="dock-icon" style="background:rgba(0,0,0,0.08);color:var(--dim);border:1px solid var(--border)"><i class="fas fa-trash"></i></div><div class="dock-label">Trash</div>';
    dock.appendChild(trash);
  }

  _updateDock() {
    var dock = document.getElementById('dock');
    if (!dock) return;
    var items = dock.querySelectorAll('.dock-item');
    items.forEach(function(item) {
      var appId = item.dataset.appId;
      if (!appId) return;
      var wins = window.wm ? window.wm.getWindowsByApp(appId) : [];
      item.classList.toggle('active', wins.length > 0);
    });
  }

  update() {
    this._updateDock();
    // update the title in the menu bar
    var titleEl = document.getElementById('menubar-title');
    var activeId = window.wm ? window.wm.getActiveId() : null;
    var activeWin = activeId ? window.wm.getWindow(activeId) : null;
    if (titleEl) {
      titleEl.textContent = activeWin ? activeWin.title : '';
    }


  }

  _lock() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('os-container').classList.add('hidden');
  }

  _logout() {
    if (window.auth) window.auth.logout();
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('os-container').classList.add('hidden');
    location.reload();
  }
}

window.taskbar = new Taskbar();
