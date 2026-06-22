/*
 * appStore.js — tracks what apps are installed
 *
 * this is kinda simple right now because all apps are
 * built-in. in the future i want to add a real app store
 * where you can install community-made apps.
 *
 * for now it just registers the 6 built-in apps and
 * lets settings display them.
 */

class AppStoreManager {
  constructor() {
    this.installedApps = new Map();
    this.availableApps = [];
  }

  init() {
    var saved = localStorage.getItem('avenix_installed_apps') || localStorage.getItem('nullos_installed_apps');
    if (saved) {
      try {
        var data = JSON.parse(saved);
        for (var i = 0; i < data.length; i++) {
          this.installedApps.set(data[i].id, data[i]);
        }
      } catch(e) {
        // corrupted data — start fresh
        console.warn('app store data corrupted, resetting');
      }
    }
    this._registerDefaults();
  }

  _registerDefaults() {
    var defaults = [
      { id:'fileManager', name:'File Manager', icon:'fas fa-folder', color:'#ffaa00', desc:'Browse and manage files', version:'1.0.0', builtIn:true },
      { id:'browser', name:'Browser', icon:'fas fa-globe', color:'#4fc3f7', desc:'Browse the web (demo)', version:'1.0.0', builtIn:true },
      { id:'textEditor', name:'Text Editor', icon:'fas fa-file-alt', color:'#6c5ce7', desc:'Edit text files', version:'1.0.0', builtIn:true },
      { id:'terminal', name:'Terminal', icon:'fas fa-terminal', color:'#00d68f', desc:'Command line interface', version:'1.0.0', builtIn:true },
      { id:'calculator', name:'Calculator', icon:'fas fa-calculator', color:'#ff6b6b', desc:'Do math', version:'1.0.0', builtIn:true },
      { id:'settings', name:'Settings', icon:'fas fa-cog', color:'#a855f7', desc:'System settings and preferences', version:'1.0.0', builtIn:true }
    ];
    var self = this;
    defaults.forEach(function(a) {
      if (!self.installedApps.has(a.id)) {
        self.installedApps.set(a.id, a);
      }
    });
    this._save();
  }

  getAvailableApps() {
    return this._getInstalledStoreApps();
  }

  _getInstalledStoreApps() {
    var result = [];
    var self = this;
    this.installedApps.forEach(function(v) {
      if (!v.builtIn) result.push(v);
    });
    return result;
  }

  _save() {
    var data = [];
    var self = this;
    this.installedApps.forEach(function(v) {
      if (!v.builtIn) data.push(v);
    });
    localStorage.setItem('avenix_installed_apps', JSON.stringify(data));
  }

  install(id) {
    throw new Error('No installable apps available');
  }

  uninstall(id) {
    var app = this.installedApps.get(id);
    if (!app || app.builtIn) throw new Error('Cannot uninstall built-in app');
    this.installedApps.delete(id);
    this._save();
  }

  isInstalled(id) { return this.installedApps.has(id); }

  getInstalledApps() {
    var result = [];
    this.installedApps.forEach(function(v) { result.push(v); });
    return result;
  }
}

window.appStoreManager = new AppStoreManager();
