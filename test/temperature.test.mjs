import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>');
for (const key of ['HTMLElement', 'document', 'customElements']) globalThis[key] = dom.window[key];
const { temperature, windowMinutes, record, chartData, cachedSamples, TemperatureElement } = await import('../admin/webcomponents/temperature-element.js');
customElements.define('u1-temperature-test', TemperatureElement);
const path = 'printer.tools.tool0.temperature';
const no = [null, null, null, null, null, null];

test('accepts numeric temperatures, keeps missing values missing and bounds the range', () => {
    assert.equal(temperature(0), 0);
    for (const n of [null, undefined, true, '22', NaN, Infinity, -99, 900]) assert.equal(temperature(n), null);
    for (const [v, n] of [[undefined,30], ['',30], ['45',45], [100,60], [-3,5]]) assert.equal(windowMinutes(v),n);
});

test('draws valid data with gaps and never bridges long pauses or missing sensors', () => {
    const samples = [];
    for (const [at, value] of [[0,20], [10000,25], [20000,null], [30000,200], [70000,205]]) {
        record(samples, at, [value, ...no.slice(1)], true);
    }
    const graph = chartData(samples, 0, 80000);
    assert.equal(graph.series[0].match(/M/g).length, 3);
    assert.equal(graph.series[0].match(/L/g).length, 1);
    assert.equal(graph.series[5], '');
    assert.ok(graph.min <= 20 && graph.max >= 205);
    assert.doesNotMatch(graph.series[0], /NaN|Infinity/);
});

test('leaves old points outside the selected range and bounds its buffer', () => {
    const samples = [];
    for (let i=0; i<900; i++) record(samples, i*10000, [i%200, ...no.slice(1)], false);
    assert.equal(samples.length, 361);
    assert.ok(chartData(samples, 9990000, 10000000).series.every(d => d === ''));
    record(samples, 100, [24,...no.slice(1)], false);
    assert.equal(samples.length, 1);
});

test('decodes only recent, bounded cached measurements and preserves sensor gaps', () => {
    const now = 1000000;
    const raw = JSON.stringify({at:now, samples:[[20,null], [21,33], [null,34]]});
    const samples = cachedSamples(raw, now);
    assert.deepEqual(samples.map(s => s.at), [now-20000, now-10000, now]);
    assert.equal(samples[0].values[1], null);
    assert.equal(samples[2].values[0], null);
    assert.equal(cachedSamples(raw, now+120001).length, 0);
    assert.equal(cachedSamples('{invalid', now).length, 0);
    assert.equal(cachedSamples(JSON.stringify({at:now,samples:Array(361).fill([])}), now).length, 0);
});

test('loads existing history after opening and keeps new live values', async () => {
    const base = 'snapmaker-u1.0', at = Date.now() - 1000;
    const values = new Map([
        [`${base}.info.connection`, true],
        [`${base}.${path}`, 225],
        [`${base}.printer.history.temperatures`, JSON.stringify({at, samples:[[200], [210], [220]]})],
    ]);
    const socket = { systemLang:'de', subscribeState() {}, unsubscribeState() {}, async getState(id) { return {val:values.get(id)}; } };
    const el = document.createElement('u1-temperature-test');
    el.socket = socket;
    el.settings = {instance:base};
    document.body.append(el);
    await Promise.resolve();
    assert.match(el.shadowRoot.querySelector('header').textContent, /Druckerverlauf/);
    assert.equal(el._samples.filter(s => s.values[0] === 200).length, 1);
    assert.equal(el._samples.at(-1).values[0], 225);
    assert.match(el.shadowRoot.querySelector('[data-series="0"]').getAttribute('d'), /L/);
    el.remove();
});

test('connects read-only, hides stale readings while offline and unsubscribes on removal', async () => {
    const a = 'snapmaker-u1.0', b = 'snapmaker-u1.1';
    const calls = [];
    const handlers = new Map();
    const make = base => new Map([[`${base}.info.connection`, true], [`${base}.${path}`, base === a ? 205.5 : 99]]);
    const states = new Map([...make(a), ...make(b)]);
    const sock = {
        systemLang: 'de',
        subscribeState(ids,h) { for (const id of ids) handlers.set(id,h); calls.push(['subscribe',...ids]); },
        unsubscribeState(ids,h) { for (const id of ids) { assert.equal(handlers.get(id),h); handlers.delete(id); } calls.push(['unsubscribe',...ids]); },
        async getState(id) { return { val:states.get(id) }; },
    };
    const el = document.createElement('u1-temperature-test');
    el.socket = sock;
    el.settings = { instance:a, historyMinutes:15 };
    const legend = () => el.shadowRoot.querySelector('.legend').textContent;
    document.body.append(el);
    await Promise.resolve();
    assert.match(legend(),/Düse 1: 205,5 °C/);
    assert.doesNotMatch(legend(),/Einhausung/);
    assert.equal(handlers.size,8);
    handlers.get(`${a}.info.connection`)(`${a}.info.connection`,{val:false});
    assert.match(el.shadowRoot.querySelector('header').textContent,/offline/);
    assert.doesNotMatch(legend(),/205,5/);
    el.settings = { instance:b };
    await Promise.resolve();
    assert.match(legend(),/99 °C/);
    assert.doesNotMatch(legend(),/205,5/);
    el.remove();
    assert.equal(el._timer, null);
    assert.equal(handlers.size,0);
    assert.equal(calls.length,4);
});
