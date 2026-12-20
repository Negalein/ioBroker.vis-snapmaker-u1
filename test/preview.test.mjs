import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
const { document, HTMLElement, customElements } = window;
Object.assign(globalThis, { document, HTMLElement, customElements });
await import('../admin/webcomponents/entry.js');
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const io = JSON.parse(await read('../io-package.json'));
const vis2 = io.common.name.startsWith('vis-2');
const tag = `snapmaker-u1-vis${vis2 ? 2 : 1}-preview`;
const tick = () => new Promise(resolve => setImmediate(resolve));

test('only reads the selected printer thumbnail and clears removed or invalid previews', async () => {
    const first = 'snapmaker-u1.0.printer.job.previewUrl';
    const second = 'snapmaker-u1.1.printer.job.previewUrl';
    const calls = [], stops = [], reads = [];
    const el = document.createElement(tag);
    el.socket = {
        systemLang: 'de',
        subscribeState(ids, listener) { calls.push([ids, listener]); },
        unsubscribeState(ids, listener) { stops.push([ids, listener]); },
        getState(id) { return new Promise(resolve => reads.push([id, resolve])); },
    };
    el.settings = { instance: 'snapmaker-u1.0', cameraStateId: 'camera.0.stream', cameraMode: 'iframe' };
    document.body.append(el);
    const root = el.shadowRoot;
    assert.deepEqual(calls.map(c => c[0]), [[first, 'snapmaker-u1.0.info.connection']]);
    assert.equal(root.querySelector('.placeholder').textContent, 'Kein Vorschaubild für diesen Druckauftrag');
    const update = (index, id, val) => calls[index][1](id, { val });
    update(0, first, 'http://printer.local/thumb.png');
    const image = root.querySelector('img');
    assert.equal(image.src, 'http://printer.local/thumb.png');
    assert.equal(image.alt, 'Snapmaker U1 Druckvorschau');
    assert.equal(root.querySelector('iframe'), null);
    image.dispatchEvent(new window.Event('error'));
    assert.equal(root.querySelector('button').hidden, true);
    assert.match(root.querySelector('.placeholder').textContent, /nicht geladen/);
    image.dispatchEvent(new window.Event('load'));
    assert.equal(root.querySelector('button').hidden, false);
    update(0, first, 'http://printer.local/thumb.png');
    assert.equal(root.querySelector('img'), image);
    el.settings = { instance: 'snapmaker-u1.1' };
    assert.deepEqual(stops, [calls[0]]);
    assert.equal(root.querySelector('img'), null);
    reads[0][1]({ val: 'http://printer.local/stale.png' });
    await tick();
    assert.equal(root.querySelector('img'), null);
    update(1, second, 'javascript:alert(1)');
    assert.equal(root.querySelector('img'), null);
    update(1, second, 'https://other-printer.local/thumb.png');
    assert.equal(root.querySelector('img').src, 'https://other-printer.local/thumb.png');
    update(1, second, '');
    assert.equal(root.querySelector('img'), null);
    el.remove();
    assert.deepEqual(stops, calls);
});

test('exposes an independently insertable widget with only an instance picker', async () => {
    if (vis2) {
        assert.ok(io.common.webComponents.includes('webcomponents/preview.json'));
        const manifest = JSON.parse(await read('../admin/webcomponents/preview.json'));
        assert.equal(manifest.tag, tag);
        assert.equal(manifest.settings.items.instance.adapter, 'snapmaker-u1');
        assert.equal(manifest.settings.items.cameraStateId, undefined);
        assert.equal(Object.keys(manifest.name).length, 11);
        assert.match(await read(`../admin/webcomponents/${manifest.icon}`), /<svg/);
    } else {
        const html = await read('../widgets/snapmaker-u1.html');
        const bridge = await read('../widgets/snapmaker-u1/bridge.js');
        assert.match(html, /tplSnapmakerU1Preview/);
        assert.match(html, /vis.binds.snapmakerU1.renderPreview/);
        assert.ok(bridge.includes(tag));
        assert.match(await read('../widgets/snapmaker-u1/print-preview.svg'), /<svg/);
    }
});
