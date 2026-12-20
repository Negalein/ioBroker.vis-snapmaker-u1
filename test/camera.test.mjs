import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
const { document, HTMLElement, customElements } = dom.window;
Object.assign(globalThis, { document, HTMLElement, customElements });
await import('../admin/webcomponents/entry.js');
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const io = JSON.parse(await read('../io-package.json'));
const vis2 = io.common.name.startsWith('vis-2');
const tag = vis2 ? 'snapmaker-u1-vis2-camera' : 'snapmaker-u1-vis1-camera';
const tick = () => new Promise(resolve => setImmediate(resolve));

test('independent camera instances preserve media identity and reject invalid URLs', async () => {
    const first = 'snapmaker-u1.0.cameras.cam1.streamUrl';
    const second = 'cameras.0.camera2.stream';
    const old = 'cameras.0.previous';
    const ids = [], removed = [], reads = [];
    const socket = {
        systemLang: 'de',
        subscribeState(states, listener) { ids.push([states, listener]); },
        unsubscribeState(states, listener) { removed.push([states, listener]); },
        getState(id) { return new Promise(resolve => reads.push({ id, resolve })); },
    };
    const make = (id, mode) => {
        const widget = document.createElement(tag);
        widget.settings = { cameraStateId: id, cameraMode: mode };
        widget.socket = socket;
        document.body.append(widget);
        return widget;
    };
    const a = make(first, 'iframe');
    const b = make(second, 'mjpeg');
    const one = a.shadowRoot, two = b.shadowRoot;
    assert.deepEqual(ids.map(([states]) => states), [[first, 'snapmaker-u1.0.info.connection'], [second, 'snapmaker-u1.0.info.connection']]);
    assert.equal(one.querySelector('button').hidden, true);

    ids[0][1](first, { val: 'http://camera.local/webrtc' });
    ids[1][1](second, { val: 'https://camera.local/mjpeg' });
    const frame = one.querySelector('iframe');
    const image = two.querySelector('img');
    assert.equal(frame.src, 'http://camera.local/webrtc');
    assert.ok(frame.hasAttribute('allowfullscreen'));
    assert.equal(image.src, 'https://camera.local/mjpeg');
    assert.equal(one.querySelector('button').hidden, false);
    assert.equal(two.querySelector('button').title, 'Vollbild');
    ids[0][1]('snapmaker-u1.0.info.connection', { val: false });
    assert.equal(one.querySelector('iframe'), null);
    assert.match(one.querySelector('.placeholder').textContent, /nicht erreichbar/);
    assert.equal(one.querySelector('.placeholder').hidden, false);
    assert.equal(two.querySelector('img'), image);
    ids[0][1]('snapmaker-u1.0.info.connection', { val: true });
    const restored = one.querySelector('iframe');
    assert.ok(restored);
    assert.notEqual(restored, frame);
    reads[0].resolve({ val: 'https://camera.local/stale' });
    await tick();
    assert.equal(one.querySelector('iframe'), restored);

    ids[0][1](first, { val: 'http://camera.local/webrtc' });
    a.settings = { cameraStateId: first, cameraMode: 'iframe', panelColor: '#222' };
    assert.equal(one.querySelector('iframe'), restored);
    assert.equal(two.querySelector('img'), image);
    assert.equal(ids.length, 2);

    a.settings = { cameraStateId: old, cameraMode: 'iframe' };
    assert.equal(one.querySelector('iframe'), null);
    assert.deepEqual(removed, [ids[0]]);
    ids[0][1](first, { val: 'http://camera.local/webrtc' });
    ids[2][1](old, { val: 'javascript:alert(1)' });
    assert.equal(one.querySelector('iframe'), null);
    assert.equal(one.querySelector('button').hidden, true);
    a.settings = { cameraStateId: '*', cameraMode: 'iframe' };
    assert.equal(ids.length, 3);

    image.dispatchEvent(new dom.window.Event('error'));
    assert.equal(two.querySelector('button').hidden, true);
    assert.match(two.querySelector('.placeholder').textContent, /nicht geladen/);
    image.dispatchEvent(new dom.window.Event('load'));
    assert.equal(two.querySelector('button').hidden, false);
    a.remove(); b.remove();
    assert.equal(two.querySelector('img'), null);
    assert.deepEqual(removed, [ids[0], ids[2], ids[1]]);
});

test('native VIS or Web Component camera registration includes setup and preview', async () => {
    if (vis2) {
        assert.ok(io.common.webComponents.includes('webcomponents/camera.json'));
        const camera = JSON.parse(await read('../admin/webcomponents/camera.json'));
        assert.equal(camera.tag, tag);
        assert.equal(camera.module, './entry.js');
        assert.equal(camera.settings.items.cameraStateId.type, 'objectId');
        assert.equal(camera.settings.items.instance.adapter, 'snapmaker-u1');
        assert.deepEqual(camera.settings.items.cameraMode.options.map(o => o.value), ['iframe', 'mjpeg']);
        assert.equal(Object.keys(camera.name).length, 11);
        assert.match(await read(`../admin/webcomponents/${camera.icon}`), /<svg/);
    } else {
        const html = await read('../widgets/snapmaker-u1.html');
        const bridge = await read('../widgets/snapmaker-u1/bridge.js');
        assert.match(html, /tplSnapmakerU1Camera/);
        assert.match(html, /vis.binds.snapmakerU1.renderCamera/);
        assert.match(html, /cameraStateId\/id;cameraMode/);
        assert.ok(bridge.includes(tag));
        assert.match(await read('../widgets/snapmaker-u1/camera-preview.svg'), /<svg/);
    }
});

test('the selected printer controls offline display without stale subscription updates', async () => {
    const subscriptions = [], removed = [];
    const socket = {
        systemLang: 'de',
        subscribeState(ids, handler) { subscriptions.push({ ids, handler }); },
        unsubscribeState(ids, handler) { removed.push({ ids, handler }); },
        getState() { return Promise.resolve(null); },
    };
    const widget = document.createElement(tag);
    widget.settings = { instance: 'snapmaker-u1.1', cameraStateId: 'other.0.stream' };
    widget.socket = socket;
    document.body.append(widget);
    await tick();
    const first = subscriptions[0];
    assert.deepEqual(first.ids, ['other.0.stream', 'snapmaker-u1.1.info.connection']);
    first.handler('other.0.stream', { val: 'http://camera.local/live' });
    assert.ok(widget.shadowRoot.querySelector('iframe')); // unknown connection is not offline
    first.handler('snapmaker-u1.1.info.connection', { val: false });
    assert.equal(widget.shadowRoot.querySelector('iframe'), null);
    widget.settings = { instance: 'snapmaker-u1.2', cameraStateId: 'other.0.stream' };
    const second = subscriptions[1];
    assert.deepEqual(second.ids, ['other.0.stream', 'snapmaker-u1.2.info.connection']);
    assert.equal(removed[0].handler, first.handler);
    first.handler('other.0.stream', { val: 'http://camera.local/stale' });
    assert.equal(widget.shadowRoot.querySelector('iframe'), null);
    second.handler('other.0.stream', { val: 'http://camera.local/live' });
    assert.ok(widget.shadowRoot.querySelector('iframe'));
    widget.remove();
});
