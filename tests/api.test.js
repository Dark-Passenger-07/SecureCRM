// Runs the PRD test cases T1 to T14 against a temporary database.
// Usage: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'secret-used-only-by-the-tests';
const app = require('../app');
const Customer = require('../models/Customer');
const User = require('../models/User');
const Interaction = require('../models/Interaction');
const { LOG_FILE } = require('../middleware/logger');

let mongod, server, baseUrl;
let admin, staff; // login tokens
let staffId;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('securecrm_test'));
  await Promise.all(Object.values(mongoose.models).map((model) => model.init())); // build indexes
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongod?.stop();
});

// Sends one request and returns { status, data }.
async function call(method, url, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(baseUrl + url, { method, headers, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
}

async function newCustomer(fields = {}) {
  const res = await call('POST', '/customers', {
    token: staff,
    body: { name: 'Ravi', phone: '9000000000', ...fields },
  });
  assert.equal(res.status, 201);
  return res.data.customer;
}

test('T1 first user becomes admin', async () => {
  const res = await call('POST', '/auth/register', {
    body: { name: 'Owner', email: 'Owner@Shop.com', password: 'owner123' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.user.role, 'admin');
  assert.equal(res.data.user.password, undefined);
  admin = res.data.token;
});

test('T2 second user becomes staff, even when asking for admin', async () => {
  const res = await call('POST', '/auth/register', {
    body: { name: 'Staff', email: 'staff@shop.com', password: 'staff123', role: 'admin' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.user.role, 'staff');
  staff = res.data.token;
  staffId = res.data.user.id;
});

test('T3 duplicate email returns 409', async () => {
  const res = await call('POST', '/auth/register', {
    body: { name: 'Copy', email: 'STAFF@shop.com', password: 'staff123' },
  });
  assert.equal(res.status, 409);
});

test('T4 short password returns 400 with a field error', async () => {
  const res = await call('POST', '/auth/register', {
    body: { name: 'Short', email: 'short@shop.com', password: 'abc' },
  });
  assert.equal(res.status, 400);
  assert.equal(res.data.errors[0].field, 'password');
});

test('Login works and /me returns the user without the password', async () => {
  const login = await call('POST', '/auth/login', {
    body: { email: 'owner@shop.com', password: 'owner123' },
  });
  assert.equal(login.status, 200);
  const me = await call('GET', '/auth/me', { token: login.data.token });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.email, 'owner@shop.com');
  assert.equal(me.data.user.password, undefined);
});

test('Database check: passwords are stored as bcrypt hashes', async () => {
  const users = await User.find().select('+password');
  assert.equal(users.length, 2);
  for (const user of users) assert.match(user.password, /^\$2[ab]\$10\$/);
});

test('T7 no token returns 401', async () => {
  assert.equal((await call('GET', '/customers')).status, 401);
});

test('T8 changed token returns 401', async () => {
  // Change one character in the middle of the signature.
  const i = staff.length - 10;
  const changed = staff.slice(0, i) + (staff[i] === 'A' ? 'B' : 'A') + staff.slice(i + 1);
  assert.equal((await call('GET', '/customers', { token: changed })).status, 401);
});

test('T9 staff creates and updates a customer', async () => {
  const customer = await newCustomer({ createdBy: '000000000000000000000000' });
  assert.equal(customer.createdBy, staffId); // the value sent in the body was ignored

  const res = await call('PUT', `/customers/${customer._id}`, {
    token: staff,
    body: { status: 'active', createdBy: '000000000000000000000000' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.customer.status, 'active');
  assert.equal(res.data.customer.name, 'Ravi');
  assert.equal(res.data.customer.createdBy._id, staffId);

  const blank = await call('PUT', `/customers/${customer._id}`, { token: staff, body: { name: ' ' } });
  assert.equal(blank.status, 400);
});

test('T10 staff cannot delete a customer', async () => {
  const customer = await newCustomer();
  const res = await call('DELETE', `/customers/${customer._id}`, { token: staff });
  assert.equal(res.status, 403);
});

test('T11 admin delete also removes the interactions', async () => {
  const customer = await newCustomer();
  const url = `/customers/${customer._id}/interactions`;
  const added = await call('POST', url, {
    token: staff,
    body: { type: 'purchase', description: 'Bought a chair', amount: 1500 },
  });
  assert.equal(added.status, 201);
  assert.equal(await Interaction.countDocuments({ customer: customer._id }), 1);

  assert.equal((await call('DELETE', `/customers/${customer._id}`, { token: admin })).status, 200);
  assert.equal(await Interaction.countDocuments({ customer: customer._id }), 0);
  assert.equal((await call('GET', url, { token: admin })).status, 404);
  assert.equal((await call('GET', `/customers/${customer._id}`, { token: admin })).status, 404);
});

test('T12 invalid id returns 400', async () => {
  const res = await call('GET', '/customers/abc', { token: staff });
  assert.equal(res.status, 400);
  assert.equal(res.data.errors[0].field, 'id');
});

test('T14 search by company, second page only', async () => {
  for (let i = 1; i <= 12; i++) await newCustomer({ name: `Buyer ${i}`, company: 'Zenith Traders' });
  const res = await call('GET', '/customers?search=zenith&page=2', { token: staff });
  assert.equal(res.status, 200);
  assert.equal(res.data.total, 12);
  assert.deepEqual(res.data.customers.map((c) => c.name), ['Buyer 2', 'Buyer 1']);

  const active = await call('GET', '/customers?status=active', { token: staff });
  assert.equal(active.data.total, 1);
});

test('Search ignores case, matches part of a word and treats symbols as text', async () => {
  await newCustomer({ name: 'Meera (VIP)', company: 'Lotus Foods' });
  const search = async (text) =>
    (await call('GET', `/customers?search=${encodeURIComponent(text)}`, { token: staff })).data.total;
  assert.equal(await search('LOT'), 1);
  assert.equal(await search('(vip)'), 1);
  assert.equal(await search('.*'), 0);
});

test('CSV export: admin only, one safe line per customer', async () => {
  assert.equal((await call('GET', '/customers/export')).status, 401);
  assert.equal((await call('GET', '/customers/export', { token: staff })).status, 403);

  await newCustomer({ name: 'Asha "A", Rao', phone: '+919000000000', email: null, company: '=1+1' });
  const res = await fetch(`${baseUrl}/customers/export`, { headers: { Authorization: `Bearer ${admin}` } });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/csv/);
  assert.match(res.headers.get('content-disposition'), /customers\.csv/);

  const lines = (await res.text()).trim().split('\n');
  assert.equal(lines[0], 'name,phone,email,company,address,status');
  assert.equal(lines.length, 1 + (await Customer.countDocuments()));
  assert.equal(lines.at(-1), `"Asha ""A"", Rao","'+919000000000","","'=1+1","","lead"`);
});

test('Unexpected errors return a general 500 and are written to the log file', async (t) => {
  const secret = `test failure ${Date.now()}`;
  t.mock.method(console, 'error', () => {}); // keep the test output clean
  t.mock.method(Customer, 'countDocuments', () => Promise.reject(new Error(secret)));

  const res = await call('GET', '/customers', { token: staff });
  assert.equal(res.status, 500);
  assert.ok(!JSON.stringify(res.data).includes(secret));

  // The log is written after the reply, so wait for it for up to 2 seconds.
  let log = '';
  for (let i = 0; i < 20 && !log.includes(secret); i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    log = await fs.readFile(LOG_FILE, 'utf8').catch(() => '');
  }
  assert.ok(log.includes(secret));
});

test('Interactions: newest first, bad input rejected, only admin deletes', async () => {
  const customer = await newCustomer();
  const url = `/customers/${customer._id}/interactions`;
  await call('POST', url, { token: staff, body: { type: 'call', description: 'First' } });
  const second = await call('POST', url, {
    token: staff,
    body: { type: 'follow-up', description: 'Second', followUpDate: '2027-01-15' },
  });
  const bad = await call('POST', url, {
    token: staff,
    body: { type: 'purchase', description: 'Bad', amount: -5 },
  });
  assert.equal(bad.status, 400);

  const list = await call('GET', url, { token: staff });
  assert.deepEqual(list.data.interactions.map((i) => i.description), ['Second', 'First']);

  const one = `/interactions/${second.data.interaction._id}`;
  assert.equal((await call('DELETE', one, { token: staff })).status, 403);
  assert.equal((await call('DELETE', one, { token: admin })).status, 200);
  assert.equal((await call('DELETE', one, { token: admin })).status, 404);
});

test('Bad input never causes a server error', async () => {
  const bodies = [
    { email: { $gt: '' }, password: { $gt: '' } },
    { email: ['owner@shop.com'], password: ['owner123'] },
    {},
  ];
  for (const body of bodies) {
    assert.equal((await call('POST', '/auth/login', { body })).status, 400);
  }
  const broken = await fetch(`${baseUrl}/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ broken',
  });
  assert.equal(broken.status, 400);
  for (const query of ['page=0', 'limit=999', 'status=x', 'search=a&search=b']) {
    assert.equal((await call('GET', `/customers?${query}`, { token: staff })).status, 400, query);
  }
  assert.equal((await call('GET', '/nothing')).status, 404);
});

test('Staff management: admin only, and not on yourself', async () => {
  assert.equal((await call('GET', '/users', { token: staff })).status, 403);
  const { users } = (await call('GET', '/users', { token: admin })).data;
  assert.equal(users.length, 2);
  assert.equal(users[0].password, undefined);

  const own = `/users/${users[0]._id}`;
  const demote = { token: admin, body: { role: 'staff' } };
  assert.equal((await call('PATCH', `${own}/role`, demote)).status, 400);
  assert.equal((await call('PATCH', `${own}/status`, { token: admin, body: { isActive: false } })).status, 400);
  assert.equal((await call('DELETE', own, { token: admin })).status, 400);

  // A new role takes effect at once, without logging in again.
  const role = `/users/${staffId}/role`;
  assert.equal((await call('PATCH', role, { token: admin, body: { role: 'admin' } })).status, 200);
  assert.equal((await call('GET', '/users', { token: staff })).status, 200);
  assert.equal((await call('PATCH', role, demote)).status, 200);
});

test('T13 a disabled or deleted user loses access at once', async () => {
  const status = `/users/${staffId}/status`;
  const login = { body: { email: 'staff@shop.com', password: 'staff123' } };

  await call('PATCH', status, { token: admin, body: { isActive: false } });
  assert.equal((await call('GET', '/customers', { token: staff })).status, 401);
  assert.equal((await call('POST', '/auth/login', login)).status, 401);

  // Enabling again also proves the password was not hashed a second time.
  await call('PATCH', status, { token: admin, body: { isActive: true } });
  assert.equal((await call('POST', '/auth/login', login)).status, 200);

  await call('DELETE', `/users/${staffId}`, { token: admin });
  assert.equal((await call('GET', '/customers', { token: staff })).status, 401);
});

// T5 and T6 run last, because they use up the login limit.
test('T5 wrong password and unknown email give the same 401', async () => {
  const wrong = await call('POST', '/auth/login', { body: { email: 'owner@shop.com', password: 'wrong' } });
  const unknown = await call('POST', '/auth/login', { body: { email: 'nobody@shop.com', password: 'wrong' } });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(wrong.data, unknown.data);
});

test('T6 too many failed logins return 429', async () => {
  let last;
  for (let i = 0; i < 11; i++) {
    last = await call('POST', '/auth/login', { body: { email: 'owner@shop.com', password: 'wrong' } });
  }
  assert.equal(last.status, 429);
});
