import { SpoolView } from './spool-view.js';
import { stateIds } from './spool-model.js';

/** Host-specific elements extend this class and register a unique tag. */
export class SpoolElement extends SpoolView {
    constructor() {
        super();
        this._socket = null;
        this._settings = {};
        this._subscription = null;
        this._values = new Map();
    }
    set socket(value) { if (this._socket !== value) { this._stop(); this._socket = value; this._sync(); } }
    get socket() { return this._socket; }
    set settings(value) {
        const old = this._settings.instance;
        this._settings = value || {};
        if (old !== this._settings.instance) this._stop();
        this._sync();
    }
    get settings() { return this._settings; }
    set theme(value) { this.setAttribute('theme', value?.type === 'light' ? 'light' : 'dark'); }
    connectedCallback() { super.connectedCallback(); this._sync(); }
    disconnectedCallback() { this._stop(); }
    _sync() {
        const instance = this._settings.instance;
        if (!this.isConnected || !this._socket || !/^snapmaker-u1\.\d+$/.test(instance || '')) { this._draw(); return; }
        if (this._subscription) { this._draw(); return; }
        const ids = stateIds(instance);
        const sub = { socket: this._socket, instance, ids, seen: new Set() };
        sub.handler = (id, state) => {
            if (this._subscription !== sub || !ids.includes(id)) return;
            sub.seen.add(id);
            this._values.set(id, state?.val ?? null);
            this._draw();
        };
        this._subscription = sub;
        try {
            Promise.resolve(sub.socket.subscribeState(ids, sub.handler)).catch(error => {
                if (this._subscription === sub) console.warn('Snapmaker widget subscription failed', error);
            });
            for (const id of ids) {
                Promise.resolve(sub.socket.getState(id)).then(state => {
                    if (this._subscription === sub && !sub.seen.has(id)) {
                        this._values.set(id, state?.val ?? null);
                        this._draw();
                    }
                }).catch(() => {});
            }
        } catch (error) { console.warn('Snapmaker widget connection failed', error); this._stop(); }
        this._draw();
    }
    _stop() {
        const sub = this._subscription;
        this._subscription = null;
        this._values.clear();
        if (sub) {
            try { Promise.resolve(sub.socket.unsubscribeState(sub.ids, sub.handler)).catch(() => {}); } catch { /* host disconnected */ }
        }
    }
    _draw() {
        const base = this._subscription?.instance;
        const get = suffix => base ? this._values.get(`${base}.${suffix}`) : undefined;
        const fields = ['active', 'color', 'material', 'name', 'remaining_weight', 'initial_weight', 'spool_id', 'lane'];
        const slots = Array.from({ length: 4 }, (_, i) => Object.fromEntries(fields.map(f => [f, get(`spoolman.aktiv.${i+1}.${f}`)])));
        this.data = { slots, connected: get('info.connection'), apiConnected: get('spoolman.apiConnected'), currentLane: get('printer.afc.currentLane'), printing: get('spoolman.druck_laeuft'), animate: this._settings.animate === true };
    }
}

