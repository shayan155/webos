/*
 * fileManager.js — browse and manage files
 *
 * this was the second app i built (after terminal). it
 * connects directly to the IndexedDB filesystem and lets
 * you navigate folders, preview files, upload from your
 * real computer, and rename/delete stuff.
 *
 * the view toggle between grid and list was a last-minute
 * addition but it makes the app feel way more professional.
 *
 * preview supports: images, videos, audio, and text files.
 * for everything else it just says "no preview available".
 *
 * TODO: add drag-and-drop from the real desktop
 * TODO: file search would be really useful
 */

class FileManagerApp {
    constructor() {
        this.currentPath = [];
        this.currentParent = 'root';
        this.viewMode = 'grid';
        this.selectedItem = null;
        this.clipboard = null;
    }

    open(winId, body) {
        body.innerHTML = '';

        var c = document.createElement('div');
        c.className = 'app-container';

        c.innerHTML = '<div class="app-toolbar fm-toolbar">'
            + '<button id="fm-back" title="Back"><i class="fas fa-arrow-left"></i></button>'
            + '<button id="fm-forward" title="Forward"><i class="fas fa-arrow-right"></i></button>'
            + '<button id="fm-up" title="Up"><i class="fas fa-level-up-alt"></i></button>'
            + '<div class="fm-path" id="fm-path">/</div>'
            + '<button id="fm-new-folder" title="New Folder"><i class="fas fa-folder-plus"></i></button>'
            + '<button id="fm-upload" title="Upload"><i class="fas fa-upload"></i></button>'
            + '<button id="fm-delete" title="Delete"><i class="fas fa-trash"></i></button>'
            + '<button id="fm-rename" title="Rename"><i class="fas fa-pen"></i></button>'
            + '<button id="fm-view-toggle" class="fm-view-toggle" title="Toggle View"><i class="fas fa-th-list"></i></button>'
            + '</div>'
            + '<div id="fm-content" class="app-content fm-grid"></div>'
            + '<input type="file" id="fm-upload-input" class="fm-upload-input" multiple>';

        body.appendChild(c);
        this._bindEvents(winId);
        this._loadDir('root');
    }

    _bindEvents(winId) {
        var get = function(id) { return document.getElementById(id); };
        var self = this;

        get('fm-back').addEventListener('click', function() { self._goBack(); });
        get('fm-forward').addEventListener('click', function() { self._goForward(); });
        get('fm-up').addEventListener('click', function() { self._goUp(); });
        get('fm-new-folder').addEventListener('click', function() { self._newFolder(); });
        get('fm-upload').addEventListener('click', function() {
            get('fm-upload-input').click();
        });
        get('fm-upload-input').addEventListener('change', function(e) {
            self._uploadFiles(e.target.files);
        });
        get('fm-delete').addEventListener('click', function() { self._deleteSelected(); });
        get('fm-rename').addEventListener('click', function() { self._renameSelected(); });
        get('fm-view-toggle').addEventListener('click', function() { self._toggleView(); });
    }

    async _loadDir(parentId) {
        this.currentParent = parentId;
        this._updatePath();

        var content = document.getElementById('fm-content');
        content.innerHTML = '<div style="grid-column:1/-1;padding:20px;text-align:center;color:var(--dim)"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';

        var items = await window.fs.listDir(parentId);
        content.innerHTML = '';
        content.className = 'app-content ' + (this.viewMode === 'list' ? 'fm-list' : 'fm-grid');

        if (items.length === 0) {
            content.innerHTML = '<div style="grid-column:1/-1;padding:40px;text-align:center;color:var(--dim)"><i class="fas fa-folder-open" style="font-size:48px;opacity:0.3"></i><p style="margin-top:8px">Empty folder</p></div>';
            return;
        }

        // sort: folders first, then by name
        items.sort(function(a, b) {
            if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
            return a.name.localeCompare(b.name);
        });

        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            var el = document.createElement('div');
            el.className = 'fm-item';
            el.dataset.id = item.id;

            var typeClass = 'file';
            if (item.type === 'folder') typeClass = 'folder';
            else if (item.mime.startsWith('image/')) typeClass = 'image';
            else if (item.mime.startsWith('video/')) typeClass = 'video';
            else if (item.mime.startsWith('audio/')) typeClass = 'audio';

            var icon = 'fas fa-file';
            if (item.type === 'folder') icon = 'fas fa-folder';
            else if (typeClass === 'image') icon = 'fas fa-file-image';
            else if (typeClass === 'video') icon = 'fas fa-file-video';
            else if (typeClass === 'audio') icon = 'fas fa-file-audio';

            el.innerHTML = '<div class="fm-icon ' + typeClass + '"><i class="' + icon + '"></i></div><div class="fm-name">' + item.name + '</div>';

            el.addEventListener('dblclick', function(itm) {
                return function() {
                    if (itm.type === 'folder') this._loadDir(itm.id);
                    else this._previewFile(itm);
                }.bind(this);
            }.call(this, item));

            el.addEventListener('click', function(itm, elm) {
                return function() {
                    this._selectItem(elm, itm);
                }.bind(this);
            }.call(this, item, el));

            el.addEventListener('contextmenu', function(itm, e) {
                e.preventDefault();
                this._showItemContext(e, itm);
            }.bind(this, item));

            content.appendChild(el);
        }
    }

    _updatePath() {
        var el = document.getElementById('fm-path');
        if (el) el.textContent = '/' + this.currentPath.join('/');
    }

    async _goUp() {
        if (this.currentParent === 'root') return;
        var item = await window.fs.getItem(this.currentParent);
        if (item) {
            this.currentPath.pop();
            this._loadDir(item.parent);
        }
    }

    _goBack() {
        this._showToast('Back navigation not implemented in this version', 'info');
    }

    _goForward() {
        this._showToast('Forward navigation not implemented in this version', 'info');
    }

    async _newFolder() {
        var name = prompt('Folder name:');
        if (!name) return;
        try {
            await window.fs.mkdir(name);
            this._loadDir(this.currentParent);
            this._showToast('Folder created', 'success');
        } catch(e) {
            this._showToast('Error: ' + e.message, 'error');
        }
    }

    async _uploadFiles(files) {
        if (!files.length) return;
        for (var i = 0; i < files.length; i++) {
            var file = files[i];
            try {
                var reader = new FileReader();
                var content = await new Promise(function(resolve, reject) {
                    if (file.type.startsWith('text/') || file.type === 'application/json') {
                        reader.onload = function() { resolve(reader.result); };
                        reader.readAsText(file);
                    } else {
                        reader.onload = function() { resolve(new Blob([reader.result])); };
                        reader.readAsArrayBuffer(file);
                    }
                });
                await window.fs.writeFile(file.name, content, file.type);
            } catch(e) {
                this._showToast('Upload error: ' + file.name, 'error');
            }
        }
        this._loadDir(this.currentParent);
        this._showToast('Upload complete', 'success');
        document.getElementById('fm-upload-input').value = '';
    }

    async _deleteSelected() {
        if (!this.selectedItem) {
            this._showToast('Select a file first', 'warning');
            return;
        }
        if (!confirm('Delete "' + this.selectedItem.name + '"?')) return;
        try {
            await window.fs.delete(this.selectedItem.id);
            this.selectedItem = null;
            this._loadDir(this.currentParent);
            this._showToast('Deleted', 'success');
        } catch(e) {
            this._showToast('Error: ' + e.message, 'error');
        }
    }

    async _renameSelected() {
        if (!this.selectedItem) {
            this._showToast('Select a file first', 'warning');
            return;
        }
        var newName = prompt('New name:', this.selectedItem.name);
        if (!newName || newName === this.selectedItem.name) return;
        try {
            await window.fs.rename(this.selectedItem.id, newName);
            this._loadDir(this.currentParent);
            this._showToast('Renamed', 'success');
        } catch(e) {
            this._showToast('Error: ' + e.message, 'error');
        }
    }

    _toggleView() {
        this.viewMode = this.viewMode === 'grid' ? 'list' : 'grid';
        var icon = document.querySelector('#fm-view-toggle i');
        if (icon) {
            icon.className = this.viewMode === 'grid' ? 'fas fa-th-list' : 'fas fa-th';
        }
        this._loadDir(this.currentParent);
    }

    _selectItem(el, item) {
        var selected = document.querySelectorAll('.fm-item.selected');
        for (var i = 0; i < selected.length; i++) {
            selected[i].classList.remove('selected');
        }
        el.classList.add('selected');
        this.selectedItem = item;
    }

    _previewFile(item) {
        var overlay = document.createElement('div');
        overlay.className = 'fm-preview-overlay';

        overlay.addEventListener('click', function() {
            overlay.remove();
        });

        var content = document.createElement('div');
        content.className = 'fm-preview-content';

        var close = document.createElement('button');
        close.className = 'fm-preview-close';
        close.innerHTML = '<i class="fas fa-times"></i>';
        close.addEventListener('click', function(e) {
            e.stopPropagation();
            overlay.remove();
        });
        content.appendChild(close);

        try {
            if (item.mime.startsWith('image/')) {
                var img = document.createElement('img');
                img.src = URL.createObjectURL(item.content);
                content.appendChild(img);
            } else if (item.mime.startsWith('video/')) {
                var vid = document.createElement('video');
                vid.src = URL.createObjectURL(item.content);
                vid.controls = true;
                content.appendChild(vid);
            } else if (item.mime.startsWith('audio/')) {
                var aud = document.createElement('audio');
                aud.src = URL.createObjectURL(item.content);
                aud.controls = true;
                content.appendChild(aud);
            } else if (item.mime.startsWith('text/') || item.mime.indexOf('json') !== -1 || item.mime.indexOf('javascript') !== -1) {
                var pre = document.createElement('pre');
                pre.style.cssText = 'max-width:600px;max-height:400px;overflow:auto;padding:16px;background:#0c0c1a;color:var(--text);border-radius:8px;font-size:12px;white-space:pre-wrap';
                pre.textContent = typeof item.content === 'string' ? item.content : '[Binary content]';
                content.appendChild(pre);
            } else {
                var p = document.createElement('p');
                p.style.cssText = 'padding:40px;text-align:center;color:var(--dim)';
                p.textContent = 'Preview not available for this file type.';
                content.appendChild(p);
            }
        } catch(e) {
            var p = document.createElement('p');
            p.style.cssText = 'padding:40px;text-align:center;color:var(--dim)';
            p.textContent = 'Cannot preview: ' + e.message;
            content.appendChild(p);
        }

        overlay.appendChild(content);
        document.body.appendChild(overlay);
    }

    _showItemContext(e, item) {
        var el = document.querySelector('[data-id="' + item.id + '"]');
        if (el) this._selectItem(el, item);
    }

    _showToast(msg, type) {
        if (window.showToast) window.showToast(msg, type);
    }
}

window.fileManagerApp = new FileManagerApp();
