import { OverviewElement } from './overview-element.js';

const labels = {
    de: {
        title:'Snapmaker U1 Drucksteuerung', pause:'Pause', resume:'Fortsetzen', cancel:'Nicht senden',
        confirmPause:'Pause bestätigen', confirmResume:'Fortsetzen bestätigen', editor:'Im Editor werden keine Befehle gesendet.',
        offline:'Warte auf einen verbundenen, bereiten Drucker.', readonly:'Dieser Host erlaubt hier keine Steuerbefehle.',
        firmware:'Steuerung nur bei ausdrücklich gewähltem PAXX12-Modus verfügbar.', idle:'Kein steuerbarer Druckauftrag.',
        printing:'Druck läuft', paused:'Druck pausiert', pending:'Gesendet. Warte auf Rückmeldung vom Drucker…',
        timeout:'Keine Bestätigung vom Drucker. Prüfe den Drucker, bevor du es erneut versuchst.',
        interrupted:'Auftrag oder Verbindung geändert. Prüfe den aktuellen Druckstatus.',
        writeError:'Befehl konnte nicht über ioBroker gesendet werden.',
        light:'Druckraumbeleuchtung', lightOn:'Licht einschalten', lightOff:'Licht ausschalten',
        lightPending:'Lichtbefehl gesendet. Warte auf Rückmeldung…', lightFailed:'Lichtbefehl fehlgeschlagen oder nicht bestätigt.',
        lightDoneOn:'Drucker meldet: Licht eingeschaltet.', lightDoneOff:'Drucker meldet: Licht ausgeschaltet.',
        askPause:'Diesen Druck pausieren?', askResume:'Diesen Druck fortsetzen?', donePause:'Drucker meldet: Druck pausiert.', doneResume:'Drucker meldet: Druck läuft.',
    },
    en: {
        title:'Snapmaker U1 Print Controls', pause:'Pause', resume:'Resume', cancel:'Do not send',
        confirmPause:'Confirm pause', confirmResume:'Confirm resume', editor:'No commands are sent in edit mode.',
        offline:'Waiting for a connected, ready printer.', readonly:'This host cannot send control commands.',
        firmware:'Controls require explicit PAXX12 firmware mode.', idle:'No print job available to control.',
        printing:'Printing', paused:'Paused', pending:'Sent. Waiting for the printer to confirm…',
        timeout:'No printer confirmation. Check the printer before trying again.',
        interrupted:'The job or connection changed. Check the current printer status.',
        writeError:'Could not send the command through ioBroker.',
        light:'Chamber light', lightOn:'Turn light on', lightOff:'Turn light off',
        lightPending:'Light command sent. Waiting for confirmation…', lightFailed:'Light command failed or was not confirmed.',
        lightDoneOn:'Printer reports: light on.', lightDoneOff:'Printer reports: light off.',
        askPause:'Pause this print?', askResume:'Resume this print?', donePause:'Printer reports: paused.', doneResume:'Printer reports: printing.',
    },
};
const css = `
:host{display:block;width:100%;height:100%;font:var(--u1-font-size,14px) var(--u1-font-family,Arial,sans-serif);color:var(--u1-text-color,#eaf0f5);--panel:var(--u1-panel-color,#17202a);--card:var(--u1-card-color,#263544)}
:host([theme=light]){color:var(--u1-text-color,#182432);--panel:var(--u1-panel-color,#eef3f8);--card:var(--u1-card-color,#dce6f0)}
*{box-sizing:border-box}[hidden]{display:none!important}.panel{height:100%;overflow:auto;background:var(--panel);padding:10px;border-radius:10px;display:flex;flex-direction:column;gap:7px}.job{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.buttons{display:flex;flex:1 0 auto;flex-wrap:wrap;justify-content:center;align-content:center;align-items:center;gap:6px}button{font:inherit;color:inherit;background:var(--card);border:1px solid currentColor;border-radius:6px;inline-size:44px;block-size:44px;padding:0;display:grid;place-items:center;cursor:pointer}button[aria-pressed=true]{box-shadow:inset 0 0 0 3px currentColor}button svg{width:22px;height:22px;display:block;pointer-events:none}button:disabled{opacity:.52;cursor:default}button:focus-visible{outline:2px solid currentColor;outline-offset:1px}.note{margin:0;font-size:.86em}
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
    light: 'M12 2a7 7 0 0 0-4 12.75V17h8v-2.25A7 7 0 0 0 12 2z M9 19h6v2H9z',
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
        'printer.control.safety.enabled','printer.control.safety.jobControlAllowed',
        'printer.light.available','printer.light.on','printer.light.lastError'];
    _editing = false;
    _armed = null;
    _pending = null;
    _notice = '';
    _timer = null;
    _lightPending = null;
    _lightTimer = null;
    _lightNotice = '';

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
        clearTimeout(this._lightTimer);
        this._lightPending = null;
        this._lightNotice = '';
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
        const lightAvailable = read('printer.light.available');
        const lightOn = read('printer.light.on');
        const lightError = read('printer.light.lastError');
        let action = '';
        if (phase === 'printing' && paused === false) action = 'pause';
        if (phase === 'paused' && paused === true) action = 'resume';
        const displayReason = !online ? 'offline' : !eligible ? 'firmware' :
            typeof sub?.socket?.setState !== 'function' ? 'readonly' :
                read('printer.control.safety.jobControlAllowed') !== true || !action || !job ? 'idle' : '';
        const reason = this._editing ? 'editor' : displayReason;
        return { sub, phase, paused, job, online, eligible, action, reason, displayReason, lightAvailable, lightOn, lightError };
    }

    async _toggleLight() {
        const state = this._read();
        if (this._editing || !state.online || state.lightAvailable !== true || typeof state.lightOn !== 'boolean' ||
            typeof state.sub?.socket?.setState !== 'function' || this._lightPending || this._pending || this._armed) return;
        const pending = { sub:state.sub, target:!state.lightOn, sawClear:state.lightError === '' };
        this._lightPending = pending;
        this._lightNotice = '';
        this._lightTimer = setTimeout(() => {
            if (this._lightPending !== pending) return;
            this._lightPending = null;
            this._lightNotice = 'lightFailed';
            this.render();
        }, 20000);
        this.render();
        try {
            await state.sub.socket.setState(`${state.sub.instance}.printer.light.set`, pending.target);
        } catch {
            if (this._lightPending === pending) {
                clearTimeout(this._lightTimer);
                this._lightPending = null;
                this._lightNotice = 'lightFailed';
                this.render();
            }
        }
    }

    _ask(action) {
        const state = this._read();
        if (state.reason || state.action !== action || this._pending || this._armed || this._lightPending) return;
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
            const light = button('light', () => { void this._toggleLight(); });
            panel.append(title,job,note,buttons);
            this.shadowRoot.replaceChildren(style,panel);
            this._ui = { title,job,note,pause,resume,confirm,cancel,light };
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
        if (this._lightPending) {
            const pending = this._lightPending;
            if (state.lightError === '') pending.sawClear = true;
            const failed = !state.online || state.sub !== pending.sub || (pending.sawClear && !!state.lightError);
            const confirmed = state.lightAvailable === true && state.lightOn === pending.target;
            if (failed || confirmed) {
                clearTimeout(this._lightTimer);
                this._lightPending = null;
                this._lightNotice = failed ? 'lightFailed' : pending.target ? 'lightDoneOn' : 'lightDoneOff';
            }
        }
        const ui = this._ui;
        ui.title.textContent = t.title;
        ui.title.hidden = this._settings.hideTitle === true;
        ui.job.textContent = state.online && typeof state.job === 'string' ? state.job : '';
        ui.job.title = ui.job.textContent;
        ui.job.hidden = !ui.job.textContent;
        nameButton(ui.pause, t.pause);
        nameButton(ui.resume, t.resume);
        nameButton(ui.confirm, this._armed?.action === 'resume' ? t.confirmResume : t.confirmPause);
        nameButton(ui.cancel, t.cancel);
        ui.pause.hidden = ui.resume.hidden = !!this._armed;
        ui.confirm.hidden = ui.cancel.hidden = !this._armed;
        ui.pause.disabled = !!(state.reason || this._pending || this._lightPending || state.action !== 'pause');
        ui.resume.disabled = !!(state.reason || this._pending || this._lightPending || state.action !== 'resume');
        ui.light.hidden = state.lightAvailable === undefined || state.lightAvailable === null;
        ui.light.disabled = !!(this._editing || !state.online || state.lightAvailable !== true || typeof state.lightOn !== 'boolean' ||
            typeof state.sub?.socket?.setState !== 'function' || this._lightPending || this._pending || this._armed);
        nameButton(ui.light, typeof state.lightOn === 'boolean' ? (state.lightOn ? t.lightOff : t.lightOn) : t.light);
        if (typeof state.lightOn === 'boolean' && state.lightAvailable === true) ui.light.setAttribute('aria-pressed', String(state.lightOn));
        else ui.light.removeAttribute('aria-pressed');
        const key = this._armed ? (this._armed.action === 'resume' ? 'askResume' : 'askPause') : this._pending ? 'pending' :
            this._lightPending ? 'lightPending' :
                this._lightNotice === 'lightFailed' ? 'lightFailed' : this._notice === 'interrupted' ? 'interrupted' :
                    !state.online ? 'offline' : this._lightNotice || state.displayReason || this._notice || (state.action === 'pause' ? 'printing' : 'paused');
        ui.note.textContent = t[key];
        ui.note.hidden = this._settings.hideInfo === true &&
            ['offline', 'idle', 'printing', 'paused', 'pending', 'donePause', 'doneResume', 'lightPending', 'lightDoneOn', 'lightDoneOff'].includes(key);
    }
}
