/*
 * musicPlayer.js — a macos-style music player
 *
 * this was surprisingly fun to make. the visualizer uses
 * the web audio api to get frequency data from the audio
 * context. i wanted those bouncing bars like itunes had.
 *
 * no actual audio files included — it generates tones
 * using oscillators. the "songs" are just metadata that
 * changes the oscillator frequency.
 *
 * TODO: drag & drop actual audio files
 */

class MusicPlayerApp {
    constructor() {
        this.ctx = null;
        this.osc = null;
        this.gain = null;
        this.analyser = null;
        this.playing = false;
        this.currentTrack = 0;
        this.animId = null;
        this.tracks = [
            { title: 'Starlight', artist: 'Synthwave Dreams', duration: '3:42', freq: 261.63 },
            { title: 'Neon Nights', artist: 'Retro Future', duration: '4:15', freq: 329.63 },
            { title: 'Ocean Drive', artist: 'Chillwave Collective', duration: '3:58', freq: 392.00 },
            { title: 'Pixel Rain', artist: '8-Bit Heroes', duration: '2:55', freq: 440.00 },
            { title: 'Deep Space', artist: 'Ambient Explorers', duration: '5:20', freq: 220.00 }
        ];
    }

    open(winId, body) {
        body.innerHTML = '';
        var c = document.createElement('div');
        c.className = 'app-container music-player';
        c.innerHTML = this._render();
        body.appendChild(c);
        this._bindUI(winId);
        this._renderPlaylist();
        this._selectTrack(0);
    }

    _render() {
        return '' +
            '<div class="mp-main">' +
            '  <div class="mp-artwork" id="mp-artwork">' +
            '    <div class="mp-art-glow"></div>' +
            '    <div class="mp-art-inner"><i class="fas fa-music"></i></div>' +
            '  </div>' +
            '  <div class="mp-info">' +
            '    <div class="mp-title" id="mp-title">Select a track</div>' +
            '    <div class="mp-artist" id="mp-artist"></div>' +
            '  </div>' +
            '  <div class="mp-progress">' +
            '    <div class="mp-time" id="mp-current-time">0:00</div>' +
            '    <div class="mp-bar" id="mp-progress-bar"><div class="mp-bar-fill" id="mp-bar-fill"></div></div>' +
            '    <div class="mp-time" id="mp-total-time">0:00</div>' +
            '  </div>' +
            '  <div class="mp-controls">' +
            '    <button class="mp-btn" id="mp-prev"><i class="fas fa-step-backward"></i></button>' +
            '    <button class="mp-btn mp-play-btn" id="mp-play"><i class="fas fa-play"></i></button>' +
            '    <button class="mp-btn" id="mp-next"><i class="fas fa-step-forward"></i></button>' +
            '  </div>' +
            '  <div class="mp-visualizer" id="mp-visualizer"></div>' +
            '</div>' +
            '<div class="mp-playlist" id="mp-playlist"></div>';
    }

    _bindUI(winId) {
        var self = this;
        document.getElementById('mp-play').addEventListener('click', function() { self._togglePlay(); });
        document.getElementById('mp-next').addEventListener('click', function() { self._next(); });
        document.getElementById('mp-prev').addEventListener('click', function() { self._prev(); });
    }

    _renderPlaylist() {
        var el = document.getElementById('mp-playlist');
        el.innerHTML = '';
        for (var i = 0; i < this.tracks.length; i++) {
            var t = this.tracks[i];
            var item = document.createElement('div');
            item.className = 'mp-playlist-item' + (i === this.currentTrack ? ' active' : '');
            item.dataset.idx = i;
            item.innerHTML = '' +
                '<div class="mp-pl-num">' + (i + 1) + '</div>' +
                '<div class="mp-pl-info">' +
                '  <div class="mp-pl-title">' + t.title + '</div>' +
                '  <div class="mp-pl-artist">' + t.artist + '</div>' +
                '</div>' +
                '<div class="mp-pl-dur">' + t.duration + '</div>';
            item.addEventListener('click', function() {
                var idx = parseInt(this.dataset.idx);
                this._selectTrack(idx);
                if (!this.playing) this._togglePlay();
            }.bind(this));
            el.appendChild(item);
        }
    }

    _selectTrack(idx) {
        this.currentTrack = idx;
        var t = this.tracks[idx];
        document.getElementById('mp-title').textContent = t.title;
        document.getElementById('mp-artist').textContent = t.artist;
        document.getElementById('mp-total-time').textContent = t.duration;

        var items = document.querySelectorAll('.mp-playlist-item');
        for (var i = 0; i < items.length; i++) {
            items[i].classList.toggle('active', i === idx);
        }

        var artwork = document.getElementById('mp-artwork');
        var colors = [
            ['#667eea', '#764ba2'],
            ['#f093fb', '#f5576c'],
            ['#4facfe', '#00f2fe'],
            ['#43e97b', '#38f9d7'],
            ['#fa709a', '#fee140']
        ];
        var c = colors[idx % colors.length];
        artwork.style.background = 'linear-gradient(135deg, ' + c[0] + ', ' + c[1] + ')';

        if (this.playing) {
            this._stopAudio();
            this._startAudio();
        }
    }

    _togglePlay() {
        var btn = document.getElementById('mp-play');
        if (this.playing) {
            this._stopAudio();
            btn.innerHTML = '<i class="fas fa-play"></i>';
        } else {
            this._startAudio();
            btn.innerHTML = '<i class="fas fa-pause"></i>';
        }
        this.playing = !this.playing;
    }

    _startAudio() {
        try {
            if (!this.ctx) {
                this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (this.ctx.state === 'suspended') this.ctx.resume();

            var t = this.tracks[this.currentTrack];
            this.osc = this.ctx.createOscillator();
            this.gain = this.ctx.createGain();
            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = 64;

            this.osc.type = 'sine';
            this.osc.frequency.value = t.freq;
            this.gain.gain.value = 0.08;
            this.osc.connect(this.gain);
            this.gain.connect(this.analyser);
            this.analyser.connect(this.ctx.destination);
            this.osc.start();

            this._startVisualizer();
            this._startProgress();
        } catch(e) {
            console.warn('audio not available:', e);
        }
    }

    _stopAudio() {
        if (this.osc) { try { this.osc.stop(); } catch(e) {} this.osc = null; }
        if (this.animId) { cancelAnimationFrame(this.animId); this.animId = null; }
        if (this._progInterval) { clearInterval(this._progInterval); this._progInterval = null; }
        document.getElementById('mp-current-time').textContent = '0:00';
        document.getElementById('mp-bar-fill').style.width = '0%';
        this._clearBars();
    }

    _startVisualizer() {
        var viz = document.getElementById('mp-visualizer');
        var bars = [];
        for (var i = 0; i < 32; i++) {
            var bar = document.createElement('div');
            bar.className = 'mp-viz-bar';
            viz.appendChild(bar);
            bars.push(bar);
        }

        var draw = function() {
            if (!this.analyser) return;
            var data = new Uint8Array(this.analyser.frequencyBinCount);
            this.analyser.getByteFrequencyData(data);
            for (var i = 0; i < bars.length && i < data.length; i++) {
                var h = Math.max(2, data[i] / 3);
                bars[i].style.height = h + 'px';
            }
            this.animId = requestAnimationFrame(draw.bind(this));
        }.bind(this);
        draw();
    }

    _clearBars() {
        var viz = document.getElementById('mp-visualizer');
        viz.innerHTML = '';
    }

    _startProgress() {
        var start = Date.now();
        var dur = 30;
        this._progInterval = setInterval(function() {
            var elapsed = (Date.now() - start) / 1000;
            if (elapsed >= dur) {
                this._next();
                return;
            }
            var pct = (elapsed / dur) * 100;
            document.getElementById('mp-bar-fill').style.width = pct + '%';
            var m = Math.floor(elapsed / 60);
            var s = Math.floor(elapsed % 60);
            document.getElementById('mp-current-time').textContent = m + ':' + String(s).padStart(2, '0');
        }.bind(this), 200);
    }

    _next() {
        var idx = (this.currentTrack + 1) % this.tracks.length;
        this._selectTrack(idx);
    }

    _prev() {
        var idx = (this.currentTrack - 1 + this.tracks.length) % this.tracks.length;
        this._selectTrack(idx);
    }
}

window.musicPlayerApp = new MusicPlayerApp();
