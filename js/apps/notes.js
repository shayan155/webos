/*
 * notes.js — a simple notes app like macos notes
 *
 * i wanted something quick for jotting down ideas.
 * left side has the list, right side is the editor.
 * saves everything to localStorage so you dont lose
 * your random thoughts when the browser closes.
 *
 * the list shows a preview of the first line of each
 * note so you can tell them apart without opening.
 */

class NotesApp {
    constructor() {
        this.notes = [];
        this.activeId = null;
    }

    open(winId, body) {
        body.innerHTML = '';
        var c = document.createElement('div');
        c.className = 'app-container notes-app';
        c.innerHTML = '' +
            '<div class="notes-sidebar">' +
            '  <div class="notes-sidebar-header">' +
            '    <h3>Notes</h3>' +
            '    <button class="notes-new-btn" id="notes-new"><i class="fas fa-plus"></i></button>' +
            '  </div>' +
            '  <div class="notes-list" id="notes-list"></div>' +
            '</div>' +
            '<div class="notes-editor">' +
            '  <div class="notes-editor-empty" id="notes-empty">' +
            '    <i class="fas fa-file-alt"></i>' +
            '    <p>Select a note or create a new one</p>' +
            '  </div>' +
            '  <div class="notes-editor-area hidden" id="notes-editor-area">' +
            '    <input class="notes-title-input" id="notes-title" placeholder="Note title">' +
            '    <textarea class="notes-body-input" id="notes-body" placeholder="Start writing..."></textarea>' +
            '  </div>' +
            '</div>';
        body.appendChild(c);
        this._loadNotes();
        this._renderList();
        this._bindUI();
    }

    _loadNotes() {
        try {
            var saved = localStorage.getItem('avenix_notes') || localStorage.getItem('nullos_notes');
            this.notes = saved ? JSON.parse(saved) : [];
        } catch(e) {
            this.notes = [];
        }
        if (!this.notes.length) {
            this.notes.push({ id: this._uid(), title: 'Welcome!', body: 'This is your first note.\n\nEdit or delete it, or create a new one.', updated: Date.now() });
            this._saveNotes();
        }
    }

    _saveNotes() {
        localStorage.setItem('avenix_notes', JSON.stringify(this.notes));
    }

    _uid() {
        return 'n_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    }

    _renderList() {
        var el = document.getElementById('notes-list');
        el.innerHTML = '';
        var sorted = this.notes.slice().sort(function(a, b) { return b.updated - a.updated; });
        for (var i = 0; i < sorted.length; i++) {
            var n = sorted[i];
            var preview = n.body.replace(/\n/g, ' ').slice(0, 60) || 'Empty note';
            var item = document.createElement('div');
            item.className = 'notes-list-item' + (n.id === this.activeId ? ' active' : '');
            item.dataset.id = n.id;
            item.innerHTML = '' +
                '<div class="notes-item-title">' + this._esc(n.title || 'Untitled') + '</div>' +
                '<div class="notes-item-preview">' + this._esc(preview) + '</div>' +
                '<button class="notes-item-del" data-id="' + n.id + '"><i class="fas fa-times"></i></button>';
            item.addEventListener('click', function() {
                this._openNote(this.dataset.id);
            }.bind(this));
            el.appendChild(item);
        }

        var delBtns = el.querySelectorAll('.notes-item-del');
        for (var i = 0; i < delBtns.length; i++) {
            delBtns[i].addEventListener('click', function(e) {
                e.stopPropagation();
                this._deleteNote(this.dataset.id);
            }.bind(this));
        }
    }

    _openNote(id) {
        this.activeId = id;
        var n = null;
        for (var i = 0; i < this.notes.length; i++) {
            if (this.notes[i].id === id) { n = this.notes[i]; break; }
        }
        if (!n) return;

        document.getElementById('notes-empty').classList.add('hidden');
        var area = document.getElementById('notes-editor-area');
        area.classList.remove('hidden');
        document.getElementById('notes-title').value = n.title || '';
        document.getElementById('notes-body').value = n.body || '';

        var items = document.querySelectorAll('.notes-list-item');
        for (var i = 0; i < items.length; i++) {
            items[i].classList.toggle('active', items[i].dataset.id === id);
        }
    }

    _bindUI() {
        document.getElementById('notes-new').addEventListener('click', function() {
            var n = { id: this._uid(), title: 'New Note', body: '', updated: Date.now() };
            this.notes.push(n);
            this._saveNotes();
            this._renderList();
            this._openNote(n.id);
            document.getElementById('notes-title').focus();
        }.bind(this));

        var save = function() {
            if (!this.activeId) return;
            for (var i = 0; i < this.notes.length; i++) {
                if (this.notes[i].id === this.activeId) {
                    this.notes[i].title = document.getElementById('notes-title').value || 'Untitled';
                    this.notes[i].body = document.getElementById('notes-body').value;
                    this.notes[i].updated = Date.now();
                    break;
                }
            }
            this._saveNotes();
            this._renderList();
        }.bind(this);

        document.getElementById('notes-title').addEventListener('input', save);
        document.getElementById('notes-body').addEventListener('input', save);
    }

    _deleteNote(id) {
        for (var i = 0; i < this.notes.length; i++) {
            if (this.notes[i].id === id) {
                this.notes.splice(i, 1);
                break;
            }
        }
        if (this.activeId === id) {
            this.activeId = null;
            document.getElementById('notes-editor-area').classList.add('hidden');
            document.getElementById('notes-empty').classList.remove('hidden');
        }
        this._saveNotes();
        this._renderList();
    }

    _esc(s) {
        var d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }
}

window.notesApp = new NotesApp();
