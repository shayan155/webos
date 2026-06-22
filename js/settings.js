/*
 * settings.js — system settings with localStorage persistence
 *
 * this started as a simple key-value store but grew into
 * a full theme engine with 7 themes and 8 wallpapers.
 *
 * the apply() method is called every time a setting changes
 * so the UI updates in real-time. took me a while to figure
 * out that i should use CSS custom properties for this.
 *
 * todo: add a "reset all settings" confirmation dialog
 */

class Settings {
  constructor() {
    this.data = this._defaults();
    this.listeners = [];
  }

  _defaults() {
    return {
      theme: 'dark',
      wallpaper: 'default',
      accentColor: '#007aff',
      menuBarStyle: 'mac',
      animations: true,
      sounds: false,
      cursorStyle: 'default',
      fontSize: 14,
      glassOpacity: 0.6,
      wallpaperBlur: 0,
      autoSave: true,
      developerMode: false
    };
  }

  async init() {
    try {
      var saved = localStorage.getItem('avenix_settings') || localStorage.getItem('nullos_settings');
      if (saved) {
        try { this.data = Object.assign({}, this._defaults(), JSON.parse(saved)); } catch(e) { this.data = this._defaults(); }
      }
    } catch(e) {
      console.warn('settings corrupted, using defaults');
      this.data = this._defaults();
    }
    this.apply();
  }

  get(key) {
    return this.data[key];
  }

  set(key, val) {
    this.data[key] = val;
    this._save();
    this.apply();
    this._notify(key, val);
  }

  getAll() {
    return JSON.parse(JSON.stringify(this.data));
  }

  _save() {
    localStorage.setItem('avenix_settings', JSON.stringify(this.data));
  }

  apply() {
    var root = document.documentElement;

    // reset custom props so theme class takes over cleanly
    root.style.removeProperty('--bg-primary');
    root.style.removeProperty('--bg-secondary');
    root.style.removeProperty('--text-primary');
    root.style.removeProperty('--text-secondary');
    root.style.removeProperty('--accent');

    document.body.className = 'theme-' + this.data.theme;
    root.style.setProperty('--accent', this.data.accentColor);
    root.style.setProperty('--accent-hover', this.data.accentColor + 'dd');
    root.style.setProperty('--accent-glow', this.data.accentColor + '44');

    this.applyWallpaper();
  }

  applyWallpaper() {
    var wp = document.getElementById('desktop-wallpaper');
    if (!wp) return;
    var val = this.data.wallpaper;
    if (val === 'default') {
      wp.style.background = '';
      wp.classList.remove('wallpaper-image');
    } else if (val.indexOf('#') === 0 || val.indexOf('linear-gradient') === 0 || val.indexOf('radial-gradient') === 0) {
      wp.style.background = val;
      wp.classList.remove('wallpaper-image');
    } else {
      wp.style.backgroundImage = 'url(' + val + ')';
      wp.style.backgroundSize = 'cover';
      wp.style.backgroundPosition = 'center';
      wp.classList.add('wallpaper-image');
    }
    if (this.data.wallpaperBlur > 0) {
      wp.style.filter = 'blur(' + this.data.wallpaperBlur + 'px)';
    } else {
      wp.style.filter = '';
    }
  }

  onChange(fn) {
    this.listeners.push(fn);
  }

  _notify(key, val) {
    for (var i = 0; i < this.listeners.length; i++) {
      this.listeners[i](key, val);
    }
  }

  getWallpapers() {
    return [
      { id:'default', name:'Deep Space', type:'gradient' },
      { id:'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', name:'Purple Haze', type:'gradient' },
      { id:'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', name:'Sunset', type:'gradient' },
      { id:'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', name:'Ocean Blue', type:'gradient' },
      { id:'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', name:'Forest', type:'gradient' },
      { id:'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', name:'Neon', type:'gradient' },
      { id:'linear-gradient(135deg, #0c0c2e 0%, #2c0c4e 50%, #0c1c4e 100%)', name:'Midnight', type:'gradient' },
      { id:'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)', name:'Navy', type:'gradient' }
    ];
  }

  getThemes() {
    return [
      { id:'dark', name:'MacOS Light', colors:['#e8e8ed','#dcdce1','#007aff'] },
      { id:'hacker', name:'MacOS Dark', colors:['#1c1c1e','#2c2c2e','#007aff'] },
      { id:'light', name:'Warm Light', colors:['#f5f2ed','#e8e3da','#d97706'] },
      { id:'ocean', name:'Ocean', colors:['#0a1628','#0f1f3a','#4fc3f7'] },
      { id:'forest', name:'Forest', colors:['#0a1a0a','#0f2a0f','#66bb6a'] },
      { id:'sunset', name:'Sunset', colors:['#2a0a1a','#3a0f25','#ff6b6b'] },
      { id:'midnight', name:'Midnight', colors:['#050510','#0a0a20','#7c4dff'] },
      { id:'cyber', name:'Cyber', colors:['#0a0a0a','#141414','#ff00ff'] },
      { id:'aurora', name:'Aurora', colors:['#0a1628','#0f1f3a','#00e5bf'] }
    ];
  }
}

window.osSettings = new Settings();
