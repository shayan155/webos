/*
 * matrixRain.js — the iconic green rain from the Matrix
 * i spent like 3 hours tweaking the character speed and fade
 * to get that "real" look. still not perfect but close enough!
 *
 * learned: Canvas 2D is surprisingly fast if you only draw
 * changed pixels and skip clearRect. dirty rectangle trick.
 */

var matrixRain = (function() {
    var canvas, ctx;
    var drops = [];
    var cols = 0;
    var fontSize = 14;
    var running = false;
    var animId = null;
    var opacity = 0.15; // how visible the rain is (blended with desktop)

    // katakana + latin + numbers — the classic matrix mix
    var chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF';

    function init() {
        canvas = document.getElementById('matrix-canvas');
        if (!canvas) return;
        ctx = canvas.getContext('2d');
        resize();
        window.addEventListener('resize', resize);
    }

    function resize() {
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        cols = Math.floor(canvas.width / fontSize);
        // reinitialize drops on resize to avoid weird spacing
        drops = [];
        for (var i = 0; i < cols; i++) {
            drops[i] = Math.floor(Math.random() * -canvas.height / fontSize);
        }
    }

    function draw() {
        if (!ctx) return;

        // semi-transparent black rectangle = fade trail effect
        // this is the trick — instead of clearing, we draw a
        // translucent rect so old characters slowly fade out
        ctx.fillStyle = 'rgba(5, 5, 5, ' + (1 - opacity) + ')';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#00ff88';
        ctx.font = fontSize + 'px monospace';

        for (var i = 0; i < drops.length; i++) {
            // random character from our set
            var ch = chars[Math.floor(Math.random() * chars.length)];
            ctx.fillText(ch, i * fontSize, drops[i] * fontSize);

            // bright white leading character for that glow effect
            if (drops[i] * fontSize > 0 && Math.random() > 0.98) {
                ctx.fillStyle = '#ccffdd';
                ctx.fillText(ch, i * fontSize, drops[i] * fontSize);
                ctx.fillStyle = '#00ff88';
            }

            // reset drop when it goes off screen
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
            }
            drops[i]++;
        }

        animId = requestAnimationFrame(draw);
    }

    function start(opts) {
        if (opts && opts.opacity) opacity = opts.opacity;
        if (running) return;
        running = true;
        if (!canvas) init();
        canvas.style.display = 'block';
        draw();
    }

    function stop() {
        running = false;
        if (animId) {
            cancelAnimationFrame(animId);
            animId = null;
        }
        if (canvas) {
            canvas.style.display = 'none';
        }
    }

    function toggle() {
        if (running) stop();
        else start();
    }

    function isRunning() { return running; }

    // expose these so terminal can control it
    return {
        init: init,
        start: start,
        stop: stop,
        toggle: toggle,
        isRunning: isRunning
    };
})();

window.matrixRain = matrixRain;
