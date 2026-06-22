/*
 * calculator.js — i know, every OS has a calculator but
 * i wanted mine to look like a real pocket calculator.
 * 
 * this was harder than i expected because of operator
 * precedence. i gave up and just did left-to-right lol.
 * it works fine for basic stuff!
 *
 * TODO: add keyboard support so you can type numbers
 */

class CalculatorApp {
    constructor() {
        this.display = '0';
        this.previousValue = null;
        this.operator = null;
        this.waitingForOperand = false;
        this.history = [];
    }

    open(winId, body) {
        body.innerHTML = '';
        var container = document.createElement('div');
        container.className = 'app-container calc-container';

        // the html structure — i used a grid for the buttons
        // makes alignment way easier than flex for a keypad
        container.innerHTML = `
            <div class="calc-display" id="calc-display-${winId}">0</div>
            <div class="calc-history" id="calc-history-${winId}"></div>
            <div class="calc-keypad">
                <button class="calc-btn calc-func" data-action="clear">AC</button>
                <button class="calc-btn calc-func" data-action="negate">±</button>
                <button class="calc-btn calc-func" data-action="percent">%</button>
                <button class="calc-btn calc-op" data-action="divide">÷</button>
                <button class="calc-btn calc-num" data-value="7">7</button>
                <button class="calc-btn calc-num" data-value="8">8</button>
                <button class="calc-btn calc-num" data-value="9">9</button>
                <button class="calc-btn calc-op" data-action="multiply">×</button>
                <button class="calc-btn calc-num" data-value="4">4</button>
                <button class="calc-btn calc-num" data-value="5">5</button>
                <button class="calc-btn calc-num" data-value="6">6</button>
                <button class="calc-btn calc-op" data-action="subtract">−</button>
                <button class="calc-btn calc-num" data-value="1">1</button>
                <button class="calc-btn calc-num" data-value="2">2</button>
                <button class="calc-btn calc-num" data-value="3">3</button>
                <button class="calc-btn calc-op" data-action="add">+</button>
                <button class="calc-btn calc-num zero" data-value="0">0</button>
                <button class="calc-btn calc-num" data-value=".">.</button>
                <button class="calc-btn calc-eq" data-action="equals">=</button>
            </div>
            <div class="calc-credit">Avenix calc v1.0 — left to right precision™</div>
        `;

        body.appendChild(container);

        var self = this;
        var displayEl = document.getElementById('calc-display-' + winId);

        // event delegation on the keypad — learned this pattern
        // from a stack overflow post about handling many buttons
        container.querySelector('.calc-keypad').addEventListener('click', function(e) {
            var btn = e.target.closest('.calc-btn');
            if (!btn) return;

            var action = btn.dataset.action;
            var value = btn.dataset.value;

            if (value) {
                self.inputDigit(value, displayEl, winId);
            } else if (action) {
                self.handleAction(action, displayEl, winId);
            }
        });
    }

    inputDigit(digit, displayEl, winId) {
        if (this.waitingForOperand) {
            this.display = digit === '.' ? '0.' : digit;
            this.waitingForOperand = false;
        } else {
            if (digit === '.' && this.display.includes('.')) return;
            if (this.display === '0' && digit !== '.') {
                this.display = digit;
            } else {
                this.display += digit;
            }
        }
        this.updateDisplay(displayEl, winId);
    }

    handleAction(action, displayEl, winId) {
        var current = parseFloat(this.display);
        var historyEl = document.getElementById('calc-history-' + winId);

        switch (action) {
            case 'clear':
                this.display = '0';
                this.previousValue = null;
                this.operator = null;
                this.waitingForOperand = false;
                if (historyEl) historyEl.textContent = '';
                break;

            case 'negate':
                this.display = String(-current);
                break;

            case 'percent':
                this.display = String(current / 100);
                break;

            case 'add':
            case 'subtract':
            case 'multiply':
            case 'divide':
                if (this.operator && !this.waitingForOperand) {
                    this.previousValue = this.compute(this.previousValue, current, this.operator);
                    this.display = String(this.previousValue);
                } else {
                    this.previousValue = current;
                }
                this.operator = action;
                this.waitingForOperand = true;
                var opSymbols = { add:'+', subtract:'−', multiply:'×', divide:'÷' };
                if (historyEl) historyEl.textContent = this.previousValue + ' ' + opSymbols[action];
                break;

            case 'equals':
                if (this.operator && !this.waitingForOperand) {
                    var result = this.compute(this.previousValue, current, this.operator);
                    var opSymbols = { add:'+', subtract:'−', multiply:'×', divide:'÷' };
                    if (historyEl) historyEl.textContent = this.previousValue + ' ' + opSymbols[this.operator] + ' ' + current + ' =';
                    this.display = String(result);
                    this.previousValue = result;
                    this.operator = null;
                    this.waitingForOperand = true;
                }
                break;
        }
        this.updateDisplay(displayEl, winId);
    }

    compute(a, b, op) {
        switch (op) {
            case 'add': return a + b;
            case 'subtract': return a - b;
            case 'multiply': return a * b;
            case 'divide': return b !== 0 ? a / b : 'error';
            default: return b;
        }
    }

    updateDisplay(displayEl, winId) {
        if (displayEl) displayEl.textContent = this.display;
    }
}

window.calculatorApp = new CalculatorApp();
