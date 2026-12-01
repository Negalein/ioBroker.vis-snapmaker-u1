import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
Object.assign(globalThis, { document: dom.window.document, HTMLElement: dom.window.HTMLElement, customElements: dom.window.customElements });
const { SpoolElement } = await import('../admin/webcomponents/spool-element.js');
customElements.define('test-spool-element', class extends SpoolElement {});

function mockSocket() {
    const subscriptions = [];
    return {
        subscriptions, removed: [],
        subscribeState(ids, handler) { subscriptions.push({ids, handler}); return Promise.resolve(); },
        unsubscribeState(ids, handler) { this.removed.push({ids, handler}); },
        getState() { return Promise.resolve(null); }
    };
}
test('switches instance and removes precisely its own handlers', async () => {
    const socket = mockSocket();
    const a = document.createElement('test-spool-element');
    const b = document.createElement('test-spool-element');
    a.settings = {instance:'snapmaker-u1.0', animate:true}; a.socket = socket;
    b.settings = {instance:'snapmaker-u1.0'}; b.socket = socket;
    document.body.append(a,b);
    assert.equal(socket.subscriptions.length,2);
    const first = socket.subscriptions[0];
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.active', {val:true});
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.lane', {val:'E0'});
    first.handler('snapmaker-u1.0.printer.afc.currentLane', {val:'E0'});
    first.handler('snapmaker-u1.0.spoolman.druck_laeuft', {val:true});
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.remaining_weight', {val:99});
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.initial_weight', {val:1000});
    assert.equal(a.shadowRoot.querySelectorAll('.spin').length,1);
    assert.equal(a.shadowRoot.querySelectorAll('article.alarm').length,1);
    assert.equal(b.shadowRoot.querySelectorAll('.spin').length,0);
    a.settings = {instance:'snapmaker-u1.1'};
    assert.equal(socket.removed.length,1);
    assert.equal(socket.removed[0].handler, first.handler);
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.active', {val:true});
    assert.equal(a.shadowRoot.querySelectorAll('.spin').length,0);
    a.remove(); b.remove();
    assert.equal(socket.removed.length,3);
    assert.equal(socket.removed[2].handler,socket.subscriptions[1].handler);
});

