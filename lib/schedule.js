'use strict';

// Pure schedule logic (no Homey dependency) so it can be unit-tested.

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DAY_LABELS = {
  mon: 'Lunedì', tue: 'Martedì', wed: 'Mercoledì', thu: 'Giovedì', fri: 'Venerdì', sat: 'Sabato', sun: 'Domenica',
};
const DAY_SHORT = {
  mon: 'Lun', tue: 'Mar', wed: 'Mer', thu: 'Gio', fri: 'Ven', sat: 'Sab', sun: 'Dom',
};
const MONTH_SHORT = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
// JS getUTCDay(): 0 = Sunday
const JS_DOW_TO_KEY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const BUILTIN_TYPES = [
  { id: 'umido', label: 'Umido / Organico', color: '#8B5A2B', icon: 'umido', builtin: true },
  { id: 'plastica', label: 'Plastica e Metalli', color: '#EAB308', icon: 'plastica', builtin: true },
  { id: 'carta', label: 'Carta e Cartone', color: '#2563EB', icon: 'carta', builtin: true },
  { id: 'vetro', label: 'Vetro', color: '#16A34A', icon: 'vetro', builtin: true },
  { id: 'indifferenziato', label: 'Indifferenziato', color: '#6B7280', icon: 'indifferenziato', builtin: true },
  { id: 'verde', label: 'Sfalci e Potature', color: '#15803D', icon: 'verde', builtin: true },
  { id: 'pannolini', label: 'Pannolini / Tessili', color: '#9333EA', icon: 'pannolini', builtin: true },
];

const DEFAULT_SCHEDULE = {
  mon: ['umido'],
  tue: ['plastica'],
  wed: ['carta'],
  thu: ['umido', 'vetro'],
  fri: ['indifferenziato'],
  sat: ['umido'],
  sun: [],
};

const DEFAULT_CUTOFF = 18;
const NONE_TEXT = 'Nessuna raccolta';
const FALLBACK_TZ = 'Europe/Rome';
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

// ---------- time helpers ----------

function validTimezone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  try { new Intl.DateTimeFormat('en-GB', { timeZone: tz }); return true; } catch (e) { return false; }
}

/** Wall-clock parts of `date` in `tz` (default Europe/Rome). */
function localParts(date, tz) {
  const zone = validTimezone(tz) ? tz : FALLBACK_TZ;
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const o = {};
  for (const p of fmt.formatToParts(date)) if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10);
  const hour = o.hour === 24 ? 0 : o.hour;
  return dayInfo(o.year, o.month, o.day, { hour, minute: o.minute, second: o.second, tz: zone });
}

function dayInfo(year, month, day, extra) {
  const utc = new Date(Date.UTC(year, month - 1, day));
  const y = utc.getUTCFullYear(); const m = utc.getUTCMonth() + 1; const d = utc.getUTCDate();
  const dayKey = JS_DOW_TO_KEY[utc.getUTCDay()];
  const pad = (n) => String(n).padStart(2, '0');
  return Object.assign({
    year: y, month: m, day: d, dayKey, dateKey: `${y}-${pad(m)}-${pad(d)}`,
  }, extra || {});
}

function addDays(parts, n) {
  return dayInfo(parts.year, parts.month, parts.day + n);
}

function dateLabel(p) {
  return `${DAY_SHORT[p.dayKey]} ${p.day} ${MONTH_SHORT[p.month - 1]}`;
}

// ---------- settings normalisation ----------

function clampHour(v) {
  const n = parseInt(v, 10);
  if (!Number.isFinite(n)) return DEFAULT_CUTOFF;
  return Math.min(23, Math.max(0, n));
}

function sanitizeCustomTypes(list) {
  const out = [];
  const seen = new Set(BUILTIN_TYPES.map((t) => t.id));
  if (!Array.isArray(list)) return out;
  for (const t of list) {
    if (!t || typeof t !== 'object') continue;
    const id = typeof t.id === 'string' ? t.id.trim() : '';
    const label = typeof t.label === 'string' ? t.label.trim().slice(0, 40) : '';
    if (!id || !label || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id, label, color: COLOR_RE.test(t.color || '') ? t.color : '#0EA5E9', icon: 'custom', builtin: false,
    });
  }
  return out;
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const customTypes = sanitizeCustomTypes(s.customTypes);
  const hasSchedule = s.schedule && typeof s.schedule === 'object';
  const schedule = {};
  for (const k of DAY_KEYS) {
    const src = hasSchedule ? s.schedule[k] : DEFAULT_SCHEDULE[k];
    schedule[k] = Array.isArray(src) ? Array.from(new Set(src.filter((x) => typeof x === 'string'))) : [];
  }
  const hiddenTypes = Array.isArray(s.hiddenTypes) ? s.hiddenTypes.filter((x) => typeof x === 'string') : [];
  return {
    schedule,
    customTypes,
    hiddenTypes,
    eveningCutoffHour: s.eveningCutoffHour === undefined || s.eveningCutoffHour === null ? DEFAULT_CUTOFF : clampHour(s.eveningCutoffHour),
  };
}

function allTypes(settings) {
  return BUILTIN_TYPES.concat(settings.customTypes);
}

// ---------- lookups & formatting ----------

function typesForDay(settings, dayKey) {
  const byId = new Map(allTypes(settings).map((t) => [t.id, t]));
  return (settings.schedule[dayKey] || []).map((id) => byId.get(id)).filter(Boolean);
}

function formatTypes(types) {
  return types.length ? types.map((t) => t.label).join(', ') : NONE_TEXT;
}

function matchesType(types, typeId) {
  if (!typeId || typeId === 'any') return types.length > 0;
  return types.some((t) => t.id === typeId);
}

function pub(t) {
  return { id: t.id, label: t.label, color: t.color, icon: t.icon };
}

function describeDay(settings, parts, relative) {
  const types = typesForDay(settings, parts.dayKey);
  return {
    relative,
    dayKey: parts.dayKey,
    label: DAY_LABELS[parts.dayKey],
    short: DAY_SHORT[parts.dayKey],
    date: parts.dateKey,
    dateLabel: dateLabel(parts),
    types: types.map(pub),
    text: formatTypes(types),
    empty: types.length === 0,
  };
}

/** Full computed state (today / tomorrow / week strip / highlight mode). */
function computeState(rawSettings, now, tz) {
  const settings = normalizeSettings(rawSettings);
  const p = localParts(now || new Date(), tz);
  const tomorrowP = addDays(p, 1);
  const today = describeDay(settings, p, 'today');
  const tomorrow = describeDay(settings, tomorrowP, 'tomorrow');
  const cutoff = settings.eveningCutoffHour;
  const mode = p.hour >= cutoff ? 'tomorrow' : 'today';
  const week = DAY_KEYS.map((k) => {
    const types = typesForDay(settings, k);
    return {
      dayKey: k, label: DAY_LABELS[k], short: DAY_SHORT[k], types: types.map(pub), text: formatTypes(types),
      isToday: k === p.dayKey, isTomorrow: k === tomorrowP.dayKey,
    };
  });
  return {
    timezone: p.tz,
    now: { date: p.dateKey, hour: p.hour, minute: p.minute, dayKey: p.dayKey, dateLabel: dateLabel(p) },
    eveningCutoffHour: cutoff,
    mode,
    heading: mode === 'tomorrow' ? 'Stasera esponi' : 'Oggi',
    today,
    tomorrow,
    week,
  };
}

module.exports = {
  DAY_KEYS, DAY_LABELS, DAY_SHORT, MONTH_SHORT, BUILTIN_TYPES, DEFAULT_SCHEDULE, DEFAULT_CUTOFF, NONE_TEXT, FALLBACK_TZ,
  validTimezone, localParts, addDays, dateLabel, normalizeSettings, allTypes, typesForDay, formatTypes, matchesType,
  computeState, clampHour, sanitizeCustomTypes,
};
