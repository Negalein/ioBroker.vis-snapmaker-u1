import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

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
    assert.equal(io.native.always,true);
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
    bridge.render(inner,{attr:()=>({instance:'snapmaker-u1.3',animate:'true',fontSize:'20',fontItalic:'false',panelColor:'#123456',iobTheme:'light'})});
    await new Promise(resolve=>setImmediate(resolve));
    const child = inner.firstElementChild;
    assert.equal(child.localName,'snapmaker-u1-vis1-spools');
    assert.equal(child.settings.instance,'snapmaker-u1.3');
    assert.equal(child.settings.animate,true);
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

