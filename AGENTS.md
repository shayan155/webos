# Avenix OS — memory

A browser-based webOS with macOS-inspired design language. Vanilla HTML/CSS/JS, no frameworks.

## Current state (macOS redesign)

### Visual design
- macOS Big Sur+ aesthetic: light gray/white surfaces, blue accent (#007aff), system font stack
- Top menu bar (28px) with ⌘ icon, app menus, centered title, clock + notification bell
- Bottom dock (72px) with app icons, hover labels, active indicator dots, divider + trash
- Launchpad-style full-screen app grid overlay
- Frosted glass effects (`backdrop-filter: blur(24px)`) on menubar, dock, launchpad
- Real macOS traffic light colors: red (#ff5f57), yellow (#febc2e), green (#28c840)
- Soft shadows, rounded corners, clean typography
- No CRT scanline effect in any theme

### Layout
- `#menubar`: fixed top, z-index 500, height var(--bar) = 28px
- `#dock`: fixed bottom (8px up), centered, z-index 500, height var(--dock) = 72px
- `#desktop`: inset with top=var(--bar), bottom=calc(var(--dock)+8px)
- `#windows-container`: same bounds as desktop, pointer-events:none (windows opt-in)
- `#start-menu` (launchpad): fills desktop area between menubar and dock
- `#notif-container`: top 36px right 12px
- `#toast-container`: bottom 90px right 16px

### Themes (8 total)
| ID | Display Name | Type |
|---|---|---|
| dark | MacOS Light (default) | Light, blue accent |
| hacker | MacOS Dark | Dark, blue accent |
| light | Warm Light | Warm paper |
| ocean | Ocean | Dark blue/cyan |
| forest | Forest | Dark green |
| sunset | Sunset | Dark red/pink |
| midnight | Midnight | Deep purple |
| cyber | Cyber | Neon on black |

Theme class = `.theme-{id}`. Apply via `document.body.className`.
All themes define: --bg, --bg2, --bg-surface, --bg-elevated, --bg-input, --bg-raised, --bg-start, --text, --dim, --accent, --border, --glow, --shadow, --scanline (transparent), --hover-bg, --pink, --cyan, --neon, --glass

### Window manager
- Absolute positioning, z-index stack (increments on focus)
- 38px window header with traffic light dots (close/minimize/maximize)
- Double-click header to maximize/restore
- Drag header to move, resize handle bottom-right (min 300x200)
- Animations: scaleIn on create, shrink+opacity on destroy/minimize
- Alt+Tab switcher: full-screen frosted overlay with app icons
- Windows bounded by menubar + dock

### Keyboard shortcuts
- Alt+Tab: window switch
- Alt+F4 / Cmd+Q: close window
- Cmd+W: close window
- Cmd+M: minimize
- Ctrl+Esc: launchpad
- Esc: close menus/launchpad

### App system
- Registry in `main.js` (`appRegistry`), opens singleton per appId
- Apps: File Manager, Browser, Text Editor, Terminal, Calculator, Settings
- `openApp(appId)` checks for existing window (focus/restore) or creates new
- Apps receive `(winId, bodyElement)` in their open method

### Files changed in this session
- `css/style.css` — macOS redesign, dock/menubar styles, 8 themes, no CRT scanlines
- `index.html` — restructured DOM: menubar + dock replace old taskbar
- `js/taskbar.js` — renamed, handles menubar clock/notif AND dock items
- `js/windowManager.js` — removed --taskbar-height references, height:100% for maximized
- `js/main.js` — macOS colors in app registry
- `js/desktop.js` — macOS colors in default icons
- `js/settings.js` — macOS default accent, MacOS Light/Dark as default themes
- `js/apps/settings.js` — Taskbar → Menu Bar, removed position dropdown
- `js/keyboard.js` — Cmd+W/Q/M shortcuts added
