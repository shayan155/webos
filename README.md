# Avenix — a desktop in your browser

```
  _   _ _    ____   _____ 
 | \ | | |  / / \ / / _ \
 |  \| | | / / \ V /| | | |
 | |\  | |/ /  | | | |_| |
 |_| \_|___/   |_|  \___/ 
                           
 Avenix v1.0 — hack the planet
```

**A hacker-themed desktop environment that runs entirely in your browser.**  
No server, no installation, no frameworks. Just HTML, CSS, and JavaScript.

Built by [Shayan](https://github.com/shayan) for a [Hack Club](https://hackclub.com) project.

---

## What problem does it solve?

Have you ever wanted a desktop environment that:
- Runs **anywhere** with a browser (Chromebook, school computer, tablet)
- Doesn't need you to install anything
- Looks like a cyberpunk terminal because that's objectively cool
- Stores files locally so nothing leaves your computer
- Is hackable by design — every part is just a JS file you can edit

Avenix is that. It's a fully functional OS-like experience in a single HTML file (well, a few files). Open it, create an account, and you've got a window manager, file system, terminal, calculator, text editor, and a demo web browser.

---

## How it works

### Architecture

The whole thing runs on **vanilla JavaScript**. Here's the boot sequence:

1. **index.html** loads → `DOMContentLoaded` fires
2. **auth.js** checks if you have a saved session (sessionStorage)
3. If not → **login screen** with user selection, registration, guest mode
4. On login → **bootSystem()** starts everything:
   - `fs.ready` — wait for IndexedDB to initialize
   - `osSettings.init()` — load theme/wallpaper from localStorage
   - `desktop.init()` — render desktop icons and wallpaper
   - `taskbar.init()` — start menu, clock, notification tray
   - `wm.init()` — window manager (creates the window system)
   - `keyboardManager.init()` — keyboard shortcuts (Alt+Tab, Alt+F4, etc.)
   - `notificationManager.init()` — notification popups

### Key Components

| Component | File | What it does |
|-----------|------|-------------|
| **Window Manager** | `js/windowManager.js` | Create, drag, resize, minimize, maximize, snap windows. Manages z-index stacking. |
| **File System** | `js/filesystem.js` | IndexedDB-based file store. Folders, files, MIME types, recursive delete, auto-create parent dirs. |
| **Auth** | `js/auth.js` | User accounts with password hashing, guest mode, session restore. |
| **Settings** | `js/settings.js` | Key-value store in localStorage. Theme engine with CSS custom properties. |
| **App Registry** | `js/appStore.js` | Tracks installed apps (all 6 are built-in for now). |
| **Desktop** | `js/desktop.js` | Icon grid, drag-and-drop, selection rectangle, right-click context menu. |
| **Taskbar** | `js/taskbar.js` | Start menu with search, window switcher, clock, notification bell. |
| **Keyboard** | `js/keyboard.js` | Alt+Tab switcher, Alt+F4 close, Ctrl+Esc start menu, Escape close menus. |

### Apps

| App | File | Features |
|-----|------|----------|
| **Terminal** | `js/apps/terminal.js` | 20+ commands including fortune, cowsay, matrix rain toggle, simulated ping, hack sequence, neofetch with ASCII art |
| **File Manager** | `js/apps/fileManager.js` | Grid/list view, upload from computer, rename, delete, file preview (images/video/audio/text) |
| **Browser** | `js/apps/browser.js` | Tabbed browsing, bookmarks, history, new tab page. Demo mode (real iframes blocked by X-Frame-Options) |
| **Calculator** | `js/apps/calculator.js` | Working 4-function calculator with proper button clicks (not eval-based) |
| **Text Editor** | `js/apps/textEditor.js` | Create, edit, save text files. Cursor position tracking. Syntax mode selector. |
| **Settings** | `js/apps/settings.js` | Themes (7 color schemes), wallpapers (8 options), accent color picker, font size, glass opacity, wallpaper blur, account info, storage usage, about section |

### Terminal Commands

```
help       — Show all commands
ls         — List files
cd         — Change directory
pwd        — Print working directory
mkdir      — Create directory
rm         — Remove file
touch      — Create empty file
cat        — Display file
echo       — Print text
clear      — Clear terminal
fortune    — Random wisdom (I wrote these myself)
matrix     — Toggle Matrix rain on the desktop
hak        — Simulated hacking sequence (for lulz)
banner     — Show the Avenix logo
cowsay     — Cow says things
sl         — Because I type "sl" instead of "ls" too
ping       — Simulated ping
42         — The answer to everything
calc       — Quick math expression evaluator
about      — About Avenix
time/date  — Current time and date
theme      — Change theme from terminal
uptime     — System uptime
whoami     — Current user
neofetch   — System info with ASCII art
exit       — Close terminal
```

---

## Technologies used

- **HTML/CSS/JS** — Zero dependencies. No React, no Vue, no jQuery.
- **IndexedDB** — Browser-based NoSQL database for file storage.
- **localStorage** — Settings persistence and user data.
- **sessionStorage** — Session management (survives refresh, dies on tab close).
- **CSS Custom Properties** — Dynamic theming engine (7 themes via CSS variables).
- **CSS Grid** — Desktop icon layout, file manager grid, settings panels.
- **Canvas 2D** — Matrix rain effect (katakana characters falling like the movies).
- **Font Awesome** — Icons (free CDN version).
- **Web Audio API** — (Planned for system sounds.)

---

## How I built it

### The origin story

I was sitting in my room wondering "can I build an operating system in a browser?" I knew it wasn't a *real* OS — you can't manage processes or memory from JavaScript — but I wanted to see how close I could get.

The first version was just a terminal emulator. Then I added a window that could be dragged around. Then I thought "what if there were multiple windows?" and suddenly I had a window manager. Then I needed a file system to save things from the text editor. Then I needed a way to change settings. 

One thing led to another and three weeks later I had... this.

### What I learned

- **IndexedDB is weird** — It has transactions and cursors and asynchronous requests. The modern promise-based API (`idb` library) makes it easier but I wanted to understand how it works under the hood. Spent two days fighting with `onupgradeneeded` not firing when I expected it to.
- **CSS z-index is a lie** — It only works on positioned elements. I learned this after wondering why my context menu kept appearing behind windows.
- **Drag events are janky** — `mousedown` + `mousemove` + `mouseup` on `document` is way more reliable than `dragstart`/`drag`/`dragend`. The native HTML5 drag API is terrible for custom UIs.
- **Window management is hard** — The minimize/maximize/restore cycle with correct z-index tracking took three rewrites. The snap-to-side feature seemed simple but the math for computing `prevRect` on an already-maximized window is non-trivial.
- **Real iframe loading is broken** — I wanted the browser app to actually display websites but every major site blocks iframe embeds with `X-Frame-Options: DENY`. No client-side workaround exists without a proxy server. So the browser shows a "demo page" mockup instead.

### Challenges I faced

1. **The Great Window Manager Rewrite** — My first version used CSS transforms for positioning. Big mistake — transforms don't affect layout so `getBoundingClientRect()` gave wrong values. Rewrote with absolute positioning.

2. **IndexedDB Versioning** — Every time I changed the schema, the old database broke. I learned to check `objectStoreNames.contains()` before creating stores and to increment the DB version properly.

3. **The Z-Index Wars** — When you click a window it needs to go on top. But its child elements (header, body, resize handle) also get different z-indices through stacking context. The fix: increment a global counter and assign it directly to `style.zIndex` instead of using CSS classes.

4. **Alt+Tab Switcher** — Holding Alt while pressing Tab repeatedly fires `keydown` events. The switcher should cycle through windows. Releasing Tab (but keeping Alt pressed) should not finish the switch. Only releasing Alt should. Had to track state carefully.

5. **Download before uploading** — Wait, that's the wrong way around. The upload system reads files from your real computer using `<input type="file">`, reads them with FileReader, and writes them to IndexedDB. Binary files needed special handling (Blob vs text).

### Future improvements

If I had more time (or wanted to make this a v2.0):

- **Real app store** — Allow community-made apps to be installed via a manifest file
- **Real networking** — WebSocket-based collaboration, maybe a chat app
- **File system improvements** — Drag-and-drop from desktop, full path traversal safety, file search
- **Sound system** — Web Audio API beeps and boops for the terminal
- **Multi-user support** — Switch users without logging out
- **Mobile optimization** — Touch events for drag/resize on phones
- **Terminal improvements** — Tab completion, command piping, background processes
- **PWA offline** — Service worker for full offline support (there's a stub but it's not complete)

---

## Running it

Just open `index.html` in a browser. That's it.

No build step, no `npm install`, no server. It's a static site that uses browser APIs.

```bash
# If you want to serve it locally (optional — just opening index.html works)
python3 -m http.server 8080
# or
npx serve .
```

## Project structure

```
Avenix/
├── index.html           # Entry point — login + OS shell
├── manifest.json        # PWA manifest
├── sw.js                # Service worker (basic offline support)
├── css/
│   └── style.css        # All styles, themes, CRT scanlines
└── js/
    ├── main.js          # Bootloader, app registry, login flow
    ├── auth.js          # User accounts, password hashing, sessions
    ├── filesystem.js    # IndexedDB file system layer
    ├── windowManager.js # Window creation, drag, resize, focus
    ├── desktop.js       # Desktop icons, context menu, wallpaper
    ├── taskbar.js       # Start menu, window list, clock, tray
    ├── keyboard.js      # Global keyboard shortcuts
    ├── notification.js  # Slide-down notification popups
    ├── settings.js      # Settings manager with localStorage
    ├── matrixRain.js    # Matrix rain canvas effect (for the terminal)
    ├── easterEggs.js    # Konami code, secret click counters, etc.
    ├── appStore.js      # Built-in app registry
    └── apps/
        ├── fileManager.js  # File browsing, upload, preview
        ├── browser.js      # Tabbed web browser (demo mode)
        ├── textEditor.js   # Text editor with file save
        ├── terminal.js     # Full terminal emulator with 20+ commands
        ├── calculator.js   # Working calculator app
        └── settings.js     # Settings panel (8 sections)
```

---

## Credits

Built by Shayan for Hack Club. Inspired by:
- Windows 95 (the golden age of OS design)
- The Matrix movies (aesthetic)
- Every cyberpunk terminal UI on CodePen
- That one YouTube video about building a window manager in JS
- The Linux terminal (commands, philosophy)

**Easter eggs:**
- Konami code → dev mode activation
- "sudo" before any command → changes prompt to pink
- Click Avenix logo 10 times on login → confetti
- Type "42" in terminal → the answer
- Type "matrix" in terminal → the Matrix
- Click "click me 10 times" in About settings → secret message

---

*"The best error message is the one you never see." — some dev*
