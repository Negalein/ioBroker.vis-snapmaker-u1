import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const {window} = new JSDOM('<!doctype html><body></body>', {url:'http://localhost/'});
const {document, HTMLElement, customElements} = window;
Object.assign(globalThis,{document,HTMLElement,customElements});
await import('../admin/webcomponents/entry.js');
const read = path => readFile(new URL(path,import.meta.url),'utf8');
const vis2 = JSON.parse(await read('../io-package.json')).common.name.startsWith('vis-2');
const tag = `snapmaker-u1-vis${vis2 ? 2 : 1}-control`;
const tick = () => new Promise(resolve => setImmediate(resolve));
const first = 'snapmaker-u1.0';

async function fixture() {
    const data = {
        'info.connection':true,'printer.info.ready':true,'printer.job.state':'printing',
        'printer.job.paused':false,'printer.job.filename':'part.gcode','printer.control.safety.enabled':true,
        'printer.control.safety.jobControlAllowed':true,
    };
    const calls = [];
    let callback;
    const widget = document.createElement(tag);
    const socket = {
        systemLang:'de', subscribeState(_ids,cb){ callback=cb; }, unsubscribeState(){ callback=null; },
        getState(id){ return Promise.resolve({val:data[id.slice(first.length+1)]}); },
        setState(id,val){ calls.push([id,val]); return Promise.resolve(); },
    };
    widget.socket=socket;
    widget.settings={instance:first};
    document.body.append(widget);
    await tick();
    const [pause,resume,confirm,cancel] = widget.shadowRoot.querySelectorAll('button');
    const status = () => widget.shadowRoot.querySelector('p').textContent;
    const update = (key,val) => callback(`${first}.${key}`,{val});
    return {widget,socket,calls,pause,resume,confirm,cancel,status,update};
}

test('two explicit clicks and printer telemetry are needed for pause and resume', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    assert.equal(c.pause.disabled,false);
    assert.equal(c.resume.disabled,true);
    for (const [button, label] of [[c.pause, 'Pause'], [c.resume, 'Fortsetzen']]) {
        assert.equal(button.textContent, '');
        assert.equal(button.getAttribute('aria-label'), label);
        assert.equal(button.title, label);
        assert.equal(button.querySelector('svg').getAttribute('aria-hidden'), 'true');
    }
    c.pause.click();
    assert.match(c.status(), /Diesen Druck pausieren/);
    assert.equal(c.calls.length,0);
    c.cancel.click();
    c.confirm.click();
    assert.equal(c.calls.length,0);
    c.pause.click();
    c.confirm.click();
    c.confirm.click();
    assert.deepEqual(c.calls,[[`${first}.printer.control.job.pause`,true]]);
    await tick();
    assert.match(c.status(),/Warte auf Rückmeldung/);
    c.update('printer.job.state','paused');
    assert.match(c.status(),/Warte auf Rückmeldung/);
    c.update('printer.job.paused',true);
    assert.match(c.status(),/Drucker meldet: Druck pausiert/);
    assert.equal(c.pause.disabled,true);
    assert.equal(c.resume.disabled,false);
    c.resume.click();
    c.confirm.click();
    assert.deepEqual(c.calls[1],[`${first}.printer.control.job.resume`,true]);
    c.update('printer.job.paused',false);
    c.update('printer.job.state','printing');
    assert.match(c.status(),/Drucker meldet: Druck läuft/);
});

test('editor, changed jobs, offline and disabled firmware block writes', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    c.pause.click();
    c.update('printer.job.filename','new-part.gcode');
    c.confirm.click();
    c.pause.click();
    c.widget.editMode=true;
    c.confirm.click();
    c.pause.click();
    assert.match(c.status(),/Druck läuft/);
    c.widget.editMode=false;
    c.pause.click();
    c.update('info.connection',false);
    c.confirm.click();
    c.update('info.connection',true);
    c.update('printer.control.safety.enabled',false);
    c.pause.click();
    assert.equal(c.pause.disabled,true);
    assert.match(c.status(),/PAXX12/);
    c.update('printer.control.safety.enabled',true);
    c.update('printer.job.state','standby');
    assert.equal(c.pause.disabled,true);
    assert.equal(c.resume.disabled,true);
    assert.deepEqual(c.calls,[]);
});

test('editor preview matches runtime status visibility while all controls remain blocked', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    const note=c.widget.shadowRoot.querySelector('.note');
    const light=c.widget.shadowRoot.querySelectorAll('button')[4];
    c.update('printer.light.available',true);
    c.update('printer.light.on',false);
    c.widget.settings={instance:first,hideTitle:true,hideInfo:true};
    assert.equal(note.hidden,true);
    c.widget.editMode=true;
    assert.equal(note.hidden,true);
    assert.equal(c.pause.disabled,true);
    assert.equal(light.disabled,true);
    c.pause.click(); light.click();
    await c.widget._toggleLight();
    assert.deepEqual(c.calls,[]);
    c.widget.settings={instance:first,hideTitle:true,hideInfo:false};
    assert.equal(note.hidden,false);
    assert.match(c.status(),/Druck läuft/);
    c.widget.editMode=false;
    assert.match(c.status(),/Druck läuft/);
    c.update('info.connection',false);
    const offline=c.status();
    c.widget.editMode=true;
    assert.equal(c.status(),offline);
    assert.equal(note.hidden,false);
});

test('a write failure does not report successful printer control', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    c.socket.setState=()=>Promise.reject(new Error('permissionError'));
    c.pause.click();
    c.confirm.click();
    await tick();
    assert.match(c.status(),/konnte nicht.*gesendet/);
});

test('hiding details keeps confirmation and error messages visible', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    c.widget.settings={instance:first,hideInfo:true};
    assert.equal(c.widget.shadowRoot.querySelector('strong').hidden,false);
    assert.equal(c.widget.shadowRoot.querySelector('.job').hidden,false);
    assert.equal(c.widget.shadowRoot.querySelector('.note').hidden,true);
    c.pause.click();
    assert.equal(c.widget.shadowRoot.querySelector('.note').hidden,false);
    assert.match(c.status(),/Diesen Druck pausieren/);
    c.cancel.click();
    c.update('info.connection',false);
    assert.equal(c.widget.shadowRoot.querySelector('.note').hidden,true);
    assert.match(c.status(),/verbundenen/);
    assert.deepEqual(c.calls,[]);
});

test('title can be hidden independently of status and safety prompts', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    c.widget.settings={instance:first,hideTitle:true,hideInfo:false};
    const title=c.widget.shadowRoot.querySelector('strong'),note=c.widget.shadowRoot.querySelector('.note');
    assert.equal(title.hidden,true);assert.equal(note.hidden,false);
    c.pause.click();assert.equal(note.hidden,false);assert.match(c.status(),/Diesen Druck pausieren/);
    c.cancel.click();c.widget.settings={instance:first,hideTitle:false,hideInfo:true};
    assert.equal(title.hidden,false);assert.equal(note.hidden,true);
});

test('hiding status retains interrupted-command warnings when connection is lost', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    c.widget.settings={instance:first,hideInfo:true};
    c.pause.click();
    c.confirm.click();
    c.update('info.connection',false);
    assert.equal(c.widget.shadowRoot.querySelector('.note').hidden,false);
    assert.match(c.status(),/Auftrag oder Verbindung geändert/);
});
test('hiding status keeps light feedback hidden and failures visible', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    c.widget.settings={instance:first,hideInfo:true};
    c.update('printer.light.available',true);
    c.update('printer.light.on',false);
    c.update('printer.light.lastError','');
    const light=c.widget.shadowRoot.querySelectorAll('button')[4], note=c.widget.shadowRoot.querySelector('.note');
    light.click();
    assert.match(c.status(),/Warte auf Rückmeldung/);
    assert.equal(note.hidden,true);
    c.update('printer.light.on',true);
    assert.match(c.status(),/Licht eingeschaltet/);
    assert.equal(note.hidden,true);
    assert.equal(light.getAttribute('aria-pressed'),'true');
    light.click();
    c.update('printer.light.on',false);
    assert.match(c.status(),/Licht ausgeschaltet/);
    assert.equal(note.hidden,true);
    light.click();
    c.update('printer.light.lastError','Failed');
    assert.match(c.status(),/fehlgeschlagen/);
    assert.equal(note.hidden,false);
});

test('hiding status retains confirmation but hides normal job command feedback', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    c.widget.settings={instance:first,hideInfo:true};
    const note=c.widget.shadowRoot.querySelector('.note');
    c.pause.click();
    assert.equal(note.hidden,false);
    c.confirm.click();
    assert.match(c.status(),/Warte auf Rückmeldung/);
    assert.equal(note.hidden,true);
    c.update('printer.job.paused',true);
    c.update('printer.job.state','paused');
    assert.match(c.status(),/Druck pausiert/);
    assert.equal(note.hidden,true);
});

test('light uses a dedicated command and only reflects confirmed telemetry', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    const light = c.widget.shadowRoot.querySelectorAll('button')[4];
    assert.equal(light.hidden,true);
    c.update('printer.light.available',true);
    c.update('printer.light.on',false);
    c.update('printer.light.lastError','');
    assert.equal(light.hidden,false);
    assert.equal(light.getAttribute('aria-pressed'),'false');
    light.click(); light.click();
    assert.deepEqual(c.calls,[[`${first}.printer.light.set`,true]]);
    assert.equal(light.getAttribute('aria-pressed'),'false');
    assert.equal(light.disabled,true);
    assert.match(c.status(),/Warte auf Rückmeldung/);
    c.update('printer.light.on',true);
    assert.equal(light.getAttribute('aria-pressed'),'true');
    assert.equal(light.disabled,false);
    light.click();
    assert.deepEqual(c.calls.at(-1),[`${first}.printer.light.set`,false]);
    c.update('printer.light.available',false);
    c.update('printer.light.lastError','Printer did not confirm');
    assert.match(c.status(),/fehlgeschlagen/);
    assert.equal(light.disabled,true);
});

test('light is disabled in editor, offline and when status is unknown', async t => {
    const c=await fixture(); t.after(()=>c.widget.remove());
    const light = c.widget.shadowRoot.querySelectorAll('button')[4];
    c.update('printer.light.available',true);
    assert.equal(light.disabled,true);
    c.update('printer.light.on',false);
    c.widget.editMode=true;
    light.click();
    assert.equal(light.disabled,true);
    c.widget.editMode=false;
    c.update('info.connection',false);
    light.click();
    assert.equal(light.disabled,true);
    assert.deepEqual(c.calls,[]);
});

test('dedicated native template or Web Component is registered', async () => {
    if(vis2){
        const io=JSON.parse(await read('../io-package.json'));
        const manifest=JSON.parse(await read('../admin/webcomponents/control.json'));
        assert.ok(io.common.webComponents.includes('webcomponents/control.json'));
        assert.equal(manifest.tag,tag);
        assert.equal(manifest.settings.items.instance.adapter,'snapmaker-u1');
        assert.equal(Object.keys(manifest.name).length,11);
    }else{
        assert.match(await read('../widgets/snapmaker-u1.html'),/tplSnapmakerU1Control/);
        const bridge=await read('../widgets/snapmaker-u1/bridge.js');
        assert.match(bridge,/renderControl/);
        assert.match(bridge,/ack: false/);
    }
});
