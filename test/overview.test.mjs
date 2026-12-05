import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFile} from 'node:fs/promises';
const dom=new JSDOM('<!doctype html><body></body>',{url:'http://localhost/'});
Object.assign(globalThis,{document:dom.window.document,HTMLElement:dom.window.HTMLElement,customElements:dom.window.customElements});
const {OverviewElement,percent,duration}=await import('../admin/webcomponents/overview-element.js');
customElements.define('test-overview',class extends OverviewElement {});
const wait=()=>new Promise(resolve=>setImmediate(resolve));
function socket(){return {systemLang:'de',subscriptions:[],removed:[],subscribeState(ids,handler){this.subscriptions.push({ids,handler});},unsubscribeState(ids,handler){this.removed.push({ids,handler});},getState(){return Promise.resolve(null);}};}
test('overview treats adapter progress as percent and missing estimates as unknown',async()=>{
    assert.equal(percent(1),1);assert.equal(percent(100),100);assert.equal(percent(null),null);assert.equal(percent(101),null);assert.equal(duration(null),'–');assert.equal(duration(3660),'1h 01m');
    const s=socket(),w=document.createElement('test-overview');w.socket=s;w.settings={instance:'snapmaker-u1.0',batteryOid:'switchbot.0.battery'};document.body.append(w);await wait();
    const sub=s.subscriptions[0],update=(id,val)=>sub.handler(id,{val});
    update('snapmaker-u1.0.printer.job.filename','<script>test</script>');update('snapmaker-u1.0.printer.job.progress',1);update('snapmaker-u1.0.printer.job.remaining',0);update('switchbot.0.battery',75);
    assert.match(w.shadowRoot.textContent,/1\.0 %/);assert.match(w.shadowRoot.textContent,/75 %/);assert.equal(w.shadowRoot.querySelector('.bar').style.width,'1%');
    assert.equal(w.shadowRoot.querySelector('script'),null);assert.match(w.shadowRoot.querySelector('.job').textContent,/<script>/);
    update('snapmaker-u1.0.printer.info.ready',true);assert.ok(Array.from(w.shadowRoot.querySelectorAll('.row'), row=>row.textContent).includes('KlipperVerbunden'));
    assert.match(w.shadowRoot.textContent,/Restzeit–/);update('snapmaker-u1.0.printer.job.estimateAvailable',true);assert.match(w.shadowRoot.textContent,/Restzeit0h 00m/);
    w.remove();assert.equal(s.removed[0].handler,sub.handler);
});
test('multiple overviews preserve instance, visual settings and independent subscriptions',()=>{
    const s=socket(),a=document.createElement('test-overview'),b=document.createElement('test-overview');
    a.settings={instance:'snapmaker-u1.0',appearanceTheme:'light',panelColor:'#123456',fontWeight:'700'};a.socket=s;
    b.settings={instance:'snapmaker-u1.1'};b.socket=s;document.body.append(a,b);
    assert.equal(a.getAttribute('theme'),'light');assert.equal(a.style.getPropertyValue('--u1-panel-color'),'rgb(18, 52, 86)');assert.equal(b.style.getPropertyValue('--u1-panel-color'),'');
    assert.ok(s.subscriptions[0].ids.includes('snapmaker-u1.0.printer.job.progress'));assert.ok(s.subscriptions[1].ids.includes('snapmaker-u1.1.printer.job.progress'));
    a.settings={instance:'snapmaker-u1.2'};assert.equal(s.removed.length,1);assert.ok(s.subscriptions[2].ids.includes('snapmaker-u1.2.printer.job.progress'));
    a.remove();b.remove();assert.equal(s.removed.length,3);
});
test('overview manifest and preview are included',async()=>{
    const html=await readFile(new URL('../widgets/snapmaker-u1.html',import.meta.url),'utf8');assert.match(html,/id="tplSnapmakerU1Overview"/);
    const manifest=JSON.parse(await readFile(new URL('../admin/webcomponents/overview.json',import.meta.url)));assert.equal(manifest.tag,'snapmaker-u1-vis1-overview');assert.equal(manifest.settings.items.batteryOid.type,'objectId');assert.match(html,/batteryOid\/id/);
    assert.match(await readFile(new URL('../widgets/snapmaker-u1/overview-preview.svg',import.meta.url),'utf8'),/<svg/);
});

