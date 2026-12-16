import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><body></body>', { url:'http://localhost/' });
const { document, HTMLElement, customElements } = window;
Object.assign(globalThis, { document, HTMLElement, customElements });
await import('../admin/webcomponents/entry.js');
const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('displays bounded safe history and clears it on disconnect', async () => {
    const el = document.createElement('snapmaker-u1-vis1-history');
    const base = 'snapmaker-u1.0';
    const jobs = `${base}.printer.history.jobs`;
    const connected = `${base}.info.connection`;
    let subscription;
    const calls = [];
    el.socket = {
        systemLang:'de',
        subscribeState(ids, listener) { subscription = listener; calls.push(ids); },
        unsubscribeState(ids) { calls.push(ids); },
        getState() { return Promise.resolve(null); },
        setState() { throw new Error('must never write a state'); },
    };
    el.settings = { instance: base };
    document.body.append(el);
    await new Promise(resolve => setImmediate(resolve));
    const root = el.shadowRoot;
    assert.deepEqual(calls, [[connected, jobs]]);
    subscription(connected, {val:true});
    subscription(jobs, {val:''});
    assert.match(root.textContent, /nicht verfügbar/);
    subscription(jobs, {val:'[]'});
    assert.match(root.textContent, /Noch keine Drucke/);
    subscription(jobs, {val:JSON.stringify([
        {id:'one', filename:'<script>test</script>.gcode', status:'completed', durationSeconds:3720, previewUrl:'javascript:alert(1)'},
        ...Array.from({length:11}, (_, i) => ({id:String(i), filename:'Cancelled.gcode', status:'cancelled', previewUrl:'https://printer.local/thumb.png'})),
    ])});
    assert.equal(root.querySelectorAll('li').length, 10);
    assert.equal(root.querySelector('li .filename').textContent, '<script>test</script>.gcode');
    assert.equal(root.querySelector('script'), null);
    assert.equal(root.querySelector('li').querySelector('img'), null);
    assert.equal(root.querySelector('li .status').textContent, 'Abgeschlossen');
    assert.equal(root.querySelector('li .duration').textContent, '1 h 02 min');
    assert.equal(root.querySelector('img').src, 'https://printer.local/thumb.png');
    subscription(connected, {val:false});
    assert.match(root.textContent, /nicht erreichbar/);
    assert.equal(root.querySelector('li'), null);
    el.remove();
    assert.deepEqual(calls, [[connected, jobs], [connected, jobs]]);
});

test('native history template and existing preview and controls coexist', async () => {
    const html = await read('../widgets/snapmaker-u1.html');
    const bridge = await read('../widgets/snapmaker-u1/bridge.js');
    assert.match(html, /tplSnapmakerU1History/);
    assert.match(html, /snapmakerU1\.renderHistory/);
    assert.match(html, /tplSnapmakerU1Control/);
    assert.match(html, /tplSnapmakerU1Preview/);
    assert.match(bridge, /renderHistory.*snapmaker-u1-vis1-history/);
});
