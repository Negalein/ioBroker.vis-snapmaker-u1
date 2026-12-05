/** Return the cross-sectionally correct radius for a constant-width winding. */
export function windingRadius(remaining, capacity, hub = 28, full = 70) {
    if (![remaining, capacity, hub, full].every(Number.isFinite) || capacity <= 0 || remaining < 0 || hub < 0 || full < hub) return null;
    const fraction = Math.min(1, remaining / capacity);
    return Math.sqrt(hub * hub + fraction * (full * full - hub * hub));
}

export function weightStatus(remaining) {
    if (!Number.isFinite(remaining) || remaining < 0) return 'unknown';
    if (remaining < 100) return 'alarm';
    if (remaining < 300) return 'warning';
    return 'normal';
}

export function normalizeColor(value) {
    if (typeof value !== 'string') return '#78909c';
    const s = value.trim().replace(/^#/, '');
    // Spoolman may send RRGGBBAA. Use its RGB hue opaquely so it matches the AFC color.
    return /^[\da-f]{6}(?:[\da-f]{2})?$/i.test(s) ? `#${s.slice(0, 6)}` : '#78909c';
}

export function stateIds(instance) {
    if (!/^snapmaker-u1\.\d+$/.test(instance)) throw new TypeError('Expected snapmaker-u1.<instance>');
    const fields = ['active', 'color', 'material', 'name', 'remaining_weight', 'initial_weight', 'spool_id', 'lane'];
    return [ `${instance}.info.connection`, `${instance}.spoolman.apiConnected`, `${instance}.spoolman.druck_laeuft`, `${instance}.printer.afc.currentLane`, ...Array.from({ length: 4 }, (_, i) => fields.map(f => `${instance}.spoolman.aktiv.${i + 1}.${f}`)).flat() ];
}

