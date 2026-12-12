'use strict';
const assert = require('assert');
const S = require('../lib/schedule');

const TZ = 'Europe/Rome';
const at = (iso) => new Date(iso);

// --- built-in types & defaults
assert.strictEqual(S.BUILTIN_TYPES.length, 7);
assert.deepStrictEqual(S.BUILTIN_TYPES.map((t) => t.id), ['umido', 'plastica', 'carta', 'vetro', 'indifferenziato', 'verde', 'pannolini']);
assert.strictEqual(S.BUILTIN_TYPES.find((t) => t.id === 'carta').color, '#2563EB');
const def = S.normalizeSettings({});
assert.deepStrictEqual(def.schedule.thu, ['umido', 'vetro']);
assert.deepStrictEqual(def.schedule.sun, []);
assert.strictEqual(def.eveningCutoffHour, 18);

// --- timezone day calculation: Fri 11 Dec 2026 20:00 Rome (UTC+1) = 19:00Z
let p = S.localParts(at('2026-12-11T19:00:00Z'), TZ);
assert.strictEqual(p.dayKey, 'fri'); assert.strictEqual(p.hour, 20); assert.strictEqual(p.dateKey, '2026-12-11');
// 23:30Z on Friday is already Saturday 00:30 in Rome
p = S.localParts(at('2026-12-11T23:30:00Z'), TZ);
assert.strictEqual(p.dayKey, 'sat'); assert.strictEqual(p.dateKey, '2026-12-12'); assert.strictEqual(p.hour, 0);
// Summer time (UTC+2): 22:30Z Sat = Sun 00:30 Rome
p = S.localParts(at('2026-07-04T22:30:00Z'), TZ);
assert.strictEqual(p.dayKey, 'sun'); assert.strictEqual(p.dateKey, '2026-07-05');
// DST end 2026-10-25: 00:30Z is 02:30 CEST (day still Sunday), 23:30Z = Mon 00:30 CET
assert.strictEqual(S.localParts(at('2026-10-25T00:30:00Z'), TZ).dayKey, 'sun');
assert.strictEqual(S.localParts(at('2026-10-25T23:30:00Z'), TZ).dayKey, 'mon');
// Other zone and invalid zone fallback
assert.strictEqual(S.localParts(at('2026-12-11T23:30:00Z'), 'UTC').dayKey, 'fri');
assert.strictEqual(S.localParts(at('2026-12-11T23:30:00Z'), 'Not/AZone').dayKey, 'sat');
// month/year rollover
const nye = S.addDays(S.localParts(at('2026-12-31T12:00:00Z'), TZ), 1);
assert.strictEqual(nye.dateKey, '2027-01-01'); assert.strictEqual(nye.dayKey, 'fri');
assert.strictEqual(S.dateLabel(S.localParts(at('2026-12-11T12:00:00Z'), TZ)), 'Ven 11 Dic');

// --- schedule lookup + multi-fraction formatting
const st = S.normalizeSettings({});
assert.strictEqual(S.formatTypes(S.typesForDay(st, 'thu')), 'Umido / Organico, Vetro');
assert.strictEqual(S.formatTypes(S.typesForDay(st, 'fri')), 'Indifferenziato');
assert.strictEqual(S.formatTypes(S.typesForDay(st, 'sun')), 'Nessuna raccolta');
// unknown ids dropped, duplicates removed, bad shapes tolerated
const odd = S.normalizeSettings({ schedule: { mon: ['umido', 'umido', 'boh', 5], tue: 'x' }, eveningCutoffHour: '99', customTypes: [{ id: 'c1', label: ' Ingombranti ', color: 'red' }, { id: 'umido', label: 'dup' }, null] });
assert.deepStrictEqual(odd.schedule.mon, ['umido', 'boh']);
assert.strictEqual(S.formatTypes(S.typesForDay(odd, 'mon')), 'Umido / Organico');
assert.deepStrictEqual(odd.schedule.tue, []);
assert.strictEqual(odd.eveningCutoffHour, 23);
assert.strictEqual(odd.customTypes.length, 1); assert.strictEqual(odd.customTypes[0].label, 'Ingombranti'); assert.strictEqual(odd.customTypes[0].color, '#0EA5E9');
assert.strictEqual(S.clampHour(-4), 0); assert.strictEqual(S.clampHour('abc'), 18);
const cust = S.normalizeSettings({ schedule: { sat: ['c1', 'umido'] }, customTypes: [{ id: 'c1', label: 'Ingombranti', color: '#112233' }] });
assert.strictEqual(S.formatTypes(S.typesForDay(cust, 'sat')), 'Ingombranti, Umido / Organico');

// --- evening cutoff logic (Fri 11 Dec 2026)
let s = S.computeState({}, at('2026-12-11T16:59:00Z'), TZ); // 17:59 Rome
assert.strictEqual(s.mode, 'today'); assert.strictEqual(s.heading, 'Oggi');
assert.strictEqual(s.today.text, 'Indifferenziato'); assert.strictEqual(s.tomorrow.text, 'Umido / Organico');
s = S.computeState({}, at('2026-12-11T17:00:00Z'), TZ); // 18:00 Rome
assert.strictEqual(s.mode, 'tomorrow'); assert.strictEqual(s.heading, 'Stasera esponi');
s = S.computeState({}, at('2026-12-11T19:00:00Z'), TZ); // 20:00
assert.strictEqual(s.mode, 'tomorrow'); assert.strictEqual(s.now.dateLabel, 'Ven 11 Dic');
// custom cutoff
s = S.computeState({ eveningCutoffHour: 21 }, at('2026-12-11T19:00:00Z'), TZ);
assert.strictEqual(s.mode, 'today');
s = S.computeState({ eveningCutoffHour: 21 }, at('2026-12-11T20:00:00Z'), TZ);
assert.strictEqual(s.mode, 'tomorrow');
// Saturday evening -> Sunday has no collection
s = S.computeState({}, at('2026-12-12T19:00:00Z'), TZ);
assert.strictEqual(s.tomorrow.empty, true); assert.strictEqual(s.tomorrow.text, 'Nessuna raccolta');
// Sunday evening -> wraps to Monday
s = S.computeState({}, at('2026-12-13T19:00:00Z'), TZ);
assert.strictEqual(s.tomorrow.dayKey, 'mon'); assert.strictEqual(s.tomorrow.text, 'Umido / Organico');
// week strip
assert.strictEqual(s.week.length, 7); assert.strictEqual(s.week.filter((d) => d.isToday).length, 1);
assert.strictEqual(s.week.find((d) => d.isToday).dayKey, 'sun'); assert.strictEqual(s.week.find((d) => d.isTomorrow).dayKey, 'mon');
// rollover at local midnight even when UTC date is the same
s = S.computeState({}, at('2026-12-11T22:59:59Z'), TZ);
assert.strictEqual(s.today.dayKey, 'fri');
s = S.computeState({}, at('2026-12-11T23:00:00Z'), TZ);
assert.strictEqual(s.today.dayKey, 'sat'); assert.strictEqual(s.today.text, 'Umido / Organico'); assert.strictEqual(s.mode, 'today');

// --- Flow condition matching
const thu = S.typesForDay(st, 'thu');
assert.strictEqual(S.matchesType(thu, 'umido'), true);
assert.strictEqual(S.matchesType(thu, 'vetro'), true);
assert.strictEqual(S.matchesType(thu, 'carta'), false);
assert.strictEqual(S.matchesType(thu, 'any'), true);
assert.strictEqual(S.matchesType(S.typesForDay(st, 'sun'), 'any'), false);
assert.strictEqual(S.matchesType(S.typesForDay(st, 'sun'), 'umido'), false);

console.log('schedule tests passed');
