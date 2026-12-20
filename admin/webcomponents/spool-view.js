import { windingRadius, normalizeColor, weightStatus } from './spool-model.js';

const NS = 'http://www.w3.org/2000/svg';
const labels = {
    en: { connected:'Connected', offline:'Offline – values may be outdated', unknownConnection:'Connection unknown', active:'Active', ready:'Ready', unknown:'Unknown', noSpool:'No spool', noData:'No data', spool:'Spool', unknownMaterial:'Material unknown', unknownWeight:'Weight unknown' },
    de: { connected:'Verbunden', offline:'Offline – Werte möglicherweise veraltet', unknownConnection:'Verbindung unbekannt', active:'Aktiv', ready:'Bereit', unknown:'Unbekannt', noSpool:'Keine Spule', noData:'Keine Daten', spool:'Spule', unknownMaterial:'Material unbekannt', unknownWeight:'Gewicht unbekannt' },
};
function svg(tag, attrs = {}) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
}
function ellipse(parent, cx, cy, rx, ry, fill, extra = {}) {
    parent.append(svg('ellipse', { cx, cy, rx, ry, fill, ...extra }));
}

// Anchoring the phase to the page clock prevents state updates from restarting the rotation.
export function rotationDelay(now) {
    return `-${Math.max(0, now) % 8000}ms`;
}

/** Host supplies the latest four slot records and print state. No global IDs or styles. */
export class SpoolView extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._data = {};
    }
    connectedCallback() { this.render(); }
    set data(value) { this._data = value || {}; if (this.isConnected) this.render(); }
    get data() { return this._data; }
    render() {
        const t = labels[String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'];
        const style = document.createElement('style');
        style.textContent = `
            :host {display:block;width:100%;height:100%;font-family:var(--u1-font-family,Arial,sans-serif);font-size:var(--u1-font-size,14px);font-weight:var(--u1-font-weight,400);font-style:var(--u1-font-style,normal);text-decoration:var(--u1-text-decoration,none);color:var(--u1-text-color,#eaf0f5);--panel:var(--u1-panel-color,#17202a);--card:var(--u1-card-color,#202b36);--muted:var(--u1-muted-color,#aab8c5)}
            :host([theme=light]) {color:var(--u1-text-color,#182432);--panel:var(--u1-panel-color,#edf2f6);--card:var(--u1-card-color,#fff);--muted:var(--u1-muted-color,#586878)}
            * {box-sizing:border-box} .panel {background:var(--panel);border-radius:12px;padding:12px;height:100%;overflow:auto}
            h2 {font-size:1.07em;font-weight:inherit;margin:0 0 10px} strong {font-weight:inherit} .grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
            article {background:var(--card);border:1px solid transparent;border-radius:10px;padding:9px;min-width:0}
            article.warning {border-color:var(--u1-warning-color,#e4b329)} article.alarm {border-color:var(--u1-alarm-color,#df5148)} article.active {box-shadow:inset 0 0 0 2px var(--filament)}
            .top,.weight {display:flex;justify-content:space-between;gap:4px} .name {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted)}
            svg {display:block;width:100%;height:var(--u1-spool-size,120px)} .spin {transform-box:view-box;transform-origin:0 0;animation:rotate 8s linear infinite}
            @keyframes rotate {to {transform:rotate(360deg)}} @media (prefers-reduced-motion:reduce) {.spin {animation:none}}
            .weight {font-weight:inherit} .meta {font-size:.86em;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        `;
        const panel = document.createElement('div'); panel.className = 'panel';
        const title = document.createElement('h2'); title.textContent = 'Spoolman · AFC'; panel.append(title);
        const connection = document.createElement('div'); connection.className = 'meta';
        connection.textContent = this._data.connected === true && this._data.apiConnected === true ? t.connected : this._data.connected === false || this._data.apiConnected === false ? t.offline : t.unknownConnection;
        panel.append(connection);
        const grid = document.createElement('div'); grid.className = 'grid'; panel.append(grid);
        for (let i = 0; i < 4; i++) {
            const s = this._data.slots?.[i] || {};
            // v0.0.14 `active` means a slot contains a spool, not that it is the selected tool.
            const present = s.active === true;
            const selected = present && typeof s.lane === 'string' && s.lane !== '' && s.lane === this._data.currentLane;
            const color = normalizeColor(s.color);
            const radius = present ? windingRadius(s.remaining_weight, s.initial_weight) : null;
            const card = document.createElement('article');
            card.className = `${present ? weightStatus(s.remaining_weight) : 'unknown'}${selected ? ' active' : ''}`;
            card.style.setProperty('--filament', color);
            const top = document.createElement('div'); top.className = 'top';
            const label = document.createElement('strong'); label.textContent = `Extruder ${i + 1}`;
            const state = document.createElement('span'); state.textContent = selected ? t.active : present ? t.ready : '–'; top.append(label, state); card.append(top);
            const name = document.createElement('div'); name.className = 'name'; name.textContent = present ? (s.name || t.unknown) : s.active === false ? t.noSpool : t.noData; card.append(name);
            const picture = svg('svg', { viewBox:'0 0 210 180', role:'img', 'aria-label': `${t.spool} ${i + 1}` });
            ellipse(picture, 112, 150, 73, 11, '#000', { opacity:'.2' });
            ellipse(picture, 128, 88, 59, 70, '#303943');
            picture.append(svg('path', { d:'M105 18 H128 V158 H105 Z', fill:'#333d47' }));
            if (radius !== null && radius > 28) {
                const ry = radius; const rx = radius * .76;
                // The side wall follows the rear ellipse instead of protruding as a rectangle at low fill levels.
                picture.append(svg('path', { d:`M105 ${90-ry} H128 A${rx} ${ry} 0 0 1 128 ${90+ry} H105 Z`, fill:color }));
                for (let x = 108; x <= 128; x += 4) picture.append(svg('line', { x1:x, x2:x, y1:90-ry, y2:90+ry, stroke:'#000', 'stroke-opacity':'.18', 'stroke-width':'1' }));
                ellipse(picture, 105, 90, rx, ry, color);
                for (let r = 30; r < radius; r += 4) ellipse(picture, 105, 90, r*.76, r, 'none', { stroke:'#fff', 'stroke-opacity':'.20', 'stroke-width':'1' });
            }
            // Rotate the circular spokes before projecting them into the fixed elliptical face.
            const face = svg('g', { transform:'translate(105 90) scale(0.79 1)', class:'spool-face' });
            const spinning = this._data.animate && this._data.printing === true && this._data.connected === true && this._data.apiConnected === true && selected;
            const spokes = svg('g', { class: spinning ? 'spokes spin' : 'spokes' });
            if (spinning) spokes.style.animationDelay = rotationDelay(performance.now());
            for (let a = 0; a < 360; a += 90) spokes.append(svg('path', { d:'M-5 -24 L-10 -64 L10 -64 L5 -24 Z', fill:'#3b4651', transform:`rotate(${a})` }));
            face.append(spokes);
            ellipse(face, 0, 0, 72, 72, 'none', {stroke:'#48525e','stroke-width':'8'});
            ellipse(face, 0, 0, 29, 29, '#3b4651');
            ellipse(face, 0, 0, 13, 13, '#151c23'); picture.append(face); card.append(picture);
            const material = document.createElement('div'); material.textContent = present ? (s.material || t.unknownMaterial) : '–'; card.append(material);
            const weight = document.createElement('div'); weight.className = 'weight';
            const w = document.createElement('span'); w.textContent = present && Number.isFinite(s.remaining_weight) && s.remaining_weight >= 0 ? `${Math.round(s.remaining_weight)} g` : t.unknownWeight;
            const pct = document.createElement('span'); pct.textContent = radius === null ? '–' : `${Math.round(Math.min(1,s.remaining_weight/s.initial_weight)*100)} %`;
            weight.append(w,pct); card.append(weight);
            const meta = document.createElement('div'); meta.className='meta'; meta.textContent = s.lane || ''; card.append(meta); grid.append(card);
        }
        this.shadowRoot.replaceChildren(style, panel);
    }
}
