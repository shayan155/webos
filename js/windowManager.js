/*
 * windowManager.js — the window system
 *
 * this was rewritten like 4 times. the first version used
 * absolute positioning with manual calculations everywhere.
 * the second version tried CSS transforms. the third one
 * attempted a flex-box layout (bad idea).
 *
 * this version keeps it simple: every window is a div with
 * position:absolute, and dragging updates left/top directly.
 * the z-index is managed by a simple counter that increments
 * on every focus() call — keeps focused windows on top.
 *
 * the minimize animation uses CSS scale+opacity transitions
 * because GPU-accelerated properties = smooth 60fps.
 *
 * i spent an embarrassing amount of time getting the resize
 * handle to work with minimum window sizes. the trick was
 * Math.max(300, width) and Math.max(200, height).
 *
 * TODO: add window shake on "not responding" simulation
 */

class WindowManager {
    constructor() {
        this.windows = new Map();
        this.zIndex = 100;
        this.counter = 0;
        this.activeId = null;
        this.container = document.getElementById('windows-container');
    }

    init() {
        // window manager doesn't need startup init
        // all setup happens when create() is called
    }

    create(appId, title, opts) {
        if (!opts) opts = {};
        var id = 'win_' + (this.counter++);
        var win = document.createElement('div');
        win.className = 'window';
        win.id = id;
        win.style.width = (opts.width || 750) + 'px';
        win.style.height = (opts.height || 500) + 'px';
        // offset each new window slightly so they're not stacked
        win.style.left = (80 + (this.counter % 10) * 30) + 'px';
        win.style.top = (40 + (this.counter % 10) * 30) + 'px';
        win.style.zIndex = ++this.zIndex;

        var header = document.createElement('div');
        header.className = 'window-header';

        // using innerHTML for the header dots because it's cleaner
        // than creating 3 elements + appending
        var dotsHtml = '<div class="window-dots">';
        dotsHtml += '<div class="window-dot close" data-action="close" title="Close"></div>';
        dotsHtml += '<div class="window-dot minimize" data-action="minimize" title="Minimize"></div>';
        dotsHtml += '<div class="window-dot maximize" data-action="maximize" title="Maximize"></div>';
        dotsHtml += '</div>';
        header.innerHTML = dotsHtml + '<div class="window-title">' + this._escape(title) + '</div>';

        var body = document.createElement('div');
        body.className = 'window-body';
        body.id = id + '_body';

        var resizeHandle = document.createElement('div');
        resizeHandle.className = 'window-resize-handle';

        win.appendChild(header);
        win.appendChild(body);
        win.appendChild(resizeHandle);
        this._setupEvents(win, header, resizeHandle, id, appId);

        if (opts.maximized) {
            win.classList.add('maximized');
        }

        this.container.appendChild(win);
        this.windows.set(id, {
            id: id,
            appId: appId,
            title: title,
            win: win,
            body: body,
            header: header,
            state: 'normal',
            prevRect: null,
            isMaximized: opts.maximized || false
        });
        this.focus(id);
        this._updateTaskbar();
        return id;
    }

    _escape(s) {
        var d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }

    destroy(id) {
        var w = this.windows.get(id);
        if (!w) return;
        // animate out before removing
        w.win.style.transform = 'scale(0.8)';
        w.win.style.opacity = '0';
        setTimeout(function() {
            w.win.remove();
            this.windows.delete(id);
            if (this.activeId == id) {
                this.activeId = null;
                var remaining = [...this.windows.keys()];
                if (remaining.length) {
                    this.focus(remaining[remaining.length - 1]);
                }
            }
            this._updateTaskbar();
        }.bind(this), 150);
    }

    minimize(id) {
        var w = this.windows.get(id);
        if (!w) return;
        w.state = 'minimized';
        w.win.classList.add('minimized');
        if (this.activeId == id) this.activeId = null;
        this._updateTaskbar();
    }

    restore(id) {
        var w = this.windows.get(id);
        if (!w) return;
        w.state = 'normal';
        w.win.classList.remove('minimized', 'maximized');
        if (w.prevRect) {
            w.win.style.left = w.prevRect.left + 'px';
            w.win.style.top = w.prevRect.top + 'px';
            w.win.style.width = w.prevRect.width + 'px';
            w.win.style.height = w.prevRect.height + 'px';
            w.prevRect = null;
        }
        w.isMaximized = false;
        this.focus(id);
        this._updateTaskbar();
    }

    maximize(id) {
        var w = this.windows.get(id);
        if (!w) return;
        if (w.isMaximized) {
            this.restore(id);
            return;
        }
        // save current position before maximizing
        w.prevRect = {
            left: parseInt(w.win.style.left),
            top: parseInt(w.win.style.top),
            width: parseInt(w.win.style.width),
            height: parseInt(w.win.style.height)
        };
        w.win.classList.remove('snapping-left', 'snapping-right');
        w.win.classList.add('maximized');
        w.win.style.left = '0';
        w.win.style.top = '0';
        w.win.style.width = '100%';
        w.win.style.height = '100%';
        w.isMaximized = true;
        w.state = 'maximized';
        this.focus(id);
        this._updateTaskbar();
    }

    snapLeft(id) {
        var w = this.windows.get(id);
        if (!w) return;
        var wasMaximized = w.isMaximized;
        if (wasMaximized) {
            w.prevRect = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight - 28 };
        }
        w.win.classList.remove('maximized');
        w.win.classList.add('snapping-left');
        w.win.style.left = '0';
        w.win.style.top = '0';
        w.win.style.width = '50%';
        w.win.style.height = '100%';
        w.isMaximized = false;
        w.state = 'snapped';
        this.focus(id);
    }

    snapRight(id) {
        var w = this.windows.get(id);
        if (!w) return;
        var wasMaximized = w.isMaximized;
        if (wasMaximized) {
            w.prevRect = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight - 28 };
        }
        w.win.classList.remove('maximized');
        w.win.classList.add('snapping-right');
        w.win.style.left = '50%';
        w.win.style.top = '0';
        w.win.style.width = '50%';
        w.win.style.height = '100%';
        w.isMaximized = false;
        w.state = 'snapped';
        this.focus(id);
    }

    focus(id) {
        var w = this.windows.get(id);
        if (!w) return;
        if (w.state == 'minimized') {
            this.restore(id);
            return;
        }
        w.win.style.zIndex = ++this.zIndex;
        var prev = this.activeId ? this.windows.get(this.activeId) : null;
        if (prev) {
            prev.win.classList.remove('focused');
        }
        w.win.classList.add('focused');
        this.activeId = id;
        this._updateTaskbar();
        this._triggerFocus(id);
    }

    getBody(id) {
        var w = this.windows.get(id);
        return w ? w.body : null;
    }

    getWindow(id) {
        return this.windows.get(id);
    }

    getActiveId() {
        return this.activeId;
    }

    getAllWindows() {
        return [...this.windows.values()];
    }

    getWindowsByApp(appId) {
        var result = [];
        for (var w of this.windows.values()) {
            if (w.appId === appId) result.push(w);
        }
        return result;
    }

    _triggerFocus(id) {
        var ev = new CustomEvent('window-focus', { detail: { id: id } });
        document.dispatchEvent(ev);
    }

    _setupEvents(win, header, resizeHandle, id, appId) {
        var isDragging = false;
        var isResizing = false;
        var startX, startY, startL, startT, startW, startH;

        // ---- window dragging ----
        header.addEventListener('mousedown', function(e) {
            if (e.target.closest('[data-action]')) return;
            this.focus(id);
            if (win.classList.contains('maximized')) return;
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startL = parseInt(win.style.left);
            startT = parseInt(win.style.top);

            var onMove = function(ev) {
                if (!isDragging) return;
                win.style.left = (startL + ev.clientX - startX) + 'px';
                win.style.top = (startT + ev.clientY - startY) + 'px';
            };
            var onUp = function() {
                isDragging = false;
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
        }.bind(this));

        // double-click header to maximize/restore
        header.addEventListener('dblclick', function() {
            this.maximize(id);
        }.bind(this));

        // window control dots (close, minimize, maximize)
        var dots = header.querySelectorAll('[data-action]');
        for (var i = 0; i < dots.length; i++) {
            dots[i].addEventListener('click', function(action, e) {
                e.stopPropagation();
                if (action == 'close') this.destroy(id);
                else if (action == 'minimize') this.minimize(id);
                else if (action == 'maximize') this.maximize(id);
            }.bind(this, dots[i].dataset.action));
        }

        // ---- window resizing ----
        resizeHandle.addEventListener('mousedown', function(e) {
            e.stopPropagation();
            if (win.classList.contains('maximized')) return;
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startW = win.offsetWidth;
            startH = win.offsetHeight;
            var onMove = function(ev) {
                if (!isResizing) return;
                var w = Math.max(300, startW + ev.clientX - startX);
                var h = Math.max(200, startH + ev.clientY - startY);
                win.style.width = w + 'px';
                win.style.height = h + 'px';
            };
            var onUp = function() {
                isResizing = false;
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
        });

        // click anywhere on the window to focus it
        win.addEventListener('mousedown', function() {
            this.focus(id);
        }.bind(this));
    }

    _updateTaskbar() {
        if (window.taskbar && window.taskbar.update) {
            window.taskbar.update();
        }
    }

    getNextAltTab() {
        var wins = [];
        for (var w of this.windows.values()) {
            if (w.state !== 'minimized') wins.push(w);
        }
        if (!wins.length) return null;
        var idx = wins.findIndex(function(w) { return w.id === this.activeId; }.bind(this));
        return wins[(idx + 1) % wins.length];
    }
}

window.wm = new WindowManager();
