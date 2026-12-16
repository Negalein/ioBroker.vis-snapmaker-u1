import { AxesElement } from './axes-element.js';
import { OverviewElement } from './overview-element.js';

class ControlAxesElement extends AxesElement {}
if (!customElements.get("snapmaker-u1-vis1-control-axes")) customElements.define("snapmaker-u1-vis1-control-axes", ControlAxesElement);

const labels = {
    de: {
        title:'Snapmaker U1 Drucksteuerung', printTab:'Druck', axesTab:'Achsen', pause:'Pause', resume:'Fortsetzen', cancel:'Nicht senden',
        confirmPause:'Pause bestätigen', confirmResume:'Fortsetzen bestätigen', editor:'Im Editor werden keine Befehle gesendet.',
        offline:'Warte auf einen verbundenen, bereiten Drucker.', readonly:'Dieser Host erlaubt hier keine Steuerbefehle.',
        firmware:'Steuerung nur bei ausdrücklich gewähltem PAXX12-Modus verfügbar.', idle:'Kein steuerbarer Druckauftrag.',
        printing:'Druck läuft', paused:'Druck pausiert', pending:'Gesendet. Warte auf Rückmeldung vom Drucker…',
        timeout:'Keine Bestätigung vom Drucker. Prüfe den Drucker, bevor du es erneut versuchst.',
        interrupted:'Auftrag oder Verbindung geändert. Prüfe den aktuellen Druckstatus.',
        writeError:'Befehl konnte nicht über ioBroker gesendet werden.',
        askPause:'Diesen Druck pausieren?', askResume:'Diesen Druck fortsetzen?', donePause:'Drucker meldet: Druck pausiert.', doneResume:'Drucker meldet: Druck läuft.',
    },
    en: {
        title:'Snapmaker U1 Print Controls', printTab:'Print', axesTab:'Axes', pause:'Pause', resume:'Resume', cancel:'Do not send',
        confirmPause:'Confirm pause', confirmResume:'Confirm resume', editor:'No commands are sent in edit mode.',
        offline:'Waiting for a connected, ready printer.', readonly:'This host cannot send control commands.',
        firmware:'Controls require explicit PAXX12 firmware mode.', idle:'No print job available to control.',
        printing:'Printing', paused:'Paused', pending:'Sent. Waiting for the printer to confirm…',
        timeout:'No printer confirmation. Check the printer before trying again.',
        interrupted:'The job or connection changed. Check the current printer status.',
        writeError:'Could not send the command through ioBroker.',
        askPause:'Pause this print?', askResume:'Resume this print?', donePause:'Printer reports: paused.', doneResume:'Printer reports: printing.',
    },
};
const css = `
:host{display:block;width:100%;height:100%;font:var(--u1-font-size,14px) var(--u1-font-family,Arial,sans-serif);color:var(--u1-text-color,#eaf0f5);--panel:var(--u1-panel-color,#17202a);--card:var(--u1-card-color,#263544)}
:host([theme=light]){color:var(--u1-text-color,#182432);--panel:var(--u1-panel-color,#eef3f8);--card:var(--u1-card-color,#dce6f0)}
*{box-sizing:border-box}[hidden]{display:none!important}.panel{height:100%;overflow:auto;background:var(--panel);padding:10px;border-radius:10px;display:grid;align-content:start;gap:7px}.job{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.buttons{display:flex;flex-wrap:wrap;gap:6px}button{font:inherit;color:inherit;background:var(--card);border:1px solid currentColor;border-radius:6px;inline-size:44px;block-size:44px;padding:0;display:grid;place-items:center;cursor:pointer}button svg{width:22px;height:22px;display:block;pointer-events:none}button:disabled{opacity:.52;cursor:default}button:focus-visible{outline:2px solid currentColor;outline-offset:1px}.tabs{display:flex;gap:5px}.tabs button{inline-size:auto;min-width:58px;block-size:34px;padding:0 10px}.tabs [aria-pressed=true]{font-weight:bold;box-shadow:inset 0 -3px currentColor}.note{margin:0;font-size:.86em}
`;

function make(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
}

const iconPaths = {
    pause: 'M6 4h4v16H6z M14 4h4v16h-4z',
    resume: 'M8 4l12 8-12 8z',
    confirm: 'M4 13l5 5L20 6l-2-2-9 10-3-3z',
    cancel: 'M6 4l6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6-6-6z',
};

function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', iconPaths[name]);
    path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
}

function nameButton(button, label) {
    button.setAttribute('aria-label', label);
    button.title = label;
}

export class ControlElement extends OverviewElement {
    static statePaths = ['info.connection','printer.info.ready','printer.job.state','printer.job.paused','printer.job.filename',
        'printer.control.safety.enabled','printer.control.safety.jobControlAllowed'];
    _editing = false;
    _tab = 'print';
    _armed = null;
    _pending = null;
    _notice = '';
    _timer = null;

    set settings(value) {
        const input = { ...value };
        delete input.batteryOid;
        super.settings = input;
    }

    get settings() { return super.settings; }

    set editMode(value) {
        this._editing = value === true;
        if (this._editing) this._clearArm();
        this.render();
    }

    get editMode() { return this._editing; }

    _stop() {
        super._stop();
        this._clearArm();
        clearTimeout(this._timer);
        this._pending = null;
        this._notice = '';
    }

    _clearArm() {
        clearTimeout(this._armed?.timer);
        this._armed = null;
    }

    _read() {
        const sub = this._subscription;
        const read = suffix => sub ? this._values.get(`${sub.instance}.${suffix}`) : undefined;
        const phase = read('printer.job.state');
        const paused = read('printer.job.paused');
        const job = read('printer.job.filename');
        const online = read('info.connection') === true && read('printer.info.ready') === true;
        const eligible = read('printer.control.safety.enabled') === true;
        let action = '';
        if (phase === 'printing' && paused === false) action = 'pause';
        if (phase === 'paused' && paused === true) action = 'resume';
        const reason = this._editing ? 'editor' : !online ? 'offline' : !eligible ? 'firmware' :
            typeof sub?.socket?.setState !== 'function' ? 'readonly' :
                read('printer.control.safety.jobControlAllowed') !== true || !action || !job ? 'idle' : '';
        return { sub, phase, paused, job, online, eligible, action, reason };
    }

    _ask(action) {
        const state = this._read();
        if (state.reason || state.action !== action || this._pending || this._armed) return;
        this._notice = '';
        this._armed = { action, job: state.job, sub: state.sub, timer: setTimeout(() => {
            this._clearArm();
            this.render();
        }, 10000) };
        this.render();
        this._ui.confirm.focus();
    }

    async _confirm() {
        const arm = this._armed;
        const state = this._read();
        this._clearArm();
        if (!arm || this._pending || state.reason || state.sub !== arm.sub || state.job !== arm.job || state.action !== arm.action) {
            this.render();
            return;
        }
        this._pending = arm;
        this._notice = '';
        this._timer = setTimeout(() => {
            if (this._pending !== arm) return;
            this._pending = null;
            this._notice = 'timeout';
            this.render();
        }, 20000);
        this.render();
        try {
            await state.sub.socket.setState(`${state.sub.instance}.printer.control.job.${arm.action}`, true);
        } catch {
            if (this._pending === arm) {
                this._pending = null;
                clearTimeout(this._timer);
                this._notice = 'writeError';
                this.render();
            }
        }
    }

    render() {
        if (!this.isConnected || !this.shadowRoot) return;
        const state = this._read();
        const t = labels[String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'];
        if (!this._ui) {
            const style = make('style','',css);
            const panel = make('section','panel');
            const title = make('strong'), job = make('div','job'), note = make('p','note');
            note.setAttribute('role','status');
            const buttons = make('div','buttons');
            const button = (symbol, handler) => {
                const b = make('button'); b.type = 'button'; b.append(icon(symbol)); b.addEventListener('click', event => { event.stopPropagation(); handler(); });
                buttons.append(b); return b;
            };
            const pause = button('pause', () => this._ask('pause')), resume = button('resume', () => this._ask('resume'));
            const confirm = button('confirm', () => { void this._confirm(); });
            const cancel = button('cancel', () => { const action=this._armed?.action; this._clearArm(); this.render(); (action==='resume' ? resume : pause).focus(); });
            const tabs = make('div','tabs');
            const tab = name => {
                const b = make('button'); b.type = 'button';
                b.addEventListener('click', event => {
                    event.stopPropagation();
                    if (this._pending || this._ui.axes.pending) return;
                    this._clearArm();
                    this._ui.axes._clearArm();
                    this._tab = name;
                    this.render();
                });
                tabs.append(b); return b;
            };
            const printTab = tab('print'), axesTab = tab('axes');
            const axes = document.createElement('snapmaker-u1-vis1-control-axes');
            panel.append(title,tabs,job,note,buttons,axes);
            this.shadowRoot.replaceChildren(style,panel);
            this._ui = { title,job,note,buttons,pause,resume,confirm,cancel,printTab,axesTab,axes };
        }
        if (this._armed && (state.reason || state.sub !== this._armed.sub ||
            state.job !== this._armed.job || state.action !== this._armed.action)) this._clearArm();
        if (this._pending) {
            const { job, action } = this._pending;
            const result = !state.online || !state.eligible || state.job !== job ? 'interrupted' :
                action === 'pause' && state.phase === 'paused' && state.paused === true ? 'donePause' :
                    action === 'resume' && state.phase === 'printing' && state.paused === false ? 'doneResume' : '';
            if (result) {
                clearTimeout(this._timer);
                this._pending = null;
                this._notice = result;
            }
        }
        const ui = this._ui;
        const showAxes = this._tab === 'axes';
        ui.printTab.textContent = t.printTab;
        ui.axesTab.textContent = t.axesTab;
        ui.printTab.setAttribute('aria-pressed',String(!showAxes));
        ui.axesTab.setAttribute('aria-pressed',String(showAxes));
        ui.printTab.disabled = !!ui.axes.pending;
        ui.axesTab.disabled = !!this._pending;
        ui.note.hidden = ui.buttons.hidden = showAxes;
        ui.axes.hidden = !showAxes;
        ui.axes.editing = this._editing || !showAxes;
        if (showAxes || ui.axes.socket) ui.axes.socket = this._socket;
        if (ui.axes.settings.instance !== this.settings.instance) ui.axes.settings = { instance: this.settings.instance };
        ui.axes.render();
        ui.title.textContent = t.title;
        ui.job.textContent = state.online && typeof state.job === 'string' ? state.job : '';
        ui.job.title = ui.job.textContent;
        ui.job.hidden = showAxes || !ui.job.textContent;
        nameButton(ui.pause, t.pause);
        nameButton(ui.resume, t.resume);
        nameButton(ui.confirm, this._armed?.action === 'resume' ? t.confirmResume : t.confirmPause);
        nameButton(ui.cancel, t.cancel);
        ui.pause.hidden = ui.resume.hidden = !!this._armed;
        ui.confirm.hidden = ui.cancel.hidden = !this._armed;
        ui.pause.disabled = !!(state.reason || this._pending || state.action !== 'pause');
        ui.resume.disabled = !!(state.reason || this._pending || state.action !== 'resume');
        const key = this._armed ? (this._armed.action === 'resume' ? 'askResume' : 'askPause') : this._pending ? 'pending' : state.reason || this._notice || (state.action === 'pause' ? 'printing' : 'paused');
        ui.note.textContent = t[key];
    }
}
