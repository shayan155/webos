/*
 * textEditor.js — a simple text editor
 *
 * nothing fancy here. it's a textarea with a toolbar that
 * lets you save files to the filesystem and create new ones.
 * the cursor tracker shows line/column position (useful for
 * coding).
 *
 * the syntax selector doesn't actually do syntax highlighting
 * because that would require highlight.js or similar and i
 * wanted to keep the project dependency-free. it just changes
 * the font. good enough for a hobby project.
 *
 * files are saved to IndexedDB via window.fs.writeFile().
 * you can name them anything — they go in the root directory.
 *
 * TODO: add find & replace
 * TODO: add line numbers in the gutter
 */

class TextEditorApp {
  constructor() {
    this.currentFile = null;
    this.currentContent = '';
    this.dirty = false;
  }

  open(winId, body) {
    body.innerHTML = '';
    var c = document.createElement('div');
    c.className = 'app-container';

    c.innerHTML = '' +
      '<div class="app-toolbar">' +
        '<button id="te-new" title="New"><i class="fas fa-file"></i> New</button>' +
        '<button id="te-save" title="Save"><i class="fas fa-save"></i> Save</button>' +
        '<button id="te-syntax" title="Syntax Highlighting"><i class="fas fa-palette"></i> Syntax</button>' +
        '<button id="te-theme-toggle" title="Toggle Theme"><i class="fas fa-moon"></i> Theme</button>' +
        '<select id="te-syntax-select" style="background:#050505;border:1px solid var(--border);border-radius:3px;padding:3px 6px;color:var(--accent);font-size:11px">' +
          '<option value="none">Plain</option><option value="javascript">JavaScript</option><option value="html">HTML</option><option value="css">CSS</option><option value="python">Python</option><option value="json">JSON</option><option value="markdown">Markdown</option>' +
        '</select>' +
      '</div>' +
      '<textarea class="editor-textarea" id="te-textarea" placeholder="Start typing..."></textarea>' +
      '<div class="editor-statusbar">' +
        '<span id="te-cursor">Ln 1, Col 1</span>' +
        '<span id="te-filename">Untitled.txt</span>' +
        '<span id="te-dirty"></span>' +
      '</div>';

    body.appendChild(c);

    var self = this;
    var ta = document.getElementById('te-textarea');

    document.getElementById('te-new').addEventListener('click', function() {
      if (self.dirty && !confirm('Discard unsaved changes?')) return;
      self.currentFile = null;
      self.currentContent = '';
      ta.value = '';
      self.dirty = false;
      self._updateStatus('Untitled.txt');
    });

    document.getElementById('te-save').addEventListener('click', function() { self._save(); });

    document.getElementById('te-theme-toggle').addEventListener('click', function() {
      // toggle between dark and darker background
      var bg = ta.style.background;
      if (bg === 'rgb(26, 26, 46)' || bg === '#1a1a2e') {
        ta.style.background = '';
        ta.style.color = '';
      } else {
        ta.style.background = '#1a1a2e';
        ta.style.color = '#e8e8f0';
      }
    });

    document.getElementById('te-syntax-select').addEventListener('change', function(e) {
      if (self.currentFile) self._applySyntax(e.target.value);
    });

    ta.addEventListener('input', function() {
      self.dirty = true;
      self._updateStatus();
    });
    ta.addEventListener('keyup', function() { self._updateCursor(); });
    ta.addEventListener('click', function() { self._updateCursor(); });
  }

  async _save() {
    var ta = document.getElementById('te-textarea');
    var content = ta.value;
    var name = this.currentFile;

    if (!name) {
      name = prompt('File name:');
      if (!name) return;
    }

    try {
      await window.fs.writeFile(name, content, 'text/plain');
      this.currentFile = name;
      this.dirty = false;
      this._updateStatus(name);
      window.showToast('File saved', 'success');
    } catch(e) {
      window.showToast('Save error: ' + e.message, 'error');
    }
  }

  _updateStatus(name) {
    var fn = document.getElementById('te-filename');
    var dirty = document.getElementById('te-dirty');
    if (fn) fn.textContent = name || 'Untitled';
    if (dirty) dirty.textContent = this.dirty ? 'Unsaved' : '';
  }

  _updateCursor() {
    var ta = document.getElementById('te-textarea');
    if (!ta) return;
    var before = ta.value.substring(0, ta.selectionStart);
    var lines = before.split('\n');
    var el = document.getElementById('te-cursor');
    if (el) el.textContent = 'Ln ' + lines.length + ', Col ' + (lines[lines.length - 1].length + 1);
  }

  _applySyntax(lang) {
    // real syntax highlighting needs a library
    // for now it just changes the font and adds a comment
    var ta = document.getElementById('te-textarea');
    if (lang === 'none') {
      ta.style.fontFamily = '';
    } else {
      ta.style.fontFamily = 'var(--mono)';
    }
  }
}

window.textEditorApp = new TextEditorApp();
