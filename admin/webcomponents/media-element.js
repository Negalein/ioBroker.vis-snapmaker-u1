import { SpoolElement } from './spool-element.js';

const messages={de:{title:'Druckvorschau & Kameras',thumbnail:'Druckvorschau',camera:'Kamera',missing:'Keine Quelle ausgewählt',offline:'Drucker nicht erreichbar',noPreview:'Keine Druckvorschau',fullscreen:'Vollbild',failed:'Vollbild nicht verfügbar'},en:{title:'Print preview & cameras',thumbnail:'Print preview',camera:'Camera',missing:'No source selected',offline:'Printer unavailable',noPreview:'No print preview',fullscreen:'Fullscreen',failed:'Fullscreen unavailable'}};
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
export function cameraState(_instance,id){
    if(typeof id!=='string')return '';
    const value=id.trim();
    // The editor chooses any ioBroker state; never subscribe to a wildcard pattern.
    // Control characters are intentionally rejected in state IDs.
    // eslint-disable-next-line no-control-regex
    return value && value !== 'nothing_selected' && value.length <= 512 && !/[\x00-\x1f*?]/.test(value) ? value : '';
}
export function mediaUrl(raw){
    if(typeof raw!=='string' || !raw.trim())return '';
    try {const u=new URL(raw.trim(),document.baseURI);return ['http:','https:'].includes(u.protocol) ? u.href : '';} catch {return '';}
}
/** State updates only change matching media sources; other feeds keep playing. */
export class MediaElement extends SpoolElement {
    _sync(){
        const instance=this._settings.instance;
        if(!this.isConnected || !this._socket || !/^snapmaker-u1\.\d+$/.test(instance||'')){this.render();return;}
        const a=cameraState(instance,this._settings.camera1State),b=cameraState(instance,this._settings.camera2State);
        const ids=[...new Set([`${instance}.printer.job.previewUrl`,`${instance}.info.connection`,a,b].filter(Boolean))];
        const key=JSON.stringify(ids);
        if(this._subscription && this._subscription.key===key){this.render();return;}
        if(this._subscription)this._stop();
        const sub={socket:this._socket,instance,ids,key,seen:new Set()};
        sub.handler=(id,state)=>{if(this._subscription!==sub||!ids.includes(id))return;sub.seen.add(id);this._values.set(id,state?.val??null);this._draw();};
        this._subscription=sub;
        try{
            Promise.resolve(sub.socket.subscribeState(ids,sub.handler)).catch(()=>{});
            for(const id of ids)Promise.resolve(sub.socket.getState(id)).then(state=>{if(this._subscription===sub&&!sub.seen.has(id)){this._values.set(id,state?.val??null);this._draw();}}).catch(()=>{});
        }catch{this._stop();}
        this.render();
    }
    _draw(){this.render();}
    render(){
        if(!this.shadowRoot||!this.isConnected)return;
        const t=messages[String(this._socket?.systemLang||'en').toLowerCase().startsWith('de')?'de':'en'];
        if(!this._mediaNodes){
            const style=make('style');style.textContent=`:host{display:block;width:100%;height:100%;font-family:var(--u1-font-family,Arial,sans-serif);font-size:var(--u1-font-size,14px);font-weight:var(--u1-font-weight,400);font-style:var(--u1-font-style,normal);text-decoration:var(--u1-text-decoration,none);color:var(--u1-text-color,#eaf0f5);--panel:var(--u1-panel-color,#17202a);--card:var(--u1-card-color,#202b36);--muted:var(--u1-muted-color,#aab8c5)}:host([theme=light]){color:var(--u1-text-color,#182432);--panel:var(--u1-panel-color,#edf2f6);--card:var(--u1-card-color,#fff);--muted:var(--u1-muted-color,#586878)}*{box-sizing:border-box}.panel{height:100%;overflow:auto;background:var(--panel);border-radius:12px;padding:12px}.title{margin:0 0 10px;font-size:1.07em;font-weight:inherit}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px}.card{background:var(--card);border-radius:10px;padding:8px;min-width:0}.heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:4px}.frame{position:relative;aspect-ratio:16/9;background:#10151c;border-radius:6px;overflow:hidden}.frame img,.frame iframe{display:block;width:100%;height:100%;object-fit:contain;border:0}.placeholder{position:absolute;inset:0;display:grid;place-items:center;color:#ddd;padding:8px;text-align:center}.button{color:inherit;background:var(--panel);border:0;border-radius:5px;padding:5px 8px;cursor:pointer}.frame:fullscreen{background:#000}.frame:fullscreen img,.frame:fullscreen iframe{height:100%;width:100%}`;
            const panel=make('section','panel'),title=make('h2','title'),grid=make('div','grid');panel.append(title,grid);const cards=[];
            for(let i=0;i<3;i++){
                const card=make('article','card'),heading=make('div','heading'),label=make('span'),button=make('button','button');button.type='button';heading.append(label);
                const frame=make('div','frame'),placeholder=make('div','placeholder');frame.append(placeholder,button);card.append(heading,frame);grid.append(card);
                button.addEventListener('click',()=>{if(this.shadowRoot.fullscreenElement===frame || document.fullscreenElement===frame){document.exitFullscreen?.();return;}const request=frame.requestFullscreen?.();if(request?.catch)request.catch(()=>{placeholder.textContent=t.failed;placeholder.hidden=false;});});
                cards.push({label,button,frame,placeholder,media:null,mode:'',url:''});
            }
            style.textContent += '.placeholder[hidden]{display:none}.frame .button{position:absolute;z-index:2;right:6px;top:6px}';
            this.shadowRoot.replaceChildren(style,panel);this._mediaNodes={title,cards};
        }
        this._mediaNodes.title.textContent=t.title;
        const prefix=this._subscription?.instance;const keys=[prefix?`${prefix}.printer.job.previewUrl`:'',cameraState(prefix||'',this._settings.camera1State),cameraState(prefix||'',this._settings.camera2State)];
        const modes=['image',this._settings.camera1Mode==='mjpeg'?'image':'iframe',this._settings.camera2Mode==='iframe'?'iframe':'image'];
        this._mediaNodes.cards.forEach((card,i)=>{
            card.label.textContent=i===0?t.thumbnail:`${t.camera} ${i}`;card.button.textContent='⛶';card.button.title=t.fullscreen;card.button.setAttribute('aria-label',`${t.fullscreen}: ${card.label.textContent}`);
            const offline=i>0 && prefix && this._values.get(`${prefix}.info.connection`)===false;
            const url=offline?'':mediaUrl(keys[i]?this._values.get(keys[i]):'');const mode=modes[i];
            if(mode!==card.mode || url!==card.url){
                if(card.media)card.media.remove();card.media=null;card.mode=mode;card.url=url;
                if(url){const media=make(mode==='iframe'?'iframe':'img');media.setAttribute('title',card.label.textContent);if(mode==='iframe'){media.setAttribute('allow','autoplay; fullscreen');media.setAttribute('allowfullscreen','');}else media.alt=card.label.textContent;media.addEventListener('error',()=>{card.placeholder.hidden=false;});media.src=url;card.frame.prepend(media);card.media=media;}
            }
            card.placeholder.textContent=offline?t.offline:i===0?t.noPreview:t.missing;card.placeholder.hidden=!!url;card.button.disabled=!url;
        });
    }
    disconnectedCallback(){super.disconnectedCallback();if(this._mediaNodes){for(const card of this._mediaNodes.cards){card.media?.remove();card.media=null;card.url='';}}}
}
