import { test } from 'node:test';
import assert from 'node:assert/strict';
import { windingRadius, weightStatus, normalizeColor, stateIds } from '../admin/webcomponents/spool-model.js';

test('winding area follows remaining mass and is clamped at full', () => {
    assert.equal(windingRadius(0, 1000), 28);
    assert.equal(windingRadius(1000, 1000), 70);
    assert.equal(windingRadius(1200, 1000), 70);
    const half = windingRadius(500, 1000);
    assert.ok(Math.abs((half ** 2 - 28 ** 2) / (70 ** 2 - 28 ** 2) - 0.5) < 1e-12);
});

test('unknown values never masquerade as an empty spool', () => {
    for (const [weight, capacity] of [[null, 1000], [1, 0], [-1, 1000], [NaN, 1000]]) assert.equal(windingRadius(weight, capacity), null);
    assert.equal(weightStatus(null), 'unknown');
});

test('threshold boundaries and color validation', () => {
    assert.equal(weightStatus(99), 'alarm');
    assert.equal(weightStatus(100), 'warning');
    assert.equal(weightStatus(300), 'normal');
    assert.equal(normalizeColor('ff6600'), '#ff6600');
    assert.equal(normalizeColor('B2834B94'), '#B2834B');
    assert.equal(normalizeColor('#b2834b94'), '#b2834b');
    assert.equal(normalizeColor('#B2834B'), '#B2834B');
    assert.equal(normalizeColor('B2834B9Z'), '#78909c');
    assert.equal(normalizeColor('B2834B9'), '#78909c');
    assert.equal(normalizeColor('url(x)'), '#78909c');
});

test('native state paths follow the selected instance and all four slots', () => {
    const ids = stateIds('snapmaker-u1.3');
    assert.equal(ids.length, 36);
    assert.ok(ids.includes('snapmaker-u1.3.printer.afc.currentLane'));
    assert.ok(ids.includes('snapmaker-u1.3.spoolman.aktiv.4.remaining_weight'));
    assert.throws(() => stateIds('0_userdata.0'));
});

