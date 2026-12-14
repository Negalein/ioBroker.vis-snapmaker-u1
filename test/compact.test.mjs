import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url:'http://localhost/' });
const { document, HTMLElement, customElements } = dom.window;
Object.assign(globalThis, { document, HTMLElement, customElements });
await import('../admin/webcomponents/entry.js');
const manifest = JSON.parse(await readFile(new URL('../io-package.json', import.meta.url), 'utf8'));
const vis2 = manifest.common.name.startsWith('vis-2');
const tag = vis2 ? 'snapmaker-u1-vis2-compact' : 'snapmaker-u1-vis1-compact';
const tick = () => new Promise(resolve => setImmediate(resolve));

test('registered tile renders live data, refuses stale or missing values and cleans up', async () => {
    const tile = document.createElement(tag);
    const subs = [];
    const removed = [];
    const socket = {
        systemLang:'de',
        subscribeState(ids, handler) { subs.push({ ids, handler }); },
        unsubscribeState(ids, handler) { removed.push({ ids, handler }); },
        getState() { return Promise.resolve(null); },
    };
    tile.socket = socket;
    tile.settings = { instance:'snapmaker-u1.0', appearanceTheme:'light' };
    document.body.append(tile);
    await tick();
    const sub = subs[0];
    const send = (path, val) => sub.handler(`snapmaker-u1.0.${path}`, { val });
    const text = sel => tile.shadowRoot.querySelector(sel)?.textContent;
    assert.equal(sub.ids.length, 6);
    assert.ok(sub.ids.every(id => id.startsWith('snapmaker-u1.0.')));
    assert.equal(tile.getAttribute('theme'), 'light');
    assert.equal(text('.state'), 'Status unbekannt');
    send('printer.job.filename', '<test>.gcode');
    send('printer.job.state', 'printing');
    send('printer.job.progress', 64.5);
    send('printer.job.remaining', 3720);
    assert.equal(text('.percent'), '–');
    send('info.connection', true);
    assert.equal(text('.state'), 'Druckt');
    assert.equal(text('.job'), '<test>.gcode');
    assert.equal(tile.shadowRoot.querySelector('test'), null);
    assert.match(text('.percent'), /64,5\s?%/);
    assert.equal(tile.shadowRoot.querySelector('[role=progressbar]').getAttribute('aria-valuenow'), '64.5');
    assert.equal(text('.remaining'), 'Restzeit: –');
    send('printer.job.estimateAvailable', true);
    assert.equal(text('.remaining'), 'Restzeit: 1 h 02 min');
    send('printer.job.state', 'paused');
    assert.equal(text('.state'), 'Pausiert');
    send('printer.job.progress', 101);
    assert.equal(text('.percent'), '–');
    send('info.connection', false);
    assert.equal(text('.state'), 'Offline');
    assert.equal(text('.job'), '–');
    assert.equal(text('.remaining'), 'Restzeit: –');
    tile.settings = { instance:'snapmaker-u1.1' };
    assert.deepEqual(removed, [sub]);
    assert.ok(subs[1].ids.every(id => id.startsWith('snapmaker-u1.1.')));
    send('info.connection', true);
    assert.equal(text('.state'), 'Status unbekannt');
    tile.remove();
    assert.deepEqual(removed, subs);
});

test('native VIS registration or generic Web Component manifest resolves the compact widget', async () => {
    const read = path => readFile(new URL(path, import.meta.url), 'utf8');
    if (vis2) {
        assert.ok(manifest.common.webComponents.includes('webcomponents/compact.json'));
        const spec = JSON.parse(await read('../admin/webcomponents/compact.json'));
        assert.equal(spec.tag, tag);
        assert.equal(spec.module, './entry.js');
        assert.equal(spec.settings.items.instance.adapter, 'snapmaker-u1');
        assert.equal(Object.keys(spec.name).length, 11);
        assert.match(await read(`../admin/webcomponents/${spec.icon}`), /<svg/);
    } else {
        const html = await read('../widgets/snapmaker-u1.html');
        const bridge = await read('../widgets/snapmaker-u1/bridge.js');
        assert.match(html, /tplSnapmakerU1Compact/);
        assert.match(html, /vis.binds.snapmakerU1.renderCompact/);
        assert.ok(bridge.includes(tag));
        assert.match(await read('../widgets/snapmaker-u1/compact-preview.svg'), /<svg/);
        assert.ok(!manifest.common.webComponents);
    }
});
