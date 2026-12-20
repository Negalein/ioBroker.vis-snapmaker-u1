import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFile} from 'node:fs/promises';
const dom=new JSDOM('<!doctype html><body></body>',{url:'http://localhost/vis/'});
Object.assign(globalThis,{document:dom.window.document,HTMLElement:dom.window.HTMLElement,customElements:dom.window.customElements,URL:dom.window.URL});
const {MediaElement,cameraState,mediaUrl}=await import('../admin/webcomponents/media-element.js');
customElements.define('test-media',class extends MediaElement {});
const wait=()=>new Promise(resolve=>setImmediate(resolve));
function socket(){return {systemLang:'de',subscriptions:[],removed:[],subscribeState(ids,handler){this.subscriptions.push({ids,handler});},unsubscribeState(ids,handler){this.removed.push({ids,handler});},getState(){return Promise.resolve(null);}};}
test('media accepts arbitrary concrete state IDs and safe stream URLs only',()=>{
    assert.equal(cameraState('snapmaker-u1.0','snapmaker-u1.0.cameras.abc-123.streamUrl'),'snapmaker-u1.0.cameras.abc-123.streamUrl');
    assert.equal(cameraState('snapmaker-u1.0','other.0.cam.streamUrl'),'other.0.cam.streamUrl');assert.equal(cameraState('snapmaker-u1.0','snapmaker-u1.1.cameras.abc.streamUrl'),'snapmaker-u1.1.cameras.abc.streamUrl');
    assert.equal(cameraState('snapmaker-u1.0','other.0.*'),'');assert.equal(cameraState('snapmaker-u1.0','nothing_selected'),'');
    assert.equal(mediaUrl('javascript:alert(1)'),'');assert.equal(mediaUrl('data:text/html,test'),'');assert.equal(mediaUrl('http://camera.local/live'),'http://camera.local/live');
});
test('thumbnail updates do not restart either camera and subscriptions are cleaned up',async()=>{
    const s=socket(),w=document.createElement('test-media'),a='snapmaker-u1.0.cameras.cam1.streamUrl',b='snapmaker-u1.0.cameras.cam2.streamUrl';
    w.settings={instance:'snapmaker-u1.0',camera1State:a,camera2State:b,camera1Mode:'iframe',camera2Mode:'mjpeg',appearanceTheme:'light'};w.socket=s;document.body.append(w);await wait();
    const sub=s.subscriptions[0];assert.deepEqual(sub.ids,['snapmaker-u1.0.printer.job.previewUrl','snapmaker-u1.0.info.connection',a,b]);
    sub.handler(a,{val:'http://camera.local/webrtc'});sub.handler(b,{val:'http://camera.local/mjpeg'});
    const first=w.shadowRoot.querySelector('iframe'),second=w.shadowRoot.querySelector('img');assert.ok(first);assert.ok(second);
    sub.handler('snapmaker-u1.0.printer.job.previewUrl',{val:'http://printer.local/preview.png'});
    assert.equal(w.shadowRoot.querySelector('iframe'),first);assert.equal(w.shadowRoot.querySelectorAll('img')[1],second);
    sub.handler('snapmaker-u1.0.info.connection',{val:false});
    assert.equal(w.shadowRoot.querySelector('iframe'),null);
    assert.equal(w.shadowRoot.querySelectorAll('img').length,1);
    assert.equal([...w.shadowRoot.querySelectorAll('.placeholder')].filter(e => !e.hidden && /nicht erreichbar/.test(e.textContent)).length,2);
    sub.handler('snapmaker-u1.0.info.connection',{val:true});
    assert.ok(w.shadowRoot.querySelector('iframe'));
    assert.equal(w.shadowRoot.querySelectorAll('img').length,2);
    assert.equal(w.getAttribute('theme'),'light');assert.match(w.shadowRoot.textContent,/Druckvorschau/);
    w.settings={instance:'snapmaker-u1.1',camera1State:a};assert.equal(s.removed[0].handler,sub.handler);assert.deepEqual(s.subscriptions[1].ids,['snapmaker-u1.1.printer.job.previewUrl','snapmaker-u1.1.info.connection',a]);
    w.remove();assert.equal(s.removed.length,2);
});
test('a stream selected from another adapter is subscribed and displayed',async()=>{
    const s=socket(),w=document.createElement('test-media'),id='other.0.camera.streamUrl';
    w.settings={instance:'snapmaker-u1.0',camera1State:id};w.socket=s;document.body.append(w);await wait();
    const sub=s.subscriptions[0];assert.ok(sub.ids.includes(id));sub.handler(id,{val:'http://camera.local/live'});
    assert.equal(w.shadowRoot.querySelector('iframe').src,'http://camera.local/live');w.remove();
});
test('media manifest and preview are registered',async()=>{
    const html=await readFile(new URL('../widgets/snapmaker-u1.html',import.meta.url),'utf8');assert.match(html,/id="tplSnapmakerU1Media"/);
    const m=JSON.parse(await readFile(new URL('../admin/webcomponents/media.json',import.meta.url)));assert.equal(m.tag,'snapmaker-u1-vis1-media');assert.equal(m.settings.items.camera2Mode.default,'mjpeg');
    assert.equal(m.settings.items.camera1State.type,'objectId');assert.equal(m.settings.items.camera2State.type,'objectId');
    assert.match(html,/camera1State\/id/);assert.match(html,/camera2State\/id/);
    assert.match(await readFile(new URL('../widgets/snapmaker-u1/media-preview.svg',import.meta.url),'utf8'),/<svg/);
});

