import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { EventEmitter } from 'node:events';

const html = await readFile(new URL('../widgets/snapmaker-u1.html', import.meta.url), 'utf8');
const bridgeCode = await readFile(new URL('../widgets/snapmaker-u1/bridge.js', import.meta.url), 'utf8');
const io = JSON.parse(await readFile(new URL('../io-package.json', import.meta.url), 'utf8'));
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

function setup() {
    const dom = new JSDOM(`<!doctype html><head>${html}</head><body></body>`, { url:'http://localhost/vis/edit.html', runScripts:'outside-only' });
    const w = dom.window;
    const data = new WeakMap();
    w.$ = element => ({ data(key, value) { let o = data.get(element) || {}; if (arguments.length === 2) { o[key] = value; data.set(element,o); } return o[key]; } });
    w.$.extend = Object.assign;
    w.systemDictionary = {};
    let callback;
    w.vis = {binds:{},editMode:true,conn:{_socket:{emit(...args){callback = args.at(-1);}}},webComponents:{getSocket:()=>({name:'socket'})}};
    w.eval(bridgeCode);
    return {dom,w,bridge:w.vis.binds.snapmakerU1,reply:result=>callback(null,result)};
}

test('VIS 1 package isolates its native set from VIS 2 and keeps the old template', async () => {
    const {dom,w} = setup();
    assert.ok(!io.common.webComponents || io.common.webComponents.length === 0);
    assert.deepEqual(io.common.visWidgets.vis1Only.ignoreInVersions,[2]);
    assert.deepEqual(io.native,{});
    assert.deepEqual(io.common.restartAdapters,['vis']);
    assert.equal(io.common.dependencies.find(item => item.vis).vis,'>=1.5.6');
    assert.ok(pkg.files.includes('widgets/'));
    const newTemplate = w.document.getElementById('tplSnapmakerU1Spools');
    const oldTemplate = w.document.getElementById('tplWebComponent_snapmaker-u1-vis1-spools');
    assert.equal(newTemplate.getAttribute('data-vis-set'),'snapmaker-u1');
    assert.ok(newTemplate.classList.contains('vis-tpl'));
    assert.ok(!oldTemplate.classList.contains('vis-tpl'));
    assert.ok(w.document.getElementById('tplSnapmakerU1Overview').classList.contains('vis-tpl'));
    assert.equal(oldTemplate.getAttribute('data-vis-attrs'),newTemplate.getAttribute('data-vis-attrs'));
    const preview = await readFile(new URL('../widgets/snapmaker-u1/preview.svg', import.meta.url),'utf8');
    assert.match(preview,/<svg\b/);
    dom.window.close();
});

test('instance selector lists only Snapmaker instances for new and existing widgets', () => {
    const {dom,w,bridge,reply} = setup();
    bridge.configure();
    reply({rows:[{id:'system.adapter.snapmaker-u1.0'},{id:'system.adapter.snapmaker-u1.3'},{id:'system.adapter.other.0'}]});
    for (const id of ['tplSnapmakerU1Spools','tplWebComponent_snapmaker-u1-vis1-spools','tplSnapmakerU1Overview']) {
        const options = w.$(w.document.getElementById(id)).data('vis-attrs-meta').instance.options;
        assert.deepEqual(Array.from(options),['snapmaker-u1.0','snapmaker-u1.3']);
    }
    dom.window.close();
});

test('instance entry stays editable while the list is unavailable', () => {
    const {dom,w,bridge} = setup();
    delete w.vis.conn;
    bridge.configure();
    for (const id of ['tplSnapmakerU1Spools','tplWebComponent_snapmaker-u1-vis1-spools']) {
        const tpl = w.document.getElementById(id);
        assert.match(tpl.getAttribute('data-vis-attrs'), /(?:^|;)instance\/auto,snapmaker-u1\.0(?:;|$)/);
        assert.equal(w.$(tpl).data('vis-attrs-meta').instance.label, 'Snapmaker U1 instance');
    }
    dom.window.close();
});

test('instance lookup retries when the VIS socket connects later', () => {
    const {dom,w,bridge} = setup();
    delete w.vis.conn;
    let retry;
    w.setTimeout = fn => { retry = fn; };
    bridge.configure();
    let reply;
    w.vis.conn = {_socket:{emit(...args){reply = args.at(-1);}}};
    retry();
    reply(null,{rows:[{id:'system.adapter.snapmaker-u1.5'}]});
    const meta = w.$(w.document.getElementById('tplSnapmakerU1Spools')).data('vis-attrs-meta');
    assert.deepEqual(Array.from(meta.instance.options),['snapmaker-u1.5']);
    dom.window.close();
});

test('theme options and widget labels follow the editor language without changing stored values', () => {
    const {dom,w,bridge} = setup();
    w.vis.language = 'en';
    bridge.configure();
    for (const id of ['tplSnapmakerU1Spools','tplWebComponent_snapmaker-u1-vis1-spools']) {
        const meta = w.$(w.document.getElementById(id)).data('vis-attrs-meta');
        assert.equal(meta.appearanceTheme.label, 'Base theme');
        assert.deepEqual(Array.from(meta.appearanceTheme.options, x=>[x.value,x.label]), [['auto','Auto'],['light','Light'],['dark','Dark']]);
        w.vis.language = 'de';
        assert.equal(meta.appearanceTheme.label, 'Grunddesign');
        assert.equal(meta.instance.label, 'Snapmaker-U1-Instanz');
        assert.deepEqual(Array.from(meta.appearanceTheme.options, x=>[x.value,x.label]), [['auto','Auto'],['light','Hell'],['dark','Dunkel']]);
        w.vis.language = 'fr';
        assert.equal(meta.appearanceTheme.label, 'Thème de base');
        assert.deepEqual(Array.from(meta.appearanceTheme.options, x=>[x.value,x.label]), [['auto','Auto'],['light','Clair'],['dark','Sombre']]);
        w.vis.language = 'zh-cn';
        assert.deepEqual(Array.from(meta.appearanceTheme.options, x=>[x.value,x.label]), [['auto','自动'],['light','浅色'],['dark','深色']]);
        w.vis.language = 'unknown';
        assert.equal(meta.appearanceTheme.label, 'Base theme');
        w.vis.language = 'en';
    }
    dom.window.close();
});

test('bridge preserves old settings and detaches the widget on destruction', async () => {
    const {dom,w,bridge} = setup();
    class MockWidget extends w.HTMLElement { disconnectedCallback() { this.detached = true; } }
    w.customElements.define('snapmaker-u1-vis1-spools',MockWidget);
    bridge.loadComponent = () => Promise.resolve();
    const outer = w.document.createElement('div'); outer.className='vis-widget';
    const inner = w.document.createElement('div'); outer.append(inner); w.document.body.append(outer);
    bridge.render(inner,{attr:()=>({instance:'snapmaker-u1.3',animate:'true',spoolSize:'60',hideTitle:'true',hideInfo:'true',fontSize:'20',fontItalic:'false',panelColor:'#123456',iobTheme:'light'})});
    await new Promise(resolve=>setImmediate(resolve));
    const child = inner.firstElementChild;
    assert.equal(child.localName,'snapmaker-u1-vis1-spools');
    assert.equal(child.settings.instance,'snapmaker-u1.3');
    assert.equal(child.settings.animate,true);
    assert.equal(child.settings.spoolSize,60);
    assert.equal(child.settings.hideTitle,true);
    assert.equal(child.settings.hideInfo,true);
    assert.equal(child.settings.fontItalic,false);
    assert.equal(child.settings.fontSize,20);
    assert.equal(child.settings.panelColor,'#123456');
    assert.equal(child.theme.type,'light');
    w.$(outer).data('destroy')();
    assert.equal(inner.children.length,0);
    assert.equal(child.detached,true);
    dom.window.close();
});

test('destroying before an async import finishes cannot resurrect a widget', async () => {
    const {dom,w,bridge} = setup();
    let finish;
    bridge.loadComponent = () => new Promise(resolve=>{finish=resolve;});
    const outer = w.document.createElement('div'); outer.className='vis-widget';
    const inner = w.document.createElement('div'); outer.append(inner); w.document.body.append(outer);
    bridge.render(inner,{});
    w.$(outer).data('destroy')(); finish();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(inner.children.length,0);
    dom.window.close();
});

test('VIS 1.5 uses one shared connection, supports updates and releases subscriptions', async () => {
    const {dom,w,bridge} = setup();
    delete w.vis.webComponents;
    const raw = new EventEmitter();
    const subscribed = [], removed = [], requests = [];
    w.vis.conn = {
        _socket: raw, _isConnected: true,
        subscribe(ids) { subscribed.push(Array.from(ids)); },
        unsubscribe(ids) { removed.push(Array.from(ids)); },
        getStates(ids, cb) { requests.push({ids:Array.from(ids), cb}); }
    };
    bridge.loadComponent = () => Promise.resolve();
    const targets = [0,1].map(() => {const e=w.document.createElement('div');w.document.body.append(e);bridge.render(e,{});return e;});
    await new Promise(resolve=>setImmediate(resolve));
    const one = targets[0].firstElementChild.socket;
    const two = targets[1].firstElementChild.socket;
    assert.equal(one,two);
    const events1=[], events2=[];
    const h1=(id,state)=>events1.push([id,state.val]);
    const h2=(id,state)=>events2.push([id,state.val]);
    one.subscribeState(['a.0.value'], h1);
    two.subscribeState(['a.0.value','a.0.other'], h2);
    assert.deepEqual(subscribed,[['a.0.value*'],['a.0.other*']]);
    const initial=one.getState('a.0.value');
    raw.emit('stateChange','a.0.value',{val:42});
    requests[0].cb(null,{'a.0.value':{val:10}});
    assert.equal((await initial).val,10);
    assert.deepEqual(events1,[['a.0.value',42]]);
    assert.deepEqual(events2,[['a.0.value',42]]);
    one.unsubscribeState(['a.0.value'], h1);
    assert.deepEqual(removed,[]);
    raw.emit('stateChange','a.0.value',{val:43});
    assert.deepEqual(events1,[['a.0.value',42]]);
    assert.deepEqual(events2,[['a.0.value',42],['a.0.value',43]]);
    two.unsubscribeState(['a.0.value','a.0.other'], h2);
    assert.deepEqual(removed,[['a.0.value*','a.0.other*']]);
    assert.equal(raw.listenerCount('stateChange'),0);
    assert.equal(raw.listenerCount('connect'),0);
    dom.window.close();
});

test('VIS 1.5 refreshes active states after reconnect and uses scoped theme labels', async () => {
    const {dom,w,bridge} = setup();
    delete w.vis.webComponents;
    w.vis.language='de';
    const raw = new EventEmitter(), requests=[], subscriptions=[];
    w.vis.conn={_socket:raw,_isConnected:true,subscribe:ids=>subscriptions.push(Array.from(ids)),unsubscribe(){},getStates(ids,cb){requests.push(cb);}};
    w.vis.editSelect=(name,choices)=>({name,choices});
    bridge.configure();
    const tpl=w.document.getElementById('tplSnapmakerU1Spools');
    assert.match(tpl.getAttribute('data-vis-attrs'),/appearanceTheme\[auto\]\/custom,snapmakerU1\.editTheme/);
    assert.deepEqual({...bridge.editTheme('appearanceTheme').choices},{Auto:'auto',Hell:'light',Dunkel:'dark'});
    const media=w.document.getElementById('tplSnapmakerU1Media');
    assert.match(media.getAttribute('data-vis-attrs'),/camera1Mode\[iframe\]\/custom,snapmakerU1\.editCameraMode/);
    assert.match(media.getAttribute('data-vis-attrs'),/camera2Mode\[mjpeg\]\/custom,snapmakerU1\.editCameraMode/);
    assert.deepEqual({...bridge.editCameraMode('camera1Mode').choices},{'WebRTC / HTML':'iframe',MJPEG:'mjpeg'});
    assert.equal(w.systemDictionary.appearanceTheme.de,'Grunddesign');
    bridge.loadComponent=()=>Promise.resolve();
    const target=w.document.createElement('div');w.document.body.append(target);bridge.render(target,{});
    await new Promise(resolve=>setImmediate(resolve));
    const socket=target.firstElementChild.socket, events=[];
    const handler=(id,state)=>events.push(state.val);
    socket.subscribeState(['x'],handler);
    requests[0](null,{x:{val:1}});
    raw.emit('connect');
    raw.emit('stateChange','x',{val:3});
    requests[1](null,{x:{val:2}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(subscriptions,[['x*'],['x*']]);
    assert.deepEqual(events,[3]);
    socket.unsubscribeState(['x'],handler);
    dom.window.close();
});

test('VIS 1.5 bridge permits only the explicitly supported printer commands', async () => {
    const {dom,w,bridge} = setup();
    delete w.vis.webComponents;
    const raw = new EventEmitter(), writes=[];
    w.vis.conn={_socket:raw,_isConnected:true,subscribe(){},unsubscribe(){},getStates(_ids,cb){cb(null,{});},
        setState(id,state,cb){writes.push([id,state.val,state.ack]);cb(null);}};
    bridge.loadComponent=()=>Promise.resolve();
    const target=w.document.createElement('div');w.document.body.append(target);bridge.render(target,{});
    await new Promise(resolve=>setImmediate(resolve));
    const socket=target.firstElementChild.socket;
    await socket.setState('snapmaker-u1.0.printer.light.set',true);
    await socket.setState('snapmaker-u1.0.printer.light.set',false);
    await assert.rejects(socket.setState('snapmaker-u1.0.printer.light.other',true));
    await assert.rejects(socket.setState('snapmaker-u1.0.printer.control.job.pause',false));
    await assert.rejects(socket.setState('snapmaker-u1.0.printer.light.set','true'));
    assert.deepEqual(writes,[['snapmaker-u1.0.printer.light.set',true,false],['snapmaker-u1.0.printer.light.set',false,false]]);
    dom.window.close();
});
