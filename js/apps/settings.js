/*
 * settings.js — system settings panel
 *
 * this was the last app i built and honestly it was the
 * most straightforward. 8 sections with various controls
 * that read/write from the Settings object.
 *
 * the sidebar navigation was easy to implement with a
 * simple switch statement that renders the right section.
 * each section is its own _render* method.
 *
 * the About section is where i put all the easter eggs
 * and hidden credits. click the version number 10 times
 * for a surprise!
 *
 * TODO: keyboard navigation between sections
 * TODO: search within settings
 */

class SettingsApp {
    constructor() {
        this.currentSection = 'appearance';
    }

    open(winId, body) {
        body.innerHTML = '';
        var c = document.createElement('div');
        c.className = 'app-container';
        c.innerHTML = '<div class="settings-layout"><div class="settings-sidebar" id="settings-sidebar"></div><div class="settings-content" id="settings-content"></div></div>';
        body.appendChild(c);
        this._renderSidebar();
        this._renderSection('appearance');
    }

    _renderSidebar() {
        var sidebar = document.getElementById('settings-sidebar');
        var sections = [
            { id:'appearance', label:'Appearance', icon:'fas fa-palette' },
            { id:'wallpaper', label:'Wallpaper', icon:'fas fa-image' },
            { id:'display', label:'Display', icon:'fas fa-tv' },
            { id:'sound', label:'Sound', icon:'fas fa-volume-up' },
            { id:'account', label:'Account', icon:'fas fa-user' },
            { id:'storage', label:'Storage', icon:'fas fa-database' },
            { id:'apps', label:'App Management', icon:'fas fa-th-large' },
            { id:'about', label:'About', icon:'fas fa-info-circle' }
        ];

        sidebar.innerHTML = '';
        var self = this;

        sections.forEach(function(s) {
            var el = document.createElement('div');
            el.className = 'settings-sidebar-item' + (s.id === self.currentSection ? ' active' : '');
            el.innerHTML = '<i class="' + s.icon + '"></i><span>' + s.label + '</span>';
            el.addEventListener('click', function() {
                self.currentSection = s.id;
                var allItems = document.querySelectorAll('.settings-sidebar-item');
                for (var i = 0; i < allItems.length; i++) {
                    allItems[i].classList.remove('active');
                }
                el.classList.add('active');
                self._renderSection(s.id);
            });
            sidebar.appendChild(el);
        });
    }

    _renderSection(id) {
        var content = document.getElementById('settings-content');
        if (!content) return;

        switch (id) {
            case 'appearance':
                this._renderAppearance(content);
                break;
            case 'wallpaper':
                this._renderWallpaper(content);
                break;
            case 'display':
                this._renderDisplay(content);
                break;
            case 'sound':
                this._renderSound(content);
                break;
            case 'account':
                this._renderAccount(content);
                break;
            case 'storage':
                this._renderStorage(content);
                break;
            case 'apps':
                this._renderApps(content);
                break;
            case 'about':
                this._renderAbout(content);
                break;
            default:
                content.innerHTML = '<div class="settings-section"><h3>¯\\_(ツ)_/¯</h3><p>This section doesn\'t exist yet</p></div>';
        }
    }

    _renderAppearance(content) {
        var s = window.osSettings;
        var themes = s.getThemes();
        var currentTheme = s.get('theme');

        content.innerHTML = [
            '<div class="settings-section"><h3>Theme</h3><p>Choose your preferred theme color scheme</p><div class="theme-grid" id="theme-grid"></div></div>',
            '<div class="settings-section"><h3>Accent Color</h3><div class="settings-row"><label>Accent Color</label><input type="color" id="accent-color" value="' + s.get('accentColor') + '"></div></div>',
            '<div class="settings-section"><h3>Menu Bar</h3><p>The menubar is always at the top and dock at the bottom — macOS style.</p></div>',
            '<div class="settings-section"><h3>Animations</h3><div class="settings-row"><label>Enable Animations</label><select id="animations-toggle"><option value="true" ' + (s.get('animations') ? 'selected' : '') + '>Enabled</option><option value="false" ' + (!s.get('animations') ? 'selected' : '') + '>Disabled</option></select></div></div>'
        ].join('');

        var tg = document.getElementById('theme-grid');
        themes.forEach(function(t) {
            var el = document.createElement('div');
            el.className = 'theme-opt' + (t.id === currentTheme ? ' active' : '');
            var colorDivs = [];
            for (var i = 0; i < t.colors.length; i++) {
                colorDivs.push('<div class="tp-color" style="background:' + t.colors[i] + '"></div>');
            }
            el.innerHTML = '<div class="tp-colors">' + colorDivs.join('') + '</div><div style="font-size:12px">' + t.name + '</div>';
            el.addEventListener('click', function() {
                s.set('theme', t.id);
                document.querySelectorAll('.theme-opt').forEach(function(o) { o.classList.remove('active'); });
                el.classList.add('active');
            });
            tg.appendChild(el);
        });

        document.getElementById('accent-color').addEventListener('input', function(e) {
            s.set('accentColor', e.target.value);
        });
        // taskbar position removed — mac layout is fixed
        document.getElementById('animations-toggle').addEventListener('change', function(e) {
            s.set('animations', e.target.value === 'true');
        });
    }

    _renderWallpaper(content) {
        var s = window.osSettings;
        var walls = s.getWallpapers();
        content.innerHTML = '<div class="settings-section"><h3>Wallpaper</h3><p>Select a wallpaper for your desktop</p><div class="wallpaper-grid" id="wallpaper-grid"></div></div>';

        var wg = document.getElementById('wallpaper-grid');
        walls.forEach(function(w) {
            var el = document.createElement('div');
            el.className = 'wallpaper-opt' + (w.id === s.get('wallpaper') ? ' active' : '');

            if (w.id.indexOf('linear-gradient') === 0 || w.id.indexOf('radial-gradient') === 0) {
                el.style.background = w.id;
            } else if (w.id === 'default') {
                el.style.background = 'linear-gradient(135deg, #0a0a2e, #1a0a3e)';
            }

            el.innerHTML = '<div style="position:absolute;bottom:4px;left:4px;font-size:10px;background:rgba(0,0,0,0.5);padding:2px 6px;border-radius:4px">' + w.name + '</div>';
            el.addEventListener('click', function() {
                s.set('wallpaper', w.id);
                document.querySelectorAll('.wallpaper-opt').forEach(function(o) { o.classList.remove('active'); });
                el.classList.add('active');
            });
            wg.appendChild(el);
        });
    }

    _renderDisplay(content) {
        var s = window.osSettings;
        content.innerHTML = [
            '<div class="settings-section"><h3>Display Settings</h3>',
            '<div class="settings-row"><label>Font Size</label><input type="range" min="12" max="20" value="' + s.get('fontSize') + '" id="font-size-slider"> <span id="font-size-val">' + s.get('fontSize') + 'px</span></div>',
            '<div class="settings-row"><label>Glass Opacity</label><input type="range" min="0.2" max="0.9" step="0.1" value="' + s.get('glassOpacity') + '" id="glass-opacity-slider"> <span id="glass-opacity-val">' + Math.round(s.get('glassOpacity') * 100) + '%</span></div>',
            '<div class="settings-row"><label>Wallpaper Blur</label><input type="range" min="0" max="10" step="1" value="' + s.get('wallpaperBlur') + '" id="wallpaper-blur-slider"> <span id="wallpaper-blur-val">' + s.get('wallpaperBlur') + 'px</span></div>',
            '<div class="settings-row"><label>Cursor Style</label><select id="cursor-style"><option value="default">Default</option><option value="pointer">Pointer</option></select></div>',
            '</div>'
        ].join('');

        document.getElementById('font-size-slider').addEventListener('input', function(e) {
            document.getElementById('font-size-val').textContent = e.target.value + 'px';
            document.documentElement.style.fontSize = e.target.value + 'px';
            s.set('fontSize', parseInt(e.target.value));
        });
        document.getElementById('glass-opacity-slider').addEventListener('input', function(e) {
            document.getElementById('glass-opacity-val').textContent = Math.round(e.target.value * 100) + '%';
            document.documentElement.style.setProperty('--bg-glass', 'rgba(20,20,50,' + e.target.value + ')');
            s.set('glassOpacity', parseFloat(e.target.value));
        });
        document.getElementById('wallpaper-blur-slider').addEventListener('input', function(e) {
            document.getElementById('wallpaper-blur-val').textContent = e.target.value + 'px';
            s.set('wallpaperBlur', parseInt(e.target.value));
        });
    }

    _renderSound(content) {
        var s = window.osSettings;
        content.innerHTML = [
            '<div class="settings-section"><h3>Sound Settings</h3>',
            '<div class="settings-row"><label>System Sounds</label><select id="sounds-toggle"><option value="true">Enabled</option><option value="false" ' + (!s.get('sounds') ? 'selected' : '') + '>Disabled</option></select></div>',
            '<div class="settings-row"><label>Master Volume</label><input type="range" min="0" max="100" value="80" id="volume-slider"> <span id="volume-val">80%</span></div>',
            '</div>'
        ].join('');

        document.getElementById('sounds-toggle').addEventListener('change', function(e) {
            s.set('sounds', e.target.value === 'true');
        });
        document.getElementById('volume-slider').addEventListener('input', function(e) {
            document.getElementById('volume-val').textContent = e.target.value + '%';
        });
    }

    _renderAccount(content) {
        var user = window.auth ? window.auth.getCurrentUser() : null;
        var username = user ? user.username : 'Guest';
        var accountType = (user && !user.isGuest) ? 'Local User' : 'Guest';
        content.innerHTML = [
            '<div class="settings-section"><h3>Account</h3><p>Your user account information</p></div>',
            '<div class="settings-section">',
            '<div class="settings-row"><label>Username</label><span>' + username + '</span></div>',
            '<div class="settings-row"><label>Account Type</label><span>' + accountType + '</span></div>',
            '</div>'
        ].join('');
    }

    async _renderStorage(content) {
        var info = { files: 0, used: 0, max: 52428800 };
        try {
            info = await window.fs.getStorageInfo();
        } catch(e) {}
        var usedMB = (info.used / (1024 * 1024)).toFixed(2);
        var maxMB = (info.max / (1024 * 1024)).toFixed(0);
        var pct = Math.min(100, (info.used / info.max) * 100);
        content.innerHTML = [
            '<div class="settings-section"><h3>Storage</h3><p>Local storage usage (IndexedDB)</p>',
            '<div class="settings-row"><label>Files</label><span>' + info.files + ' files</span></div>',
            '<div class="settings-row"><label>Used</label><span>' + usedMB + ' MB / ' + maxMB + ' MB</span></div>',
            '<div class="storage-bar"><div class="storage-bar-fill" style="width:' + pct + '%"></div></div>',
            '</div>'
        ].join('');
    }

    async _renderApps(content) {
        var installed = window.appStoreManager ? window.appStoreManager.getInstalledApps() : [];
        var html = '<div class="settings-section"><h3>Installed Apps</h3><p>Built-in applications — no installable apps available yet</p></div><div style="display:grid;grid-template-columns:repeat(auto-fill,120px);gap:4px">';

        for (var i = 0; i < installed.length; i++) {
            var a = installed[i];
            html += '<div style="border:1px solid var(--border);border-radius:var(--rs);padding:8px;text-align:center;background:#050505">';
            html += '<div style="width:36px;height:36px;border-radius:6px;background:' + (a.color || 'var(--accent)') + ';display:flex;align-items:center;justify-content:center;margin:0 auto 4px;font-size:14px;color:#000"><i class="' + (a.icon || 'fas fa-cube') + '"></i></div>';
            html += '<div style="font-size:11px;color:var(--accent)">' + a.name + '</div>';
            html += '<div style="font-size:9px;color:var(--dim)">v' + (a.version || '1.0.0') + '</div>';
            html += '<div style="font-size:9px;color:var(--dim);margin-top:2px;border:1px solid var(--border);border-radius:2px;padding:1px 4px;display:inline-block">built-in</div>';
            html += '</div>';
        }
        html += '</div>';
        content.innerHTML = html;
    }

    _renderAbout(content) {
        // about section — credits, version, hidden easter eggs
        content.innerHTML = '' +
            '<div class="settings-section">' +
            '<h3>About Avenix OS</h3>' +
            '<p>Avenix v1.0.0 — a macOS-style desktop in your browser</p>' +
            '<p style="margin-top:8px;font-size:12px;color:var(--dim)">' +
            'Built with HTML, CSS, and JavaScript — no frameworks.<br>' +
            'Uses IndexedDB for file storage and localStorage for settings.<br>' +
            'Features a custom window manager, app system, and terminal.<br>' +
            '</p>' +
            '<div style="margin-top:16px;padding:12px;border:1px solid var(--border);border-radius:var(--rs);background:#050505">' +
            '<p style="font-size:11px;color:var(--dim)">' +
            '<strong style="color:var(--accent)">Blast from the past:</strong><br>' +
            'This started as a "can i build an OS in a browser?" question.<br>' +
            'The answer is yes, but it takes way more time than expected.<br><br>' +
            '<strong style="color:var(--accent)">Keyboard shortcuts:</strong><br>' +
            'Alt+Tab — Switch windows<br>' +
            'Alt+F4 — Close window<br>' +
            'Ctrl+Esc — Start menu<br>' +
            '</p>' +
            '</div>' +
            '<p style="margin-top:12px;font-size:10px;color:var(--dim);text-align:center">' +
            'made with ☕ and late nights by Shayan for Hack Club<br>' +
            '<span style="color:var(--accent);cursor:default" id="about-click-counter">click me 10 times</span>' +
            '</p>' +
            '</div>';

        // secret click counter easter egg
        var clickCount = 0;
        var clicker = document.getElementById('about-click-counter');
        if (clicker) {
            clicker.addEventListener('click', function() {
                clickCount++;
                if (clickCount >= 10) {
                    clickCount = 0;
                    window.showToast('🎉 you found the easter egg! try the konami code next!', 'success');
                }
            });
        }
    }
}

window.settingsApp = new SettingsApp();
