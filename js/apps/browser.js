/*
 * browser.js — web browser app (demo mode)
 *
 * okay so here's the thing: i really wanted to have a real
 * browser with iframes that load actual websites. but every
 * major site (google, youtube, github) blocks iframe loading
 * with X-Frame-Options headers. there's no way around this
 * without a proxy server, which defeats the "no server" goal.
 *
 * so instead it shows a demo page that looks like the site
 * loaded. it has tabs, bookmarks, forward/back navigation,
 * and a new tab page with quick links. the bookmarks persist
 * in localStorage.
 *
 * clicking "Open in System Browser" actually opens the real
 * URL in a new tab. so it's not completely useless!
 *
 * TODO: add a "reader mode" that fetches text content
 * TODO: implement via CORS proxy? might be too complex
 */

class BrowserApp {
  constructor() {
    this.tabs = [];
    this.activeTab = null;
    this.bookmarks = [];
  }

  open(winId, body) {
    try {
      var saved = localStorage.getItem('avenix_browser_bookmarks') || localStorage.getItem('nullos_browser_bookmarks');
      if (saved) this.bookmarks = JSON.parse(saved);
    } catch (e) {}

    body.innerHTML = '';
    var c = document.createElement('div');
    c.className = 'app-container';

    c.innerHTML =
      '<div class="browser-tabs" id="browser-tabs"></div>' +
      '<div class="browser-nav">' +
        '<button id="browser-back" title="Back"><i class="fas fa-arrow-left"></i></button>' +
        '<button id="browser-forward" title="Forward"><i class="fas fa-arrow-right"></i></button>' +
        '<button id="browser-refresh" title="Refresh"><i class="fas fa-sync-alt"></i></button>' +
        '<button id="browser-home" title="Home"><i class="fas fa-home"></i></button>' +
        '<input type="text" id="browser-url" class="url-bar" placeholder="Enter a URL...">' +
        '<button id="browser-go" title="Go"><i class="fas fa-arrow-right"></i></button>' +
        '<button id="browser-bookmark" title="Bookmark"><i class="far fa-star"></i></button>' +
      '</div>' +
      '<div class="browser-bookmarks-bar" id="browser-bookmarks-bar"></div>' +
      '<div class="browser-content" id="browser-content"></div>';

    body.appendChild(c);
    this._bindEvents();
    this._addTab();
  }

  _bindEvents() {
    var self = this;
    document.getElementById('browser-go').addEventListener('click', function () { self._navigate(); });
    document.getElementById('browser-url').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') self._navigate();
    });
    document.getElementById('browser-back').addEventListener('click', function () { self._goBack(); });
    document.getElementById('browser-forward').addEventListener('click', function () { self._goForward(); });
    document.getElementById('browser-refresh').addEventListener('click', function () { self._refresh(); });
    document.getElementById('browser-home').addEventListener('click', function () { self._goHome(); });
    document.getElementById('browser-bookmark').addEventListener('click', function () { self._toggleBookmark(); });
  }

  _addTab(url) {
    var id = 'btab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    var tab = {
      id: id,
      url: url || '',
      title: url ? this._hostname(url) : 'New Tab',
      history: [],
      historyIdx: -1
    };
    this.tabs.push(tab);
    this._renderTabs();
    this._activateTab(id);
    if (url) this._navigateTo(url);
  }

  _activateTab(id) {
    this.activeTab = id;
    this._renderTabs();

    var tab = null;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === id) { tab = this.tabs[i]; break; }
    }

    if (tab) {
      document.getElementById('browser-url').value = tab.url || '';
      this._updateBookmarkIcon();
    }

    var content = document.getElementById('browser-content');
    content.innerHTML = '';

    if (tab && tab.url) {
      this._renderDemoPage(content, tab);
    } else {
      this._renderNewTab(content);
    }
  }

  _renderNewTab(content) {
    var bmHtml = '';
    if (this.bookmarks.length > 0) {
      bmHtml = this.bookmarks
        .map(function (b) {
          return '<div class="bookmark-item" style="padding:8px 16px;border-radius:8px;background:rgba(255,255,255,0.04);font-size:13px" data-url="' +
            b.url + '"><i class="fas fa-bookmark" style="color:var(--accent)"></i> ' +
            (b.title || b.url) + '</div>';
        })
        .join('');
    } else {
      bmHtml = '<div style="color:var(--dim);font-size:13px">No bookmarks yet</div>';
    }

    content.innerHTML =
      '<div style="flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;padding:40px">' +
      '<div style="font-size:64px;color:var(--accent);opacity:0.5;margin-bottom:16px"><i class="fas fa-compass"></i></div>' +
      '<div style="display:flex;width:100%;max-width:480px;gap:8px;margin-bottom:24px">' +
      '<input type="text" id="ntab-search" placeholder="Enter a URL..." style="flex:1;padding:12px 16px;font-size:15px;border-radius:8px">' +
      '<button id="ntab-go" style="padding:12px 20px;background:var(--accent);color:#fff;border-radius:8px;font-size:15px"><i class="fas fa-arrow-right"></i></button>' +
      '</div>' +
      '<div style="display:flex;gap:24px;flex-wrap:wrap;justify-content:center;max-width:480px">' +
      bmHtml +
      '</div>' +
      '</div>';

    var self = this;
    var searchInput = document.getElementById('ntab-search');
    if (searchInput) {
      searchInput.focus();
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          document.getElementById('browser-url').value = searchInput.value;
          self._navigate();
        }
      });
    }

    var goBtn = document.getElementById('ntab-go');
    if (goBtn) {
      goBtn.addEventListener('click', function () {
        document.getElementById('browser-url').value = searchInput ? searchInput.value : '';
        self._navigate();
      });
    }

    var bmItems = content.querySelectorAll('.bookmark-item');
    for (var i = 0; i < bmItems.length; i++) {
      (function (el) {
        el.addEventListener('click', function () {
          self._navigateTo(el.dataset.url);
        });
      })(bmItems[i]);
    }
  }

  _renderDemoPage(content, tab) {
    var url = tab.url;
    var host = this._hostname(url);
    var displayUrl = url.length > 50 ? url.substring(0, 50) + '...' : url;

    // mock browser page — looks like a real browser window
    content.innerHTML =
      '<div style="flex:1;display:flex;flex-direction:column;background:#fff;color:#333">' +
        '<div style="background:#f0f0f0;padding:12px 16px;border-bottom:1px solid #ddd;display:flex;align-items:center;gap:12px">' +
          '<div style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></div>' +
          '<div style="width:12px;height:12px;border-radius:50%;background:#febc2e"></div>' +
          '<div style="width:12px;height:12px;border-radius:50%;background:#28c840"></div>' +
          '<div style="flex:1;background:#fff;border:1px solid #ddd;border-radius:6px;padding:6px 12px;font-size:12px;color:#666;text-align:center;max-width:400px;margin:0 auto">' + displayUrl + '</div>' +
        '</div>' +
        '<div style="flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;padding:40px;gap:12px">' +
          '<div style="font-size:48px;color:#ccc"><i class="fas fa-globe"></i></div>' +
          '<div style="font-size:20px;font-weight:600;color:#333">' + host + '</div>' +
          '<div style="font-size:13px;color:#999">Demo Browser — page preview not available</div>' +
          '<div style="display:flex;gap:8px;margin-top:8px">' +
            '<button id="demo-reopen" style="padding:8px 20px;background:#6c5ce7;color:#fff;border-radius:6px;font-size:13px;border:none;cursor:pointer"><i class="fas fa-external-link-alt"></i> Open in System Browser</button>' +
            '<button id="demo-back" style="padding:8px 20px;background:#eee;color:#333;border-radius:6px;font-size:13px;border:none;cursor:pointer"><i class="fas fa-arrow-left"></i> Back</button>' +
          '</div>' +
          '<div style="margin-top:16px;padding:16px;background:#f5f5f5;border-radius:8px;max-width:400px;width:100%">' +
            '<div style="font-size:13px;font-weight:600;color:#555;margin-bottom:8px">Quick Links</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px">' +
              '<span style="padding:4px 12px;background:#e8e8e8;border-radius:4px;font-size:12px;color:#666">google.com</span>' +
              '<span style="padding:4px 12px;background:#e8e8e8;border-radius:4px;font-size:12px;color:#666">youtube.com</span>' +
              '<span style="padding:4px 12px;background:#e8e8e8;border-radius:4px;font-size:12px;color:#666">github.com</span>' +
              '<span style="padding:4px 12px;background:#e8e8e8;border-radius:4px;font-size:12px;color:#666">wikipedia.org</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var self = this;
    document.getElementById('demo-reopen').addEventListener('click', function () {
      window.open(url, '_blank');
      window.showToast('Opened in system browser', 'info');
    });
    document.getElementById('demo-back').addEventListener('click', function () {
      self._goBack();
    });
  }

  _navigate() {
    var input = document.getElementById('browser-url');
    var url = input.value.trim();
    if (!url) return;

    if (url.indexOf('.') !== -1 && url.indexOf(' ') === -1) {
      if (url.indexOf('http://') !== 0 && url.indexOf('https://') !== 0) {
        url = 'https://' + url;
      }
    } else {
      // treat as search query
      url = 'https://www.google.com/search?q=' + encodeURIComponent(url);
    }

    this._navigateTo(url);
  }

  _navigateTo(url) {
    var self = this;
    var tab = null;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === self.activeTab) { tab = this.tabs[i]; break; }
    }
    if (!tab) return;

    tab.history = tab.history.slice(0, tab.historyIdx + 1);
    tab.history.push(url);
    tab.historyIdx = tab.history.length - 1;
    tab.url = url;

    try {
      tab.title = this._hostname(url);
    } catch (e) {
      tab.title = url;
    }

    document.getElementById('browser-url').value = url;
    this._renderTabs();
    this._updateBookmarkIcon();
    this._renderBookmarks();
    this._activateTab(this.activeTab);
  }

  _hostname(url) {
    try {
      var u = new URL(url);
      return u.hostname.replace('www.', '');
    } catch (e) {
      return url.substring(0, 30);
    }
  }

  _goBack() {
    var self = this;
    var tab = null;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === self.activeTab) { tab = this.tabs[i]; break; }
    }
    if (!tab || tab.historyIdx <= 0) return;
    tab.historyIdx--;
    this._navigateTo(tab.history[tab.historyIdx]);
  }

  _goForward() {
    var self = this;
    var tab = null;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === self.activeTab) { tab = this.tabs[i]; break; }
    }
    if (!tab || tab.historyIdx >= tab.history.length - 1) return;
    tab.historyIdx++;
    this._navigateTo(tab.history[tab.historyIdx]);
  }

  _refresh() {
    var self = this;
    var tab = null;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === self.activeTab) { tab = this.tabs[i]; break; }
    }
    if (tab && tab.url) {
      this._activateTab(this.activeTab);
    }
  }

  _goHome() {
    document.getElementById('browser-url').value = 'https://www.google.com';
    this._navigateTo('https://www.google.com');
  }

  _renderTabs() {
    var container = document.getElementById('browser-tabs');
    if (!container) return;
    container.innerHTML = '';

    var self = this;

    for (var i = 0; i < this.tabs.length; i++) {
      var tab = this.tabs[i];
      (function (t) {
        var el = document.createElement('div');
        el.className = 'browser-tab' + (t.id === self.activeTab ? ' active' : '');
        el.innerHTML =
          '<span>' + t.title.substring(0, 20) + '</span><span class="tab-close" data-id="' +
          t.id + '"><i class="fas fa-times"></i></span>';

        el.addEventListener('click', function (e) {
          if (!e.target.closest('.tab-close')) self._activateTab(t.id);
        });

        var closeBtn = el.querySelector('.tab-close');
        closeBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          self._closeTab(t.id);
        });

        container.appendChild(el);
      })(tab);
    }

    var newBtn = document.createElement('div');
    newBtn.className = 'browser-tab';
    newBtn.innerHTML = '<i class="fas fa-plus"></i>';
    newBtn.addEventListener('click', function () { self._addTab(); });
    container.appendChild(newBtn);
  }

  _closeTab(id) {
    var idx = -1;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return;
    this.tabs.splice(idx, 1);

    if (this.tabs.length === 0) {
      this._addTab();
    } else if (this.activeTab === id) {
      var next = Math.min(idx, this.tabs.length - 1);
      this._activateTab(this.tabs[next].id);
    } else {
      this._renderTabs();
    }
  }

  _toggleBookmark() {
    var self = this;
    var tab = null;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === self.activeTab) { tab = this.tabs[i]; break; }
    }
    if (!tab || !tab.url) return;

    var idx = -1;
    for (var i = 0; i < this.bookmarks.length; i++) {
      if (this.bookmarks[i].url === tab.url) { idx = i; break; }
    }

    if (idx >= 0) {
      this.bookmarks.splice(idx, 1);
      window.showToast('Bookmark removed', 'info');
    } else {
      this.bookmarks.push({ url: tab.url, title: tab.title });
      window.showToast('Bookmark added', 'success');
    }

    try {
      localStorage.setItem('avenix_browser_bookmarks', JSON.stringify(this.bookmarks));
    } catch (e) {}

    this._updateBookmarkIcon();
    this._renderBookmarks();
  }

  _updateBookmarkIcon() {
    var self = this;
    var tab = null;
    for (var i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].id === self.activeTab) { tab = this.tabs[i]; break; }
    }
    var icon = document.querySelector('#browser-bookmark i');
    if (icon && tab) {
      var found = false;
      for (var i = 0; i < this.bookmarks.length; i++) {
        if (this.bookmarks[i].url === tab.url) { found = true; break; }
      }
      icon.className = found ? 'fas fa-star' : 'far fa-star';
    }
  }

  _renderBookmarks() {
    var bar = document.getElementById('browser-bookmarks-bar');
    if (!bar) return;
    bar.innerHTML = '';

    var self = this;
    for (var i = 0; i < this.bookmarks.length; i++) {
      (function (bm) {
        var el = document.createElement('div');
        el.className = 'bookmark-item';
        el.innerHTML =
          '<i class="fas fa-bookmark" style="font-size:10px;color:var(--accent)"></i> ' +
          (bm.title || bm.url).substring(0, 18);

        el.addEventListener('click', function () {
          self._navigateTo(bm.url);
        });
        bar.appendChild(el);
      })(this.bookmarks[i]);
    }
  }
}

window.browserApp = new BrowserApp();
