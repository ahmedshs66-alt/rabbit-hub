'use strict';
/**
 * Rabbit Hub API — single serverless handler for all /api/* routes.
 * Auth: username + 6-digit password (scrypt hash), session token in
 * httpOnly cookie + Bearer. Employee login restricted to warehouse
 * radius (default 200 m) and to shift windows; manager exempt.
 * All business time is Africa/Cairo.
 */
const crypto = require('crypto');
const store = require('./store');

const AREAS = ['وسط البلد', 'المعادي / زهراء', 'مصر الجديدة', 'المقطم', 'حلوان', 'الرحاب'];
// Report area filter (Ahmed, 2026-12-15): the four warehouses only,
// shown as «مخزن كذا». حلوان/الرحاب are not in the report filter yet.
const REPORT_AREAS = ['وسط البلد', 'المعادي / زهراء', 'مصر الجديدة', 'المقطم'];
const BATT = ['N', 'S', 'Y', 'C'];
const DEV = ['n', 's', 'y', 'c'];
// Battery types each area deals in (Ahmed, 2026-12-15) — استلام وتسليم.
// Areas not listed (حلوان، الرحاب) and maintenance accept all types.
// Devices n/s/y/c are unrestricted everywhere.
const AREA_BATTERIES = {
  'مصر الجديدة': ['S', 'Y'],
  'المعادي / زهراء': ['C', 'N'],
  'وسط البلد': ['N'],
  'المقطم': ['N'],
};
const allowedBatteries = (area) => AREA_BATTERIES[area] || BATT;
/** Battery types with a count that this area does not deal in. */
const disallowedBatteries = (area, batteries) =>
  BATT.filter((k) => !allowedBatteries(area).includes(k) && batteries[k] > 0);
// shift windows in Cairo local hours [start, end) — end may exceed 24
const SHIFTS = {
  morning: { start: 8, end: 17 },
  evening: { start: 16, end: 25 },
  night: { start: 0, end: 9 },
};


// Official follow-up snapshot read 2026-12-24 (Ahmed: نقل الرصيد زي ما
// هما جردوه). Used until a manager saves a newer snapshot; movements
// recorded in Rabbit Hub after `at` update both tables.
const FOLLOWUP_SEED = {
  at: '2026-12-24T05:47:00.000Z', byName: 'لقطة متابعة رسمية', source: 'official-followup',
  balances: {
    'المخزن الرئيسي': { Y: 47, S: 102, C: 5, N: 116 },
    'المعادي / زهراء': { Y: 0, S: 0, C: 10, N: 157 },
    'وسط البلد': { Y: 0, S: 41, C: 0, N: 100 },
    'مصر الجديدة': { Y: 20, S: 20, C: 0, N: 0 },
    'حلوان': { Y: 0, S: 0, C: 0, N: 0 },
    'المقطم': { Y: 0, S: 0, C: 0, N: 50 },
    'الرحاب': { Y: 0, S: 0, C: 0, N: 0 },
  },
  movementBaseline: {
    'المخزن الرئيسي': { Y: { in: 24, out: 35 }, S: { in: 85, out: 60 }, C: { in: 0, out: 10 }, N: { in: 115, out: 245 } },
    'المعادي / زهراء': { Y: { in: 0, out: 0 }, S: { in: 0, out: 0 }, C: { in: 10, out: 0 }, N: { in: 95, out: 0 } },
    'وسط البلد': { Y: { in: 0, out: 0 }, S: { in: 25, out: 0 }, C: { in: 0, out: 0 }, N: { in: 100, out: 84 } },
    'مصر الجديدة': { Y: { in: 35, out: 24 }, S: { in: 35, out: 85 }, C: { in: 0, out: 0 }, N: { in: 0, out: 0 } },
    'حلوان': { Y: { in: 0, out: 0 }, S: { in: 0, out: 0 }, C: { in: 0, out: 0 }, N: { in: 0, out: 0 } },
    'المقطم': { Y: { in: 0, out: 0 }, S: { in: 0, out: 0 }, C: { in: 0, out: 0 }, N: { in: 50, out: 31 } },
    'الرحاب': { Y: { in: 0, out: 0 }, S: { in: 0, out: 0 }, C: { in: 0, out: 0 }, N: { in: 0, out: 0 } },
  },
};

const uid = () => crypto.randomBytes(12).toString('hex');
const nowIso = () => new Date().toISOString();

// Idempotency: the client sends one key per form submission. Replaying the
// same key returns the already-saved record instead of creating a duplicate
// (e.g. save pressed repeatedly on a slow connection). The record id is
// derived from the key, so even parallel double-submits upsert one row.
function idemKey(body) {
  const k = String((body && body.idempotencyKey) || '').trim();
  return /^[\w-]{8,128}$/.test(k) ? k : null;
}
const idemId = (coll, userId, key) =>
  crypto.createHash('sha256').update(`${coll}:${userId}:${key}`).digest('hex').slice(0, 24);
async function findIdempotent(coll, userId, key, ownerField) {
  if (!key) return null;
  const all = await store.list(coll);
  return all.find((r) => r.idempotencyKey === key && r[ownerField] === userId) || null;
}

function cairoParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    hour: Number(p.hour) + Number(p.minute) / 60,
  };
}

/** Shifts open right now (Cairo). Evening crosses midnight (16:00–01:00). */
function openShifts(date = new Date()) {
  const { hour } = cairoParts(date);
  const open = [];
  for (const [name, w] of Object.entries(SHIFTS)) {
    const h = hour < w.start && w.end > 24 ? hour + 24 : hour;
    if (h >= w.start && h < w.end) open.push(name);
  }
  return open;
}

/** Session expiry: end of the shift window (manager: +12h). */
// Business date of a shift record: evening runs 16:00-01:00, so a record
// made after midnight belongs to the previous calendar day's evening shift.
function shiftBusinessDate(shift, when) {
  const d = when instanceof Date ? when : new Date(when);
  const parts = cairoParts(d);
  if (shift === 'evening' && parts.hour < 1) {
    const prev = new Date(d.getTime() - 86400e3);
    return cairoParts(prev).date;
  }
  return parts.date;
}
// Which shift an inventory belongs to: its stored shift, else inferred
// from its timestamp when exactly one shift window contains it.
function inventoryShift(inv) {
  if (inv && SHIFTS[inv.shift]) return inv.shift;
  const open = openShifts(new Date(inv && inv.createdAt));
  return open.length === 1 ? open[0] : null;
}
function inventoryBusinessDate(inv) {
  const shift = inventoryShift(inv);
  if (inv && inv.date) {
    // Stored date is the Cairo calendar date at creation; an evening
    // record after midnight belongs to yesterday's evening shift.
    if (shift === 'evening' && cairoParts(new Date(inv.createdAt)).hour < 1) {
      return shiftBusinessDate(shift, inv.createdAt);
    }
    return inv.date;
  }
  return shiftBusinessDate(shift, inv && inv.createdAt);
}

// The shift that most recently started among those open now (Cairo).
// Overlaps are handover hours: 08:00-09:00 morning+night -> morning,
// 16:00-17:00 morning+evening -> evening, 00:00-01:00 evening+night
// -> night. Outside overlaps exactly one shift is open.
function primaryShift(open = openShifts(), date = new Date()) {
  if (!open.length) return null;
  const { hour } = cairoParts(date);
  return open.slice().sort((a, b) =>
    ((hour - SHIFTS[a].start + 24) % 24) - ((hour - SHIFTS[b].start + 24) % 24))[0];
}
// Recording shift (Ahmed, 2026-12-19): the الكل/صباحي/مسائي/ليلي selector
// is VIEW ONLY and must never stamp records. Records always take the
// user's actual open shift by Cairo time. A session opened in one shift
// (e.g. night before 08:00, manager session lasting 12h) rolls forward
// when that shift closes instead of stamping the old shift all day.
// Manager exemption unchanged: a manager who deliberately logs in to a
// closed shift via the API (shiftExplicit) keeps that shift; the login
// screen only offers open shifts, so this cannot happen by accident.
function recordingShift(session) {
  if (session.shiftExplicit && SHIFTS[session.shift]) return session.shift;
  const open = openShifts();
  if (open.includes(session.shift)) return session.shift;
  return primaryShift(open) || session.shift || 'morning';
}

function sessionExpiry(shift, role) {
  const now = new Date();
  if (role === 'manager') return new Date(now.getTime() + 12 * 3600e3).toISOString();
  const { hour } = cairoParts(now);
  const w = SHIFTS[shift] || SHIFTS.morning;
  const h = hour < w.start && w.end > 24 ? hour + 24 : hour;
  const hoursLeft = Math.max(0.25, w.end - h);
  return new Date(now.getTime() + hoursLeft * 3600e3).toISOString();
}

function hashPin(pin, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(pin), salt, 32).toString('hex');
  return { salt, hash };
}
function checkPin(pin, user) {
  const { hash } = hashPin(pin, user.salt);
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(user.hash));
}

function haversineM(lat1, lng1, lat2, lng2) {
  const R = 6371000, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1), dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function cleanCounts(obj, keys) {
  const out = {};
  for (const k of keys) {
    const v = Math.floor(Number((obj || {})[k]) || 0);
    out[k] = Math.min(100000, Math.max(0, v));
  }
  return out;
}
const sumCounts = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
// Shift-start batteries by type N/S/Y/C only (Ahmed, 2026-12-17).
// Legacy records stored a single numeric total: keep it as batteryTotal
// with unknown types (batteriesLegacy) so reconciliation still works.
function normalizeShiftStartBatteries(v) {
  if (v && typeof v === 'object') {
    const batteries = cleanCounts(v, BATT);
    return { batteries, batteryTotal: sumCounts(batteries), batteriesLegacy: null };
  }
  const total = cleanInt(v);
  return { batteries: cleanCounts({}, BATT), batteryTotal: total, batteriesLegacy: total };
}
const shiftStartBatteryTotal = (r) => r ? (r.batteryTotal != null ? r.batteryTotal
  : (r.batteries && typeof r.batteries === 'object' ? sumCounts(r.batteries) : cleanInt(r.batteries))) : 0;
const publicShiftStart = (r) => r ? { ...r,
  batteries: (r.batteries && typeof r.batteries === 'object') ? cleanCounts(r.batteries, BATT) : cleanCounts({}, BATT),
  batteryTotal: shiftStartBatteryTotal(r),
  batteriesLegacy: (r.batteries && typeof r.batteries === 'object') ? (r.batteriesLegacy ?? null) : cleanInt(r.batteries),
} : r;

const publicUser = (u) => ({ id: u.id, name: u.name, username: u.username, role: u.role });

// Handover lifecycle: pending (بانتظار قبول المستلم) -> accepted | rejected.
// A handover is NOT complete until the receiving employee presses قبول.
// Legacy records (before status existed) derive it from `accepted`.
const handoverStatus = (h) => h.status || (h.accepted ? 'accepted' : 'pending');
const publicHandover = (h) => ({ ...h, status: handoverStatus(h), accepted: handoverStatus(h) === 'accepted' });
// Maintenance direction (Ahmed, 2026-12-17): existing records = received
// FROM maintenance ('from', +). New: sent TO maintenance ('to', −).
const maintDirection = (m) => (m && m.direction === 'to' ? 'to' : 'from');
const cleanInt = (v) => Math.min(100000, Math.max(0, Math.floor(Number(v) || 0)));

function send(res, status, body, headers = {}) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(data);
}
const fail = (res, status, error) => send(res, status, { ok: false, error });
/** 400 when a receipt/delivery carries a battery type the area doesn't deal in. */
function rejectDisallowedBatteries(res, type, area, batteries, user) {
  if (type === 'maintenance') return false;
  // Manager exempt (2026-12-24): official-link transfers/corrections can
  // carry a type outside the area's usual types (e.g. Downtown Super S).
  if (user?.role === 'manager') return false;
  const disallowed = disallowedBatteries(area, batteries);
  if (!disallowed.length) return false;
  const allowed = allowedBatteries(area);
  send(res, 400, {
    ok: false, error: 'battery_type_not_allowed', area, allowed, disallowed,
    message: `منطقة ${area} بطارياتها ${allowed.join(' و ')} بس، شيل ${disallowed.join(' و ')}`,
  });
  return true;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body; // Vercel pre-parsed
  const chunks = [];
  for await (const c of req) chunks.push(c);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
}

function tokenFrom(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7);
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/(?:^|;\s*)rh_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

async function requireAuth(req, res) {
  const token = tokenFrom(req);
  if (!token) { fail(res, 401, 'login_required'); return null; }
  const session = await store.get('sessions', token);
  if (!session || new Date(session.expiresAt) < new Date()) {
    if (session) await store.remove('sessions', token);
    fail(res, 401, 'session_expired');
    return null;
  }
  const user = await store.get('users', session.userId);
  if (!user) { fail(res, 401, 'login_required'); return null; }
  // Roll a stale session shift forward to the actual open shift so
  // /me, the home card and every new record agree (view selector aside).
  const rolled = recordingShift(session);
  const shiftRolled = rolled !== session.shift;
  if (shiftRolled) session.shift = rolled;
  // Track last activity (throttled to once a minute to limit writes).
  const last = session.lastSeenAt ? new Date(session.lastSeenAt).getTime() : 0;
  if (shiftRolled || Date.now() - last > 60000) {
    session.lastSeenAt = nowIso();
    try { await store.put('sessions', session); } catch { /* activity tracking must not break requests */ }
  }
  return { user, session, token };
}

async function getSettings() {
  const s = (await store.get('settings', 'main')) || { id: 'main', location: null, radius: 200 };
  if (!s.whatsappGroups || typeof s.whatsappGroups !== 'object') s.whatsappGroups = {};
  return s;
}

// WhatsApp link per area (Ahmed, 2026-12-15): a group invite link
// (chat.whatsapp.com/…) or a wa.me/<number> link for self-testing.
// Returns the normalized https URL, '' for empty (clears), null if invalid.
function normalizeWhatsappLink(raw) {
  const v = String(raw || '').trim();
  if (!v) return '';
  const withScheme = /^https?:\/\//i.test(v) ? v : 'https://' + v;
  let u;
  try { u = new URL(withScheme); } catch { return null; }
  if (u.hostname === 'chat.whatsapp.com') {
    const code = u.pathname.replace(/^\//, '');
    return /^[A-Za-z0-9_-]{8,}$/.test(code) ? `https://chat.whatsapp.com/${code}` : null;
  }
  if (u.hostname === 'wa.me') {
    const num = u.pathname.replace(/\D/g, '');
    return num.length >= 8 && num.length <= 15 ? `https://wa.me/${num}` : null;
  }
  return null;
}

async function createSession(res, user, shift, shiftExplicit = false) {
  const token = crypto.randomBytes(32).toString('hex');
  const session = {
    id: token, userId: user.id, shift, shiftExplicit: !!shiftExplicit,
    createdAt: nowIso(), lastSeenAt: nowIso(), expiresAt: sessionExpiry(shift, user.role),
  };
  await store.put('sessions', session);
  return { token, session };
}
const cookieHeader = (token, expiresAt) =>
  `rh_session=${token}; HttpOnly; Path=/; SameSite=Lax; Expires=${new Date(expiresAt).toUTCString()}` +
  (process.env.NODE_ENV === 'production' || process.env.VERCEL ? '; Secure' : '');

module.exports = async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const path = '/' + (url.searchParams.get('__path') || url.pathname.replace(/^\/api\/?/, ''));
    const method = req.method;
    const q = Object.fromEntries(url.searchParams);
    const body = method === 'GET' ? {} : await readBody(req);

    // ---------- public ----------
    if (path === '/health') {
      const users = await store.list('users');
      return send(res, 200, { ok: true, storage: store.mode, needsSetup: users.length === 0, openShifts: openShifts() });
    }

    if (path === '/presence' && method === 'POST') {
      const id = String(body.id || '').slice(0, 80);
      if (!id) return fail(res, 400, 'invalid_id');
      const row = { id, name: String(body.name || 'زائر').slice(0, 80), version: String(body.version || '').slice(0, 40), screen: String(body.screen || '').slice(0, 40), at: nowIso() };
      await store.put('presence', row);
      return send(res, 200, { ok: true });
    }
    if (path === '/presence' && method === 'GET') {
      const cutoff = Date.now() - 2 * 60 * 1000;
      const people = (await store.list('presence')).filter((x) => new Date(x.at).getTime() >= cutoff)
        .sort((a,b)=>new Date(b.at)-new Date(a.at));
      return send(res, 200, { ok: true, people });
    }

    if (path === '/maintenance-swaps' && method === 'GET') {
      const swaps = await store.list('maintenanceSwaps');
      return send(res, 200, { ok: true, swaps: swaps.sort((a,b)=>new Date(a.at)-new Date(b.at)).slice(-100) });
    }
    if (path === '/maintenance-swaps' && method === 'POST') {
      const count = parseInt(body.count, 10);
      if (!(count >= 1 && count <= 100)) return fail(res, 400, 'invalid_count');
      const swap = { id: uid(), count, type: 'N', at: nowIso(), by: String(body.by || '').slice(0, 80) };
      await store.put('maintenanceSwaps', swap);
      return send(res, 201, { ok: true, swap });
    }
    if (path === '/maintenance-swaps/last' && method === 'DELETE') {
      const swaps = (await store.list('maintenanceSwaps')).sort((a,b)=>new Date(a.at)-new Date(b.at));
      const last = swaps[swaps.length - 1];
      if (last) await store.remove('maintenanceSwaps', last.id);
      return send(res, 200, { ok: true, removed: last || null });
    }


    if (path === '/drivers' && method === 'GET') {
      const drivers = (await store.list('drivers')).sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar'));
      return send(res, 200, { ok: true, drivers });
    }
    if (path === '/drivers' && method === 'POST') {
      const name = String(body.name || '').trim().slice(0, 80);
      const phone = String(body.phone || '').replace(/[^0-9+]/g, '').slice(0, 20);
      if (!name || phone.length < 10) return fail(res, 400, 'invalid_driver');
      const driver = { id: uid(), name, phone, token: uid()+uid(), lat:null, lng:null, at:null, assignment:null, createdAt: nowIso() };
      await store.put('drivers', driver);
      return send(res, 201, { ok: true, driver });
    }
    if (path.startsWith('/drivers/') && method === 'DELETE') {
      await store.remove('drivers', decodeURIComponent(path.slice('/drivers/'.length)));
      return send(res, 200, { ok: true });
    }
    if (path === '/driver-location' && method === 'POST') {
      const drivers = await store.list('drivers');
      const driver = drivers.find((x) => x.token === String(body.token || ''));
      if (!driver) return fail(res, 404, 'driver_not_found');
      const lat = Number(body.lat), lng = Number(body.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) return fail(res,400,'invalid_location');
      driver.lat = lat; driver.lng = lng; driver.accuracy = Number(body.accuracy)||null; driver.at = nowIso();
      await store.put('drivers', driver);
      return send(res, 200, { ok: true, name: driver.name, assignment: driver.assignment || null });
    }
    if (path === '/driver-assignment' && method === 'POST') {
      const drivers = await store.list('drivers');
      const driver = drivers.find((x) => x.id === String(body.driverId || ''));
      if (!driver) return fail(res, 404, 'driver_not_found');
      driver.assignment = body.assignment ? {
        place: String(body.assignment.place || '').slice(0,80),
        counts: String(body.assignment.counts || '').slice(0,120),
        direction: body.assignment.direction === 'return' ? 'return' : 'out',
        at: nowIso()
      } : null;
      await store.put('drivers', driver);
      return send(res, 200, { ok: true, driver });
    }

    if (path === '/setup' && method === 'POST') {
      const users = await store.list('users');
      if (users.length) return fail(res, 409, 'already_setup');
      const { name, username, pin } = body;
      if (!name || !username || !/^\d{6}$/.test(String(pin || ''))) return fail(res, 400, 'invalid_fields');
      const user = { id: uid(), name: String(name).trim(), username: String(username).trim().toLowerCase(), role: 'manager', ...hashPin(pin), createdAt: nowIso() };
      await store.put('users', user);
      const shift = openShifts()[0] || 'morning';
      const { token, session } = await createSession(res, user, shift);
      return send(res, 201, { ok: true, user: publicUser(user), shift, token, expiresAt: session.expiresAt }, { 'Set-Cookie': cookieHeader(token, session.expiresAt) });
    }

    if (path === '/login' && method === 'POST') {
      const users = await store.list('users');
      if (!users.length) return fail(res, 409, 'needs_setup');
      const username = String(body.username || '').trim().toLowerCase();
      const user = users.find((u) => u.username === username);
      if (!user || !checkPin(body.pin || '', user)) return fail(res, 401, 'wrong_credentials');

      const open = openShifts();
      let shift = body.shift && SHIFTS[body.shift] ? body.shift : open[0];
      if (user.role !== 'manager') {
        if (!open.length) return fail(res, 403, 'no_shift_open');
        if (!open.includes(shift)) return fail(res, 403, 'shift_not_open');
        const settings = await getSettings();
        if (settings.location) {
          const { lat, lng } = body.coords || {};
          if (typeof lat !== 'number' || typeof lng !== 'number') return fail(res, 403, 'location_required');
          const dist = haversineM(lat, lng, settings.location.lat, settings.location.lng);
          if (dist > (settings.radius || 200)) {
            return send(res, 403, { ok: false, error: 'outside_warehouse', distance: Math.round(dist), radius: settings.radius || 200 });
          }
        }
      }
      if (!shift) shift = primaryShift(open) || 'morning';
      const shiftExplicit = user.role === 'manager' && !!body.shift &&
        SHIFTS[body.shift] && !open.includes(shift);
      const { token, session } = await createSession(res, user, shift, shiftExplicit);
      return send(res, 200, { ok: true, user: publicUser(user), shift, token, expiresAt: session.expiresAt }, { 'Set-Cookie': cookieHeader(token, session.expiresAt) });
    }

    // ---------- authenticated ----------
    const auth = await requireAuth(req, res);
    if (!auth) return;
    const { user, session } = auth;
    const isManager = user.role === 'manager';

    if (path === '/me') {
      const settings = await getSettings();
      return send(res, 200, { ok: true, user: publicUser(user), shift: session.shift, expiresAt: session.expiresAt, areas: AREAS, areaBatteries: AREA_BATTERIES, whatsappGroups: settings.whatsappGroups, locationSet: !!settings.location, radius: settings.radius || 200 });
    }

    if (path === '/logout' && method === 'POST') {
      await store.remove('sessions', auth.token);
      return send(res, 200, { ok: true }, { 'Set-Cookie': 'rh_session=; HttpOnly; Path=/; Max-Age=0' });
    }

    // ----- self-service password change (any role) -----
    if (path === '/change-password' && method === 'POST') {
      const currentPin = String(body.currentPin || '');
      const newPin = String(body.newPin || '');
      const confirmPin = String(body.confirmPin || '');
      if (!/^\d{6}$/.test(currentPin) || !/^\d{6}$/.test(newPin) || !/^\d{6}$/.test(confirmPin)) {
        return fail(res, 400, 'invalid_fields');
      }
      // 400 (not 401): the SPA treats 401 as session expiry and logs out.
      if (!checkPin(currentPin, user)) return fail(res, 400, 'wrong_current_password');
      if (newPin !== confirmPin) return fail(res, 400, 'password_mismatch');
      if (newPin === currentPin) return fail(res, 400, 'same_password');
      Object.assign(user, hashPin(newPin));
      await store.put('users', user);
      // Keep this session; revoke the user's other sessions.
      const sessions = await store.list('sessions');
      await Promise.all(sessions
        .filter((s) => s.userId === user.id && s.id !== auth.token)
        .map((s) => store.remove('sessions', s.id)));
      return send(res, 200, { ok: true });
    }

    if (path === '/end-shift' && method === 'POST') {
      // Ending the shift closes the session; next login opens a new shift.
      await store.remove('sessions', auth.token);
      return send(res, 200, { ok: true }, { 'Set-Cookie': 'rh_session=; HttpOnly; Path=/; Max-Age=0' });
    }

    // ----- active sessions (manager only) -----
    if (path === '/active-users' && method === 'GET') {
      if (!isManager) return fail(res, 403, 'manager_only');
      const [sessions, users, movements] = await Promise.all([store.list('sessions'), store.list('users'), store.list('movements')]);
      const today = cairoParts().date;
      const todayMovements = movements.filter((m) => m.date === today)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const now = new Date();
      const byUser = new Map();
      for (const sess of sessions) {
        if (new Date(sess.expiresAt) < now) continue;
        const u = users.find((x) => x.id === sess.userId);
        if (!u) continue;
        const lastSeenAt = sess.lastSeenAt || sess.createdAt;
        const cur = byUser.get(u.id);
        if (!cur) {
          byUser.set(u.id, {
            id: u.id, name: u.name, username: u.username, role: u.role,
            shift: sess.shift, loginAt: sess.createdAt, lastSeenAt,
            expiresAt: sess.expiresAt, sessions: 1,
          });
        } else {
          cur.sessions += 1;
          if (new Date(sess.createdAt) < new Date(cur.loginAt)) cur.loginAt = sess.createdAt;
          if (new Date(lastSeenAt) > new Date(cur.lastSeenAt)) {
            cur.lastSeenAt = lastSeenAt; cur.shift = sess.shift; cur.expiresAt = sess.expiresAt;
          }
        }
      }
      for (const entry of byUser.values()) {
        entry.movementsToday = todayMovements
          .filter((m) => m.byId === entry.id)
          .map((m) => ({ id: m.id, type: m.type, area: m.area, batteries: m.batteries, devices: m.devices, shift: m.shift, createdAt: m.createdAt, edited: !!m.editedAt }));
        entry.movementsCount = entry.movementsToday.length;
      }
      const active = [...byUser.values()].sort((a, b) => new Date(b.lastSeenAt) - new Date(a.lastSeenAt));
      return send(res, 200, { ok: true, active, count: active.length });
    }

    // ----- users (manager CRUD, unlimited) -----
    if (path === '/users' && method === 'GET') {
      const users = await store.list('users');
      return send(res, 200, { ok: true, users: users.map(publicUser) });
    }
    if (path === '/users' && method === 'POST') {
      if (!isManager) return fail(res, 403, 'manager_only');
      const { name, username, pin, role } = body;
      if (!name || !username || !/^\d{6}$/.test(String(pin || ''))) return fail(res, 400, 'invalid_fields');
      const uname = String(username).trim().toLowerCase();
      const users = await store.list('users');
      if (users.some((u) => u.username === uname)) return fail(res, 409, 'username_taken');
      const nu = { id: uid(), name: String(name).trim(), username: uname, role: role === 'manager' ? 'manager' : 'employee', ...hashPin(pin), createdAt: nowIso() };
      await store.put('users', nu);
      return send(res, 201, { ok: true, user: publicUser(nu) });
    }
    const userMatch = path.match(/^\/users\/([\w-]+)$/);
    if (userMatch && (method === 'PUT' || method === 'DELETE')) {
      if (!isManager) return fail(res, 403, 'manager_only');
      const target = await store.get('users', userMatch[1]);
      if (!target) return fail(res, 404, 'not_found');
      if (method === 'DELETE') {
        if (target.id === user.id) return fail(res, 400, 'cannot_delete_self');
        const users = await store.list('users');
        if (target.role === 'manager' && users.filter((u) => u.role === 'manager').length <= 1) return fail(res, 400, 'last_manager');
        await store.remove('users', target.id);
        return send(res, 200, { ok: true });
      }
      if (body.name) target.name = String(body.name).trim();
      if (body.role) target.role = body.role === 'manager' ? 'manager' : 'employee';
      if (body.pin) {
        if (!/^\d{6}$/.test(String(body.pin))) return fail(res, 400, 'invalid_fields');
        Object.assign(target, hashPin(body.pin));
      }
      await store.put('users', target);
      return send(res, 200, { ok: true, user: publicUser(target) });
    }

    // ----- warehouse location (manager, side menu) -----
    if (path === '/settings/location' && method === 'GET') {
      if (!isManager) return fail(res, 403, 'manager_only');
      const s = await getSettings();
      return send(res, 200, { ok: true, location: s.location, radius: s.radius || 200 });
    }
    if (path === '/settings/location' && method === 'POST') {
      if (!isManager) return fail(res, 403, 'manager_only');
      const s = await getSettings();
      if (body.clear) { s.location = null; }
      else {
        const lat = Number(body.lat), lng = Number(body.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return fail(res, 400, 'invalid_coords');
        s.location = { lat, lng };
      }
      if (body.radius) s.radius = Math.min(5000, Math.max(10, Math.floor(Number(body.radius)) || 200));
      await store.put('settings', s);
      return send(res, 200, { ok: true, location: s.location, radius: s.radius });
    }

    // ----- WhatsApp group link per area (manager sets, everyone uses) -----
    if (path === '/settings/whatsapp-groups' && method === 'GET') {
      if (!isManager) return fail(res, 403, 'manager_only');
      const s = await getSettings();
      return send(res, 200, { ok: true, whatsappGroups: s.whatsappGroups, areas: AREAS });
    }
    if (path === '/settings/whatsapp-groups' && method === 'POST') {
      if (!isManager) return fail(res, 403, 'manager_only');
      const incoming = (body && typeof body.whatsappGroups === 'object' && body.whatsappGroups) || {};
      const cleaned = {};
      for (const area of AREAS) {
        if (!(area in incoming)) continue;
        const link = normalizeWhatsappLink(incoming[area]);
        if (link === null) {
          return send(res, 400, { ok: false, error: 'invalid_whatsapp_link', area });
        }
        if (link) cleaned[area] = link;
      }
      const s = await getSettings();
      // Areas sent empty are cleared; areas not sent keep their link.
      for (const area of AREAS) {
        if (!(area in incoming)) continue;
        if (cleaned[area]) s.whatsappGroups[area] = cleaned[area];
        else delete s.whatsappGroups[area];
      }
      await store.put('settings', s);
      return send(res, 200, { ok: true, whatsappGroups: s.whatsappGroups });
    }

    // ----- battery balances: main + branches, one grand total -----
    // Ahmed 2026-12-22: control where batteries went/came from and where
    // any shortage/surplus is. Opening balances are set once by a manager;
    // every later movement moves batteries between warehouses, so the
    // grand total only changes through maintenance in/out.
    if (path === '/battery-balances' && method === 'GET') {
      const settings = await getSettings();
      const opening = settings.batteryFollowUp || FOLLOWUP_SEED;
      const warehouses = ['المخزن الرئيسي', 'الصيانة', ...AREAS];
      const balances = {};
      const movementTotals = {};
      for (const w of warehouses) {
        balances[w] = {};
        movementTotals[w] = {};
        for (const k of BATT) {
          balances[w][k] = Number(opening.balances?.[w]?.[k]) || 0;
          movementTotals[w][k] = {
            in: Number(opening.movementBaseline?.[w]?.[k]?.in) || 0,
            out: Number(opening.movementBaseline?.[w]?.[k]?.out) || 0,
          };
        }
      }
      const allMoves = (await store.list('movements'))
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      const moves = allMoves.filter((m) => m.createdAt > opening.at);
      for (const m of moves) {
        for (const k of BATT) {
          const n = Number(m.batteries?.[k]) || 0;
          if (!n) continue;
          if (m.type === 'receipt' && balances[m.area]) {
            balances['المخزن الرئيسي'][k] += n; balances[m.area][k] -= n;
            movementTotals['المخزن الرئيسي'][k].in += n; movementTotals[m.area][k].out += n;
          } else if (m.type === 'delivery' && balances[m.area]) {
            balances['المخزن الرئيسي'][k] -= n; balances[m.area][k] += n;
            movementTotals['المخزن الرئيسي'][k].out += n; movementTotals[m.area][k].in += n;
          } else if (m.type === 'maintenance') {
            const to = maintDirection(m) === 'to';
            balances['المخزن الرئيسي'][k] += to ? -n : n;
            balances['الصيانة'][k] += to ? n : -n;
            movementTotals['المخزن الرئيسي'][k][to ? 'out' : 'in'] += n;
            movementTotals['الصيانة'][k][to ? 'in' : 'out'] += n;
          }
        }
      }
      const totals = {}; let grandTotal = 0;
      for (const w of warehouses) { totals[w] = sumCounts(balances[w]); grandTotal += totals[w]; }
      const byType = {}; for (const k of BATT) byType[k] = warehouses.reduce((a, w) => a + balances[w][k], 0);
      const counts = settings.batteryCounts || null;
      const actualTotals = {}; let actualGrand = 0;
      for (const w of warehouses) { actualTotals[w] = counts ? sumCounts(counts.counts?.[w] || {}) : null; if (counts) actualGrand += actualTotals[w]; }
      const movementLog = allMoves.slice(-100).reverse().map((m) => ({
        id: m.id, kind: m.type, direction: m.type === 'maintenance' ? maintDirection(m) : null,
        at: m.createdAt, date: m.date, shift: m.shift || null, area: m.area,
        batteries: m.batteries, devices: m.devices, notes: m.notes || '',
        byId: m.byId, byName: m.byName, editedAt: m.editedAt || null,
      }));
      return send(res, 200, { ok: true, opening, counts, warehouses, balances, totals, byType, grandTotal, actualTotals, actualGrand: counts ? actualGrand : null, movementTotals, movementLog });
    }
    if (path === '/battery-balances/opening' && method === 'POST') {
      if (!isManager) return fail(res, 403, 'manager_only');
      const warehouses = ['المخزن الرئيسي', 'الصيانة', ...AREAS];
      const balances = {};
      const movementBaseline = {};
      for (const w of warehouses) {
        balances[w] = {};
        movementBaseline[w] = {};
        for (const k of BATT) {
          balances[w][k] = Math.max(0, Math.floor(Number(body.balances?.[w]?.[k]) || 0));
          movementBaseline[w][k] = {
            in: Math.max(0, Math.floor(Number(body.movementBaseline?.[w]?.[k]?.in) || 0)),
            out: Math.max(0, Math.floor(Number(body.movementBaseline?.[w]?.[k]?.out) || 0)),
          };
        }
      }
      const settings = await getSettings();
      settings.batteryFollowUp = { at: nowIso(), byId: user.id, byName: user.name, balances, movementBaseline };
      settings.batteryOpening = settings.batteryFollowUp;
      await store.put('settings', settings);
      return send(res, 200, { ok: true, opening: settings.batteryFollowUp });
    }

    if (path === '/battery-balances/counts' && method === 'POST') {
      if (!isManager) return fail(res, 403, 'manager_only');
      const warehouses = ['المخزن الرئيسي', ...AREAS];
      const counts = {};
      for (const w of warehouses) { counts[w] = {}; for (const k of BATT) counts[w][k] = Math.max(0, Math.floor(Number(body.counts?.[w]?.[k]) || 0)); }
      const settings = await getSettings();
      settings.batteryCounts = { at: nowIso(), byId: user.id, byName: user.name, counts };
      await store.put('settings', settings);
      return send(res, 200, { ok: true, counts: settings.batteryCounts });
    }

    // ----- movements -----
    if (path === '/movements' && method === 'POST') {
      const type = ['receipt', 'delivery', 'maintenance'].includes(body.type) ? body.type : null;
      if (!type) return fail(res, 400, 'invalid_type');
      const area = type === 'maintenance' ? (body.area || 'المخزن الرئيسي') : body.area;
      if (type !== 'maintenance' && !AREAS.includes(area)) return fail(res, 400, 'invalid_area');
      const batteries = cleanCounts(body.batteries, BATT);
      if (rejectDisallowedBatteries(res, type, area, batteries, user)) return;
      const devices = cleanCounts(body.devices, DEV);
      if (sumCounts(batteries) + sumCounts(devices) === 0) return fail(res, 400, 'empty_counts');
      const notes = String(body.notes || '').slice(0, 500);
      const direction = type === 'maintenance' ? maintDirection(body) : null;
      const key = idemKey(body);
      const prior = await findIdempotent('movements', user.id, key, 'byId');
      if (prior) {
        const same = prior.type === type && prior.area === area && prior.notes === notes &&
          maintDirection(prior) === (direction || 'from') &&
          JSON.stringify(prior.batteries) === JSON.stringify(batteries) &&
          JSON.stringify(prior.devices) === JSON.stringify(devices);
        if (!same) return fail(res, 409, 'idempotency_conflict');
        const gs = await getSettings();
        return send(res, 201, { ok: true, movement: prior, deduped: true, whatsappGroup: gs.whatsappGroups[prior.area] || null });
      }
      const { date } = cairoParts();
      const all = await store.list('movements');
      const dup = all.find((m) => m.date === date && m.shift === session.shift && m.type === type && m.area === area &&
        maintDirection(m) === (direction || 'from') &&
        JSON.stringify(m.batteries) === JSON.stringify(batteries) && JSON.stringify(m.devices) === JSON.stringify(devices));
      if (dup && !body.force) {
        return send(res, 409, { ok: false, error: 'duplicate', duplicateOf: { by: dup.byName, at: dup.createdAt } });
      }
      const batteryCode = type === 'maintenance' ? String(body.batteryCode || '').trim().slice(0, 80) : '';
      const faultReason = type === 'maintenance' ? String(body.faultReason || '').trim().slice(0, 200) : '';
      const batteryPhoto = type === 'maintenance' && typeof body.batteryPhoto === 'string' && body.batteryPhoto.startsWith('data:image/') && body.batteryPhoto.length <= 900000 ? body.batteryPhoto : '';
      const mv = {
        id: key ? idemId('movements', user.id, key) : uid(), type, area, batteries, devices, direction,
        batteryCode, faultReason, batteryPhoto,
        notes, idempotencyKey: key,
        byId: user.id, byName: user.name, shift: session.shift, date,
        notified: false, createdAt: nowIso(),
      };
      await store.put('movements', mv);
      const gs = await getSettings();
      return send(res, 201, { ok: true, movement: mv, whatsappGroup: gs.whatsappGroups[mv.area] || null });
    }
    const editMatch = path.match(/^\/movements\/([\w-]+)$/);
    if (editMatch && (method === 'PUT' || method === 'DELETE')) {
      const mv = await store.get('movements', editMatch[1]);
      if (!mv) return fail(res, 404, 'not_found');
      // Owner can edit/delete own movement; manager can edit/delete any.
      if (mv.byId !== user.id && !isManager) return fail(res, 403, 'not_owner');
      if (method === 'DELETE') {
        await store.remove('movements', mv.id);
        return send(res, 200, { ok: true, deleted: mv.id });
      }
      const area = mv.type === 'maintenance' ? (body.area || mv.area) : body.area;
      if (mv.type !== 'maintenance' && !AREAS.includes(area)) return fail(res, 400, 'invalid_area');
      const batteries = cleanCounts(body.batteries, BATT);
      if (rejectDisallowedBatteries(res, mv.type, area, batteries, user)) return;
      const devices = cleanCounts(body.devices, DEV);
      if (sumCounts(batteries) + sumCounts(devices) === 0) return fail(res, 400, 'empty_counts');
      const direction = mv.type === 'maintenance'
        ? (body.direction !== undefined ? maintDirection(body) : maintDirection(mv)) : null;
      const all = await store.list('movements');
      const dup = all.find((m) => m.id !== mv.id && m.date === mv.date && m.shift === mv.shift &&
        m.type === mv.type && m.area === area && maintDirection(m) === (direction || 'from') &&
        JSON.stringify(m.batteries) === JSON.stringify(batteries) &&
        JSON.stringify(m.devices) === JSON.stringify(devices));
      if (dup && !body.force) {
        return send(res, 409, { ok: false, error: 'duplicate', duplicateOf: { by: dup.byName, at: dup.createdAt } });
      }
      // Type, date, shift, recorder and createdAt stay as originally recorded.
      mv.area = area;
      mv.direction = direction;
      mv.batteries = batteries;
      mv.devices = devices;
      if (body.notes !== undefined) mv.notes = String(body.notes || '').slice(0, 500);
      if (mv.type === 'maintenance') {
        if (body.batteryCode !== undefined) mv.batteryCode = String(body.batteryCode || '').trim().slice(0, 80);
        if (body.faultReason !== undefined) mv.faultReason = String(body.faultReason || '').trim().slice(0, 200);
        if (typeof body.batteryPhoto === 'string' && body.batteryPhoto.startsWith('data:image/') && body.batteryPhoto.length <= 900000) mv.batteryPhoto = body.batteryPhoto;
      }
      mv.editedAt = nowIso();
      mv.editedByName = user.name;
      await store.put('movements', mv);
      const gs = await getSettings();
      return send(res, 200, { ok: true, movement: mv, whatsappGroup: gs.whatsappGroups[mv.area] || null });
    }
    const notifyMatch = path.match(/^\/movements\/([\w-]+)\/notified$/);
    if (notifyMatch && method === 'POST') {
      const mv = await store.get('movements', notifyMatch[1]);
      if (!mv) return fail(res, 404, 'not_found');
      mv.notified = true;
      await store.put('movements', mv);
      return send(res, 200, { ok: true });
    }
    if (path === '/movements' && method === 'GET') {
      let all = await store.list('movements');
      if (q.type) all = all.filter((m) => m.type === q.type);
      if (q.date) all = all.filter((m) => m.date === q.date);
      all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return send(res, 200, { ok: true, movements: all.slice(0, 500) });
    }

    // ----- battery inventory -----
    if (path === '/inventory' && method === 'POST') {
      const charged = cleanCounts(body.charged, BATT);
      const uncharged = cleanCounts(body.uncharged, BATT);
      const key = idemKey(body);
      const prior = await findIdempotent('inventory', user.id, key, 'byId');
      if (prior) {
        const same = JSON.stringify(prior.charged) === JSON.stringify(charged) &&
          JSON.stringify(prior.uncharged) === JSON.stringify(uncharged);
        if (!same) return fail(res, 409, 'idempotency_conflict');
        return send(res, 201, { ok: true, inventory: prior, deduped: true });
      }
      const inv = {
        id: key ? idemId('inventory', user.id, key) : uid(), charged, uncharged, idempotencyKey: key,
        total: sumCounts(charged) + sumCounts(uncharged),
        byId: user.id, byName: user.name, shift: session.shift,
        date: cairoParts().date, createdAt: nowIso(),
      };
      await store.put('inventory', inv);
      return send(res, 201, { ok: true, inventory: inv });
    }
    if (path === '/inventory' && method === 'GET') {
      const all = (await store.list('inventory')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return send(res, 200, { ok: true, inventory: all.slice(0, 200), latest: all[0] || null });
    }
    const invMatch = path.match(/^\/inventory\/([\w-]+)$/);
    if (invMatch && (method === 'PUT' || method === 'DELETE')) {
      const inv = await store.get('inventory', invMatch[1]);
      if (!inv) return fail(res, 404, 'not_found');
      // Owner can edit/delete own inventory record; manager any.
      if (inv.byId !== user.id && !isManager) return fail(res, 403, 'not_owner');
      if (method === 'DELETE') {
        await store.remove('inventory', inv.id);
        return send(res, 200, { ok: true, deleted: inv.id });
      }
      inv.charged = cleanCounts(body.charged, BATT);
      inv.uncharged = cleanCounts(body.uncharged, BATT);
      inv.total = sumCounts(inv.charged) + sumCounts(inv.uncharged);
      // Recorder, shift, date and createdAt stay as originally recorded.
      inv.editedAt = nowIso();
      inv.editedByName = user.name;
      await store.put('inventory', inv);
      return send(res, 200, { ok: true, inventory: inv });
    }

    // ----- shift handover -----
    if (path === '/handovers' && method === 'POST') {
      const charged = cleanCounts(body.charged, BATT);
      const uncharged = cleanCounts(body.uncharged, BATT);
      const maintDevices = Math.max(0, Math.floor(Number(body.maintDevices) || 0));
      const distDevices = Math.max(0, Math.floor(Number(body.distDevices) || 0));
      // Receiver must be a selected employee: only they can accept/reject.
      const users = await store.list('users');
      const receiverNameIn = String(body.receiverName || '').trim().slice(0, 80);
      const receiver = (body.receiverId && users.find((u) => u.id === body.receiverId)) ||
        (receiverNameIn && users.find((u) => u.name === receiverNameIn)) || null;
      if (!receiver) return fail(res, 400, 'receiver_required');
      if (receiver.id === user.id) return fail(res, 400, 'receiver_same_as_giver');
      const source = body.source === 'inventory' ? 'inventory' : 'manual';
      const notes = String(body.notes || '').slice(0, 500);
      const key = idemKey(body);
      const prior = await findIdempotent('handovers', user.id, key, 'giverId');
      if (prior) {
        const same = JSON.stringify(prior.charged) === JSON.stringify(charged) &&
          JSON.stringify(prior.uncharged) === JSON.stringify(uncharged) &&
          prior.maintDevices === maintDevices && prior.distDevices === distDevices &&
          (prior.receiverId ? prior.receiverId === receiver.id : prior.receiverName === receiver.name) &&
          prior.source === source && prior.notes === notes;
        if (!same) return fail(res, 409, 'idempotency_conflict');
        return send(res, 201, { ok: true, handover: publicHandover(prior), deduped: true });
      }
      const ho = {
        id: key ? idemId('handovers', user.id, key) : uid(), charged, uncharged, idempotencyKey: key,
        batteryTotal: sumCounts(charged) + sumCounts(uncharged),
        maintDevices, distDevices,
        giverId: user.id, giverName: user.name,
        receiverId: receiver.id, receiverName: receiver.name, source, notes,
        status: 'pending', accepted: false,
        shift: session.shift, date: cairoParts().date, createdAt: nowIso(),
      };
      ho.deviceTotal = ho.maintDevices + ho.distDevices;
      await store.put('handovers', ho);
      return send(res, 201, { ok: true, handover: publicHandover(ho) });
    }
    const decideMatch = path.match(/^\/handovers\/([\w-]+)\/(accept|reject)$/);
    if (decideMatch && method === 'POST') {
      const ho = await store.get('handovers', decideMatch[1]);
      if (!ho) return fail(res, 404, 'not_found');
      // Only the receiving employee decides — not the giver, not a manager.
      // Legacy records have no receiverId; fall back to the receiver name.
      const isReceiver = ho.receiverId ? ho.receiverId === user.id : ho.receiverName === user.name;
      if (!isReceiver) return fail(res, 403, 'not_receiver');
      if (handoverStatus(ho) !== 'pending') {
        return send(res, 409, { ok: false, error: 'handover_not_pending', status: handoverStatus(ho) });
      }
      if (decideMatch[2] === 'accept') {
        ho.status = 'accepted'; ho.accepted = true;
        ho.acceptedBy = user.name; ho.acceptedById = user.id; ho.acceptedAt = nowIso();
      } else {
        ho.status = 'rejected'; ho.accepted = false;
        ho.rejectedBy = user.name; ho.rejectedById = user.id; ho.rejectedAt = nowIso();
        ho.rejectNote = String(body.note || '').slice(0, 500);
      }
      await store.put('handovers', ho);
      return send(res, 200, { ok: true, handover: publicHandover(ho) });
    }
    if (path === '/handovers' && method === 'GET') {
      const all = (await store.list('handovers')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return send(res, 200, { ok: true, handovers: all.slice(0, 200).map(publicHandover) });
    }
    const hoMatch = path.match(/^\/handovers\/([\w-]+)$/);
    if (hoMatch && (method === 'PUT' || method === 'DELETE')) {
      const ho = await store.get('handovers', hoMatch[1]);
      if (!ho) return fail(res, 404, 'not_found');
      // Giver can edit/delete own handover; manager any. (The receiver
      // decides قبول/رفض; editing is the giver's/manager's job.)
      if (ho.giverId !== user.id && !isManager) return fail(res, 403, 'not_owner');
      if (method === 'DELETE') {
        await store.remove('handovers', ho.id);
        return send(res, 200, { ok: true, deleted: ho.id });
      }
      const charged = cleanCounts(body.charged, BATT);
      const uncharged = cleanCounts(body.uncharged, BATT);
      const maintDevices = Math.max(0, Math.floor(Number(body.maintDevices) || 0));
      const distDevices = Math.max(0, Math.floor(Number(body.distDevices) || 0));
      const users = await store.list('users');
      const receiverNameIn = String(body.receiverName || '').trim().slice(0, 80);
      const receiver = (body.receiverId && users.find((u) => u.id === body.receiverId)) ||
        (receiverNameIn && users.find((u) => u.name === receiverNameIn)) ||
        (ho.receiverId && users.find((u) => u.id === ho.receiverId)) || null;
      if (!receiver) return fail(res, 400, 'receiver_required');
      if (receiver.id === ho.giverId) return fail(res, 400, 'receiver_same_as_giver');
      // Acceptance was for the counts/receiver the receiver saw. Changing
      // either voids that decision: back to pending for a fresh قبول.
      // Notes/source-only edits keep the existing status.
      const countsChanged = JSON.stringify(ho.charged) !== JSON.stringify(charged) ||
        JSON.stringify(ho.uncharged) !== JSON.stringify(uncharged) ||
        ho.maintDevices !== maintDevices || ho.distDevices !== distDevices;
      const receiverChanged = ho.receiverId ? ho.receiverId !== receiver.id : ho.receiverName !== receiver.name;
      const resetToPending = (countsChanged || receiverChanged) && handoverStatus(ho) !== 'pending';
      ho.charged = charged;
      ho.uncharged = uncharged;
      ho.batteryTotal = sumCounts(charged) + sumCounts(uncharged);
      ho.maintDevices = maintDevices;
      ho.distDevices = distDevices;
      ho.deviceTotal = maintDevices + distDevices;
      ho.receiverId = receiver.id;
      ho.receiverName = receiver.name;
      if (body.source !== undefined) ho.source = body.source === 'inventory' ? 'inventory' : 'manual';
      if (body.notes !== undefined) ho.notes = String(body.notes || '').slice(0, 500);
      if (resetToPending) {
        ho.status = 'pending'; ho.accepted = false;
        delete ho.acceptedBy; delete ho.acceptedById; delete ho.acceptedAt;
        delete ho.rejectedBy; delete ho.rejectedById; delete ho.rejectedAt; delete ho.rejectNote;
      }
      // Giver, shift, date and createdAt stay as originally recorded.
      ho.editedAt = nowIso();
      ho.editedByName = user.name;
      await store.put('handovers', ho);
      return send(res, 200, { ok: true, handover: publicHandover(ho), resetToPending });
    }

    // ----- shift start (استلام بداية الشفت, Ahmed 2026-12-17) -----
    if (path === '/shift-starts' && method === 'POST') {
      const { batteries, batteryTotal, batteriesLegacy } = normalizeShiftStartBatteries(body.batteries);
      const maintDevices = cleanInt(body.maintDevices);
      const distDevices = cleanInt(body.distDevices);
      const notes = String(body.notes || '').slice(0, 500);
      const key = idemKey(body);
      const prior = await findIdempotent('shiftStarts', user.id, key, 'byId');
      if (prior) {
        const pp = publicShiftStart(prior);
        const same = JSON.stringify(pp.batteries) === JSON.stringify(batteries) &&
          pp.batteryTotal === batteryTotal && prior.maintDevices === maintDevices &&
          prior.distDevices === distDevices && (prior.notes || '') === notes;
        if (!same) return fail(res, 409, 'idempotency_conflict');
        return send(res, 201, { ok: true, shiftStart: pp, deduped: true });
      }
      const rec = {
        id: key ? idemId('shiftStarts', user.id, key) : uid(),
        batteries, batteryTotal, batteriesLegacy, maintDevices, distDevices, notes, idempotencyKey: key,
        byId: user.id, byName: user.name, shift: session.shift,
        date: cairoParts().date, createdAt: nowIso(),
      };
      await store.put('shiftStarts', rec);
      return send(res, 201, { ok: true, shiftStart: publicShiftStart(rec) });
    }
    if (path === '/shift-starts' && method === 'GET') {
      const all = (await store.list('shiftStarts')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return send(res, 200, { ok: true, shiftStarts: all.slice(0, 200).map(publicShiftStart) });
    }
    const ssMatch = path.match(/^\/shift-starts\/([\w-]+)$/);
    if (ssMatch && (method === 'PUT' || method === 'DELETE')) {
      const rec = await store.get('shiftStarts', ssMatch[1]);
      if (!rec) return fail(res, 404, 'not_found');
      if (rec.byId !== user.id && !isManager) return fail(res, 403, 'not_owner');
      if (method === 'DELETE') {
        await store.remove('shiftStarts', rec.id);
        return send(res, 200, { ok: true, deleted: rec.id });
      }
      Object.assign(rec, normalizeShiftStartBatteries(body.batteries));
      rec.maintDevices = cleanInt(body.maintDevices);
      rec.distDevices = cleanInt(body.distDevices);
      if (body.notes !== undefined) rec.notes = String(body.notes || '').slice(0, 500);
      rec.editedAt = nowIso();
      rec.editedByName = user.name;
      await store.put('shiftStarts', rec);
      return send(res, 200, { ok: true, shiftStart: publicShiftStart(rec) });
    }

    // ----- inventory reconciliation (مطابقة الجرد) -----
    // Expected = shift-start + receipts + returned-from-maintenance
    //            − deliveries − sent-to-maintenance (batteries only),
    // total and per type N/S/Y/C (byType).
    // Scope: today; named shift = that shift, الكل = whole day (opening =
    // earliest shift-start today). Named shift opening = latest record.
    if (path === '/reconciliation' && method === 'GET') {
      const today = cairoParts().date;
      const shiftFilter = ['morning', 'evening', 'night'].includes(q.shift) ? q.shift : 'all';
      const inScope = (r) => r.date === today && (shiftFilter === 'all' || r.shift === shiftFilter);
      const [movements, inventory, shiftStarts] = await Promise.all([
        store.list('movements'), store.list('inventory'), store.list('shiftStarts'),
      ]);
      const scopedStarts = shiftStarts.filter(inScope)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const opening = shiftFilter === 'all' ? (scopedStarts[0] || null)
        : (scopedStarts[scopedStarts.length - 1] || null);
      const scoped = movements.filter(inScope);
      // BATTERIES ONLY (Ahmed, 2026-12-17): sum the N/S/Y/C battery keys
      // explicitly — device counts (n/s/y/c in m.devices, or any stray
      // lowercase keys) must never enter reconciliation, total or by type.
      const battKeysSum = (o) => BATT.reduce((a, k) => a + (Number((o || {})[k]) || 0), 0);
      const battOf = (list) => list.reduce((a, m) => a + battKeysSum(m.batteries), 0);
      const receipts = scoped.filter((m) => m.type === 'receipt');
      const deliveries = scoped.filter((m) => m.type === 'delivery');
      const maintIn = scoped.filter((m) => m.type === 'maintenance' && maintDirection(m) === 'from');
      const maintOut = scoped.filter((m) => m.type === 'maintenance' && maintDirection(m) === 'to');
      const receiptBatteries = battOf(receipts);
      const deliveryBatteries = battOf(deliveries);
      const maintInBatteries = battOf(maintIn);
      const maintOutBatteries = battOf(maintOut);
      // Opening: sum battery types when classified; legacy total-only
      // records fall back to their stored total. maint/dist device
      // counts on the shift-start record are never included.
      const openingTypesSum = opening && opening.batteries && typeof opening.batteries === 'object'
        ? battKeysSum(opening.batteries) : 0;
      const openingBatteries = openingTypesSum > 0 ? openingTypesSum
        : (opening ? shiftStartBatteryTotal(opening) : 0);
      const expected = openingBatteries + receiptBatteries + maintInBatteries
        - deliveryBatteries - maintOutBatteries;
      // Actual inventory: ONLY the selected shift's inventory from today
      // (Ahmed, 2026-12-17). Comparing to the latest inventory overall
      // (an old/other-shift count) produced a fake shortage. الكل = latest
      // inventory today from any shift.
      const latest = inventory
        .filter((inv) => inventoryBusinessDate(inv) === today &&
          (shiftFilter === 'all' || inventoryShift(inv) === shiftFilter))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] || null;
      // Actual: recompute from charged+uncharged battery types only,
      // never trust a stored total that could carry anything else.
      const actual = latest ? battKeysSum(latest.charged) + battKeysSum(latest.uncharged) : null;
      const diff = actual === null ? null : actual - expected;
      const status = !opening ? 'no_shift_start'
        : actual === null ? 'no_inventory'
        : diff === 0 ? 'matched' : diff < 0 ? 'shortage' : 'surplus';
      // Per-type reconciliation (Ahmed, 2026-12-17): same equation per
      // N/S/Y/C vs latest inventory (charged+uncharged) so he sees which
      // type has the shortage/surplus. Legacy total-only opening has
      // unknown types -> byType null, total reconciliation only.
      const openingPublic = opening ? publicShiftStart(opening) : null;
      const typesUnknown = !!(openingPublic && openingPublic.batteriesLegacy != null &&
        sumCounts(openingPublic.batteries) === 0 && openingBatteries > 0);
      let byType = null;
      if (openingPublic && !typesUnknown) {
        const typeSum = (list, k) => list.reduce((a, m) => a + (Number((m.batteries || {})[k]) || 0), 0);
        byType = {};
        for (const k of BATT) {
          const o = Number(openingPublic.batteries[k]) || 0;
          const rIn = typeSum(receipts, k), mIn = typeSum(maintIn, k);
          const dOut = typeSum(deliveries, k), mOut = typeSum(maintOut, k);
          const exp = o + rIn + mIn - dOut - mOut;
          const act = latest ? (Number((latest.charged || {})[k]) || 0) + (Number((latest.uncharged || {})[k]) || 0) : null;
          const d = act === null ? null : act - exp;
          byType[k] = {
            opening: o, receipts: rIn, maintIn: mIn, deliveries: dOut, maintOut: mOut,
            expected: exp, actual: act, diff: d,
            status: act === null ? 'no_inventory' : d === 0 ? 'matched' : d < 0 ? 'shortage' : 'surplus',
          };
        }
      }
      return send(res, 200, {
        ok: true, date: today, shift: shiftFilter, status,
        opening: openingPublic, openingBatteries, openingBatteryTypes: openingPublic ? openingPublic.batteries : null, receiptBatteries, deliveryBatteries,
        maintInBatteries, maintOutBatteries, expected, actual, diff, byType, typesUnknown,
        latestInventory: latest ? { total: actual, at: latest.createdAt, byName: latest.byName, shift: inventoryShift(latest), date: inventoryBusinessDate(latest) } : null,
      });
    }

    // ----- timeline log -----
    if (path === '/log' && method === 'GET') {
      const [movements, inventory, handovers, shiftStarts] = await Promise.all([
        store.list('movements'), store.list('inventory'), store.list('handovers'), store.list('shiftStarts'),
      ]);
      const items = [
        ...movements.map((m) => ({ kind: m.type, direction: m.type === 'maintenance' ? maintDirection(m) : null, at: m.createdAt, date: m.date, shift: m.shift || null, area: m.area, batteries: m.batteries, devices: m.devices, notes: m.notes || '', batteryCode: m.batteryCode || '', faultReason: m.faultReason || '', batteryPhoto: m.batteryPhoto || '', byId: m.byId, byName: m.byName, editedAt: m.editedAt || null, id: m.id })),
        ...inventory.map((i) => ({ kind: 'inventory', at: i.createdAt, date: i.date, shift: i.shift || null, charged: i.charged, uncharged: i.uncharged, total: i.total, byId: i.byId, byName: i.byName, editedAt: i.editedAt || null, id: i.id })),
        ...shiftStarts.map((r) => ({ kind: 'shift-start', at: r.createdAt, date: r.date, shift: r.shift || null, batteries: publicShiftStart(r).batteries, batteryTotal: shiftStartBatteryTotal(r), batteriesLegacy: publicShiftStart(r).batteriesLegacy, maintDevices: r.maintDevices, distDevices: r.distDevices, notes: r.notes || '', byId: r.byId, byName: r.byName, editedAt: r.editedAt || null, id: r.id })),
        ...handovers.map((h) => ({ kind: 'handover', at: h.createdAt, date: h.date, shift: h.shift || null, charged: h.charged, uncharged: h.uncharged, batteryTotal: h.batteryTotal, maintDevices: h.maintDevices, distDevices: h.distDevices, giverId: h.giverId, giverName: h.giverName, receiverId: h.receiverId || null, receiverName: h.receiverName, source: h.source || 'manual', notes: h.notes || '', editedAt: h.editedAt || null, status: handoverStatus(h), acceptedBy: h.acceptedBy || null, acceptedAt: h.acceptedAt || null, rejectedBy: h.rejectedBy || null, rejectedAt: h.rejectedAt || null, rejectNote: h.rejectNote || '', byName: h.giverName, id: h.id })),
      ].sort((a, b) => b.at.localeCompare(a.at));
      // Shift filter (Ahmed, 2026-12-15): الكل = whole log as before;
      // a named shift = today's records from that shift only.
      const shiftFilter = ['morning', 'evening', 'night'].includes(q.shift) ? q.shift : 'all';
      const filtered = shiftFilter === 'all' ? items
        : items.filter((i) => i.shift === shiftFilter && i.date === cairoParts().date);
      return send(res, 200, { ok: true, shift: shiftFilter, items: filtered.slice(0, 300) });
    }

    // ----- dashboard: الأرقام الحالية -----
    if (path === '/dashboard' && method === 'GET') {
      const today = cairoParts().date;
      const [movements, inventory] = await Promise.all([store.list('movements'), store.list('inventory')]);
      // Shift filter (Ahmed, 2026-12-15): الكل = whole day; named shift =
      // that shift's movements today only (morning must not bleed into evening).
      const shiftFilter = ['morning', 'evening', 'night'].includes(q.shift) ? q.shift : 'all';
      const todays = movements.filter((m) => m.date === today &&
        (shiftFilter === 'all' || m.shift === shiftFilter));
      const totalOf = (list) => list.reduce((a, m) => a + sumCounts(m.batteries) + sumCounts(m.devices), 0);
      const receipts = todays.filter((m) => m.type === 'receipt');
      const deliveries = todays.filter((m) => m.type === 'delivery');
      const maintenance = todays.filter((m) => m.type === 'maintenance' && maintDirection(m) === 'from');
      const maintenanceOut = todays.filter((m) => m.type === 'maintenance' && maintDirection(m) === 'to');
      const byArea = {};
      for (const m of todays) if (m.area) byArea[m.area] = (byArea[m.area] || 0) + sumCounts(m.batteries) + sumCounts(m.devices);
      const latest = inventory.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] || null;
      return send(res, 200, {
        ok: true, date: today, shift: shiftFilter,
        receipts: totalOf(receipts), deliveries: totalOf(deliveries),
        receiptsBatteries: receipts.reduce((a, m) => a + sumCounts(m.batteries), 0),
        receiptsDevices: receipts.reduce((a, m) => a + sumCounts(m.devices), 0),
        deliveriesBatteries: deliveries.reduce((a, m) => a + sumCounts(m.batteries), 0),
        deliveriesDevices: deliveries.reduce((a, m) => a + sumCounts(m.devices), 0),
        maintenanceBatteries: maintenance.reduce((a, m) => a + sumCounts(m.batteries), 0),
        maintenanceDevices: maintenance.reduce((a, m) => a + sumCounts(m.devices), 0),
        maintenance: totalOf(maintenance),
        maintenanceOut: totalOf(maintenanceOut),
        maintenanceOutBatteries: maintenanceOut.reduce((a, m) => a + sumCounts(m.batteries), 0),
        maintenanceOutDevices: maintenanceOut.reduce((a, m) => a + sumCounts(m.devices), 0),
        operations: todays.length,
        net: totalOf(receipts) - totalOf(deliveries),
        latestInventory: latest ? { total: latest.total, charged: sumCounts(latest.charged), uncharged: sumCounts(latest.uncharged), at: latest.createdAt } : null,
        byArea: Object.entries(byArea).map(([area, total]) => ({ area, total })).sort((a, b) => b.total - a.total),
      });
    }

    // ----- reports -----
    if (path === '/report' && method === 'GET') {
      const from = q.from ? new Date(q.from) : new Date(Date.now() - 86400e3);
      const to = q.to ? new Date(q.to) : new Date();
      const type = ['batteries', 'devices', 'both', 'maintenance', 'inventory'].includes(q.type) ? q.type : 'both';
      const movement = ['receipt', 'delivery', 'both', 'batteries', 'devices'].includes(q.movement) ? q.movement : 'both';
      // Item filter: for maintenance reports Ahmed picks بطاريات or أجهزة
      // (movement=batteries|devices); other report types carry it in `type`.
      const item = type === 'maintenance'
        ? (['batteries', 'devices'].includes(movement) ? movement : 'both')
        : type;
      const inRange = (iso) => { const t = new Date(iso); return t >= from && t <= to; };

      if (type === 'inventory') {
        const all = (await store.list('inventory')).filter((i) => inRange(i.createdAt))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return send(res, 200, { ok: true, type, from: from.toISOString(), to: to.toISOString(), latest: all[0] || null, rows: all });
      }

      // منطقة الحركة: optional warehouse filter (four warehouses only).
      const area = REPORT_AREAS.includes(q.area) ? q.area : null;
      const allInRange = (await store.list('movements')).filter((m) => inRange(m.createdAt));
      let rows = allInRange;
      if (area) rows = rows.filter((m) => m.area === area);
      if (type === 'maintenance') rows = rows.filter((m) => m.type === 'maintenance');
      else {
        rows = rows.filter((m) => m.type !== 'maintenance');
        if (movement !== 'both') rows = rows.filter((m) => m.type === movement);
      }
      if (item === 'batteries' || item === 'devices') {
        const zero = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));
        rows = rows
          .filter((m) => sumCounts(m[item]) > 0)
          .map((m) => ({
            ...m,
            batteries: item === 'batteries' ? m.batteries : zero(BATT),
            devices: item === 'devices' ? m.devices : zero(DEV),
          }));
      }
      rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

      const agg = (list, key, keys) => {
        const out = Object.fromEntries(keys.map((k) => [k, 0]));
        for (const m of list) for (const k of keys) out[k] += Number(m[key][k]) || 0;
        return out;
      };
      const receipts = rows.filter((m) => m.type === 'receipt');
      const deliveries = rows.filter((m) => m.type === 'delivery');
      // Ahmed 2026-12-20: devices report also shows المستلم من فريق الصيانة
      // (count + types only) — summary only, never in rows/operations.
      const maintenanceRows = allInRange
        .filter((m) => m.type === 'maintenance' && maintDirection(m) === 'from');
      const maintenanceOutRows = rows.filter((m) => m.type === 'maintenance' && maintDirection(m) === 'to');
      const summary = {
        operations: rows.length,
        receiptBatteries: agg(receipts, 'batteries', BATT),
        deliveryBatteries: agg(deliveries, 'batteries', BATT),
        receiptDevices: agg(receipts, 'devices', DEV),
        deliveryDevices: agg(deliveries, 'devices', DEV),
        maintenanceBatteries: agg(maintenanceRows, 'batteries', BATT),
        maintenanceDevices: agg(maintenanceRows, 'devices', DEV),
        maintenanceOutBatteries: agg(maintenanceOutRows, 'batteries', BATT),
        maintenanceOutDevices: agg(maintenanceOutRows, 'devices', DEV),
      };
      summary.receiptTotal = sumCounts(summary.receiptBatteries) + sumCounts(summary.receiptDevices);
      summary.deliveryTotal = sumCounts(summary.deliveryBatteries) + sumCounts(summary.deliveryDevices);
      summary.maintenanceTotal = (type === 'devices' || (type === 'maintenance' && item === 'devices'))
        ? sumCounts(summary.maintenanceDevices)
        : (type === 'batteries' || (type === 'maintenance' && item === 'batteries'))
          ? sumCounts(summary.maintenanceBatteries)
          : sumCounts(summary.maintenanceBatteries) + sumCounts(summary.maintenanceDevices);
      summary.maintenanceOutTotal = sumCounts(summary.maintenanceOutBatteries) + sumCounts(summary.maintenanceOutDevices);
      summary.net = summary.receiptTotal - summary.deliveryTotal;

      const byArea = {};
      for (const m of rows) {
        byArea[m.area] = byArea[m.area] || { area: m.area, receipt: 0, delivery: 0, maintenance: 0, operations: 0 };
        const t = sumCounts(m.batteries) + sumCounts(m.devices);
        if (m.type === 'receipt') byArea[m.area].receipt += t;
        if (m.type === 'delivery') byArea[m.area].delivery += t;
        if (m.type === 'maintenance') byArea[m.area].maintenance += t;
        byArea[m.area].operations += 1;
      }
      const byShift = {};
      for (const m of rows) byShift[m.shift] = (byShift[m.shift] || 0) + 1;

      return send(res, 200, {
        ok: true, type, movement, item, area, from: from.toISOString(), to: to.toISOString(),
        summary, analytics: { byArea: Object.values(byArea).sort((a, b) => (b.receipt + b.delivery + b.maintenance) - (a.receipt + a.delivery + a.maintenance)), byShift },
        rows,
      });
    }

    return fail(res, 404, 'not_found');
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'server_error');
  }
};

module.exports.AREAS = AREAS;
module.exports.openShifts = openShifts;
