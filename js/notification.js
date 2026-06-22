/*
 * notification.js — slide-down notification system
 *
 * simple but effective: notifications pop down from the top
 * right corner with a title and message. they auto-dismiss
 * after a configurable duration (default 4 seconds).
 *
 * the badge counter on the tray icon shows how many
 * notifications you haven't clicked/dismissed.
 *
 * clicking the tray bell clears all notifications at once.
 *
 * TODO: add notification history panel (swipe down)
 * TODO: notification sounds (might be annoying though)
 */

class NotificationManager {
  constructor() {
    this.container = document.getElementById('notif-container');
    this.badge = document.getElementById('notif-badge');
    this.count = 0;
  }

  init() {
    // nothing to initialize
  }

  show(title, text, opts) {
    if (!opts) opts = {};
    var duration = opts.duration || 4000;

    var el = document.createElement('div');
    el.className = 'notif-item';
    el.innerHTML = '<div class="notif-title">' + title + '</div><div class="notif-text">' + text + '</div>';

    if (opts.onClick) {
      el.addEventListener('click', opts.onClick);
    }

    this.container.appendChild(el);
    this.count++;
    this._updateBadge();

    // animate out after duration
    setTimeout(function() {
      el.style.opacity = '0';
      el.style.transform = 'translateX(100px)';
      el.style.transition = '0.3s ease';
      setTimeout(function() { el.remove(); }, 300);
    }, duration);
  }

  clearAll() {
    this.container.innerHTML = '';
    this.count = 0;
    this._updateBadge();
  }

  _updateBadge() {
    if (!this.badge) return;
    this.badge.textContent = this.count;
    if (this.count === 0) {
      this.badge.classList.add('hidden');
    } else {
      this.badge.classList.remove('hidden');
    }
  }
}

window.notificationManager = new NotificationManager();
