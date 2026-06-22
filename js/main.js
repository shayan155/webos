/*
 * main.js — the bootloader for Avenix OS
 * 
 * this is where everything starts. the DOMContentLoaded event
 * kicks off the login screen, and if you have an account or
 * use guest mode, it boots the whole OS into the browser.
 *
 * i spent way too long figuring out the order things need
 * to initialize. the filesystem has to be ready BEFORE the
 * settings load because settings saves to indexeddb... wait
 * no it uses localStorage. forget what i said.
 *
 * actual boot order:
 *   1. auth (check if we can restore a session)
 *   2. render login screen
 *   3. on login → bootSystem():
 *      a. fs.ready (wait for indexeddb)
 *      b. osSettings.init() (load from localStorage)
 *      c. desktop.init() (wallpaper, icons)
 *      d. taskbar.init() (start menu, clock, tray)
 *      e. wm.init() (window manager — most of this is empty)
 *      f. keyboardManager.init() (keyboard shortcuts)
 *      g. notificationManager.init() (notification system)
 *   4. show welcome message
 */

function showToast(msg, type) {
    type = type || 'info';
    var container = document.getElementById('toast-container');
    var el = document.createElement('div');
    el.className = 'toast ' + type;
    var icons = { success:'fas fa-check-circle', error:'fas fa-exclamation-circle', warning:'fas fa-exclamation-triangle', info:'fas fa-info-circle' };
    el.innerHTML = '<i class="' + (icons[type] || icons.info) + '"></i> ' + msg;
    container.appendChild(el);
    setTimeout(function() {
        el.style.opacity = '0';
        el.style.transform = 'translateX(50px)';
        el.style.transition = '0.3s ease';
        setTimeout(function() { el.remove(); }, 300);
    }, 3000);
}
window.showToast = showToast;

// app registry — add new apps here and they show up in the
// start menu, desktop icons, and alt+tab switcher
var appRegistry = {
    fileManager: { name: 'File Manager', icon: 'fas fa-folder', color: '#007aff', class: 'fileManagerApp', method: 'open', defaultWidth: 750, defaultHeight: 500 },
    browser: { name: 'Browser', icon: 'fas fa-globe', color: '#34c759', class: 'browserApp', method: 'open', defaultWidth: 800, defaultHeight: 500 },
    textEditor: { name: 'Text Editor', icon: 'fas fa-file-alt', color: '#ff9500', class: 'textEditorApp', method: 'open', defaultWidth: 700, defaultHeight: 480 },
    terminal: { name: 'Terminal', icon: 'fas fa-terminal', color: '#5856d6', class: 'terminalApp', method: 'open', defaultWidth: 640, defaultHeight: 380 },
    calculator: { name: 'Calculator', icon: 'fas fa-calculator', color: '#ff3b30', class: 'calculatorApp', method: 'open', defaultWidth: 280, defaultHeight: 380 },
    settings: { name: 'Settings', icon: 'fas fa-cog', color: '#5ac8fa', class: 'settingsApp', method: 'open', defaultWidth: 700, defaultHeight: 520 },
    musicPlayer: { name: 'Music Player', icon: 'fas fa-music', color: '#667eea', class: 'musicPlayerApp', method: 'open', defaultWidth: 600, defaultHeight: 420 },
    notes: { name: 'Notes', icon: 'fas fa-sticky-note', color: '#00e5bf', class: 'notesApp', method: 'open', defaultWidth: 650, defaultHeight: 480 }
};

function openApp(appId) {
    var reg = appRegistry[appId];
    if (!reg) { showToast('unknown app: ' + appId, 'error'); return null; }

    // if the app is already open but minimized, restore it
    // instead of opening a second instance
    var all = window.wm ? window.wm.getAllWindows() : [];
    for (var i = 0; i < all.length; i++) {
        if (all[i].appId === appId) {
            if (all[i].state === 'minimized') {
                window.wm.restore(all[i].id);
                return all[i].id;
            }
            window.wm.focus(all[i].id);
            return all[i].id;
        }
    }

    var winId = window.wm.create(appId, reg.name, { width: reg.defaultWidth, height: reg.defaultHeight });
    var body = window.wm.getBody(winId);
    if (body && window[reg.class] && window[reg.class][reg.method]) {
        window[reg.class][reg.method](winId, body);
    }
    return winId;
}
window.openApp = openApp;

async function initLogin() {
    await window.auth.init();
    var loginScreen = document.getElementById('login-screen');
    var osContainer = document.getElementById('os-container');
    var session = window.auth.restoreSession();
    if (session) {
        await bootSystem();
        loginScreen.classList.add('hidden');
        osContainer.classList.remove('hidden');
        return;
    }
    renderLogin();
}

function renderLogin() {
    var userSelect = document.getElementById('user-select');
    var loginForm = document.getElementById('login-form');
    var noUsers = document.getElementById('login-no-users');
    var registerForm = document.getElementById('register-form');
    document.getElementById('login-error').classList.add('hidden');
    document.getElementById('register-error').classList.add('hidden');

    if (!window.auth.hasUsers()) {
        noUsers.classList.remove('hidden');
        userSelect.classList.add('hidden');
        loginForm.classList.add('hidden');
        registerForm.classList.add('hidden');
    } else {
        noUsers.classList.add('hidden');
        var users = window.auth.getUsers();
        userSelect.classList.remove('hidden');
        loginForm.classList.add('hidden');
        registerForm.classList.add('hidden');
        userSelect.innerHTML = '';
        users.forEach(function(u) {
            var btn = document.createElement('button');
            btn.className = 'user-select-btn';
            btn.innerHTML = '<div class="avatar"><i class="' + u.avatar + '"></i></div><div class="info"><div class="name">' + u.username + '</div><div class="type">local account</div></div>';
            btn.addEventListener('click', function() { showLoginForm(u); });
            userSelect.appendChild(btn);
        });
        var guestBtn = document.createElement('button');
        guestBtn.className = 'user-select-btn';
        guestBtn.innerHTML = '<div class="avatar" style="background:#666"><i class="fas fa-user-astronaut"></i></div><div class="info"><div class="name">Guest</div><div class="type">no password needed</div></div>';
        guestBtn.addEventListener('click', async function() {
            window.auth.guestLogin();
            await bootSystem();
            document.getElementById('login-screen').classList.add('hidden');
            document.getElementById('os-container').classList.remove('hidden');
        });
        userSelect.appendChild(guestBtn);
    }

    document.getElementById('create-account-btn').addEventListener('click', function() {
        noUsers.classList.add('hidden');
        registerForm.classList.remove('hidden');
    });
    document.getElementById('guest-login-btn').addEventListener('click', async function() {
        window.auth.guestLogin();
        await bootSystem();
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('os-container').classList.remove('hidden');
    });
    document.getElementById('register-btn').addEventListener('click', function() {
        var u = document.getElementById('reg-username').value.trim();
        var p = document.getElementById('reg-password').value;
        var c = document.getElementById('reg-confirm').value;
        var err = document.getElementById('register-error');
        err.classList.add('hidden');
        if (p !== c) { err.textContent = 'passwords do not match'; err.classList.remove('hidden'); return; }
        try {
            var user = window.auth.createUser(u, p);
            showLoginForm(user);
        } catch(e) { err.textContent = e.message; err.classList.remove('hidden'); }
    });
    document.getElementById('register-back-btn').addEventListener('click', function() { renderLogin(); });
    document.getElementById('login-back-btn').addEventListener('click', function() { renderLogin(); });
}

function showLoginForm(user) {
    document.getElementById('user-select').classList.add('hidden');
    document.getElementById('login-no-users').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('login-username').textContent = user.username;
    document.getElementById('login-avatar').innerHTML = '<i class="' + user.avatar + '"></i>';
    document.getElementById('login-password').value = '';
    document.getElementById('login-error').classList.add('hidden');
    document.getElementById('login-password').focus();

    document.getElementById('password-toggle').addEventListener('click', function() {
        var pwd = document.getElementById('login-password');
        pwd.type = pwd.type === 'password' ? 'text' : 'password';
        document.querySelector('#password-toggle').className = pwd.type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
    });

    document.getElementById('login-btn').onclick = function() {
        try {
            window.auth.login(user.username, document.getElementById('login-password').value);
            bootSystem().then(function() {
                document.getElementById('login-screen').classList.add('hidden');
                document.getElementById('os-container').classList.remove('hidden');
            });
        } catch(e) {
            var err = document.getElementById('login-error');
            err.textContent = e.message;
            err.classList.remove('hidden');
        }
    };
    document.getElementById('login-password').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') document.getElementById('login-btn').click();
    });
}

async function bootSystem() {
    try {
        await window.fs.ready;
        await window.osSettings.init();
        window.desktop.init();
        window.taskbar.init();
        window.wm.init();
        window.keyboardManager.init();
        window.notificationManager.init();

        // initialize easter eggs after everything is loaded
        if (window.easterEggs) window.easterEggs.init();

        // start the matrix rain if user has it enabled
        // (disabled by default — it's a lot for low-end machines)
        // actually it's off by default because i think it'd get annoying
        // window.matrixRain.start({ opacity: 0.08 });

        var user = window.auth.getCurrentUser();
        if (user) {
            var nameEl = document.getElementById('start-user-name');
            if (nameEl) nameEl.textContent = user.username;
            var icon = document.querySelector('.start-user-avatar i');
            if (icon && user.avatar) icon.className = user.avatar;
        }

        showToast('welcome, ' + (user ? user.username : 'user') + '!', 'success');
        setTimeout(function() {
            window.notificationManager.show('Welcome to Avenix OS', 'Try the Terminal — type "help" for commands.', 5000);
        }, 1000);
    } catch(e) {
        console.error('boot error:', e);
        showToast('boot failed: ' + e.message, 'error');
    }
}

document.addEventListener('DOMContentLoaded', function() {
    initLogin();
});
