import { OverviewElement } from './overview-element.js';

const labels = {
    de: {
        title: 'Snapmaker U1 Druckhistorie', offline: 'Drucker nicht erreichbar',
        unavailable: 'Druckhistorie nicht verfügbar', empty: 'Noch keine Drucke in der Historie',
        complete: 'Abgeschlossen', cancelled: 'Abgebrochen', error: 'Fehler',
        interrupted: 'Unterbrochen', printing: 'Druckt', paused: 'Pausiert', unknown: 'Unbekannt',
    },
    en: {
        title: 'Snapmaker U1 Print History', offline: 'Printer unreachable',
        unavailable: 'Print history unavailable', empty: 'No jobs in the history yet',
        complete: 'Completed', cancelled: 'Cancelled', error: 'Error',
        interrupted: 'Interrupted', printing: 'Printing', paused: 'Paused', unknown: 'Unknown',
    },
};
const statusKeys = new Map([
    ['complete', 'complete'], ['completed', 'complete'], ['success', 'complete'],
    ['cancelled', 'cancelled'], ['canceled', 'cancelled'], ['cancel', 'cancelled'],
    ['error', 'error'], ['failed', 'error'], ['klippy_shutdown', 'interrupted'],
    ['klippy_disconnect', 'interrupted'], ['server_exit', 'interrupted'], ['interrupted', 'interrupted'],
    ['in_progress', 'printing'], ['printing', 'printing'], ['paused', 'paused'],
]);
const css = `
:host{display:block;width:100%;height:100%;font-family:var(--u1-font-family,Arial,sans-serif);font-size:var(--u1-font-size,14px);font-weight:var(--u1-font-weight,400);font-style:var(--u1-font-style,normal);text-decoration:var(--u1-text-decoration,none);color:var(--u1-text-color,#eaf0f5);--panel:var(--u1-panel-color,#17202a);--card:var(--u1-card-color,#263544);--muted:var(--u1-muted-color,#b6c4d2)}
:host([theme=light]){color:var(--u1-text-color,#182432);--panel:var(--u1-panel-color,#eef3f8);--card:var(--u1-card-color,#dae5f0);--muted:var(--u1-muted-color,#495f73)}
*{box-sizing:border-box}.tile{height:100%;display:flex;flex-direction:column;background:var(--panel);border-radius:12px;padding:12px;gap:8px}.title{font-weight:700;line-height:1.3}.jobs{overflow:auto;min-height:0;margin:0;padding:0;list-style:none;display:grid;align-content:start;gap:6px}.job{min-width:0;background:var(--card);border-radius:8px;padding:8px;display:flex;align-items:center;gap:8px}.thumb{width:44px;height:44px;object-fit:contain;flex:0 0 44px;border-radius:4px;background:var(--panel)}.thumb[hidden]{display:none}.details{flex:1;min-width:0}.filename{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}.meta{display:flex;flex-wrap:wrap;gap:4px 10px;color:var(--muted);font-size:.9em}.notice{margin:0;color:var(--muted)}
`;

function node(tag, name, content) {
    const element = document.createElement(tag);
    if (name) element.className = name;
    if (content !== undefined) element.textContent = content;
    return element;
}

function readJobs(raw) {
    if (typeof raw !== 'string' || !raw || raw.length > 65536) return null;
    try {
        const list = JSON.parse(raw);
        if (!Array.isArray(list)) return null;
        const jobs = list.slice(0, 10).filter(job =>
            job && typeof job === 'object' && typeof job.filename === 'string' && job.filename.trim(),
        );
        return !jobs.length && list.length ? null : jobs;
    } catch { return null; }
}

function thumbnail(raw) {
    if (typeof raw !== 'string' || raw.length > 4096) return null;
    try {
        const url = new URL(raw);
        return (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password ? url.href : null;
    } catch { return null; }
}

function duration(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '–';
    const minutes = Math.floor(seconds / 60);
    if (minutes === 0) return seconds === 0 ? '0 min' : '< 1 min';
    return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

export class HistoryElement extends OverviewElement {
    static statePaths = ['info.connection', 'printer.history.jobs'];
    _renderKey = null;

    set settings(value) { super.settings = { ...value, batteryOid: '' }; }
    get settings() { return super.settings; }

    render() {
        if (!this.isConnected || !this.shadowRoot) return;
        const lang = String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
        const t = labels[lang];
        const instance = this._subscription?.instance;
        const connection = instance ? this._values.get(`${instance}.info.connection`) : null;
        const raw = connection === true ? this._values.get(`${instance}.printer.history.jobs`) : null;
        const key = [lang, instance, connection, raw];
        if (this._renderKey?.every((value, index) => value === key[index])) return;
        this._renderKey = key;

        const jobs = readJobs(raw);
        const tile = node('section', 'tile');
        tile.setAttribute('aria-label', t.title);
        tile.append(node('header', 'title', t.title));
        if (!jobs?.length) {
            const notice = connection === false ? t.offline : jobs ? t.empty : t.unavailable;
            tile.append(node('p', 'notice', notice));
        } else {
            const list = node('ol', 'jobs');
            for (const job of jobs) {
                const row = node('li', 'job');
                const src = thumbnail(job.previewUrl);
                if (src) {
                    const image = node('img', 'thumb');
                    image.alt = '';
                    image.loading = 'lazy';
                    image.referrerPolicy = 'no-referrer';
                    image.addEventListener('error', () => { image.hidden = true; });
                    image.src = src;
                    row.append(image);
                }
                const details = node('div', 'details');
                const filename = node('strong', 'filename', job.filename.trim().slice(0, 512));
                filename.title = filename.textContent;
                const state = typeof job.status === 'string' ? statusKeys.get(job.status.trim().toLowerCase()) : null;
                const meta = node('div', 'meta');
                meta.append(node('span', 'status', t[state ?? 'unknown']), node('span', 'duration', duration(job.durationSeconds)));
                details.append(filename, meta);
                row.append(details);
                list.append(row);
            }
            tile.append(list);
        }
        this.shadowRoot.replaceChildren(node('style', '', css), tile);
    }
}
