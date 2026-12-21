import { SpoolElement } from './spool-element.js';

const paths = ['info.connection','printer.info.ready','spoolman.apiConnected','printer.job.state','printer.job.filename','printer.job.progress','printer.job.remaining','printer.job.estimatedEnd','printer.job.estimateAvailable','printer.job.layer.current','printer.job.layer.total','printer.motion.position.z','printer.bed.temperature','printer.bed.target','printer.chamber.temperature',...Array.from({length:4},(_,i)=>[`printer.tools.tool${i}.temperature`,`printer.tools.tool${i}.target`]).flat()];
const labels = {
    de:{title:'Snapmaker U1',job:'Druckauftrag',none:'Kein Druckauftrag',unknown:'Unbekannt',temps:'Temperaturen',information:'Informationen',layer:'Layer',height:'Höhe',remaining:'Restzeit',end:'Endzeit',bed:'Bett',chamber:'Kammer',connection:'Verbindung',online:'Verbunden',offline:'Offline',spoolman:'Spoolman',battery:'Batterie',printing:'Druckt',paused:'Pausiert',complete:'Abgeschlossen',standby:'Bereit',error:'Fehler'},
    en:{title:'Snapmaker U1',job:'Print job',none:'No print job',unknown:'Unknown',temps:'Temperatures',information:'Information',layer:'Layer',height:'Height',remaining:'Remaining',end:'Estimated end',bed:'Bed',chamber:'Chamber',connection:'Connection',online:'Connected',offline:'Offline',spoolman:'Spoolman',battery:'Battery',printing:'Printing',paused:'Paused',complete:'Complete',standby:'Ready',error:'Error'}
};
const finite = value => typeof value === 'number' && Number.isFinite(value);
export const percent = value => finite(value) && value >= 0 && value <= 100 ? value : null;
export function duration(value) {
    if (!finite(value) || value < 0) return '–';
    const minutes = Math.floor(value / 60);
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2,'0')}m`;
}
function node(tag, name, value) { const result=document.createElement(tag); if (name) result.className=name; if (value !== undefined) result.textContent=value; return result; }
function value(value, suffix='', digits=0) { return finite(value) ? `${value.toFixed(digits)}${suffix}` : '–'; }

/** Read-only overview: independent subscriptions and isolated styles per widget. */
export class OverviewElement extends SpoolElement {
    static statePaths = paths;

    _sync() {
        const instance = this._settings.instance;
        const battery = typeof this._settings.batteryOid === 'string' ? this._settings.batteryOid.trim() : '';
        if (!this.isConnected || !this._socket || !/^snapmaker-u1\.\d+$/.test(instance || '')) { this.render(); return; }
        if (this._subscription && this._subscription.battery === battery) { this.render(); return; }
        if (this._subscription) this._stop();
        const ids = this.constructor.statePaths.map(p=>`${instance}.${p}`);
        if (battery && !ids.includes(battery)) ids.push(battery);
        const sub = {socket:this._socket, instance, battery, ids, seen:new Set()};
        sub.handler = (id,state) => { if (this._subscription !== sub || !ids.includes(id)) return; sub.seen.add(id); this._values.set(id,state?.val ?? null); this.render(); };
        this._subscription = sub;
        try {
            Promise.resolve(sub.socket.subscribeState(ids,sub.handler)).catch(()=>{});
            for (const id of ids) Promise.resolve(sub.socket.getState(id)).then(state=>{if(this._subscription===sub && !sub.seen.has(id)){this._values.set(id,state?.val ?? null);this.render();}}).catch(()=>{});
        } catch { this._stop(); }
        this.render();
    }
    _draw() { this.render(); }
    render() {
        if (!this.shadowRoot || !this.isConnected) return;
        const t = labels[String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'];
        const base=this._subscription?.instance; const get=path=>base ? this._values.get(`${base}.${path}`) : undefined;
        const connection=get('info.connection'), live=connection===true;
        const current=path=>live ? get(path) : undefined;
        const style=node('style'); style.textContent=`:host{display:block;width:100%;height:100%;font-family:var(--u1-font-family,Arial,sans-serif);font-size:var(--u1-font-size,14px);font-weight:var(--u1-font-weight,400);font-style:var(--u1-font-style,normal);text-decoration:var(--u1-text-decoration,none);color:var(--u1-text-color,#eaf0f5);--panel:var(--u1-panel-color,#17202a);--card:var(--u1-card-color,#202b36);--muted:var(--u1-muted-color,#aab8c5)}:host([theme=light]){color:var(--u1-text-color,#182432);--panel:var(--u1-panel-color,#edf2f6);--card:var(--u1-card-color,#fff);--muted:var(--u1-muted-color,#586878)}*{box-sizing:border-box}.panel{height:100%;overflow:auto;background:var(--panel);border-radius:12px;padding:12px}.header,.row{display:flex;align-items:center;justify-content:space-between;gap:8px}.header{margin-bottom:10px}.header strong{font-size:1.15em}.muted{color:var(--muted);font-size:.85em}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}.card{background:var(--card);border-radius:10px;padding:10px;min-width:0}.card h2{font-size:1em;font-weight:inherit;margin:0 0 8px}.job{font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.progress{height:8px;border-radius:8px;background:var(--panel);overflow:hidden;margin:8px 0}.bar{height:100%;background:#42a5f5}.numbers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}.metric{background:var(--panel);border-radius:7px;padding:6px;min-width:0}.metric strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.status{border-radius:12px;padding:4px 8px;background:var(--card)}.online{color:#4caf70}.offline{color:#e67171}`;
        const panel=node('section','panel'); const head=node('header','header'); head.append(node('strong','',t.title));
        const state=String(current('printer.job.state') || '').toLowerCase(); const states={printing:t.printing,paused:t.paused,complete:t.complete,standby:t.standby,error:t.error}; head.append(node('span','status',connection===false ? t.offline : states[state] || state || t.unknown)); panel.append(head);
        const grid=node('div','grid'); panel.append(grid);
        const card=(title)=>{const a=node('article','card');a.append(node('h2','',title));grid.append(a);return a;};
        const metric=(container,label,text)=>{const a=node('div','metric');a.append(node('span','muted',label),node('strong','',text));container.append(a);};
        const job=card(t.job); job.append(node('div','job',live ? String(current('printer.job.filename') || t.none) : '–'));
        const p=percent(current('printer.job.progress')); const track=node('div','progress');const bar=node('div','bar');bar.style.width=`${p ?? 0}%`;track.append(bar);job.append(track,node('div','muted',p===null?'–':`${p.toFixed(1)} %`));
        const jobNums=node('div','numbers');metric(jobNums,t.layer,`${value(current('printer.job.layer.current'))} / ${value(current('printer.job.layer.total'))}`);metric(jobNums,t.height,value(current('printer.motion.position.z'),' mm',2));job.append(jobNums);
        const temp=card(t.temps);const tempNums=node('div','numbers');for(let i=0;i<4;i++){const actual=current(`printer.tools.tool${i}.temperature`),target=current(`printer.tools.tool${i}.target`);metric(tempNums,`Extruder ${i+1}`,`${value(actual,' °C',1)}${finite(target) ? ` / ${value(target,' °C',0)}` : ''}`);}temp.append(tempNums);
        const info=card(t.information);const infoNums=node('div','numbers');const available=current('printer.job.estimateAvailable')===true;const end=current('printer.job.estimatedEnd');metric(infoNums,t.remaining,available?duration(current('printer.job.remaining')):'–');metric(infoNums,t.end,available && finite(end) && end>0 ? new Date(end).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}) : '–');metric(infoNums,t.bed,value(current('printer.bed.temperature'),' °C',1));metric(infoNums,t.chamber,value(current('printer.chamber.temperature'),' °C',1));if(this._subscription?.battery)metric(infoNums,t.battery,value(this._values.get(this._subscription.battery),' %'));info.append(infoNums);
        for(const [label,connected] of [[t.connection,connection],['Klipper',connection===false?false:current('printer.info.ready')],[t.spoolman,connection===false?false:current('spoolman.apiConnected')]]){const row=node('div','row muted');const status=connected===true?t.online:connected===false?t.offline:t.unknown;row.append(node('span','',label),node('span',connected===true?'online':connected===false?'offline':'',status));info.append(row);}
        this.shadowRoot.replaceChildren(style,panel);
    }
}

