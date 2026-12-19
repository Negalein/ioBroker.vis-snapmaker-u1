import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
Object.assign(globalThis, { document: dom.window.document, HTMLElement: dom.window.HTMLElement, customElements: dom.window.customElements });
const { SpoolElement } = await import('../admin/webcomponents/spool-element.js');
const { rotationDelay } = await import('../admin/webcomponents/spool-view.js');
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
    first.handler('snapmaker-u1.0.info.connection', {val:true});
    first.handler('snapmaker-u1.0.spoolman.apiConnected', {val:true});
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.remaining_weight', {val:99});
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.initial_weight', {val:1000});
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.color', {val:'B2834B94'});
    assert.equal(a.shadowRoot.querySelectorAll('.spin').length,1);
    const face = a.shadowRoot.querySelector('.spool-face');
    assert.equal(face.getAttribute('transform'),'translate(105 90) scale(0.79 1)');
    assert.equal(face.querySelector('.spin').children.length,4);
    assert.equal(face.querySelectorAll(':scope > ellipse').length,3);
    assert.match(face.querySelector('.spin').style.animationDelay, /^-\d+(?:\.\d+)?ms$/);
    assert.equal(a.shadowRoot.querySelectorAll('article.alarm').length,1);
    assert.equal(a.shadowRoot.querySelector('article.active').style.getPropertyValue('--filament'),'#B2834B');
    assert.equal(b.shadowRoot.querySelectorAll('.spin').length,0);
    first.handler('snapmaker-u1.0.info.connection', {val:false});
    assert.equal(a.shadowRoot.querySelectorAll('.spin').length,0);
    a.settings = {instance:'snapmaker-u1.1'};
    assert.equal(socket.removed.length,1);
    assert.equal(socket.removed[0].handler, first.handler);
    first.handler('snapmaker-u1.0.spoolman.aktiv.1.active', {val:true});
    assert.equal(a.shadowRoot.querySelectorAll('.spin').length,0);
    a.remove(); b.remove();
    assert.equal(socket.removed.length,3);
    assert.equal(socket.removed[2].handler,socket.subscriptions[1].handler);
});

test('rotation phase is tied to the clock across redraws', () => {
    assert.equal(rotationDelay(1000),'-1000ms');
    assert.equal(rotationDelay(9000),'-1000ms');
    assert.equal(rotationDelay(1250),'-1250ms');
});

test('spool size is bounded and a nearly empty winding has a rounded side', () => {
    const widget = document.createElement('test-spool-element');
    widget.settings = {spoolSize:60};
    document.body.append(widget);
    widget.data = {slots:[{active:true, remaining_weight:74, initial_weight:1000, color:'ffffff'}]};
    assert.equal(widget.style.getPropertyValue('--u1-spool-size'), '60px');
    const side = widget.shadowRoot.querySelector('svg path[fill="#ffffff"]');
    assert.match(side.getAttribute('d'), / A[\d.]+ [\d.]+ 0 0 1 /);
    widget.settings = {spoolSize:999};
    assert.equal(widget.style.getPropertyValue('--u1-spool-size'), '120px');
    widget.remove();
});

test('appearance is isolated, follows themes and updates without resubscribing', () => {
    const socket = mockSocket();
    const a = document.createElement('test-spool-element');
    const b = document.createElement('test-spool-element');
    a.settings = {instance:'snapmaker-u1.0'}; a.socket = socket;
    b.settings = {instance:'snapmaker-u1.0'}; b.socket = socket;
    document.body.append(a,b);
    a.theme = {type:'light'};
    assert.equal(a.getAttribute('theme'), 'light');
    a.settings = {instance:'snapmaker-u1.0',appearanceTheme:'dark',panelColor:'#123456',cardColor:'rgb(12, 34, 56)',textColor:'#ffffff',mutedColor:'#aabbcc',warningColor:'#ffbb00',alarmColor:'#ff0000',fontFamily:'Georgia, serif',fontSize:20,fontWeight:'700',fontItalic:true,fontUnderline:true};
    assert.equal(a.getAttribute('theme'), 'dark');
    assert.equal(a.style.getPropertyValue('--u1-panel-color'), 'rgb(18, 52, 86)');
    assert.equal(a.style.getPropertyValue('--u1-card-color'), 'rgb(12, 34, 56)');
    assert.equal(a.style.getPropertyValue('--u1-font-family'), 'Georgia, serif');
    assert.equal(a.style.getPropertyValue('--u1-font-size'), '20px');
    assert.equal(a.style.getPropertyValue('--u1-font-weight'), '700');
    assert.equal(a.style.getPropertyValue('--u1-font-style'), 'italic');
    assert.equal(a.style.getPropertyValue('--u1-text-decoration'), 'underline');
    assert.equal(b.style.getPropertyValue('--u1-panel-color'), '');
    assert.equal(socket.subscriptions.length,2);
    assert.equal(socket.removed.length,0);
    a.settings = {instance:'snapmaker-u1.0',appearanceTheme:'auto',panelColor:'invalid-color',fontSize:200,fontFamily:'x; color:red'};
    assert.equal(a.getAttribute('theme'),'light');
    assert.equal(a.style.getPropertyValue('--u1-panel-color'),'');
    assert.equal(a.style.getPropertyValue('--u1-font-family'),'');
    assert.equal(a.style.getPropertyValue('--u1-font-size'),'14px');
    assert.equal(a.style.getPropertyValue('--u1-font-style'),'normal');
    a.settings = {instance:'snapmaker-u1.0',fontPreset:'georgia'};
    assert.equal(a.style.getPropertyValue('--u1-font-family'),'Georgia, serif');
    assert.equal(socket.subscriptions.length,2);
    a.remove(); b.remove();
});

