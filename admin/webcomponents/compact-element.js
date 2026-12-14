import { OverviewElement, percent } from './overview-element.js';

const labels = {
    de: {
        offline: 'Offline', unknown: 'Status unbekannt', noJob: 'Kein Druckauftrag', remaining: 'Restzeit', progress: 'Fortschritt',
        states: { printing: 'Druckt', paused: 'Pausiert', standby: 'Bereit', complete: 'Fertig', cancelled: 'Abgebrochen', error: 'Fehler' },
    },
    en: {
        offline: 'Offline', unknown: 'Status unknown', noJob: 'No print job', remaining: 'Time left', progress: 'Progress',
        states: { printing: 'Printing', paused: 'Paused', standby: 'Ready', complete: 'Done', cancelled: 'Cancelled', error: 'Error' },
    },
};
const css = `
:host{display:block;width:100%;height:100%;font-family:var(--u1-font-family,Arial,sans-serif);font-size:var(--u1-font-size,14px);font-weight:var(--u1-font-weight,400);font-style:var(--u1-font-style,normal);text-decoration:var(--u1-text-decoration,none);color:var(--u1-text-color,#eaf0f5);--panel:var(--u1-panel-color,#17202a);--card:var(--u1-card-color,#263544);--muted:var(--u1-muted-color,#b6c4d2);--accent:#69b9ff}
:host([theme=light]){color:var(--u1-text-color,#182432);--panel:var(--u1-panel-color,#eef3f8);--card:var(--u1-card-color,#dce6f0);--muted:var(--u1-muted-color,#495f73);--accent:#1665a9}
*{box-sizing:border-box}.tile{container-type:inline-size;height:100%;overflow:auto;display:grid;align-content:center;gap:8px;padding:12px;background:var(--panel);border-radius:12px}
.row{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}.title{font-weight:700}.state{border-radius:12px;background:var(--card);padding:3px 8px;text-align:right}.state.printing{color:var(--accent)}
.job{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted)}
.track{height:6px;overflow:hidden;border-radius:4px;background:var(--card)}.bar{height:100%;background:var(--accent)}
.metrics{font-size:.9em;color:var(--muted);flex-wrap:wrap;font-variant-numeric:tabular-nums}.metrics strong{color:inherit}
@container(max-width:175px){.title{display:none}.row:first-child{justify-content:flex-start}}
`;

function node(tag, name, text) {
    const element = document.createElement(tag);
    if (name) element.className = name;
    if (text !== undefined) element.textContent = text;
    return element;
}

function timeLeft(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '–';
    const minutes = Math.ceil(seconds / 60);
    return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

export class CompactElement extends OverviewElement {
    static statePaths = [
        'info.connection', 'printer.job.state', 'printer.job.filename', 'printer.job.progress',
        'printer.job.remaining', 'printer.job.estimateAvailable',
    ];

    render() {
        if (!this.isConnected || !this.shadowRoot) return;
        const lang = String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
        const t = labels[lang];
        const base = this._subscription?.instance;
        const get = path => base ? this._values.get(`${base}.${path}`) : undefined;
        const connection = get('info.connection');
        const raw = get('printer.job.state');
        const state = connection === true && typeof raw === 'string' ? raw.trim().toLowerCase() : '';
        const running = state === 'printing' || state === 'paused';
        const progress = running || state === 'complete' ? percent(get('printer.job.progress')) : null;
        const remaining = running && get('printer.job.estimateAvailable') === true ? timeLeft(get('printer.job.remaining')) : '–';
        const filename = get('printer.job.filename');
        const job = connection === true && state && state !== 'standby' && typeof filename === 'string' ? filename.trim() : '';
        const status = connection === false ? t.offline : (Object.hasOwn(t.states, state) ? t.states[state] : t.unknown);

        const style = node('style', '', css);
        const tile = node('section', 'tile');
        tile.setAttribute('aria-label', 'Snapmaker U1');
        const header = node('header', 'row');
        header.append(node('span', 'title', 'Snapmaker U1'), node('span', state === 'printing' ? 'state printing' : 'state', status));
        const name = node('div', 'job', job || (state === 'standby' ? t.noJob : '–'));
        if (job) name.title = job;
        const track = node('div', 'track');
        if (progress === null) {
            track.setAttribute('aria-hidden', 'true');
        } else {
            track.setAttribute('role', 'progressbar');
            track.setAttribute('aria-label', t.progress);
            track.setAttribute('aria-valuenow', String(progress));
            const bar = node('div', 'bar');
            bar.style.width = `${progress}%`;
            track.append(bar);
        }
        const metrics = node('div', 'row metrics');
        metrics.append(node('strong', 'percent', progress === null ? '–' : new Intl.NumberFormat(lang, { style:'percent', maximumFractionDigits:1 }).format(progress / 100)), node('span', 'remaining', `${t.remaining}: ${remaining}`));
        tile.append(header, name, track, metrics);
        this.shadowRoot.replaceChildren(style, tile);
    }
}
