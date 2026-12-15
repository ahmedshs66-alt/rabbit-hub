'use strict';
/** Local smoke test: boots server.js on a temp data dir and curls key endpoints. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 3210;
const BASE = `http://localhost:${PORT}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rh-test-'));
let failures = 0;

function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) failures++;
}
async function call(method, p, body, token) {
  const res = await fetch(BASE + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* html */ }
  return { status: res.status, data };
}

(async () => {
  const env = { ...process.env, PORT: String(PORT), RH_DATA_DIR: dataDir };
  delete env.DATABASE_URL; delete env.POSTGRES_URL;
  const server = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env, stdio: 'pipe' });
  try {
    for (let i = 0; i < 50; i++) {
      try { const r = await fetch(BASE + '/api/health'); if (r.ok) break; } catch { /* wait */ }
      await new Promise((r) => setTimeout(r, 200));
    }

    const home = await fetch(BASE + '/');
    check('GET / serves app shell', home.status === 200 && (await home.text()).includes('Rabbit Hub'));

    let r = await call('GET', '/api/health');
    check('health: needsSetup + file storage', r.data.needsSetup === true && r.data.storage === 'file', JSON.stringify(r.data));

    r = await call('POST', '/api/setup', { name: 'أحمد أبو حسين', username: 'ahmed', pin: '123456' });
    check('setup first manager', r.status === 201 && r.data.user.role === 'manager');
    const mgr = r.data.token;

    r = await call('POST', '/api/setup', { name: 'x', username: 'x', pin: '123456' });
    check('setup blocked after first manager', r.status === 409);

    r = await call('POST', '/api/users', { name: 'موظف تجريبي', username: 'emp1', pin: '111111', role: 'employee' }, mgr);
    check('manager creates employee', r.status === 201);

    r = await call('POST', '/api/login', { username: 'ahmed', pin: '999999' });
    check('wrong PIN rejected', r.status === 401);

    r = await call('POST', '/api/login', { username: 'ahmed', pin: '123456', shift: 'morning' });
    check('manager login (exempt from shift/location)', r.status === 200 && !!r.data.token);
    const token = r.data.token;

    r = await call('POST', '/api/movements', { type: 'receipt', area: 'وسط البلد', batteries: { N: 12, S: 0, Y: 0, C: 0 }, devices: { n: 0, s: 4, y: 0, c: 0 } }, token);
    check('create receipt movement', r.status === 201, JSON.stringify(r.data.movement?.batteries));

    r = await call('POST', '/api/movements', { type: 'receipt', area: 'وسط البلد', batteries: { N: 12 }, devices: { s: 4 } }, token);
    check('duplicate same day/shift warns', r.status === 409 && r.data.error === 'duplicate' && !!r.data.duplicateOf.by);

    r = await call('POST', '/api/movements', { type: 'delivery', area: 'المعادي / زهراء', batteries: { N: 5, S: 2 }, devices: {} }, token);
    check('create delivery movement', r.status === 201);

    r = await call('POST', '/api/movements', { type: 'maintenance', batteries: {}, devices: { n: 3 } }, token);
    check('create maintenance receipt', r.status === 201);

    r = await call('POST', '/api/inventory', { charged: { N: 0, S: 2, Y: 3, C: 12 }, uncharged: { N: 40, S: 45, Y: 11, C: 4 } }, token);
    check('save inventory total 117', r.status === 201 && r.data.inventory.total === 117);

    r = await call('POST', '/api/handovers', { charged: { S: 2, Y: 3, C: 12 }, uncharged: { N: 40, S: 45, Y: 11, C: 4 }, maintDevices: 8, distDevices: 12, receiverName: 'موظف تجريبي', source: 'inventory' }, token);
    check('save handover', r.status === 201 && r.data.handover.batteryTotal === 117 && r.data.handover.deviceTotal === 20);

    r = await call('GET', '/api/dashboard', null, token);
    check('dashboard totals', r.data.receipts === 16 && r.data.deliveries === 7 && r.data.maintenance === 3 && r.data.operations === 3 && r.data.net === 9, JSON.stringify(r.data));

    const from = new Date(Date.now() - 3600e3).toISOString();
    const to = new Date(Date.now() + 3600e3).toISOString();
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=both&movement=both`, null, token);
    check('report summary+analytics', r.data.summary.receiptTotal === 16 && r.data.summary.deliveryTotal === 7 && r.data.analytics.byArea.length === 2, JSON.stringify(r.data.summary));

    r = await call('GET', `/api/report?from=${from}&to=${to}&type=inventory`, null, token);
    check('inventory report', r.data.latest && r.data.latest.total === 117);

    r = await call('GET', '/api/log', null, token);
    check('timeline log items', r.data.items.length === 5, `items=${r.data.items.length}`);

    r = await call('POST', '/api/settings/location', { lat: 30.050000, lng: 31.240000, radius: 200 }, token);
    check('manager sets warehouse location', r.status === 200 && r.data.radius === 200);

    // employee login far from warehouse must fail (only if a shift is open now)
    const health = (await call('GET', '/api/health')).data;
    if (health.openShifts.length) {
      r = await call('POST', '/api/login', { username: 'emp1', pin: '111111', shift: health.openShifts[0], coords: { lat: 30.1, lng: 31.4 } });
      check('employee outside 200m rejected', r.status === 403 && r.data.error === 'outside_warehouse', JSON.stringify(r.data));
      r = await call('POST', '/api/login', { username: 'emp1', pin: '111111', shift: health.openShifts[0], coords: { lat: 30.0501, lng: 31.2401 } });
      check('employee inside 200m allowed', r.status === 200);
    } else {
      console.log('SKIP  employee location checks — no shift open at test time');
    }

    r = await call('GET', '/api/me', null, 'bad-token');
    check('bad token rejected', r.status === 401);
  } finally {
    server.kill();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL TESTS PASSED');
  process.exit(failures ? 1 : 0);
})();
