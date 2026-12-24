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
    let token = r.data.token;

    // ----- self-service password change -----
    r = await call('POST', '/api/change-password', { currentPin: '000000', newPin: '654321', confirmPin: '654321' }, token);
    check('change-password: wrong current rejected (400, no logout)', r.status === 400 && r.data.error === 'wrong_current_password', JSON.stringify(r.data));
    r = await call('POST', '/api/change-password', { currentPin: '123456', newPin: '654321', confirmPin: '654322' }, token);
    check('change-password: mismatch rejected', r.status === 400 && r.data.error === 'password_mismatch');
    r = await call('POST', '/api/change-password', { currentPin: '123456', newPin: '123456', confirmPin: '123456' }, token);
    check('change-password: same password rejected', r.status === 400 && r.data.error === 'same_password');
    r = await call('POST', '/api/change-password', { currentPin: '123456', newPin: '12345', confirmPin: '12345' }, token);
    check('change-password: non-6-digit rejected', r.status === 400 && r.data.error === 'invalid_fields');
    r = await call('POST', '/api/change-password', { currentPin: '123456', newPin: '654321', confirmPin: '654321' });
    check('change-password: unauthenticated rejected', r.status === 401);
    r = await call('POST', '/api/change-password', { currentPin: '123456', newPin: '654321', confirmPin: '654321' }, token);
    check('change-password: manager changes own password', r.status === 200 && r.data.ok === true);
    r = await call('GET', '/api/me', null, mgr);
    check('change-password: other sessions revoked', r.status === 401);
    r = await call('GET', '/api/me', null, token);
    check('change-password: current session kept', r.status === 200);
    r = await call('POST', '/api/login', { username: 'ahmed', pin: '123456' });
    check('change-password: old password no longer works', r.status === 401);
    r = await call('POST', '/api/login', { username: 'ahmed', pin: '654321', shift: 'morning' });
    check('change-password: new password works', r.status === 200 && !!r.data.token);
    const token2 = r.data.token;
    r = await call('POST', '/api/change-password', { currentPin: '654321', newPin: '123456', confirmPin: '123456' }, token2);
    check('change-password: changed back', r.status === 200);
    // changing back revoked the original session; log in fresh for the rest
    r = await call('POST', '/api/login', { username: 'ahmed', pin: '123456', shift: 'morning' });
    check('manager re-login after password round-trip', r.status === 200);
    token = r.data.token;

    const health0 = (await call('GET', '/api/health')).data;
    if (health0.openShifts.length) {
      r = await call('POST', '/api/login', { username: 'emp1', pin: '111111', shift: health0.openShifts[0] });
      check('employee login (before location set)', r.status === 200, JSON.stringify(r.data));
      const empToken = r.data.token;
      r = await call('POST', '/api/change-password', { currentPin: '111111', newPin: '222222', confirmPin: '222222' }, empToken);
      check('change-password: employee changes own password', r.status === 200);
      r = await call('POST', '/api/login', { username: 'emp1', pin: '111111', shift: health0.openShifts[0] });
      check('change-password: employee old password rejected', r.status === 401);
      r = await call('POST', '/api/login', { username: 'emp1', pin: '222222', shift: health0.openShifts[0] });
      check('change-password: employee new password works', r.status === 200);
      r = await call('POST', '/api/change-password', { currentPin: '222222', newPin: '111111', confirmPin: '111111' }, r.data.token);
      check('change-password: employee changed back', r.status === 200);
    } else {
      console.log('SKIP  employee change-password checks — no shift open at test time');
    }

    r = await call('POST', '/api/movements', { type: 'receipt', area: 'وسط البلد', batteries: { N: 12, S: 0, Y: 0, C: 0 }, devices: { n: 0, s: 4, y: 0, c: 0 } }, token);
    check('create receipt movement', r.status === 201, JSON.stringify(r.data.movement?.batteries));

    r = await call('POST', '/api/movements', { type: 'receipt', area: 'وسط البلد', batteries: { N: 12 }, devices: { s: 4 } }, token);
    check('duplicate same day/shift warns', r.status === 409 && r.data.error === 'duplicate' && !!r.data.duplicateOf.by);

    r = await call('POST', '/api/movements', { type: 'delivery', area: 'المعادي / زهراء', batteries: { N: 5, C: 2 }, devices: {} }, token);
    check('create delivery movement', r.status === 201);
    const deliveryId = r.data.movement.id;
    const deliveryCreatedAt = r.data.movement.createdAt;

    r = await call('POST', '/api/movements', { type: 'maintenance', batteries: {}, devices: { n: 3 } }, token);
    check('create maintenance receipt', r.status === 201);

    r = await call('POST', '/api/inventory', { charged: { N: 0, S: 2, Y: 3, C: 12 }, uncharged: { N: 40, S: 45, Y: 11, C: 4 } }, token);
    check('save inventory total 117', r.status === 201 && r.data.inventory.total === 117);

    r = await call('POST', '/api/handovers', { charged: { S: 2, Y: 3, C: 12 }, uncharged: { N: 40, S: 45, Y: 11, C: 4 }, maintDevices: 8, distDevices: 12, receiverName: 'موظف تجريبي', source: 'inventory' }, token);
    check('save handover pending acceptance', r.status === 201 && r.data.handover.batteryTotal === 117 &&
      r.data.handover.deviceTotal === 20 && r.data.handover.status === 'pending' &&
      r.data.handover.accepted === false && !!r.data.handover.receiverId, JSON.stringify(r.data.handover));

    r = await call('GET', '/api/dashboard', null, token);
    check('dashboard totals', r.data.receipts === 16 && r.data.deliveries === 7 && r.data.maintenance === 3 && r.data.operations === 3 && r.data.net === 9, JSON.stringify(r.data));
    check('dashboard battery/device breakdown', r.data.receiptsBatteries === 12 && r.data.receiptsDevices === 4 && r.data.deliveriesBatteries === 7 && r.data.deliveriesDevices === 0 && r.data.maintenanceDevices === 3, JSON.stringify(r.data));

    const from = new Date(Date.now() - 3600e3).toISOString();
    const to = new Date(Date.now() + 3600e3).toISOString();
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=both&movement=both`, null, token);
    check('report summary+analytics', r.data.summary.receiptTotal === 16 && r.data.summary.deliveryTotal === 7 && r.data.analytics.byArea.length === 2, JSON.stringify(r.data.summary));

    r = await call('GET', `/api/report?from=${from}&to=${to}&type=inventory`, null, token);
    check('inventory report', r.data.latest && r.data.latest.total === 117);

    r = await call('GET', '/api/log', null, token);
    check('timeline log items', r.data.items.length === 5, `items=${r.data.items.length}`);
    check('log movement carries byId+notes for edit UI',
      r.data.items.some((i) => i.id === deliveryId && !!i.byId && i.notes === ''));

    // ----- edit movement -----
    r = await call('PUT', `/api/movements/${deliveryId}`,
      { area: 'وسط البلد', batteries: { N: 5 }, devices: { s: 1 }, notes: 'تصحيح' }, token);
    check('edit delivery counts/area/notes', r.status === 200 &&
      r.data.movement.batteries.N === 5 && r.data.movement.devices.s === 1 &&
      r.data.movement.area === 'وسط البلد' && r.data.movement.notes === 'تصحيح' &&
      r.data.movement.createdAt === deliveryCreatedAt && !!r.data.movement.editedAt,
      JSON.stringify(r.data.movement));
    r = await call('GET', '/api/dashboard', null, token);
    check('dashboard reflects edit (deliveries 7->6)', r.data.deliveries === 6 && r.data.net === 10, JSON.stringify(r.data));
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=both&movement=both`, null, token);
    check('report reflects edit', r.data.summary.deliveryTotal === 6 && r.data.summary.deliveryBatteries.N === 5,
      JSON.stringify(r.data.summary));
    r = await call('PUT', `/api/movements/${deliveryId}`, { area: 'وسط البلد', batteries: {}, devices: {} }, token);
    check('edit to empty counts rejected', r.status === 400 && r.data.error === 'empty_counts');
    r = await call('PUT', '/api/movements/nope123', { area: 'وسط البلد', batteries: { N: 1 }, devices: {} }, token);
    check('edit missing movement 404', r.status === 404);
    r = await call('PUT', `/api/movements/${deliveryId}`, { area: 'وسط البلد', batteries: { N: 1 }, devices: {} });
    check('edit unauthenticated rejected', r.status === 401);

    const health1 = (await call('GET', '/api/health')).data;
    if (health1.openShifts.length) {
      r = await call('POST', '/api/login', { username: 'emp1', pin: '111111', shift: health1.openShifts[0] });
      const empTok = r.data.token;
      r = await call('PUT', `/api/movements/${deliveryId}`, { area: 'المقطم', batteries: { N: 9 }, devices: {} }, empTok);
      check('employee cannot edit another user movement', r.status === 403 && r.data.error === 'not_owner', JSON.stringify(r.data));
      r = await call('POST', '/api/movements', { type: 'receipt', area: 'المقطم', batteries: { N: 1 }, devices: {} }, empTok);
      const empMvId = r.data.movement.id;
      r = await call('PUT', `/api/movements/${empMvId}`, { area: 'المقطم', batteries: { N: 2 }, devices: {} }, empTok);
      check('employee edits own movement', r.status === 200 && r.data.movement.batteries.N === 2);
      r = await call('PUT', `/api/movements/${empMvId}`, { area: 'المقطم', batteries: { N: 4 }, devices: {} }, token);
      check('manager edits any movement', r.status === 200 && r.data.movement.batteries.N === 4);
    } else {
      console.log('SKIP  edit permission checks — no shift open at test time');
    }

    // ----- idempotency: repeated save = one record -----
    const idemBody = { type: 'delivery', area: 'المقطم', batteries: { N: 2 }, devices: {}, idempotencyKey: 'test-idem-movement-1' };
    const opsBefore = (await call('GET', '/api/dashboard', null, token)).data.operations;
    const first = await call('POST', '/api/movements', idemBody, token);
    r = await call('POST', '/api/movements', idemBody, token);
    check('idempotent movement replay returns same record', first.status === 201 && r.status === 201 &&
      r.data.movement.id === first.data.movement.id && r.data.deduped === true, JSON.stringify(r.data));
    const [par1, par2] = await Promise.all([
      call('POST', '/api/movements', { type: 'receipt', area: 'حلوان', batteries: { C: 3 }, devices: {}, idempotencyKey: 'test-idem-parallel-1' }, token),
      call('POST', '/api/movements', { type: 'receipt', area: 'حلوان', batteries: { C: 3 }, devices: {}, idempotencyKey: 'test-idem-parallel-1' }, token),
    ]);
    check('parallel double-submit = one movement', par1.status === 201 && par2.status === 201 &&
      par1.data.movement.id === par2.data.movement.id, `${par1.data.movement?.id} vs ${par2.data.movement?.id}`);
    r = await call('GET', '/api/movements', null, token);
    check('idempotency keys stored once each',
      r.data.movements.filter((m) => m.idempotencyKey === 'test-idem-movement-1').length === 1 &&
      r.data.movements.filter((m) => m.idempotencyKey === 'test-idem-parallel-1').length === 1);
    r = await call('GET', '/api/dashboard', null, token);
    check('dashboard operations grew by 2, not 4', r.data.operations === opsBefore + 2,
      `before=${opsBefore} after=${r.data.operations}`);
    r = await call('POST', '/api/movements', { ...idemBody, batteries: { N: 5 } }, token);
    check('same key + different payload conflicts', r.status === 409 && r.data.error === 'idempotency_conflict');

    // Simulate Ahmed pressing save repeatedly on the SAME form (double-tap
    // landing after the response, ghost taps): same key, incl. force=true
    // from the duplicate-warning confirm path. Still exactly one movement.
    const formBody = { type: 'delivery', area: 'المقطم', batteries: { N: 7 }, devices: {}, idempotencyKey: 'test-one-shot-form-1' };
    const tap1 = await call('POST', '/api/movements', formBody, token);
    const taps = [];
    for (let i = 0; i < 4; i++) taps.push(await call('POST', '/api/movements', formBody, token));
    taps.push(await call('POST', '/api/movements', { ...formBody, force: true }, token));
    r = await call('GET', '/api/movements', null, token);
    check('one form, save pressed 6x (incl. force) = one movement',
      tap1.status === 201 && taps.every((x) => x.status === 201 && x.data.movement.id === tap1.data.movement.id) &&
      r.data.movements.filter((m) => m.idempotencyKey === 'test-one-shot-form-1').length === 1);

    const invBody = { charged: { N: 0, S: 2, Y: 3, C: 12 }, uncharged: { N: 40, S: 45, Y: 11, C: 4 }, idempotencyKey: 'test-idem-inventory-1' };
    const inv1 = await call('POST', '/api/inventory', invBody, token);
    r = await call('POST', '/api/inventory', invBody, token);
    check('idempotent inventory replay', inv1.status === 201 && r.status === 201 &&
      r.data.inventory.id === inv1.data.inventory.id && r.data.deduped === true);
    r = await call('GET', '/api/inventory', null, token);
    check('inventory key stored once', r.data.inventory.filter((i) => i.idempotencyKey === 'test-idem-inventory-1').length === 1);

    const hoBody = { charged: { S: 2 }, uncharged: { N: 1 }, maintDevices: 1, distDevices: 2, receiverName: 'موظف تجريبي', source: 'manual', idempotencyKey: 'test-idem-handover-1' };
    const ho1 = await call('POST', '/api/handovers', hoBody, token);
    r = await call('POST', '/api/handovers', hoBody, token);
    check('idempotent handover replay', ho1.status === 201 && r.status === 201 &&
      r.data.handover.id === ho1.data.handover.id && r.data.deduped === true);
    r = await call('GET', '/api/handovers', null, token);
    check('handover key stored once', r.data.handovers.filter((h) => h.idempotencyKey === 'test-idem-handover-1').length === 1);

    // ----- handover acceptance: only receiver قبول completes it -----
    // Receiver/other are managers so login works at any test time (exempt).
    r = await call('POST', '/api/users', { name: 'مستلم تجريبي', username: 'recv1', pin: '333333', role: 'manager' }, token);
    const recvId = r.data.user.id;
    r = await call('POST', '/api/users', { name: 'شخص آخر', username: 'other1', pin: '444444', role: 'manager' }, token);
    check('create receiver + other users', r.status === 201 && !!recvId);
    const recvTok = (await call('POST', '/api/login', { username: 'recv1', pin: '333333' })).data.token;
    const otherTok = (await call('POST', '/api/login', { username: 'other1', pin: '444444' })).data.token;

    r = await call('POST', '/api/handovers', { charged: { N: 1 }, uncharged: {}, maintDevices: 0, distDevices: 0 }, token);
    check('handover without receiver rejected', r.status === 400 && r.data.error === 'receiver_required', JSON.stringify(r.data));

    r = await call('POST', '/api/handovers', { charged: { N: 10 }, uncharged: { S: 5 }, maintDevices: 2, distDevices: 3, receiverId: recvId, source: 'manual' }, token);
    check('handover created pending', r.status === 201 && r.data.handover.status === 'pending' &&
      r.data.handover.accepted === false && r.data.handover.receiverName === 'مستلم تجريبي');
    const hoAcceptId = r.data.handover.id;

    r = await call('POST', `/api/handovers/${hoAcceptId}/accept`, {}, token);
    check('giver cannot accept own handover', r.status === 403 && r.data.error === 'not_receiver', JSON.stringify(r.data));
    r = await call('POST', `/api/handovers/${hoAcceptId}/accept`, {}, otherTok);
    check('non-receiver cannot accept', r.status === 403 && r.data.error === 'not_receiver');
    r = await call('POST', `/api/handovers/${hoAcceptId}/reject`, { note: 'x' }, otherTok);
    check('non-receiver cannot reject', r.status === 403 && r.data.error === 'not_receiver');

    r = await call('GET', '/api/log', null, token);
    const logPending = r.data.items.find((i) => i.id === hoAcceptId);
    check('log shows pending handover + receiver', !!logPending && logPending.kind === 'handover' &&
      logPending.status === 'pending' && logPending.receiverName === 'مستلم تجريبي' && !logPending.acceptedAt,
      JSON.stringify(logPending));

    r = await call('POST', `/api/handovers/${hoAcceptId}/accept`, {}, recvTok);
    check('receiver accepts -> complete', r.status === 200 && r.data.handover.status === 'accepted' &&
      r.data.handover.accepted === true && r.data.handover.acceptedBy === 'مستلم تجريبي' && !!r.data.handover.acceptedAt,
      JSON.stringify(r.data.handover));
    r = await call('POST', `/api/handovers/${hoAcceptId}/accept`, {}, recvTok);
    check('accept again conflicts', r.status === 409 && r.data.error === 'handover_not_pending' && r.data.status === 'accepted');
    r = await call('POST', `/api/handovers/${hoAcceptId}/reject`, {}, recvTok);
    check('reject after accept conflicts', r.status === 409 && r.data.error === 'handover_not_pending');

    r = await call('GET', '/api/log', null, token);
    const logAccepted = r.data.items.find((i) => i.id === hoAcceptId);
    check('log shows accepted + receiver + time', !!logAccepted && logAccepted.status === 'accepted' &&
      logAccepted.acceptedBy === 'مستلم تجريبي' && !!logAccepted.acceptedAt, JSON.stringify(logAccepted));

    r = await call('POST', '/api/handovers', { charged: { N: 1 }, uncharged: {}, maintDevices: 0, distDevices: 1, receiverId: recvId, source: 'manual' }, token);
    const hoRejectId = r.data.handover.id;
    r = await call('POST', `/api/handovers/${hoRejectId}/reject`, { note: 'الأعداد مش مظبوطة' }, recvTok);
    check('receiver rejects with note', r.status === 200 && r.data.handover.status === 'rejected' &&
      r.data.handover.accepted === false && r.data.handover.rejectedBy === 'مستلم تجريبي' &&
      !!r.data.handover.rejectedAt && r.data.handover.rejectNote === 'الأعداد مش مظبوطة',
      JSON.stringify(r.data.handover));
    r = await call('POST', `/api/handovers/${hoRejectId}/accept`, {}, recvTok);
    check('accept after reject conflicts', r.status === 409 && r.data.error === 'handover_not_pending' && r.data.status === 'rejected');
    r = await call('GET', '/api/log', null, token);
    const logRejected = r.data.items.find((i) => i.id === hoRejectId);
    check('log shows rejected + receiver + time + note', !!logRejected && logRejected.status === 'rejected' &&
      logRejected.rejectedBy === 'مستلم تجريبي' && !!logRejected.rejectedAt &&
      logRejected.rejectNote === 'الأعداد مش مظبوطة', JSON.stringify(logRejected));
    r = await call('GET', '/api/handovers', null, token);
    check('handover list carries statuses',
      r.data.handovers.find((h) => h.id === hoAcceptId)?.status === 'accepted' &&
      r.data.handovers.find((h) => h.id === hoRejectId)?.status === 'rejected');
    const appJsHo = await (await fetch(BASE + '/app.js')).text();
    check('handover acceptance UI present (pending/accept/reject + log chip)',
      appJsHo.includes('pendingAccept') && appJsHo.includes('rejectHandover') &&
      appJsHo.includes('handoverStatusChip') && appJsHo.includes('pendingForYou'));

    // ----- delete movement -----
    r = await call('POST', '/api/movements', { type: 'delivery', area: 'الرحاب', batteries: { Y: 1 }, devices: {} }, token);
    const delId = r.data.movement.id;
    const dashBefore = (await call('GET', '/api/dashboard', null, token)).data;
    r = await call('DELETE', `/api/movements/${delId}`, null, token);
    check('manager deletes own movement', r.status === 200 && r.data.ok === true);
    r = await call('GET', '/api/dashboard', null, token);
    check('dashboard totals drop after delete', r.data.deliveries === dashBefore.deliveries - 1 &&
      r.data.operations === dashBefore.operations - 1, JSON.stringify(r.data));
    r = await call('GET', '/api/log', null, token);
    check('deleted movement gone from log', !r.data.items.some((i) => i.id === delId));
    r = await call('DELETE', `/api/movements/${delId}`, null, token);
    check('delete missing movement 404', r.status === 404);
    r = await call('DELETE', `/api/movements/${deliveryId}`);
    check('delete unauthenticated rejected', r.status === 401);

    const health2 = (await call('GET', '/api/health')).data;
    if (health2.openShifts.length) {
      r = await call('POST', '/api/login', { username: 'emp1', pin: '111111', shift: health2.openShifts[0] });
      const empTok2 = r.data.token;
      r = await call('DELETE', `/api/movements/${deliveryId}`, null, empTok2);
      check('employee cannot delete another user movement', r.status === 403 && r.data.error === 'not_owner', JSON.stringify(r.data));
      r = await call('POST', '/api/movements', { type: 'receipt', area: 'الرحاب', batteries: { S: 1 }, devices: {} }, empTok2);
      const empDelId = r.data.movement.id;
      r = await call('DELETE', `/api/movements/${empDelId}`, null, empTok2);
      check('employee deletes own movement', r.status === 200);
      r = await call('POST', '/api/movements', { type: 'receipt', area: 'الرحاب', batteries: { S: 2 }, devices: {} }, empTok2);
      r = await call('DELETE', `/api/movements/${r.data.movement.id}`, null, token);
      check('manager deletes any movement', r.status === 200);
    } else {
      console.log('SKIP  delete permission checks — no shift open at test time');
    }

    // ----- battery types by area (Ahmed 2026-12-15) -----
    // مصر الجديدة S,Y · المعادي/زهراء C,N · وسط البلد N · المقطم N · حلوان/الرحاب all
    const areaCases = [
      ['مصر الجديدة', { S: 1, Y: 1 }, { N: 1 }, ['S', 'Y']],
      ['المعادي / زهراء', { C: 1, N: 1 }, { S: 1 }, ['C', 'N']],
      ['وسط البلد', { N: 1 }, { C: 1 }, ['N']],
      ['المقطم', { N: 1 }, { Y: 1 }, ['N']],
    ];
    for (const [area, okBatt, badBatt, allowed] of areaCases) {
      r = await call('POST', '/api/movements', { type: 'receipt', area, batteries: badBatt, devices: {} }, token);
      check(`area batteries: ${area} rejects ${Object.keys(badBatt)[0]}`,
        r.status === 400 && r.data.error === 'battery_type_not_allowed' &&
        JSON.stringify(r.data.allowed) === JSON.stringify(allowed) &&
        r.data.disallowed.includes(Object.keys(badBatt)[0]) && !!r.data.message,
        JSON.stringify(r.data));
      r = await call('POST', '/api/movements', { type: 'delivery', area, batteries: badBatt, devices: {} }, token);
      check(`area batteries: ${area} delivery rejects ${Object.keys(badBatt)[0]}`,
        r.status === 400 && r.data.error === 'battery_type_not_allowed');
      r = await call('POST', '/api/movements', { type: 'receipt', area, batteries: okBatt, devices: { n: 1, s: 1, y: 1, c: 1 }, force: true }, token);
      check(`area batteries: ${area} accepts ${Object.keys(okBatt).join('+')} + all device types`,
        r.status === 201, JSON.stringify(r.data));
    }
    for (const area of ['حلوان', 'الرحاب']) {
      r = await call('POST', '/api/movements', { type: 'delivery', area, batteries: { N: 1, S: 1, Y: 1, C: 1 }, devices: {}, force: true }, token);
      check(`area batteries: ${area} accepts all types`, r.status === 201, JSON.stringify(r.data));
    }
    // edit respects the rule too
    r = await call('POST', '/api/movements', { type: 'delivery', area: 'مصر الجديدة', batteries: { S: 2 }, devices: {}, force: true }, token);
    const areaEditId = r.data.movement.id;
    r = await call('PUT', `/api/movements/${areaEditId}`, { area: 'مصر الجديدة', batteries: { N: 2 }, devices: {} }, token);
    check('area batteries: edit to disallowed type rejected',
      r.status === 400 && r.data.error === 'battery_type_not_allowed', JSON.stringify(r.data));
    r = await call('PUT', `/api/movements/${areaEditId}`, { area: 'وسط البلد', batteries: { S: 2 }, devices: {} }, token);
    check('area batteries: edit changing area re-validates',
      r.status === 400 && r.data.error === 'battery_type_not_allowed' &&
      JSON.stringify(r.data.allowed) === JSON.stringify(['N']));
    r = await call('PUT', `/api/movements/${areaEditId}`, { area: 'مصر الجديدة', batteries: { Y: 3 }, devices: {} }, token);
    check('area batteries: edit to allowed type ok', r.status === 200 && r.data.movement.batteries.Y === 3);
    const appJsArea = await (await fetch(BASE + '/app.js')).text();
    check('area batteries UI present (map + filter + hint + error text)',
      appJsArea.includes('AREA_BATTERIES') && appJsArea.includes('applyAreaBatteries') &&
      appJsArea.includes('mv-batt-hint') && appJsArea.includes('battery_type_not_allowed') &&
      appJsArea.includes("'مصر الجديدة': ['S', 'Y']") && appJsArea.includes("'المقطم': ['N']"));

    // ----- maintenance report item filter: بطاريات / أجهزة only -----
    r = await call('POST', '/api/movements', { type: 'maintenance', batteries: { N: 2 }, devices: { n: 1 } }, token);
    check('create maintenance batteries+devices', r.status === 201);
    r = await call('POST', '/api/movements', { type: 'maintenance', batteries: { S: 1 }, devices: {} }, token);
    check('create maintenance batteries only', r.status === 201);
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=maintenance&movement=batteries`, null, token);
    check('maintenance report batteries filter',
      r.data.item === 'batteries' && r.data.summary.maintenanceTotal === 3 &&
      r.data.summary.maintenanceBatteries.N === 2 && r.data.summary.maintenanceBatteries.S === 1 &&
      r.data.summary.operations === 2 &&
      r.data.rows.every((m) => m.type === 'maintenance' &&
        Object.values(m.devices).every((v) => v === 0)),
      JSON.stringify(r.data.summary));
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=maintenance&movement=devices`, null, token);
    check('maintenance report devices filter',
      r.data.item === 'devices' && r.data.summary.maintenanceTotal === 4 &&
      r.data.summary.maintenanceDevices.n === 4 &&
      r.data.summary.operations === 2 &&
      r.data.rows.every((m) => m.type === 'maintenance' &&
        Object.values(m.batteries).every((v) => v === 0)),
      JSON.stringify(r.data.summary));
    // Ahmed 2026-12-20: devices report shows المستلم من فريق الصيانة
    // (count+types only; not in rows, operations unchanged).
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=devices&movement=both`, null, token);
    check('devices report: maintenance summary, not in rows/ops',
      r.data.summary.maintenanceDevices.n === 4 && r.data.summary.maintenanceTotal === 4 &&
      r.data.rows.every((m) => m.type !== 'maintenance') &&
      r.data.summary.operations === r.data.rows.length,
      JSON.stringify(r.data.summary));
    // Ahmed 2026-12-22: maintenance report needs أجهزة وبطاريات together,
    // and batteries/both reports must show maintenance batteries too.
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=maintenance&movement=both`, null, token);
    check('maintenance report both: batteries+devices together',
      r.data.item === 'both' && r.data.summary.maintenanceBatteries.N === 2 &&
      r.data.summary.maintenanceDevices.n === 4 &&
      r.data.summary.maintenanceTotal === r.data.summary.maintenanceBatteries.N + r.data.summary.maintenanceBatteries.S + 4,
      JSON.stringify(r.data.summary));
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=batteries&movement=both`, null, token);
    check('batteries report: maintenance batteries summary, not in rows/ops',
      r.data.summary.maintenanceBatteries.N === 2 && r.data.summary.maintenanceTotal === 3 &&
      r.data.rows.every((m) => m.type !== 'maintenance') &&
      r.data.summary.operations === r.data.rows.length,
      JSON.stringify(r.data.summary));
    const appJs = await (await fetch(BASE + '/app.js')).text();
    check('reports UI: maintenance item filter present',
      appJs.includes('applyReportType') && appJs.includes("value=\"batteries\"") &&
      appJs.includes("value=\"devices\"") && appJs.includes('itemBatteries'));

    // ----- report area filter: منطقة الحركة (four warehouses) -----
    const areaQ = (a) => `/api/report?from=${from}&to=${to}&type=both&movement=both&area=${encodeURIComponent(a)}`;
    const beforeMG = (await call('GET', areaQ('مصر الجديدة'), null, token)).data;
    const beforeMok = (await call('GET', areaQ('المقطم'), null, token)).data;
    r = await call('POST', '/api/movements', { type: 'receipt', area: 'مصر الجديدة', batteries: { S: 7 }, devices: {}, force: true }, token);
    check('report area: create Masr El Gedida receipt', r.status === 201);
    r = await call('POST', '/api/movements', { type: 'delivery', area: 'مصر الجديدة', batteries: { Y: 3 }, devices: { y: 2 }, force: true }, token);
    check('report area: create Masr El Gedida delivery', r.status === 201);
    r = await call('GET', areaQ('مصر الجديدة'), null, token);
    check('report area filter: totals only that warehouse',
      r.data.area === 'مصر الجديدة' &&
      r.data.summary.receiptTotal === beforeMG.summary.receiptTotal + 7 &&
      r.data.summary.deliveryTotal === beforeMG.summary.deliveryTotal + 5 &&
      r.data.summary.operations === beforeMG.summary.operations + 2 &&
      r.data.rows.every((m) => m.area === 'مصر الجديدة') &&
      r.data.analytics.byArea.length === 1 && r.data.analytics.byArea[0].area === 'مصر الجديدة',
      JSON.stringify(r.data.summary));
    r = await call('GET', areaQ('المقطم'), null, token);
    check('report area filter: other warehouse unchanged',
      r.data.area === 'المقطم' && r.data.summary.operations === beforeMok.summary.operations &&
      r.data.rows.every((m) => m.area === 'المقطم'));
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=both&movement=both&area=${encodeURIComponent('حلوان')}`, null, token);
    check('report area filter: non-listed area ignored (all)', r.data.area === null && r.data.analytics.byArea.length > 1);
    check('reports UI: movement area dropdown with four warehouses',
      appJs.includes('rp-area') && appJs.includes('movementArea') &&
      appJs.includes('منطقة الحركة') && appJs.includes('warehouseLabel') &&
      appJs.includes("REPORT_AREAS = ['وسط البلد', 'المعادي / زهراء', 'مصر الجديدة', 'المقطم']") &&
      appJs.includes('allAreas'));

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


    // ----- edit/delete inventory + handover -----
    r = await call('POST', '/api/inventory', { charged: { N: 1, S: 2 }, uncharged: { Y: 3 } }, token);
    const invEditId = r.data.inventory.id;
    const invCreatedAt = r.data.inventory.createdAt;
    check('inventory for edit created (total 6)', r.status === 201 && r.data.inventory.total === 6);
    r = await call('PUT', `/api/inventory/${invEditId}`, { charged: { N: 4, S: 2 }, uncharged: { Y: 3, C: 1 } }, token);
    check('edit inventory counts/total, createdAt kept', r.status === 200 &&
      r.data.inventory.total === 10 && r.data.inventory.charged.N === 4 &&
      r.data.inventory.createdAt === invCreatedAt && !!r.data.inventory.editedAt,
      JSON.stringify(r.data.inventory));
    r = await call('GET', '/api/dashboard', null, token);
    check('dashboard latest inventory reflects edit', r.data.latestInventory.total === 10 &&
      r.data.latestInventory.charged === 6 && r.data.latestInventory.uncharged === 4, JSON.stringify(r.data.latestInventory));
    r = await call('GET', `/api/report?from=${from}&to=${to}&type=inventory`, null, token);
    check('inventory report reflects edit', r.data.latest.id === invEditId && r.data.latest.total === 10);
    r = await call('PUT', '/api/inventory/nope123', { charged: {}, uncharged: {} }, token);
    check('edit missing inventory 404', r.status === 404);
    r = await call('PUT', `/api/inventory/${invEditId}`, { charged: {}, uncharged: {} });
    check('edit inventory unauthenticated rejected', r.status === 401);
    // manager edits any inventory (recv1 is manager-role, not the owner)
    r = await call('PUT', `/api/inventory/${invEditId}`, { charged: { N: 5, S: 2 }, uncharged: { Y: 3, C: 1 } }, recvTok);
    check('manager edits any inventory', r.status === 200 && r.data.inventory.total === 11 &&
      r.data.inventory.editedByName === 'مستلم تجريبي');
    r = await call('DELETE', `/api/inventory/${invEditId}`, null, token);
    check('delete inventory', r.status === 200 && r.data.ok === true);
    r = await call('GET', '/api/inventory', null, token);
    check('deleted inventory gone, latest falls back', !r.data.inventory.some((i) => i.id === invEditId) &&
      r.data.latest.id !== invEditId);
    r = await call('GET', '/api/log', null, token);
    check('deleted inventory gone from log', !r.data.items.some((i) => i.id === invEditId));
    r = await call('DELETE', `/api/inventory/${invEditId}`, null, token);
    check('delete missing inventory 404', r.status === 404);

    // handover edit: notes-only keeps acceptance; counts change resets to pending
    r = await call('PUT', `/api/handovers/${hoAcceptId}`,
      { charged: { N: 10 }, uncharged: { S: 5 }, maintDevices: 2, distDevices: 3, receiverId: recvId, source: 'manual', notes: 'ملحوظة' }, token);
    check('handover notes-only edit keeps accepted status', r.status === 200 &&
      r.data.handover.status === 'accepted' && r.data.resetToPending === false &&
      r.data.handover.notes === 'ملحوظة' && !!r.data.handover.editedAt, JSON.stringify(r.data.handover));
    r = await call('PUT', `/api/handovers/${hoAcceptId}`,
      { charged: { N: 11 }, uncharged: { S: 5 }, maintDevices: 2, distDevices: 3, receiverId: recvId, source: 'manual', notes: 'ملحوظة' }, token);
    check('handover counts edit resets to pending', r.status === 200 &&
      r.data.handover.status === 'pending' && r.data.handover.accepted === false &&
      r.data.resetToPending === true && !r.data.handover.acceptedBy && !r.data.handover.acceptedAt &&
      r.data.handover.batteryTotal === 16, JSON.stringify(r.data.handover));
    r = await call('GET', '/api/log', null, token);
    const logReset = r.data.items.find((i) => i.id === hoAcceptId);
    check('log shows reset pending + edited + counts for prefill', !!logReset &&
      logReset.status === 'pending' && !!logReset.editedAt && logReset.charged.N === 11);
    r = await call('POST', `/api/handovers/${hoAcceptId}/accept`, {}, recvTok);
    check('receiver re-accepts after edit reset', r.status === 200 && r.data.handover.status === 'accepted');
    // receiver change also resets
    const otherUser = (await call('GET', '/api/users', null, token)).data.users.find((u) => u.username === 'other1');
    r = await call('PUT', `/api/handovers/${hoAcceptId}`,
      { charged: { N: 11 }, uncharged: { S: 5 }, maintDevices: 2, distDevices: 3, receiverId: otherUser.id, source: 'manual' }, token);
    check('handover receiver change resets to pending', r.status === 200 &&
      r.data.handover.status === 'pending' && r.data.resetToPending === true &&
      r.data.handover.receiverName === 'شخص آخر');
    r = await call('POST', `/api/handovers/${hoAcceptId}/accept`, {}, recvTok);
    check('old receiver cannot accept after receiver change', r.status === 403 && r.data.error === 'not_receiver');
    r = await call('POST', `/api/handovers/${hoAcceptId}/accept`, {}, otherTok);
    check('new receiver accepts', r.status === 200 && r.data.handover.status === 'accepted');
    r = await call('PUT', `/api/handovers/${hoAcceptId}`,
      { charged: { N: 11 }, uncharged: { S: 5 }, maintDevices: 2, distDevices: 3, receiverId: (await call('GET', '/api/me', null, token)).data.user.id }, token);
    check('handover edit receiver=giver rejected', r.status === 400 && r.data.error === 'receiver_same_as_giver');
    r = await call('PUT', '/api/handovers/nope123', { charged: {}, uncharged: {}, receiverId: recvId }, token);
    check('edit missing handover 404', r.status === 404);
    r = await call('DELETE', `/api/handovers/${hoAcceptId}`);
    check('delete handover unauthenticated rejected', r.status === 401);
    // manager deletes any handover (rejected one)
    r = await call('DELETE', `/api/handovers/${hoRejectId}`, null, recvTok);
    check('manager deletes any handover', r.status === 200);
    r = await call('GET', '/api/handovers', null, token);
    check('deleted handover gone from list', !r.data.handovers.some((h) => h.id === hoRejectId));
    r = await call('GET', '/api/log', null, token);
    check('deleted handover gone from log', !r.data.items.some((i) => i.id === hoRejectId));
    r = await call('DELETE', `/api/handovers/${hoRejectId}`, null, token);
    check('delete missing handover 404', r.status === 404);

    const health3 = (await call('GET', '/api/health')).data;
    if (health3.openShifts.length) {
      // location was set above; employee at warehouse coords
      r = await call('POST', '/api/login', { username: 'emp1', pin: '111111', shift: health3.openShifts[0], coords: { lat: 30.0501, lng: 31.2401 } });
      const empTok3 = r.data.token;
      check('employee login for inventory/handover permission checks', r.status === 200, JSON.stringify(r.data));
      const mgrInvId = (await call('GET', '/api/inventory', null, token)).data.latest.id;
      r = await call('PUT', `/api/inventory/${mgrInvId}`, { charged: { N: 1 }, uncharged: {} }, empTok3);
      check('employee cannot edit another user inventory', r.status === 403 && r.data.error === 'not_owner', JSON.stringify(r.data));
      r = await call('DELETE', `/api/inventory/${mgrInvId}`, null, empTok3);
      check('employee cannot delete another user inventory', r.status === 403 && r.data.error === 'not_owner');
      r = await call('PUT', `/api/handovers/${hoAcceptId}`,
        { charged: { N: 1 }, uncharged: {}, maintDevices: 0, distDevices: 0, receiverId: recvId }, empTok3);
      check('employee cannot edit another user handover', r.status === 403 && r.data.error === 'not_owner', JSON.stringify(r.data));
      r = await call('DELETE', `/api/handovers/${hoAcceptId}`, null, empTok3);
      check('employee cannot delete another user handover', r.status === 403 && r.data.error === 'not_owner');
      r = await call('POST', '/api/inventory', { charged: { N: 2 }, uncharged: {} }, empTok3);
      const empInvId = r.data.inventory.id;
      r = await call('PUT', `/api/inventory/${empInvId}`, { charged: { N: 3 }, uncharged: {} }, empTok3);
      check('employee edits own inventory', r.status === 200 && r.data.inventory.total === 3);
      r = await call('DELETE', `/api/inventory/${empInvId}`, null, empTok3);
      check('employee deletes own inventory', r.status === 200);
      r = await call('POST', '/api/handovers', { charged: { N: 2 }, uncharged: {}, maintDevices: 1, distDevices: 0, receiverId: recvId }, empTok3);
      const empHoId = r.data.handover.id;
      r = await call('PUT', `/api/handovers/${empHoId}`,
        { charged: { N: 4 }, uncharged: {}, maintDevices: 1, distDevices: 0, receiverId: recvId }, empTok3);
      check('employee edits own handover', r.status === 200 && r.data.handover.batteryTotal === 4);
      r = await call('DELETE', `/api/handovers/${empHoId}`, null, empTok3);
      check('employee deletes own handover', r.status === 200);
    } else {
      console.log('SKIP  inventory/handover employee permission checks — no shift open at test time');
    }
    const appJsEdit = await (await fetch(BASE + '/app.js')).text();
    check('inventory+handover edit/delete UI present (ar/en)',
      appJsEdit.includes('editInventory') && appJsEdit.includes('deleteInventory') &&
      appJsEdit.includes('editHandover') && appJsEdit.includes('deleteHandover') &&
      appJsEdit.includes('تعديل الجرد') && appJsEdit.includes('Edit shift handover') &&
      appJsEdit.includes('confirmDeleteInventory') && appJsEdit.includes('confirmDeleteHandover') &&
      appJsEdit.includes('handoverResetPending'));

    // ----- active users (manager only) -----
    r = await call('GET', '/api/active-users', null, token);
    check('active users: manager sees signed-in users with login + last activity',
      r.status === 200 && r.data.count >= 1 &&
      r.data.active.every((u) => u.name && u.role && u.loginAt && u.lastSeenAt) &&
      !JSON.stringify(r.data).includes('pinHash'),
      JSON.stringify(r.data).slice(0, 200));
    const appJsActive = await (await fetch(BASE + '/app.js')).text();
    check('active users UI present (drawer + screen + ar/en)',
      appJsActive.includes('showActiveUsers') && appJsActive.includes('activeUsers') &&
      appJsActive.includes('المسجلين دخول دلوقتي') && appJsActive.includes('Signed in now') &&
      appJsActive.includes('toggleActiveMovements') && appJsActive.includes('movementsToday'));
    check('active users: movements executed today per user',
      r.data.active.every((u) => typeof u.movementsCount === 'number' && Array.isArray(u.movementsToday)) &&
      r.data.active.some((u) => u.movementsCount > 0 &&
        u.movementsToday.every((m) => m.type && m.createdAt && m.batteries && m.devices)));

    // One-shot save forms in the frontend: after success the button stays
    // disabled and the idempotency key is NOT rotated on the filled form
    // (rotating it made any extra tap create a second identical movement).
    const appJsSave = await (await fetch(BASE + '/app.js')).text();
    check('movement form is one-shot after save (guard + no key rotation)',
      appJsSave.includes('movementSaved') &&
      appJsSave.includes('if (savingMovement || movementSaved) return') &&
      !appJsSave.includes('movementIdemKey = newIdemKey(); // next deliberate') &&
      appJsSave.includes('newMovement') && appJsSave.includes('تسجيل حركة جديدة'));
    check('handover form is one-shot after save',
      appJsSave.includes('if (savingHandover || handoverSaved) return'));
    const swJs = await (await fetch(BASE + '/sw.js')).text();
    const indexHtml = await (await fetch(BASE + '/')).text();
    check('cache-busted shell (SW v19 + versioned app.js)',
      swJs.includes('rabbit-hub-v33-20261224-4') && /app\.js\?v=/.test(indexHtml) && /app\.js\?v=/.test(swJs));

    // ----- shift filter: الكل / صباحي / مسائي / ليلي (Ahmed, 2026-12-15) -----
    // Manager token is a morning-shift session; add an evening movement via
    // a second manager session so morning/evening separation is real.
    const dashAll0 = (await call('GET', '/api/dashboard?shift=all', null, token)).data;
    const dashMorning0 = (await call('GET', '/api/dashboard?shift=morning', null, token)).data;
    const eveTok = (await call('POST', '/api/login', { username: 'ahmed', pin: '123456', shift: 'evening' })).data.token;
    r = await call('POST', '/api/movements', { type: 'receipt', area: 'المقطم', batteries: { N: 10 }, devices: {} }, eveTok);
    check('shift filter setup: evening movement recorded', r.status === 201 && r.data.movement.shift === 'evening', JSON.stringify(r.data));
    const eveMvId = r.data.movement.id;
    const dashMorning = (await call('GET', '/api/dashboard?shift=morning', null, token)).data;
    const dashEvening = (await call('GET', '/api/dashboard?shift=evening', null, token)).data;
    const dashAll = (await call('GET', '/api/dashboard?shift=all', null, token)).data;
    check('shift filter: morning numbers unchanged by evening movement',
      dashMorning.receipts === dashMorning0.receipts && dashMorning.operations === dashMorning0.operations,
      JSON.stringify({ dashMorning, dashMorning0 }));
    check('shift filter: evening numbers include only evening',
      dashEvening.receipts >= 10 && dashEvening.shift === 'evening', JSON.stringify(dashEvening));
    check('shift filter: الكل sums whole day',
      dashAll.receipts === dashAll0.receipts + 10 && dashAll.operations === dashAll0.operations + 1 &&
      dashAll.receipts === dashMorning.receipts + dashEvening.receipts +
        (await call('GET', '/api/dashboard?shift=night', null, token)).data.receipts,
      JSON.stringify({ dashAll, dashMorning, dashEvening }));
    const logEvening = (await call('GET', '/api/log?shift=evening', null, token)).data;
    check('shift filter: log evening only today evening records',
      logEvening.items.some((i) => i.id === eveMvId) &&
      logEvening.items.every((i) => i.shift === 'evening'),
      JSON.stringify(logEvening.items.map((i) => [i.kind, i.shift])));
    const logMorning = (await call('GET', '/api/log?shift=morning', null, token)).data;
    check('shift filter: log morning excludes evening movement',
      !logMorning.items.some((i) => i.id === eveMvId) &&
      logMorning.items.every((i) => i.shift === 'morning'));
    const logAll = (await call('GET', '/api/log?shift=all', null, token)).data;
    check('shift filter: log الكل includes everything',
      logAll.items.some((i) => i.id === eveMvId) && logAll.items.length >= logEvening.items.length);
    const appJsShift = await (await fetch(BASE + '/app.js')).text();
    check('shift filter UI present on home/dashboard/log (ar/en)',
      appJsShift.includes('shiftFilterRow') && appJsShift.includes('setShiftFilter') &&
      appJsShift.includes('allShifts') && appJsShift.includes('الكل') && appJsShift.includes('All') &&
      appJsShift.includes("shiftFilterRow('home')") && appJsShift.includes("shiftFilterRow('dashboard')") &&
      appJsShift.includes("shiftFilterRow('log')") && appJsShift.includes('statLabel'));

    // Regression (Ahmed, 2026-12-19): the shift selector is VIEW ONLY.
    // Viewing another shift (ليلي while actually on the open shift) must
    // not stamp new movements with the viewed shift; the server stamps
    // the actual open shift by Cairo time and ignores any client-sent
    // shift/viewShift/shiftFilter. The selector still filters logs.
    const healthView = (await call('GET', '/api/health')).data;
    const recShift = healthView.openShifts[0];
    const viewShift = ['morning', 'evening', 'night'].find((x) => x !== recShift);
    const viewTok = (await call('POST', '/api/login',
      { username: 'ahmed', pin: '123456', shift: recShift })).data.token;
    r = await call('POST', '/api/movements',
      { type: 'receipt', area: 'حلوان', batteries: { N: 1 }, devices: {}, force: true,
        shift: viewShift, viewShift, shiftFilter: viewShift }, viewTok);
    check('view-only selector: movement stamped with open shift, not viewed shift',
      r.status === 201 && r.data.movement.shift === recShift && r.data.movement.shift !== viewShift,
      JSON.stringify({ recShift, viewShift, got: r.data.movement && r.data.movement.shift }));
    const viewMvId = r.data.movement.id;
    const logView = (await call('GET', '/api/log?shift=' + viewShift, null, token)).data;
    const logRec = (await call('GET', '/api/log?shift=' + recShift, null, token)).data;
    check('view-only selector: log filter still filters by viewed shift',
      !logView.items.some((i) => i.id === viewMvId) &&
      logRec.items.some((i) => i.id === viewMvId) &&
      logView.items.every((i) => i.shift === viewShift));
    check('view-only selector: frontend setShiftFilter touches filter state only',
      appJsShift.includes('window.setShiftFilter = (v, screen) => { state.shiftFilter = v; render(screen); }') &&
      appJsShift.includes('VIEW ONLY'));


    // ----- WhatsApp group link per area (Ahmed, 2026-12-15) -----
    r = await call('POST', '/api/settings/whatsapp-groups',
      { whatsappGroups: { 'مصر الجديدة': 'https://chat.whatsapp.com/AbCdEfGh12345678', 'المقطم': 'wa.me/201012345678' } }, token);
    check('whatsapp groups: manager saves group + wa.me self-test links',
      r.status === 200 && r.data.whatsappGroups['مصر الجديدة'] === 'https://chat.whatsapp.com/AbCdEfGh12345678' &&
      r.data.whatsappGroups['المقطم'] === 'https://wa.me/201012345678', JSON.stringify(r.data));
    r = await call('POST', '/api/settings/whatsapp-groups',
      { whatsappGroups: { 'وسط البلد': 'https://example.com/group' } }, token);
    check('whatsapp groups: invalid link rejected with area',
      r.status === 400 && r.data.error === 'invalid_whatsapp_link' && r.data.area === 'وسط البلد', JSON.stringify(r.data));
    r = await call('GET', '/api/settings/whatsapp-groups', null, token);
    check('whatsapp groups: manager reads saved links, invalid one not stored',
      r.status === 200 && r.data.whatsappGroups['مصر الجديدة'] && !r.data.whatsappGroups['وسط البلد'], JSON.stringify(r.data));
    r = await call('GET', '/api/me', null, token);
    check('whatsapp groups: exposed via /me for notify flow',
      r.data.whatsappGroups && r.data.whatsappGroups['المقطم'] === 'https://wa.me/201012345678', JSON.stringify(r.data.whatsappGroups));
    r = await call('POST', '/api/movements',
      { type: 'delivery', area: 'مصر الجديدة', batteries: { S: 3 }, devices: {}, force: true }, token);
    check('whatsapp groups: movement save returns area group link',
      r.status === 201 && r.data.whatsappGroup === 'https://chat.whatsapp.com/AbCdEfGh12345678', JSON.stringify(r.data));
    r = await call('POST', '/api/movements',
      { type: 'delivery', area: 'حلوان', batteries: { N: 1 }, devices: {}, force: true }, token);
    check('whatsapp groups: area without link returns null (share fallback)',
      r.status === 201 && r.data.whatsappGroup === null, JSON.stringify(r.data));
    const healthWa = (await call('GET', '/api/health')).data;
    if (healthWa.openShifts.length) {
      const empWa = await call('POST', '/api/login', { username: 'emp1', pin: '111111', shift: healthWa.openShifts[0], coords: { lat: 30.0501, lng: 31.2401 } });
      if (empWa.status === 200) {
        r = await call('POST', '/api/settings/whatsapp-groups', { whatsappGroups: { 'المقطم': '' } }, empWa.data.token);
        check('whatsapp groups: employee cannot change links', r.status === 403, JSON.stringify(r.data));
        r = await call('GET', '/api/settings/whatsapp-groups', null, empWa.data.token);
        check('whatsapp groups: employee cannot open settings', r.status === 403, JSON.stringify(r.data));
      }
    }
    r = await call('POST', '/api/settings/whatsapp-groups', { whatsappGroups: { 'المقطم': '' } }, token);
    check('whatsapp groups: empty value clears link, others kept',
      r.status === 200 && !r.data.whatsappGroups['المقطم'] && !!r.data.whatsappGroups['مصر الجديدة'], JSON.stringify(r.data));
    const appJsWa = await (await fetch(BASE + '/app.js')).text();
    check('whatsapp groups UI present (ar/en, notify copies + opens group)',
      appJsWa.includes('روابط جروبات الواتساب') && appJsWa.includes('WhatsApp group links') &&
      appJsWa.includes('تبليغ على جروب المخزن') && appJsWa.includes('notifyGroup') &&
      appJsWa.includes('showWhatsappGroups') && appJsWa.includes('_lastGroupLink') &&
      appJsWa.includes('pasteInGroup'));
    check('report export: manual canvas PNG (no foreignObject taint), image share + PNG download fallback, real PDF',
      appJsWa.includes('reportCanvas') && appJsWa.includes("canvasBlob(reportCanvas(), 'image/png')") &&
      !appJsWa.includes('<foreignObject') &&
      appJsWa.includes('navigator.canShare({ files: [file] })') &&
      appJsWa.includes("saveBlob(blob, reportName('png')); toast(t('download'));") &&
      appJsWa.includes("type: 'application/pdf'") && appJsWa.includes('downloadReportPdf()'));
    check('notify without copying: second button via share sheet, both options kept (ar/en)',
      appJsWa.includes('تبليغ من غير نسخ') && appJsWa.includes('Notify without copying') &&
      appJsWa.includes('notifyNoCopy') && appJsWa.includes('window.notifyShare') &&
      appJsWa.includes('navigator.share({ text: window._lastMsg })') &&
      appJsWa.includes("notifyShare('${mvId}', this)") &&
      appJsWa.includes("notifyShare('', this)") &&
      appJsWa.includes('notifyWhatsapp') && appJsWa.includes('AbortError'));


    // ----- shift-start + maintenance direction + reconciliation -----
    // Baseline from the evening log: earlier tests may also land in the
    // evening shift depending on the time of day the suite runs, so derive
    // expected numbers instead of hard-coding them.
    const baseLog = (await call('GET', '/api/log?shift=evening', null, token)).data;
    const baseSum = (kind, dir, k) => baseLog.items
      .filter((i) => i.kind === kind && (dir === null || (i.direction || 'from') === dir))
      .reduce((a, i) => a + (Number((i.batteries || {})[k]) || 0), 0);
    const baseTot = (kind, dir) => ['N', 'S', 'Y', 'C'].reduce((a, k) => a + baseSum(kind, dir, k), 0);
    const baseReceipts = baseTot('receipt', null), baseDeliveries = baseTot('delivery', null);
    const baseMaintIn = baseTot('maintenance', 'from'), baseMaintOut = baseTot('maintenance', 'to');
    const expType = (k, opening) => opening + baseSum('receipt', null, k) +
      baseSum('maintenance', 'from', k) + (k === 'N' ? 5 : 0) -
      baseSum('delivery', null, k) - (k === 'N' ? 60 : 0) -
      baseSum('maintenance', 'to', k) - (k === 'N' ? 3 : 0);
    const expN = expType('N', 150), expS = expType('S', 40), expY = expType('Y', 20), expC = expType('C', 13);
    const expTotal = expN + expS + expY + expC;
    r = await call('POST', '/api/shift-starts',
      { batteries: { N: 150, S: 40, Y: 20, C: 13 }, maintDevices: 11, distDevices: 23, idempotencyKey: 'ss-test-key-0001' }, eveTok);
    check('shift-start: save opening counts', r.status === 201 &&
      r.data.shiftStart.batteries.N === 150 && r.data.shiftStart.batteries.S === 40 && r.data.shiftStart.batteries.Y === 20 && r.data.shiftStart.batteries.C === 13 && r.data.shiftStart.batteryTotal === 223 && r.data.shiftStart.maintDevices === 11 &&
      r.data.shiftStart.distDevices === 23 && r.data.shiftStart.shift === 'evening', JSON.stringify(r.data));
    const ssId = r.data.shiftStart.id;
    r = await call('POST', '/api/shift-starts',
      { batteries: { N: 150, S: 40, Y: 20, C: 13 }, maintDevices: 11, distDevices: 23, idempotencyKey: 'ss-test-key-0001' }, eveTok);
    check('shift-start: idempotent replay dedupes', r.status === 201 && r.data.deduped === true && r.data.shiftStart.id === ssId);
    r = await call('POST', '/api/shift-starts',
      { batteries: { N: 999 }, maintDevices: 11, distDevices: 23, idempotencyKey: 'ss-test-key-0001' }, eveTok);
    check('shift-start: idempotency conflict rejected', r.status === 409 && r.data.error === 'idempotency_conflict');
    r = await call('POST', '/api/movements',
      { type: 'maintenance', direction: 'to', batteries: { N: 3 }, devices: {}, force: true }, eveTok);
    check('maintenance direction: sent TO maintenance stored', r.status === 201 && r.data.movement.direction === 'to', JSON.stringify(r.data));
    const maintOutId = r.data.movement.id;
    r = await call('POST', '/api/movements',
      { type: 'maintenance', direction: 'from', batteries: { N: 5 }, devices: {}, force: true }, eveTok);
    check('maintenance direction: received FROM maintenance stored', r.status === 201 && r.data.movement.direction === 'from');
    r = await call('POST', '/api/movements',
      { type: 'delivery', area: 'المقطم', batteries: { N: 60 }, devices: {}, force: true }, eveTok);
    check('reconciliation setup: evening delivery 60N', r.status === 201);
    r = await call('POST', '/api/inventory', { charged: { N: expTotal }, uncharged: {} }, eveTok);
    check('reconciliation setup: inventory = expected total', r.status === 201 && r.data.inventory.total === expTotal);
    r = await call('GET', '/api/reconciliation?shift=evening', null, token);
    check('reconciliation: matched (مطابق)', r.data.status === 'matched' && r.data.expected === expTotal &&
      r.data.actual === expTotal && r.data.diff === 0 && r.data.openingBatteries === 223 &&
      r.data.receiptBatteries === baseReceipts && r.data.maintInBatteries === baseMaintIn + 5 &&
      r.data.deliveryBatteries === baseDeliveries + 60 && r.data.maintOutBatteries === baseMaintOut + 3, JSON.stringify(r.data));
    check('reconciliation by type: expected per type, actual all in N',
      r.data.byType && r.data.typesUnknown === false &&
      r.data.byType.N.opening === 150 && r.data.byType.N.expected === expN &&
      r.data.byType.N.actual === expTotal && r.data.byType.N.diff === expTotal - expN &&
      r.data.byType.S.expected === expS && r.data.byType.S.actual === 0 &&
      r.data.byType.S.diff === -expS &&
      r.data.byType.Y.expected === expY && r.data.byType.Y.diff === -expY &&
      r.data.byType.C.expected === expC && r.data.byType.C.diff === -expC,
      JSON.stringify(r.data.byType));
    r = await call('POST', '/api/inventory', { charged: { N: expTotal - 5 }, uncharged: {} }, eveTok);
    r = await call('GET', '/api/reconciliation?shift=evening', null, token);
    check('reconciliation: shortage (عجز 5)', r.data.status === 'shortage' && r.data.diff === -5, JSON.stringify(r.data));
    r = await call('POST', '/api/inventory', { charged: { N: expTotal + 5 }, uncharged: {} }, eveTok);
    r = await call('GET', '/api/reconciliation?shift=evening', null, token);
    check('reconciliation: surplus (زيادة 5)', r.data.status === 'surplus' && r.data.diff === 5, JSON.stringify(r.data));
    r = await call('POST', '/api/inventory', { charged: { N: expN - 2, S: expS }, uncharged: { N: 2, Y: expY, C: expC } }, eveTok);
    r = await call('GET', '/api/reconciliation?shift=evening', null, token);
    check('reconciliation by type: all types matched (charged+uncharged summed)',
      r.data.status === 'matched' && ['N', 'S', 'Y', 'C'].every((k) =>
        r.data.byType[k].status === 'matched' && r.data.byType[k].diff === 0 &&
        r.data.byType[k].actual === r.data.byType[k].expected),
      JSON.stringify(r.data.byType));
    r = await call('GET', '/api/reconciliation?shift=night', null, token);
    check('reconciliation: night scope has no shift-start', r.data.status === 'no_shift_start' && r.data.opening === null, JSON.stringify(r.data));
    r = await call('PUT', '/api/shift-starts/' + ssId,
      { batteries: { N: 151, S: 40, Y: 20, C: 13 }, maintDevices: 11, distDevices: 23 }, token);
    check('shift-start: edit opening counts', r.status === 200 && r.data.shiftStart.batteryTotal === 224 && r.data.shiftStart.batteries.N === 151 && !!r.data.shiftStart.editedAt);
    r = await call('GET', '/api/reconciliation?shift=evening', null, token);
    check('reconciliation: edit flows into expected', r.data.expected === expTotal + 1 && r.data.diff === -1 && r.data.byType.N.expected === expN + 1 && r.data.byType.N.diff === -1, JSON.stringify(r.data));
    const logEve2 = (await call('GET', '/api/log?shift=evening', null, token)).data;
    check('log: shift-start + maintenance direction in timeline',
      logEve2.items.some((i) => i.kind === 'shift-start' && i.id === ssId && i.batteryTotal === 224 && i.batteries.N === 151) &&
      logEve2.items.some((i) => i.id === maintOutId && i.kind === 'maintenance' && i.direction === 'to'),
      JSON.stringify(logEve2.items.map((i) => [i.kind, i.direction])));
    check('receipt/delivery log scoping: evening log filters by kind+shift',
      logEve2.items.filter((i) => i.kind === 'receipt').every((i) => i.shift === 'evening') &&
      logEve2.items.filter((i) => i.kind === 'delivery').every((i) => i.shift === 'evening') &&
      logEve2.items.some((i) => i.kind === 'receipt') && logEve2.items.some((i) => i.kind === 'delivery'));
    const dashEve2 = (await call('GET', '/api/dashboard?shift=evening', null, token)).data;
    check('dashboard: maintenance from/to split, maintenance stays received-from',
      dashEve2.maintenance === baseMaintIn + 5 && dashEve2.maintenanceOut === baseMaintOut + 3 &&
      dashEve2.maintenanceOutBatteries === baseMaintOut + 3, JSON.stringify(dashEve2));
    r = await call('GET', `/api/report?from=${from}&to=${new Date(Date.now() + 3600e3).toISOString()}&type=maintenance&movement=batteries`, null, token);
    check('report: maintenance out summary separate',
      r.data.summary.maintenanceOutBatteries.N >= 3 && r.data.summary.maintenanceOutTotal >= 3,
      JSON.stringify(r.data.summary));
    // Regression (Ahmed, 2026-12-17): devices must NEVER enter
    // reconciliation. Device-only movements (incl. y devices) in every
    // direction leave total + by-type equation untouched.
    for (const mv of [
      { type: 'receipt', area: 'حلوان', batteries: {}, devices: { y: 3, n: 7 }, force: true },
      { type: 'delivery', area: 'حلوان', batteries: {}, devices: { y: 2, s: 4 }, force: true },
      { type: 'maintenance', direction: 'from', batteries: {}, devices: { y: 4 }, force: true },
      { type: 'maintenance', direction: 'to', batteries: {}, devices: { y: 1, c: 2 }, force: true },
    ]) {
      r = await call('POST', '/api/movements', mv, eveTok);
      check('reconciliation regression setup: device-only ' + mv.type + (mv.direction || ''), r.status === 201, JSON.stringify(r.data));
    }
    r = await call('GET', '/api/reconciliation?shift=evening', null, token);
    check('reconciliation: devices excluded, batteries only (total + by type)',
      r.data.expected === expTotal + 1 && r.data.diff === -1 &&
      r.data.receiptBatteries === baseReceipts && r.data.deliveryBatteries === baseDeliveries + 60 &&
      r.data.maintInBatteries === baseMaintIn + 5 && r.data.maintOutBatteries === baseMaintOut + 3 &&
      r.data.openingBatteries === 224 && r.data.actual === expTotal &&
      r.data.byType.Y.opening === 20 && r.data.byType.Y.receipts === baseSum('receipt', null, 'Y') &&
      r.data.byType.Y.deliveries === baseSum('delivery', null, 'Y') &&
      r.data.byType.Y.expected === expY,
      JSON.stringify(r.data));
    r = await call('DELETE', '/api/shift-starts/' + ssId, null, token);
    check('shift-start: delete', r.status === 200);
    r = await call('GET', '/api/shift-starts', null, token);
    check('shift-start: deleted record gone from list', !r.data.shiftStarts.some((x) => x.id === ssId));
    // Legacy numeric batteries still accepted as total-only, reconciliation uses it.
    r = await call('POST', '/api/shift-starts',
      { batteries: 50, maintDevices: 1, distDevices: 2, idempotencyKey: 'ss-legacy-key-01' }, eveTok);
    const legacyId = r.data.shiftStart && r.data.shiftStart.id;
    check('shift-start legacy: numeric total kept, types empty',
      r.status === 201 && r.data.shiftStart.batteryTotal === 50 &&
      r.data.shiftStart.batteriesLegacy === 50 && r.data.shiftStart.batteries.N === 0, JSON.stringify(r.data));
    r = await call('GET', '/api/reconciliation?shift=evening', null, token);
    check('reconciliation: legacy opening total used, types unknown', r.data.openingBatteries === 50 && r.data.byType === null && r.data.typesUnknown === true, JSON.stringify(r.data));
    r = await call('DELETE', '/api/shift-starts/' + legacyId, null, token);
    check('shift-start legacy: cleanup delete', r.status === 200);
    // Reconciliation inventory scope (Ahmed, 2026-12-17): only the
    // selected shift's inventory from today counts. A newer morning
    // inventory must not be compared against the evening shift.
    r = await call('POST', '/api/shift-starts',
      { batteries: { N: 241 }, maintDevices: 0, distDevices: 0, idempotencyKey: 'ss-scope-key-001' }, eveTok);
    const scopeSsId = r.data.shiftStart.id;
    // Delete today's evening inventories is not possible in bulk; instead
    // use night shift (no inventory yet today) vs a fresh morning count.
    r = await call('POST', '/api/shift-starts',
      { batteries: { N: 100 }, maintDevices: 0, distDevices: 0, idempotencyKey: 'ss-scope-key-002' },
      (await call('POST', '/api/login', { username: 'ahmed', pin: '123456', shift: 'night' })).data.token);
    const nightSsId = r.data.shiftStart.id;
    r = await call('POST', '/api/inventory', { charged: { N: 223 }, uncharged: {} }, token); // morning, newest overall
    check('recon scope setup: morning inventory 223 newest overall', r.status === 201 && r.data.inventory.shift === 'morning');
    r = await call('GET', '/api/reconciliation?shift=night', null, token);
    check('reconciliation: other-shift inventory ignored, no fake shortage',
      r.data.status === 'no_inventory' && r.data.actual === null && r.data.diff === null &&
      r.data.latestInventory === null && r.data.byType.N.actual === null &&
      r.data.byType.N.status === 'no_inventory', JSON.stringify(r.data));
    const nightTok = (await call('POST', '/api/login', { username: 'ahmed', pin: '123456', shift: 'night' })).data.token;
    r = await call('POST', '/api/inventory', { charged: { N: 100 }, uncharged: {} }, nightTok);
    check('recon scope setup: night inventory 100', r.status === 201 && r.data.inventory.shift === 'night');
    r = await call('GET', '/api/reconciliation?shift=night', null, token);
    check('reconciliation: same-shift inventory used and identified',
      r.data.status === 'matched' && r.data.actual === 100 && r.data.diff === 0 &&
      r.data.latestInventory && r.data.latestInventory.shift === 'night' &&
      r.data.latestInventory.date === r.data.date && !!r.data.latestInventory.at, JSON.stringify(r.data));
    r = await call('GET', '/api/reconciliation?shift=morning', null, token);
    check('reconciliation: selector switches inventory (morning uses 223)',
      r.data.actual === 223 && r.data.latestInventory.shift === 'morning', JSON.stringify(r.data));
    r = await call('GET', '/api/reconciliation?shift=all', null, token);
    check('reconciliation: all = latest inventory today any shift',
      r.data.actual === 100 && r.data.latestInventory.shift === 'night', JSON.stringify(r.data));
    await call('DELETE', '/api/shift-starts/' + scopeSsId, null, token);
    await call('DELETE', '/api/shift-starts/' + nightSsId, null, token);
    const appJsNew = await (await fetch(BASE + '/app.js')).text();
    check('new UI present (ar/en): embedded logs, shift-start, direction, reconciliation',
      appJsNew.includes('سجل الاستلامات') && appJsNew.includes('سجل التسليمات') &&
      appJsNew.includes('Receipts log') && appJsNew.includes('Deliveries log') &&
      appJsNew.includes('استلام بداية الشفت') && appJsNew.includes('Shift-start receipt') &&
      appJsNew.includes('استلمت من الصيانة') && appJsNew.includes('سلّمت للصيانة') &&
      appJsNew.includes('Received from maintenance') && appJsNew.includes('Sent to maintenance') &&
      appJsNew.includes('مطابقة الجرد') && appJsNew.includes('Inventory reconciliation') && appJsNew.includes('المطابقة بالأنواع') && appJsNew.includes('Reconciliation by type') && appJsNew.includes('recon-table') && appJsNew.includes('recon-pill matched') && appJsNew.includes('recon-pill shortage') && appJsNew.includes('recon-pill surplus') && appJsNew.includes('لسه ما عملتش جرد') && appJsNew.includes('Not counted yet') && appJsNew.includes('الجرد الحالي') && appJsNew.includes('Current inventory') && appJsNew.includes('النتيجة') && !appJsNew.includes('x.maintIn)} −') && appJsNew.includes('reconTypesUnknown') && appJsNew.includes('مفيش جرد للشفت ده النهاردة، اعمل جرد البطاريات الأول') && appJsNew.includes('inventoryUsed') &&
      appJsNew.includes('showShiftStart') && appJsNew.includes('timelineItemHtml') && appJsNew.includes('البطاريات بالأنواع') && appJsNew.includes('Batteries by type') && appJsNew.includes("stepperRows('ss-batt', BATT") && appJsNew.includes("readCounts('ss-batt', BATT)") &&
      appJsNew.includes('if (savingShiftStart || shiftStartSaved) return'));

    // Battery balances: opening main 114N + Downtown 20N, deliver 100N
    // impossible here by type rules, so use N: deliver 10, receipt 4.
    r = await call('POST', '/api/battery-balances/opening', { balances: { 'المخزن الرئيسي': { N: 114 }, 'وسط البلد': { N: 20 } } }, token);
    check('balances opening set', r.status === 200 && r.data.opening.balances['المخزن الرئيسي'].N === 114);
    await new Promise((res) => setTimeout(res, 5));
    r = await call('POST', '/api/movements', { type: 'delivery', area: 'وسط البلد', batteries: { N: 10 }, devices: {}, force: true }, token);
    check('balances delivery created', r.status === 201);
    r = await call('POST', '/api/movements', { type: 'receipt', area: 'وسط البلد', batteries: { N: 4 }, devices: {}, force: true }, token);
    check('balances receipt created', r.status === 201);
    r = await call('GET', '/api/battery-balances', null, token);
    check('balances move between warehouses, grand total kept',
      r.data.balances['المخزن الرئيسي'].N === 108 && r.data.balances['وسط البلد'].N === 26 &&
      r.data.grandTotal === 134 && r.data.byType.N === 134, JSON.stringify(r.data));
    check('follow-up movement totals: delivery in to branch, receipt out of branch',
      r.data.movementTotals['وسط البلد'].N.in === 10 && r.data.movementTotals['وسط البلد'].N.out === 4 &&
      r.data.movementTotals['المخزن الرئيسي'].N.out === 10 && r.data.movementTotals['المخزن الرئيسي'].N.in === 4,
      JSON.stringify(r.data.movementTotals));
    check('follow-up movement log has time and responsible',
      Array.isArray(r.data.movementLog) && r.data.movementLog.length >= 2 &&
      !!r.data.movementLog[0].at && !!r.data.movementLog[0].byName, JSON.stringify(r.data.movementLog));
    r = await call('POST', '/api/battery-balances/counts', { counts: { 'المخزن الرئيسي': { N: 100 }, 'وسط البلد': { N: 31 } } }, token);
    check('balances actual count saved', r.status === 200);
    r = await call('GET', '/api/battery-balances', null, token);
    check('balances variance: main shortage 8, branch surplus 5, grand shortage 3',
      r.data.actualTotals['المخزن الرئيسي'] === 100 && r.data.actualTotals['وسط البلد'] === 31 &&
      r.data.actualGrand === 131 && r.data.grandTotal === 134, JSON.stringify(r.data.actualTotals));
    // Refreshing the snapshot must not erase the movement log (Ahmed
    // 2026-12-24): log is independent of the snapshot timestamp.
    r = await call('POST', '/api/battery-balances/opening', { balances: { 'المخزن الرئيسي': { N: 108 }, 'وسط البلد': { N: 26 } }, movementBaseline: { 'المخزن الرئيسي': { N: { in: 4, out: 10 } }, 'وسط البلد': { N: { in: 10, out: 4 } } } }, token);
    check('snapshot refresh saved', r.status === 200);
    r = await call('GET', '/api/battery-balances', null, token);
    check('snapshot refresh keeps balances, movement totals and log',
      r.data.grandTotal === 134 && r.data.movementTotals['وسط البلد'].N.in === 10 &&
      Array.isArray(r.data.movementLog) && r.data.movementLog.length >= 2, JSON.stringify(r.data.movementLog));
    const appJsBal = await (await fetch(BASE + '/app.js')).text();
    check('follow-up UI present', appJsBal.includes('متابعة البطاريات') && appJsBal.includes('saveOfficialSnapshot') && appJsBal.includes('البطاريات - الموجود الآن') && appJsBal.includes('الحركة من البداية (داخل / خارج)') && appJsBal.includes('كشف الحركة — بالوقت والمسؤول') && appJsBal.includes('Masr El Gedida') && appJsBal.includes('Kuickwheel Super S'));

    r = await call('POST', '/api/movements', { type: 'maintenance', direction: 'to', batteries: { N: 1 }, devices: {}, batteryCode: 'NKLDGD9608', faultReason: 'مش بتشحن', batteryPhoto: 'data:image/jpeg;base64,/9j/2Q==' }, token);
    check('maintenance battery photo+code+fault saved',
      r.status === 201 && r.data.movement.batteryCode === 'NKLDGD9608' &&
      r.data.movement.faultReason === 'مش بتشحن' && r.data.movement.batteryPhoto.startsWith('data:image/'),
      JSON.stringify(r.data.movement));
    const appJsPhoto = await (await fetch(BASE + '/app.js')).text();
    check('maintenance photo UI present', appJsPhoto.includes('صورة البطارية بكودها') && appJsPhoto.includes('سبب العطل') && appJsPhoto.includes('capture="environment"') && appJsPhoto.includes('BarcodeDetector') && appJsPhoto.includes('اتقرأ الكود من الصورة'));

    r = await call('GET', '/api/me', null, 'bad-token');
    check('bad token rejected', r.status === 401);
    // Session persists across refresh: /me works with cookie only, and
    // the SPA restores automatically on load instead of forcing splash/login.
    const cookieRes = await fetch(BASE + '/api/me', { headers: { Cookie: 'rh_session=' + token } });
    const cookieData = await cookieRes.json();
    check('session restore: /me via cookie only (refresh)', cookieRes.status === 200 && cookieData.ok === true);
    const appJsBoot = await (await fetch(BASE + '/app.js')).text();
    check('session restore: boot auto-restores, transient errors keep token',
      appJsBoot.includes('Refresh must not log out') &&
      appJsBoot.includes('await window.enterApp(true)') &&
      appJsBoot.includes("credentials: 'same-origin'") &&
      appJsBoot.includes('if (status === 401) logoutLocal()'));
    check('refresh keeps current screen: persist + restore, clear on logout',
      appJsBoot.includes("localStorage.setItem('rh_screen', screen)") &&
      appJsBoot.includes("localStorage.getItem('rh_screen')") &&
      appJsBoot.includes("localStorage.removeItem('rh_screen')") &&
      appJsBoot.includes('RESTORABLE_SCREENS') && appJsBoot.includes("'reports'") &&
      appJsBoot.includes('return render(savedScreen())') &&
      appJsBoot.includes('persistScreen(state.screen)'));
  } finally {
    server.kill();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL TESTS PASSED');
  process.exit(failures ? 1 : 0);
})();
