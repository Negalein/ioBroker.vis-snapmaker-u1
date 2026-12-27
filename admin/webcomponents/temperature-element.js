import { OverviewElement } from './overview-element.js';

export const INTERVAL = 10000;
export const MAX_AGE = 60 * 60000;
const colors = ['#ff8752', '#52bcff', '#44d7a4', '#e89af8', '#ffd359', '#c4b8ff'];
const lightColors = ['#ae3309', '#075a9c', '#007554', '#962e9f', '#855b00', '#5644ae'];
const colorKeys = ['tool1Color', 'tool2Color', 'tool3Color', 'tool4Color', 'bedColor', 'chamberColor'];
const paths = [...Array.from({ length: 4 }, (_, i) => `printer.tools.tool${i}.temperature`),
    'printer.bed.temperature', 'printer.chamber.temperature'];
const languages = {
    de: { title: 'Temperaturverlauf', tool: 'Düse', bed: 'Druckbett', chamber: 'Einhausung',
        none: 'Keine Temperaturdaten', offline: 'Drucker offline', connecting: 'Warte auf Verbindung',
        now: 'Jetzt', live: 'Live seit Öffnen', cached: 'Live · Druckerverlauf', min: 'Min.' },
    en: { title: 'Temperature history', tool: 'Nozzle', bed: 'Bed', chamber: 'Enclosure',
        none: 'No temperature data', offline: 'Printer offline', connecting: 'Waiting for connection',
        now: 'Now', live: 'Live since opening', cached: 'Live · printer cache', min: 'min' },
};
const css = `
:host{display:block;width:100%;height:100%;font-family:var(--u1-font-family,Arial,sans-serif);font-size:var(--u1-font-size,14px);color:var(--u1-text-color,#eaf0f5);--panel:var(--u1-panel-color,#17202a);--card:var(--u1-card-color,#263544);--muted:var(--u1-muted-color,#b6c4d2)}
:host([theme=light]){color:var(--u1-text-color,#182432);--panel:var(--u1-panel-color,#eef3f8);--card:var(--u1-card-color,#dce6f0);--muted:var(--u1-muted-color,#495f73)}
*{box-sizing:border-box}.tile{height:100%;min-width:0;overflow:auto;display:grid;grid-template-rows:auto minmax(84px,1fr) auto auto;gap:6px;padding:10px;background:var(--panel);border-radius:12px}
header,.time,.legend{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px 10px}.muted,.axis,.time{color:var(--muted);font-size:.82em}.plot{min-width:0;display:grid;grid-template-columns:3em minmax(0,1fr);align-items:stretch}.axis{display:flex;flex-direction:column;justify-content:space-between;text-align:right;padding-right:6px;font-variant-numeric:tabular-nums}.chart{position:relative;background:var(--card);border-radius:5px;overflow:hidden}.chart svg{position:absolute;inset:0;width:100%;height:100%}.grid{stroke:currentColor;opacity:.22;stroke-width:1}.curve{fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.time{margin-left:3em}.legend{justify-content:flex-start;font-size:.85em;font-variant-numeric:tabular-nums}.reading{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.swatch{width:.8em;height:.2em;border-radius:4px;background:var(--series)}.message{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:5px;color:var(--muted)}
`;
const finite = value => typeof value === 'number' && Number.isFinite(value);
export const temperature = value => finite(value) && value >= -50 && value <= 500 ? value : null;
export function windowMinutes(value) {
    const n = typeof value === 'number' || typeof value === 'string' && value.trim() ? Number(value) : NaN;
    return Number.isFinite(n) ? Math.min(60, Math.max(5, Math.round(n))) : 30;
}

export function record(samples, now, values, allowFast) {
    const last = samples.at(-1);
    // Reset on a clock jump backwards; never extend the lifetime of stale readings.
    if (last && now < last.at) samples.length = 0;
    else if (last && now === last.at) samples.pop();
    else if (last && !allowFast && now - last.at < INTERVAL) return;
    samples.push({ at: now, values });
    while (samples.length && (samples[0].at < now - MAX_AGE || samples.length > 420)) samples.shift();
}

/** Decode the printer's bounded, already sampled cache; never invent missing measurements. */
export function cachedSamples(raw, now) {
    try {
        const cache = JSON.parse(raw);
        if (!cache || !finite(cache.at) || cache.at > now + 5000 || cache.at < now - 120000 ||
            !Array.isArray(cache.samples) || cache.samples.length > 360) return [];
        return cache.samples.map((values, i) => ({
            at: cache.at - (cache.samples.length - 1 - i) * INTERVAL,
            values: paths.map((_, n) => Array.isArray(values) ? temperature(values[n]) : null),
        })).filter(sample => sample.at <= now && sample.at >= now - MAX_AGE);
    } catch { return []; }
}

export function chartData(samples, start, end) {
    const visible = samples.filter(s => s.at >= start && s.at <= end);
    const valid = visible.flatMap(s => s.values.filter(finite));
    const low = valid.length ? Math.min(...valid) : 0;
    const high = valid.length ? Math.max(...valid) : 100;
    const span = Math.max(20, high - low + 8);
    const step = [5, 10, 20, 25, 50, 100, 150, 200].find(n => n >= span / 4) || 200;
    const min = Math.max(low >= 0 ? 0 : -Infinity, Math.floor((low - 4) / step) * step);
    const max = Math.max(min + step * 2, Math.ceil((high + 4) / step) * step);
    const series = paths.map((_, i) => {
        let prev, d = '';
        for (const sample of visible) {
            const v = sample.values[i];
            if (!finite(v)) { prev = undefined; continue; }
            const x = (1000 * (sample.at - start) / (end - start)).toFixed(2);
            const y = (200 - 200 * (v - min) / (max - min)).toFixed(2);
            if (prev === undefined || sample.at - prev > INTERVAL * 2.5) d += `M${x},${y}l0.2,0 `;
            else d += `L${x},${y} `;
            prev = sample.at;
        }
        return d.trim();
    });
    return { min, max, step, series };
}

function html(name, cls, content) {
    const el = document.createElement(name);
    if (cls) el.className = cls;
    if (content !== undefined) el.textContent = content;
    return el;
}
function svg(name, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
}

export class TemperatureElement extends OverviewElement {
    static statePaths = ['info.connection', 'printer.history.temperatures', ...paths];
    _samples = [];
    _lastConnected = undefined;
    _timer = null;
    _lastCache = undefined;
    _hasCache = false;
    _needsLiveSample = false;

    connectedCallback() {
        super.connectedCallback();
        if (this._timer === null) this._timer = setInterval(() => this.render(true), INTERVAL);
    }
    disconnectedCallback() {
        clearInterval(this._timer);
        this._timer = null;
        super.disconnectedCallback();
    }
    _stop() {
        super._stop();
        this._samples.length = 0;
        this._lastConnected = undefined;
        this._lastCache = undefined;
        this._hasCache = false;
        this._needsLiveSample = false;
    }
    // Temperature never uses the overview's optional extra battery subscription.
    set settings(value) {
        const rest = { ...value };
        delete rest.batteryOid;
        super.settings = rest;
    }
    get settings() { return super.settings; }
    set theme(value) { super.theme = value; this.render(); }
    get theme() { return super.theme; }

    render(tick = false) {
        if (!this.isConnected || !this.shadowRoot) return;
        const now = Date.now();
        const base = this._subscription?.instance;
        const read = path => base ? this._values.get(`${base}.${path}`) : undefined;
        const link = read('info.connection');
        const live = link === true;
        const cache = read('printer.history.temperatures');
        if (live && cache !== this._lastCache) {
            const previous = cachedSamples(cache, now);
            this._lastCache = cache;
            this._hasCache = previous.some(sample => sample.values.some(finite));
            if (this._hasCache) {
                const last = previous.at(-1).at;
                this._samples = previous.concat(this._samples.filter(sample => sample.at > last));
                this._needsLiveSample = true;
            }
        }
        const values = paths.map(p => live ? temperature(read(p)) : null);
        const hasValue = values.some(finite);
        const transition = live !== this._lastConnected;
        if (!live && this._lastConnected === true) record(this._samples, now, values, true);
        else if (live && (tick || (hasValue && (transition || this._needsLiveSample || !this._samples.at(-1)?.values.some(finite))))) {
            record(this._samples, now, values, !tick);
            if (hasValue) this._needsLiveSample = false;
        }
        this._lastConnected = live;
        while (this._samples.length && this._samples[0].at < now - MAX_AGE) this._samples.shift();

        const minutes = windowMinutes(this.settings.historyMinutes);
        const graph = chartData(this._samples, now - minutes * 60000, now);
        const de = String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de');
        const t = languages[de ? 'de' : 'en'];
        const format = new Intl.NumberFormat(de ? 'de' : 'en', { maximumFractionDigits: 1 });
        const defaults = this.getAttribute('theme') === 'light' ? lightColors : colors;
        const validator = this.ownerDocument.createElement('span').style;
        const palette = colorKeys.map((key, index) => {
            const color = this.settings[key];
            validator.color = '';
            if (typeof color === 'string') validator.color = color.trim();
            return validator.color || defaults[index];
        });
        const labels = [...Array.from({ length: 4 }, (_, i) => `${t.tool} ${i+1}`), t.bed, t.chamber];
        const tile = html('section', 'tile');
        tile.setAttribute('aria-label', t.title);
        const head = html('header');
        head.append(html('strong', '', t.title), html('span', 'muted', !live ? (link === false ? t.offline : t.connecting) : this._hasCache ? t.cached : t.live));
        const plot = html('div', 'plot');
        const axis = html('div', 'axis');
        const chart = html('div', 'chart');
        const image = svg('svg', { viewBox: '0 0 1000 200', preserveAspectRatio: 'none', role: 'img', 'aria-label': `${t.title} · °C` });
        for (let v = graph.max; v >= graph.min; v -= graph.step) {
            const y = 200 - 200 * (v - graph.min) / (graph.max - graph.min);
            axis.append(html('span', '', `${v}°`));
            image.append(svg('line', { class: 'grid', x1: 0, x2: 1000, y1: y, y2: y, 'vector-effect': 'non-scaling-stroke' }));
        }
        image.append(svg('line', { class: 'grid', x1: 500, x2: 500, y1: 0, y2: 200, 'vector-effect': 'non-scaling-stroke' }));
        graph.series.forEach((d, i) => {
            if (d) image.append(svg('path', { class: 'curve', d, stroke: palette[i], 'data-series': i, 'vector-effect': 'non-scaling-stroke' }));
        });
        chart.append(image);
        if (!graph.series.some(Boolean)) chart.append(html('div', 'message', live ? t.none : link === false ? t.offline : t.connecting));
        plot.append(axis, chart);
        const times = html('div', 'time');
        times.append(html('span', '', `−${minutes} ${t.min}`), html('span', '', `−${format.format(minutes / 2)}`), html('span', '', t.now));
        const legend = html('div', 'legend');
        labels.forEach((label, i) => {
            if (values[i] === null && !graph.series[i]) return;
            const item = html('span', 'reading');
            const swatch = html('span', 'swatch');
            swatch.style.setProperty('--series', palette[i]);
            swatch.setAttribute('aria-hidden', 'true');
            item.append(swatch, html('span', '', `${label}: ${values[i] === null ? '–' : `${format.format(values[i])} °C`}`));
            legend.append(item);
        });
        tile.append(head, plot, times, legend);
        this.shadowRoot.replaceChildren(html('style', '', css), tile);
    }
}
