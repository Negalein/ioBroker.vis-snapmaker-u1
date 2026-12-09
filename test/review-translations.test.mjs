import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
Object.assign(globalThis, { document: dom.window.document, HTMLElement: dom.window.HTMLElement, customElements: dom.window.customElements });
const { SpoolElement } = await import('../admin/webcomponents/spool-element.js');
customElements.define('translation-test-spool', class extends SpoolElement {});

test('spool messages follow German and English and fall back to English', () => {
    for (const [language, connection, weight, aria, connected, active, empty, offline] of [
        ['de', 'Verbindung unbekannt', 'Gewicht unbekannt', 'Spule 1', 'Verbunden', 'Aktiv', 'Keine Spule', 'Offline – Werte möglicherweise veraltet'],
        ['en', 'Connection unknown', 'Weight unknown', 'Spool 1', 'Connected', 'Active', 'No spool', 'Offline – values may be outdated'],
        ['fr', 'Connection unknown', 'Weight unknown', 'Spool 1', 'Connected', 'Active', 'No spool', 'Offline – values may be outdated'],
    ]) {
        const element = document.createElement('translation-test-spool');
        element.socket = { systemLang: language };
        document.body.append(element);
        assert.match(element.shadowRoot.textContent, new RegExp(connection));
        assert.match(element.shadowRoot.textContent, new RegExp(weight));
        assert.equal(element.shadowRoot.querySelector('svg').getAttribute('aria-label'), aria);
        element.data = { connected: true, apiConnected: true, currentLane: 'E2', slots: [{active:true,lane:'E2'}, {active:false}] };
        assert.ok(element.shadowRoot.textContent.includes(connected));
        assert.ok(element.shadowRoot.textContent.includes(active));
        assert.ok(element.shadowRoot.textContent.includes(empty));
        element.data = { connected: false };
        assert.ok(element.shadowRoot.textContent.includes(offline));
        element.remove();
    }
});

test('all translated widget manifest entries provide every ioBroker language', async () => {
    const languages = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'];
    function check(value) {
        if (!value || typeof value !== 'object') return;
        if (!Array.isArray(value) && typeof value.en === 'string' && typeof value.de === 'string') {
            for (const language of languages) assert.ok(typeof value[language] === 'string' && value[language], `missing ${language}`);
        }
        for (const child of Object.values(value)) check(child);
    }
    for (const file of ['spools.json', 'overview.json', 'media.json']) {
        check(JSON.parse(await readFile(new URL(`../admin/webcomponents/${file}`, import.meta.url), 'utf8')));
    }
});

test('theme names are translated in all widget manifests', async () => {
    for (const file of ['spools.json', 'overview.json', 'media.json']) {
        const obj = JSON.parse(await readFile(new URL(`../admin/webcomponents/${file}`, import.meta.url), 'utf8'));
        const entries = [];
        function visit(value) {
            if (!value || typeof value !== 'object') return;
            if (value.en === 'Light' || value.en === 'Dark') entries.push(value);
            else Object.values(value).forEach(visit);
        }
        visit(obj);
        assert.equal(entries.length, 2);
        for (const entry of entries) {
            assert.notEqual(entry.fr, entry.en);
            assert.notEqual(entry['zh-cn'], entry.en);
        }
    }
});
