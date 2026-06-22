/*
 * easterEggs.js — hidden surprises because every good OS
 * needs secrets. the original Mac OS had easter eggs too!
 *
 * konami code: up up down down left right left right b a
 * "sudo" in terminal: changes prompt color for that session
 * triple-click on the Avenix logo: confetti
 */

var easterEggs = (function() {
    // --- KONAMI CODE ---
    var konamiSeq = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    var konamiIdx = 0;
    var konamiTriggered = false; // only once per session

    // --- SUPER SECRET CLICK COUNTER ---
    var clickCount = 0;
    var clickTimer = null;

    // --- SUDO MODE ---
    var sudoMode = false;

    function init() {
        document.addEventListener('keydown', function(e) {
            // konami code
            var key = e.key;
            if (key === konamiSeq[konamiIdx]) {
                konamiIdx++;
                if (konamiIdx === konamiSeq.length) {
                    konamiIdx = 0;
                    if (!konamiTriggered) {
                        konamiTriggered = true;
                        triggerKonami();
                    }
                }
            } else {
                konamiIdx = 0;
            }
        });

        // click counter on the login logo
        var logo = document.querySelector('.login-logo');
        if (logo) {
            logo.addEventListener('click', function() {
                clickCount++;
                if (clickCount >= 10) {
                    clickCount = 0;
                    triggerSecretClick();
                }
            });
        }

        console.log('%c Avenix v1.0 ', 'background:#007aff;color:#fff;font-size:16px;font-weight:bold');
        console.log('%c try the konami code 😉 ', 'color:#00ff88;font-size:12px');
    }

    function triggerKonami() {
        // flash the screen green and show a message
        var flash = document.createElement('div');
        flash.style.cssText = 'position:fixed;inset:0;background:#00ff88;z-index:999999;opacity:0;animation:konamiFlash 0.8s ease;pointer-events:none;';
        document.body.appendChild(flash);

        // add @keyframes for the flash
        var style = document.createElement('style');
        style.textContent = '@keyframes konamiFlash { 0%{opacity:0.6} 100%{opacity:0} }';
        document.head.appendChild(style);

        setTimeout(function() { flash.remove(); }, 1000);

        if (window.showToast) {
            window.showToast('🔓 KONAMI CODE ACTIVATED — you found it!', 'success');
            setTimeout(function() {
                window.showToast('you are now in dev mode 🤘', 'info');
            }, 1200);
        }

        // enable sudo mode as a bonus
        sudoMode = true;
    }

    function triggerSecretClick() {
        // confetti-like effect on the login screen
        var colors = ['#00ff88','#ff00ff','#00ccff','#ffff00','#ff6b6b'];
        for (var i = 0; i < 30; i++) {
            var dot = document.createElement('div');
            dot.style.cssText = 'position:fixed;width:6px;height:6px;border-radius:50%;background:' +
                colors[Math.floor(Math.random() * colors.length)] +
                ';left:' + (Math.random() * window.innerWidth) + 'px' +
                ';top:' + (Math.random() * window.innerHeight) + 'px' +
                ';z-index:999999;pointer-events:none;' +
                'animation:confettiFall ' + (0.5 + Math.random() * 1.5) + 's ease forwards;';
            document.body.appendChild(dot);
            setTimeout(function(d) { d.remove(); }, 3000, dot);
        }

        // add confetti keyframes
        var style = document.createElement('style');
        style.textContent = '@keyframes confettiFall { 0%{opacity:1;transform:translateY(0) rotate(0deg)} 100%{opacity:0;transform:translateY(200px) rotate(720deg)} }';
        document.head.appendChild(style);

        if (window.showToast) {
            window.showToast('🎉 secret found!', 'success');
        }
    }

    function getSudoMode() { return sudoMode; }

    function enableSudo() { sudoMode = true; }

    // --- YES COMMAND EASTER EGG ---
    var yesInterval = null;
    function startYes(body) {
        if (yesInterval) return;
        var count = 0;
        yesInterval = setInterval(function() {
            if (!body || !document.body.contains(body) || count > 200) {
                clearInterval(yesInterval);
                yesInterval = null;
                return;
            }
            var line = document.createElement('div');
            line.className = 'terminal-line';
            line.textContent = 'y';
            body.appendChild(line);
            body.scrollTop = body.scrollHeight;
            count++;
        }, 30);
    }

    function stopYes() {
        if (yesInterval) {
            clearInterval(yesInterval);
            yesInterval = null;
        }
    }

    return {
        init: init,
        getSudoMode: getSudoMode,
        enableSudo: enableSudo,
        startYes: startYes,
        stopYes: stopYes
    };
})();

window.easterEggs = easterEggs;
