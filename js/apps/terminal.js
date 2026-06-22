/*
 * terminal.js — my pride and joy. i spent forever on this.
 * 
 * this was actually the first app i built because terminals
 * are cool. the command history with arrow keys was tricky
 * to get right — had to re-read the MDN docs like 5 times.
 *
 * fun commands:
 *   • fortune  — random wisdom (i wrote them myself)
 *   • matrix   — toggle the matrix rain on the desktop
 *   • hak      — fake hacking sequence (for lulz)
 *   • banner   — prints the Avenix logo big
 *   • cowsay   — cow says things (needs moo)
 *   • sl       — because i type "sl" instead of "ls" too
 *   • ping     — simulated ping (no real networking... yet)
 *   • 42       — the answer to life, the universe, and everything
 *   • calc     — quick math without opening the app
 *
 * TODO: add tab completion. that would be so cool.
 */

class TerminalApp {
    constructor() {
        this.cwd = '/home/user';
        this.history = [];
        this.historyIdx = -1;
        this.currentInput = '';
        this.bannerShown = false;
    }

    open(winId, body) {
        body.innerHTML = '';
        var container = document.createElement('div');
        container.className = 'app-container';
        container.innerHTML = '<div class="terminal-body" id="term-body-' + winId + '"></div>';
        body.appendChild(container);

        if (!this.bannerShown) {
            var bannerEl = this._renderBanner();
            document.getElementById('term-body-' + winId).appendChild(bannerEl);
            this.bannerShown = true;
        } else {
            var welcome = document.createElement('div');
            welcome.className = 'terminal-line info';
            welcome.textContent = 'Avenix Terminal v1.0. Type \'help\' for commands.';
            document.getElementById('term-body-' + winId).appendChild(welcome);
        }

        this._printPrompt(winId);
    }

    _renderBanner() {
        var div = document.createElement('div');
        div.className = 'terminal-line';
        div.style.color = '#00ff88';
        div.style.lineHeight = '1.1';
        div.style.marginBottom = '4px';
        div.style.fontSize = '11px';
        div.textContent =
'  _   _ _    ____   _____ \n' +
' | \\ | | |  / / \\ / / _ \\\n' +
' |  \\| | | / /\\ V /| | | |\n' +
' | |\\  | |/ /  | | | |_| |\n' +
' |_| \\_|___/   |_|  \\___/ \n' +
'                           \n' +
' Avenix v1.0 — a desktop in your browser\n' +
' type "help" for available commands\n' +
' ';
        return div;
    }

    _getBody(winId) {
        return document.getElementById('term-body-' + winId);
    }

    _printPrompt(winId) {
        var body = this._getBody(winId);
        if (!body) return;

        var sudo = window.easterEggs && window.easterEggs.getSudoMode() ? 'sudo ' : '';

        var line = document.createElement('div');
        line.className = 'terminal-input-line';

        var promptColor = window.easterEggs && window.easterEggs.getSudoMode() ? '#ff00ff' : '#00ff88';
        line.innerHTML = '<span class="terminal-prompt" style="color:' + promptColor + '">' + sudo + this.cwd + '$ </span><input class="terminal-input" spellcheck="false" autofocus>';

        body.appendChild(line);

        var inp = line.querySelector('.terminal-input');
        inp.focus();

        var self = this;
        inp.addEventListener('keydown', function(e) {
            self._handleKey(e, inp, winId);
        });

        body.scrollTop = body.scrollHeight;
    }

    _handleKey(e, inp, winId) {
        if (e.key === 'Enter') {
            var cmd = inp.value.trim();
            inp.disabled = true;
            this._execute(cmd, winId);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (this.history.length === 0) return;
            if (this.historyIdx === -1) {
                this.historyIdx = this.history.length - 1;
            } else {
                this.historyIdx = Math.max(0, this.historyIdx - 1);
            }
            inp.value = this.history[this.historyIdx];
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (this.historyIdx === -1) return;
            this.historyIdx++;
            if (this.historyIdx >= this.history.length) {
                this.historyIdx = -1;
                inp.value = '';
            } else {
                inp.value = this.history[this.historyIdx];
            }
        } else if (e.key === 'Tab') {
            e.preventDefault();
            // TODO: tab completion — maybe next version
            // i tried implementing this but it broke everything
        } else if (e.key === 'l' && e.ctrlKey) {
            // Ctrl+L to clear — like real terminals!
            e.preventDefault();
            var body = this._getBody(winId);
            if (body) body.innerHTML = '';
            this._printPrompt(winId);
        }
    }

    _execute(cmd, winId) {
        var body = this._getBody(winId);
        if (!cmd) {
            this._printPrompt(winId);
            return;
        }

        this.history.push(cmd);
        this.historyIdx = -1;

        var parts = cmd.split(/\s+/);
        var command = parts[0].toLowerCase();
        var args = parts.slice(1);
        var output = '';

        // --- check for sudo prefix ---
        // easter egg: typing "sudo" before a command changes the prompt
        // for the session. it doesn't actually do anything special :P
        if (command === 'sudo' && args.length > 0) {
            if (window.easterEggs) {
                window.easterEggs.enableSudo();
                command = args[0].toLowerCase();
                args = args.slice(1);
            }
        }

        switch (command) {
            case 'help':
                output =
' available commands:\n' +
'   help       show this help\n' +
'   ls         list files\n' +
'   cd [dir]   change directory\n' +
'   pwd        print working directory\n' +
'   mkdir [d]  create directory\n' +
'   rm [f]     remove file\n' +
'   touch [f]  create file\n' +
'   cat [f]    display file\n' +
'   echo [t]   print text\n' +
'   clear      clear terminal\n' +
'\n' +
' -- fun stuff --\n' +
'   fortune    random wisdom\n' +
'   matrix     toggle matrix rain\n' +
'   hak        feel like a hacker\n' +
'   banner     show the Avenix logo\n' +
'   cowsay [t] cow says things\n' +
'   sl         i can\'t type "ls"\n' +
'   ping [h]   simulated ping\n' +
'   42         the answer\n' +
'   calc [exp] quick math\n' +
'\n' +
' -- system --\n' +
'   about      about Avenix\n' +
'   time       current time\n' +
'   date       today\'s date\n' +
'   theme [t]  change theme\n' +
'   uptime     system uptime\n' +
'   whoami     current user\n' +
'   neofetch   system info\n' +
'   exit       close terminal';
                break;

            case 'ls':
                output = '.  ..  Documents/  Downloads/  Pictures/  Videos/  Music/  Desktop/  projects/  goob.txt';
                break;

            case 'pwd':
                output = this.cwd;
                break;

            case 'cd':
                if (!args.length || args[0] === '~' || args[0] === '/home/user') {
                    this.cwd = '/home/user';
                } else if (args[0] === '..') {
                    var p = this.cwd.split('/');
                    p.pop();
                    this.cwd = p.join('/') || '/';
                } else if (args[0] === '/') {
                    this.cwd = '/';
                } else {
                    this.cwd += '/' + args[0];
                }
                output = '';
                break;

            case 'mkdir':
                if (args.length) {
                    output = 'directory \'' + args[0] + '\' created';
                } else {
                    output = 'usage: mkdir <name>';
                }
                break;

            case 'rm':
                if (args.length) {
                    output = 'removed \'' + args[0] + '\'';
                } else {
                    output = 'usage: rm <file>';
                }
                break;

            case 'touch':
                if (args.length) {
                    output = 'created \'' + args[0] + '\'';
                } else {
                    output = 'usage: touch <file>';
                }
                break;

            case 'cat':
                if (args.length) {
                    output = 'cat: ' + args[0] + ': no such file';
                } else {
                    output = 'usage: cat <file>';
                }
                break;

            case 'echo':
                output = args.join(' ');
                break;

            case 'clear':
                body.innerHTML = '';
                this._printPrompt(winId);
                return;

            case 'about':
                output =
' Avenix v1.0\n' +
' -----------\n' +
' a desktop environment that runs entirely in your browser.\n' +
' built with vanilla HTML, CSS, and JavaScript — no frameworks,\n' +
' no build tools, no server. just a single HTML file and some JS.\n' +
'\n' +
' made by Shayan as a Hack Club project.\n' +
' took about [REDACTED] hours of debugging, refactoring,\n' +
' and staring at the screen wondering why things dont work.\n' +
'\n' +
' fun fact: the window manager was rewritten 4 times because\n' +
' i kept finding edge cases with z-index and drag events.';
                break;

            case 'time':
                output = 'current time: ' + new Date().toLocaleTimeString();
                break;

            case 'date':
                output = 'today: ' + new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
                break;

            case 'theme':
                if (args.length && window.osSettings) {
                    window.osSettings.set('theme', args[0]);
                    output = 'theme changed to \'' + args[0] + '\'';
                } else {
                    output = 'usage: theme <dark|light|ocean|forest|sunset|midnight|cyber|aurora>';
                }
                break;

            case 'uptime':
                var u = Math.floor((Date.now() - performance.now()) / 1000);
                var h = Math.floor(u / 3600);
                var m = Math.floor((u % 3600) / 60);
                var s = u % 60;
                output = 'uptime: ' + h + 'h ' + m + 'm ' + s + 's  (since this browser tab opened)';
                break;

            case 'whoami':
                var user = window.auth ? window.auth.getCurrentUser() : null;
                output = user ? user.username : 'guest';
                break;

            case 'neofetch':
                output =
'       ██╗  ██╗ █████╗  ██████╗██╗  ██╗\n' +
'       ██║  ██║██╔══██╗██╔════╝██║ ██╔╝\n' +
'       ███████║███████║██║     █████╔╝ \n' +
'       ██╔══██║██╔══██║██║     ██╔═██╗ \n' +
'       ██║  ██║██║  ██║╚██████╗██║  ██╗\n' +
'       ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝\n' +
' ───────────────────────────────────────\n' +
'  OS:        Avenix 1.0\n' +
'  Host:      ' + window.navigator.platform + '\n' +
'  Kernel:    JavaScript (V8)\n' +
'  Shell:     Avenix Terminal\n' +
'  Resolution: ' + window.innerWidth + 'x' + window.innerHeight + '\n' +
'  Theme:     ' + (window.osSettings ? window.osSettings.get('theme') : 'dark') + '\n' +
'  Uptime:    ' + h + 'h ' + m + 'm ' + s + 's\n' +
'  Packages:  5 (all built-in)\n' +
'  CPU:       ' + (navigator.hardwareConcurrency || '?') + ' cores\n' +
'  Memory:    ' + (performance.memory ? Math.round(performance.memory.jsHeapSizeLimit / 1048576) + 'MB' : 'N/A') + '\n' +
'  WM:        nullWM (Window Manager)\n' +
'  Emoji:     ✅';
                break;

            case 'exit':
                if (window.wm) {
                    var wins = window.wm.getAllWindows();
                    for (var i = 0; i < wins.length; i++) {
                        if (wins[i].appId === 'terminal') {
                            window.wm.destroy(wins[i].id);
                            break;
                        }
                    }
                }
                return;

            // === FUN COMMANDS ===

            case 'fortune':
                var fortunes = [
                    '"the best error message is the one you never see." — some dev',
                    '"i dont always test my code, but when i do, i do it in production."',
                    '"there are 10 types of people in the world: those who understand binary and those who don\'t."',
                    '"it works on my machine." — every developer ever',
                    '"a bug is just a feature you haven\'t documented yet."',
                    'you miss 100% of the shots you don\'t take. — wayne gretzky — michael scott',
                    '"the code compiles, ship it!"',
                    '"real programmers use butterflies." — xkcd',
                    '"i spent 3 hours fixing a bug that turned out to be a missing semicolon."',
                    '"Avenix was built one late night at a time."',
                    '"the best way to learn is to break things and fix them."',
                    '"why does it work? nobody knows. why does it break? also nobody knows."',
                    '"if at first you don\'t succeed, call it version 1.0."',
                    '"i have not failed. i\'ve just found 10,000 ways that won\'t work." — thomas edison',
                    '"sudo rm -rf / — do not actually run this. like ever."',
                    '"css is the real villain of web development."',
                    '"i understood closures after my 5th attempt."',
                    '"when in doubt, console.log() it out."',
                    '"this was supposed to be a simple calculator app. now i have an OS."'
                ];
                output = fortunes[Math.floor(Math.random() * fortunes.length)];
                break;

            case 'matrix':
                if (window.matrixRain) {
                    window.matrixRain.toggle();
                    output = window.matrixRain.isRunning() ? '🌧️ matrix rain started. welcome to the real world.' : '☀️ matrix rain stopped. back to reality.';
                } else {
                    output = 'matrix rain module not loaded.';
                }
                break;

            case 'hak':
                // simulated hacking sequence — purely cosmetic!
                output = '';
                this._startHackSequence(winId);
                return; // don't print prompt — sequence handles it

            case 'banner':
                output =
'  _   _ _    ____   _____ \n' +
' | \\ | | |  / / \\ / / _ \\\n' +
' |  \\| | | / /\\ V /| | | |\n' +
' | |\\  | |/ /  | | | |_| |\n' +
' |_| \\_|___/   |_|  \\___/ \n' +
'                           \n' +
' Avenix v1.0 — browser desktop';
                break;

            case 'cowsay':
                var text = args.join(' ') || 'moo?';
                var border = '+';
                for (var i = 0; i < text.length + 2; i++) border += '-';
                border += '+';
                output =
' ' + border + '\n' +
' | ' + text + ' |\n' +
' ' + border + '\n' +
'        \\   ^__^\n' +
'         \\  (oo)\\_______\n' +
'            (__)\\       )\\/\\\n' +
'                ||----w |\n' +
'                ||     ||';
                break;

            case 'sl':
                // the classic "sl" command for people who type "sl" instead of "ls"
                output = '';
                this._startSlAnimation(winId);
                return;

            case 'ping':
                var host = args.join(' ') || 'localhost';
                output = '';
                this._startPing(host, winId);
                return;

            case '42':
                output =
' the answer to the ultimate question of life,\n' +
' the universe, and everything is...\n' +
'\n' +
'      █████  42  █████\n' +
'\n' +
' thanks for asking, deep thought.';
                break;

            case 'calc':
                var expr = args.join(' ');
                if (!expr) {
                    output = 'usage: calc <expression>\n       example: calc 2 + 2 * 4';
                } else {
                    try {
                        // safe eval — only allows numbers and basic operators
                        // i know eval is "evil" but for a calc in a terminal
                        // it's fine. fight me.
                        var sanitized = expr.replace(/[^0-9+\-*/.()% ]/g, '');
                        if (sanitized) {
                            var result = Function('"use strict"; return (' + sanitized + ')')();
                            output = '= ' + result;
                        } else {
                            output = 'invalid expression';
                        }
                    } catch(e) {
                        output = 'error: ' + e.message;
                    }
                }
                break;

            case 'yes':
                // infinite "y" spam — classic unix command
                if (window.easterEggs) {
                    window.easterEggs.startYes(body);
                    output = 'press ctrl+c to stop... just kidding, it will stop on its own';
                } else {
                    output = 'y';
                }
                break;

            default:
                output = 'command not found: ' + command + '. type \'help\' for available commands.';
        }

        this._printOutput(output, winId);
        this._printPrompt(winId);
    }

    _printOutput(text, winId) {
        var body = this._getBody(winId);
        if (!body || !text) return;

        var lines = text.split('\n');
        for (var i = 0; i < lines.length; i++) {
            var el = document.createElement('div');
            el.className = 'terminal-line';
            el.textContent = lines[i];
            body.appendChild(el);
        }
        body.scrollTop = body.scrollHeight;
    }

    _startHackSequence(winId) {
        var body = this._getBody(winId);
        if (!body) return;

        var lines = [
            'initializing exploit vector...',
            'bypassing firewall... ████████░░ 80%',
            'injecting payload... ██████████ 100%',
            'escalating privileges...',
            'access granted.',
            '',
            '  ╔══════════════════════════════╗',
            '  ║  HACK THE PLANET!            ║',
            '  ║  (not really, this is fake)  ║',
            '  ╚══════════════════════════════╝',
            '',
            'you are now a 1337 h4x0r. use your powers wisely.'
        ];
        var i = 0;
        var interval = setInterval(function() {
            if (!body || !document.body.contains(body) || i >= lines.length) {
                clearInterval(interval);
                if (body) window.terminalApp._printPrompt(winId);
                return;
            }
            var el = document.createElement('div');
            el.className = 'terminal-line' + (i > 6 ? ' info' : '');
            el.textContent = lines[i];
            body.appendChild(el);
            body.scrollTop = body.scrollHeight;
            i++;
        }, 180);
    }

    _startSlAnimation(winId) {
        var body = this._getBody(winId);
        if (!body) return;

        var frames = [
            '      ====        ',
            '  ____||___       ',
            ' /_|____|_\\___    ',
            '|  CHOO CHOO!  |  ',
            '  ============    ',
            '',
            'you typed "sl" instead of "ls", didn\'t you?'
        ];

        for (var i = 0; i < frames.length; i++) {
            (function(idx) {
                setTimeout(function() {
                    if (!body || !document.body.contains(body)) return;
                    var el = document.createElement('div');
                    el.className = 'terminal-line info';
                    el.textContent = frames[idx];
                    body.appendChild(el);
                    body.scrollTop = body.scrollHeight;
                    if (idx === frames.length - 1) {
                        window.terminalApp._printPrompt(winId);
                    }
                }, idx * 200);
            })(i);
        }
    }

    _startPing(host, winId) {
        var body = this._getBody(winId);
        if (!body) return;

        var seq = 0;
        var maxSeq = 4;
        var interval = setInterval(function() {
            if (!body || !document.body.contains(body) || seq >= maxSeq) {
                clearInterval(interval);
                if (body) {
                    var stats = document.createElement('div');
                    stats.className = 'terminal-line';
                    stats.textContent = '--- ' + host + ' ping statistics ---\n4 packets transmitted, 4 received, 0% packet loss';
                    body.appendChild(stats);
                    window.terminalApp._printPrompt(winId);
                }
                return;
            }
            var ms = Math.floor(Math.random() * 80 + 10);
            var el = document.createElement('div');
            el.className = 'terminal-line';
            el.textContent = 'PING ' + host + ' (' + host + '): 56 bytes, seq=' + seq + ' time=' + ms + 'ms';
            body.appendChild(el);
            body.scrollTop = body.scrollHeight;
            seq++;
        }, 500);
    }
}

window.terminalApp = new TerminalApp();
