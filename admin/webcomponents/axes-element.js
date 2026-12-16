import { OverviewElement } from './overview-element.js';

const allowedPath = 'printer.control.safety.widgetMotionAllowed';
const resultPath = 'printer.control.widgetMotionResult';
const homeId = 'printer.control.home.all';
const steps = [1, 10, 100];
const arrows = { yPositive:'↑', xNegative:'←', xPositive:'→', yNegative:'↓', zNegative:'↑', zPositive:'↓' };
const labels = {
    de: {
        step:'Schrittweite', axes:'Achsen', home:'Home All', locked:'Bettbewegung und Home All sind vorerst gesperrt.', zNegative:'Bett hoch', zPositive:'Bett runter', confirm:'Bestätigen', cancel:'Nicht senden',
        homeAsk:'Alle Achsen referenzieren?', moveAsk:'Bewegung bestätigen:', idle:'Nur bei stillstehendem Druckauftrag verfügbar.',
        blocked:'Nur freigegebene X- und Y-Fahrtrichtungen sind verfügbar.',
        upgrade:'Für die Achsensteuerung ist der passende Teststand des Hauptadapters nötig.',
        pending:'Warte auf Rückmeldung vom Hauptadapter…', done:'Hauptadapter meldet: Bewegung abgeschlossen.',
        denied:'Hauptadapter meldet: Bewegung abgelehnt oder fehlgeschlagen. Prüfe das Adapterprotokoll.',
        interrupted:'Verbindung, Betriebsart oder Druckstatus geändert. Prüfe den Drucker.',
        failed:'Befehl konnte nicht gesendet werden.', timeout:'Keine Rückmeldung. Prüfe den Drucker vor einer Wiederholung.',
    },
    en: {
        step:'Step size', axes:'Axes', home:'Home All', locked:'Bed movement and Home All are temporarily disabled.', zNegative:'Raise bed', zPositive:'Lower bed', confirm:'Confirm', cancel:'Do not send',
        homeAsk:'Home all axes?', moveAsk:'Confirm movement:', idle:'Available only while the printer is idle.',
        blocked:'Only permitted X and Y directions are enabled.',
        upgrade:'Axis controls require the matching main-adapter test build.',
        pending:'Waiting for the main adapter…', done:'Main adapter reports: motion complete.',
        denied:'Main adapter rejected the move or reported a failure. Check the adapter log.',
        interrupted:'Connection, mode or print status changed. Check the printer.',
        failed:'Could not send the command.', timeout:'No response. Check the printer before retrying.',
    },
};
const css = `
:host{display:block;color:inherit;font:inherit}.layout{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.xy{display:grid;grid-template-columns:repeat(3,44px);gap:4px}.xy :nth-child(1){grid-column:2}.xy :nth-child(2){grid-row:2;grid-column:1}.xy :nth-child(3){grid-row:2;grid-column:3}.xy :nth-child(4){grid-row:3;grid-column:2}.z{display:grid;gap:4px}button,select{min-height:44px;background:var(--card,#263544);color:inherit;border:1px solid currentColor;border-radius:6px;font:inherit}button{min-width:44px;cursor:pointer}button:disabled,select:disabled{opacity:.52;cursor:default}button:focus-visible,select:focus-visible{outline:2px solid currentColor;outline-offset:1px}.note{margin:5px 0;font-size:.86em}.action{font-size:1.05em}.steps{display:flex;align-items:center;gap:7px}.confirm{display:flex;gap:6px}[hidden]{display:none!important}
`;

function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
}

function readJson(value) {
    try { return typeof value === 'string' ? JSON.parse(value) : null; } catch { return null; }
}

const jogId = (direction, step) => `printer.control.jog.widget.${direction}${step}`;
const directionLabel = key => `${key[0].toUpperCase()}${key.endsWith('Positive') ? '+' : '−'}`;

/** Axis tab: each button targets an atomic, validated command in the main adapter. */
export class AxesElement extends OverviewElement {
    static statePaths = ['info.connection','printer.info.ready','printer.job.state','printer.job.paused',
        'printer.control.safety.enabled',allowedPath,resultPath];
    step = 1;
    editing = false;
    armed = null;
    pending = null;
    timer = null;
    notice = '';

    _stop() {
        super._stop();
        this._clearArm();
        clearTimeout(this.timer);
        this.pending = null;
        this.notice = '';
        this.step = 1;
    }

    _clearArm() {
        clearTimeout(this.armed?.timer);
        this.armed = null;
    }

    _state() {
        const sub = this._subscription;
        const read = suffix => sub ? this._values.get(`${sub.instance}.${suffix}`) : undefined;
        const active = !this.editing && this.isConnected && typeof sub?.socket?.setState === 'function' &&
            read('info.connection') === true && read('printer.info.ready') === true &&
            read('printer.control.safety.enabled') === true && read('printer.job.paused') === false &&
            ['standby','complete','cancelled'].includes(read('printer.job.state'));
        const allowed = readJson(read(allowedPath));
        return { sub, active, available: Array.isArray(allowed), allowed: allowed || [], result: read(resultPath) };
    }

    _permitted(state, id) {
        // An older main adapter may still advertise Z. Never enable those commands here.
        return state.active && state.available && /^printer\.control\.jog\.widget\.[xy](Positive|Negative)(1|10|100)$/.test(id) &&
            state.allowed.includes(id);
    }

    _choose(direction) {
        const state = this._state();
        const id = direction === 'home' ? homeId : jogId(direction,this.step);
        if (!this._permitted(state,id) || this.pending || this.armed) return;
        this.notice = '';
        const arm = { id, sub:state.sub, direction, step:this.step };
        if (id === homeId || this.step === 100) {
            arm.timer = setTimeout(() => { this._clearArm(); this.render(); },10000);
            this.armed = arm;
            this.render();
            this._axisUi.yes.focus();
        } else {
            void this._send(arm);
        }
    }

    async _send(arm) {
        const state = this._state();
        this._clearArm();
        if (!arm || this.pending || arm.sub !== state.sub || this.step !== arm.step || !this._permitted(state,arm.id)) {
            this.render(); return;
        }
        arm.before = state.result;
        this.pending = arm;
        this.timer = setTimeout(() => {
            if (this.pending !== arm) return;
            this.pending = null;
            this.notice = 'timeout';
            this.render();
        },120000);
        this.render();
        try {
            await state.sub.socket.setState(`${state.sub.instance}.${arm.id}`,true);
        } catch {
            if (this.pending === arm) {
                this.pending = null;
                clearTimeout(this.timer);
                this.notice = 'failed';
                this.render();
            }
        }
    }

    render() {
        if (!this.isConnected || !this.shadowRoot) return;
        const t = labels[String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'];
        const state = this._state();
        if (!this._axisUi) {
            const style = node('style','',css);
            const selector = node('label','steps');
            const title = node('span'), step = node('select');
            for (const n of steps) {
                const option = node('option','',`${n} mm`); option.value = String(n); step.append(option);
            }
            step.addEventListener('change', () => {
                if (this.armed || this.pending || !steps.includes(Number(step.value))) return;
                this.step = Number(step.value); this.notice = ''; this.render();
            });
            selector.append(title,step);
            const layout = node('div','layout'), xy = node('div','xy'), z = node('div','z'), confirm = node('div','confirm');
            const button = (text, handler) => {
                const b = node('button','action',text);
                b.type = 'button'; b.addEventListener('click', event => { event.stopPropagation(); handler(); });
                return b;
            };
            const dirs = Object.fromEntries(Object.entries(arrows).map(([key,arrow]) => {
                const label = directionLabel(key);
                const b = button(`${arrow} ${label}`,() => this._choose(key));
                b.setAttribute('aria-label',label);
                (key.startsWith('z') ? z : xy).append(b);
                return [key,b];
            }));
            const home = button('⌂',() => this._choose('home'));
            const yes = button('✓',() => { void this._send(this.armed); }), no = button('×',() => { this._clearArm(); this.render(); });
            confirm.append(yes,no); layout.append(xy,z,home);
            const locked = node('p','note');
            const note = node('p','note'); note.setAttribute('role','status');
            this.shadowRoot.replaceChildren(style,selector,locked,note,layout,confirm);
            this._axisUi = { title,step,dirs,home,yes,no,note,locked,layout,confirm };
        }
        if (this.armed && !this._permitted(state,this.armed.id)) this._clearArm();
        if (this.pending) {
            const result = state.result !== this.pending.before ? readJson(state.result) : null;
            const key = !state.active ? 'interrupted' : result?.id === this.pending.id ?
                result.ok === true ? 'done' : 'denied' : '';
            if (key) { this.pending = null; clearTimeout(this.timer); this.notice = key; }
        }
        const ui = this._axisUi;
        ui.title.textContent = t.step;
        ui.locked.textContent = t.locked;
        ui.step.value = String(this.step);
        ui.step.disabled = !!(this.armed || this.pending);
        for (const [b,label] of [[ui.home,t.home],[ui.yes,t.confirm],[ui.no,t.cancel]]) {
            b.title = label; b.setAttribute('aria-label',label);
        }
        for (const [key,b] of Object.entries(ui.dirs)) {
            b.disabled = !!this.pending || !this._permitted(state,jogId(key,this.step));
            if (key.startsWith('z')) {
                b.textContent = `${arrows[key]} ${t[key]}`;
                b.setAttribute('aria-label',t[key]);
                b.title = t.locked;
            } else {
                b.title = `${directionLabel(key)} · ${this.step} mm`;
            }
        }
        ui.home.disabled = !!this.pending || !this._permitted(state,homeId);
        ui.layout.hidden = !!this.armed;
        ui.confirm.hidden = !this.armed;
        ui.note.textContent = this.armed ? this.armed.id === homeId ? t.homeAsk :
            `${t.moveAsk} ${directionLabel(this.armed.direction)} · ${this.armed.step} mm` :
            this.pending ? t.pending : this.notice ? t[this.notice] : !state.available ? t.upgrade : !state.active ? t.idle : t.blocked;
    }
}
