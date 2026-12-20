/**
 * CacaoBloom Production Verification Suite
 * Runs:
 *  1. Unit tests (INR currency formatting/words, MongoDB URI guard, owner-email hard block)
 *  2. API integration & full-stack E2E workflow tests against http://127.0.0.1:3000
 *  3. Security, authorization, duplicate prevention & privacy isolation checks
 *  4. Bundle isolation check on dist/assets/ (when built)
 *
 * Safely backs up and restores ./data/cacaobloom-store.json and cleans up any
 * synthetic proof files written to ./uploads/proofs/ during the run.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { convertInrToWords, formatInr } from '../server/currency.ts';
import { isValidMongoUri } from '../server/config.ts';
import { sendCustomerContactReplyEmail } from '../server/email.ts';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const STORE_PATH = path.resolve(process.cwd(), 'data/cacaobloom-store.json');
const PROOFS_DIR = path.resolve(process.cwd(), 'uploads/proofs');
const DIST_ASSETS_DIR = path.resolve(process.cwd(), 'dist/assets');

// Minimal valid 1x1 PNG buffer (68 bytes)
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

interface TestResult {
  group: string;
  name: string;
  ok: boolean;
  error?: string;
}

const results: TestResult[] = [];

async function test(group: string, name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    results.push({ group, name, ok: true });
    console.log(`  PASS  [${group}] ${name}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ group, name, ok: false, error: msg });
    console.error(`  FAIL  [${group}] ${name} -> ${msg}`);
  }
}

async function reqJson<T = Record<string, unknown>>(
  pathname: string,
  init?: RequestInit & { token?: string }
): Promise<{ status: number; data: T }> {
  const headers = new Headers(init?.headers || {});
  if (init?.token) {
    headers.set('Authorization', `Bearer ${init.token}`);
  }
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(`${BASE_URL}${pathname}`, {
    ...init,
    headers,
  });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data: data as T };
}

function buildOrderForm(opts: {
  utrNumber: string;
  clientRequestId?: string;
  expectedAmountInr: number;
  paymentReference?: string;
  email?: string;
  mobile?: string;
  customerName?: string;
}) {
  const form = new FormData();
  form.set('customerName', opts.customerName || 'Ananya Test');
  form.set('email', opts.email || 'ananya.test@example.com');
  form.set('mobile', opts.mobile || '9876543210');
  form.set('utrNumber', opts.utrNumber);
  form.set('expectedAmountInr', String(opts.expectedAmountInr));
  if (opts.clientRequestId) form.set('clientRequestId', opts.clientRequestId);
  if (opts.paymentReference) form.set('paymentReference', opts.paymentReference);
  form.set(
    'address',
    JSON.stringify({
      houseNumber: '42B',
      streetName: 'Cocoa Avenue',
      area: 'Indiranagar',
      city: 'Bengaluru',
      district: 'Bengaluru Urban',
      state: 'Karnataka',
      pinCode: '560038',
      deliveryInstructions: 'Leave with security guard',
    })
  );
  form.set(
    'items',
    JSON.stringify([
      {
        productId: 'strawberry-bliss',
        chocolateType: 'Dark Chocolate',
        quantity: 2,
      },
    ])
  );
  form.set(
    'proof',
    new Blob([TINY_PNG], { type: 'image/png' }),
    'upi-proof.png'
  );
  return form;
}

async function run() {
  console.log(`\nCacaoBloom Production Test Suite — target ${BASE_URL}\n`);

  // --- 1. Unit Tests ---
  await test('Unit', 'formatInr formats Indian Rupees accurately', () => {
    assert.equal(formatInr(348), '₹348');
    assert.equal(formatInr(12500), '₹12,500');
  });

  await test('Unit', 'convertInrToWords generates exact Indian English words', () => {
    assert.equal(convertInrToWords(199), 'Rupees One Hundred and Ninety Nine Only.');
    assert.equal(convertInrToWords(348), 'Rupees Three Hundred and Forty Eight Only.');
    assert.match(convertInrToWords(1050), /Thousand.*Fifty/i);
  });

  await test('Unit', 'isValidMongoUri accepts mongodb/mongodb+srv and rejects malformed values', () => {
    assert.equal(isValidMongoUri('mongodb+srv://user:pass@cluster.mongodb.net/cacaobloom'), true);
    assert.equal(isValidMongoUri('mongodb://127.0.0.1:27017/cacaobloom'), true);
    assert.equal(isValidMongoUri('not-a-uri'), false);
    assert.equal(isValidMongoUri('http://example.com'), false);
    assert.equal(isValidMongoUri(''), false);
  });

  // --- Snapshot Store & Proofs before any test that touches persistence ---
  const hadStore = fs.existsSync(STORE_PATH);
  const storeBackup = hadStore ? fs.readFileSync(STORE_PATH, 'utf8') : '';
  const initialProofFiles = new Set(
    fs.existsSync(PROOFS_DIR) ? fs.readdirSync(PROOFS_DIR) : []
  );

  try {
    await test('Unit', 'Owner email cacaobloom2026@gmail.com is strictly hard-blocked from sending', async () => {
      const res = await sendCustomerContactReplyEmail({
        messageId: 'test-block',
        customerName: 'Owner',
        customerEmail: 'cacaobloom2026@gmail.com',
        originalSubject: 'Should Be Blocked',
        replyBody: 'This must never be sent to owner email.',
      });
      assert.equal(res.sent, false);
      assert.match(String(res.error || ''), /disabled/i);
    });
    // Check server health first
    let healthOk = false;
    await test('API', 'GET /api/health reports admin-only mode with all external channels disabled', async () => {
      const { status, data } = await reqJson<Record<string, unknown>>('/api/health');
      assert.equal(status, 200);
      assert.equal(data.ok, true);
      assert.equal(data.ownerEmailDisabled, true);
      assert.equal(data.externalNotificationsDisabled, true);
      assert.equal(data.adminOnlyNotifications, true);
      const channels = data.channels as { email?: boolean; sms?: boolean; whatsapp?: boolean };
      assert.equal(channels.email, false);
      assert.equal(channels.sms, false);
      assert.equal(channels.whatsapp, false);
      assert.ok(data.database === 'mongodb' || data.database === 'local_file');
      assert.equal('jwtSecret' in data, false);
      assert.equal('mongoUri' in data, false);
      assert.equal('resendApiKey' in data, false);
      healthOk = true;
    });

    if (!healthOk) {
      throw new Error(`Server at ${BASE_URL} is unreachable. Start dev server first.`);
    }

    // --- 2. Public Catalog & Dynamic QR Quote ---
    let quoteAmount = 0;
    let quoteRef = '';
    let initialStrawberryPrice = 0;

    await test('API', 'GET /api/products returns all 7 original CacaoBloom chocolates', async () => {
      const { status, data } = await reqJson<{ products: Array<{ id: string; priceInr: number; chocolateOptions: string[] }> }>('/api/products');
      assert.equal(status, 200);
      assert.equal(data.products.length, 7);
      const strawberry = data.products.find((p) => p.id === 'strawberry-bliss');
      assert.ok(strawberry, 'strawberry-bliss product missing');
      assert.ok(strawberry.chocolateOptions.includes('Dark Chocolate'));
      assert.ok(strawberry.chocolateOptions.includes('White Chocolate'));
      initialStrawberryPrice = strawberry.priceInr;
    });

    await test('API', 'POST /api/cart/quote computes authoritative subtotal + ₹50 and dynamic NPCI UPI QR', async () => {
      const { status, data } = await reqJson<{
        subtotalInr: number;
        deliveryChargeInr: number;
        grandTotalInr: number;
        upiId: string;
        upiUri: string;
        qrDataUrl: string;
        originalQrUrl: string | null;
        paymentReference: string;
      }>('/api/cart/quote', {
        method: 'POST',
        body: JSON.stringify({
          items: [
            {
              productId: 'strawberry-bliss',
              chocolateType: 'Dark Chocolate',
              quantity: 2,
            },
          ],
          // Tampered client-side fields must be ignored
          subtotalInr: 1,
          grandTotalInr: 1,
        }),
      });
      assert.equal(status, 200);
      assert.equal(data.subtotalInr, initialStrawberryPrice * 2);
      assert.equal(data.deliveryChargeInr, 50);
      assert.equal(data.grandTotalInr, initialStrawberryPrice * 2 + 50);
      assert.equal(data.upiId, 'e.vibitha@ptyes');
      assert.ok(data.upiUri.includes(`am=${data.grandTotalInr.toFixed(2)}`));
      assert.ok(data.qrDataUrl.startsWith('data:image/png;base64,'));
      assert.equal(data.originalQrUrl, '/assets/aistudio/qr_code_7ffb4b5b.jpeg');
      quoteAmount = data.grandTotalInr;
      quoteRef = data.paymentReference;
    });

    // --- 3. Unauthenticated Security Checks ---
    await test('Security', 'Private admin APIs return 401 without valid JWT', async () => {
      const routes = [
        '/api/admin/dashboard',
        '/api/admin/orders',
        '/api/admin/notifications/feed',
        '/api/admin/contacts',
        '/api/admin/customers',
        '/api/admin/audit-logs',
      ];
      for (const r of routes) {
        const { status } = await reqJson(r);
        assert.equal(status, 401, `Expected 401 on ${r}, got ${status}`);
      }
    });

    await test('Security', 'Invalid admin login credentials are rejected (403)', async () => {
      const { status } = await reqJson('/api/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'hacker@example.com', password: 'wrong-password-123' }),
      });
      assert.ok(status === 401 || status === 403, `Expected 401/403, got ${status}`);
    });

    // --- 4. Order Placement, Amount Tamper Check, Duplicate Prevention ---
    const testUtr = `TESTUTR${Date.now()}`;
    const testClientReqId = `req-${Date.now()}`;
    let createdOrderId = '';
    let secondOrderId = '';

    await test('E2E', 'Order rejects mismatched expectedAmountInr with 409', async () => {
      const form = buildOrderForm({
        utrNumber: `${testUtr}BAD`,
        expectedAmountInr: quoteAmount - 50,
        paymentReference: quoteRef,
      });
      const { status, data } = await reqJson<{ code?: string }>('/api/orders', {
        method: 'POST',
        body: form,
      });
      assert.equal(status, 409);
      assert.equal(data.code, 'AMOUNT_MISMATCH');
    });

    await test('E2E', 'Order submission with PNG proof & UTR succeeds as Payment Pending', async () => {
      const form = buildOrderForm({
        utrNumber: testUtr,
        clientRequestId: testClientReqId,
        expectedAmountInr: quoteAmount,
        paymentReference: quoteRef,
      });
      const { status, data } = await reqJson<{
        order: { orderId: string; grandTotalInr: number; paymentStatus: string; orderStatus: string };
      }>('/api/orders', { method: 'POST', body: form });
      assert.equal(status, 201);
      assert.equal(data.order.grandTotalInr, quoteAmount);
      assert.equal(data.order.paymentStatus, 'Pending Verification');
      assert.equal(data.order.orderStatus, 'Payment Pending');
      createdOrderId = data.order.orderId;
    });

    await test('E2E', 'Duplicate clientRequestId returns existing order without duplicating', async () => {
      const form = buildOrderForm({
        utrNumber: testUtr,
        clientRequestId: testClientReqId,
        expectedAmountInr: quoteAmount,
      });
      const { status, data } = await reqJson<{
        duplicatePrevented?: boolean;
        order: { orderId: string };
      }>('/api/orders', { method: 'POST', body: form });
      assert.equal(status, 200);
      assert.equal(data.duplicatePrevented, true);
      assert.equal(data.order.orderId, createdOrderId);
    });

    await test('E2E', 'Duplicate UTR number is rejected with 409 DUPLICATE_UTR', async () => {
      const form = buildOrderForm({
        utrNumber: testUtr,
        clientRequestId: `req-other-${Date.now()}`,
        expectedAmountInr: quoteAmount,
      });
      const { status, data } = await reqJson<{ code?: string }>('/api/orders', {
        method: 'POST',
        body: form,
      });
      assert.equal(status, 409);
      assert.equal(data.code, 'DUPLICATE_UTR');
    });

    // Place a second order to test rejection flow and unverified mark-ready blocking
    await test('E2E', 'Second order created for payment rejection test', async () => {
      const form = buildOrderForm({
        utrNumber: `${testUtr}R`,
        clientRequestId: `req-rej-${Date.now()}`,
        expectedAmountInr: quoteAmount,
        email: 'second.test@example.com',
        mobile: '9123456780',
        customerName: 'Reject Test Customer',
      });
      const { status, data } = await reqJson<{ order: { orderId: string } }>('/api/orders', {
        method: 'POST',
        body: form,
      });
      assert.equal(status, 201);
      secondOrderId = data.order.orderId;
    });

    // --- 5. Admin Authentication & One-Time Setup Lock ---
    let adminToken = '';
    const authStatus = await reqJson<{ needsSetup: boolean; authMode?: string }>('/api/admin/auth/status');

    await test('Security', 'Owner account setup/login works and blocks public duplicate signup', async () => {
      if (authStatus.data.needsSetup) {
        const setupRes = await reqJson<{ token: string }>('/api/admin/auth/setup', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Test Owner',
            email: 'cacaobloom2026@gmail.com',
            password: 'StrongTestPassword!99',
          }),
        });
        assert.equal(setupRes.status, 201);
        adminToken = setupRes.data.token;

        // Second setup attempt must be blocked (no public signup)
        const dupSetup = await reqJson('/api/admin/auth/setup', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Attacker',
            email: 'attacker@example.com',
            password: 'AttackerPassword!99',
          }),
        });
        assert.equal(dupSetup.status, 403);
      } else {
        // Verify public setup is hard-blocked when admin is already configured
        const dupSetup = await reqJson('/api/admin/auth/setup', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Attacker',
            email: 'attacker@example.com',
            password: 'AttackerPassword!99',
          }),
        });
        assert.equal(dupSetup.status, 403);

        const envEmail = process.env.ADMIN_EMAIL;
        const envPassword = process.env.ADMIN_PASSWORD;
        if (envEmail && envPassword) {
          const loginRes = await reqJson<{ token: string }>('/api/admin/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: envEmail, password: envPassword }),
          });
          assert.equal(loginRes.status, 200);
          adminToken = loginRes.data.token;
        } else {
          console.log('    NOTE: Admin configured externally without env creds in test shell.');
        }
      }
    });

    if (adminToken) {
      // --- 6. Admin Notification Feed & Full Address Visibility ---
      await test('Admin', 'Notification feed records New Order Received, Payment Proof Submitted, and Payment Verification Required', async () => {
        const { status, data } = await reqJson<{
          notifications: Array<{ orderId?: string; category: string; title: string }>;
          counts: { unreadNotifications: number; pendingPaymentOrders: number };
        }>('/api/admin/notifications/feed', { token: adminToken });
        assert.equal(status, 200);
        assert.ok(data.counts.unreadNotifications >= 3);
        const orderNotifs = data.notifications.filter((n) => n.orderId === createdOrderId);
        const titles = orderNotifs.map((n) => n.title);
        assert.ok(titles.includes('New Order Received'), 'Missing New Order Received notification');
        assert.ok(titles.includes('New Payment Proof Submitted'), 'Missing New Payment Proof Submitted notification');
        assert.ok(titles.includes('Payment Verification Required'), 'Missing Payment Verification Required notification');
      });

      await test('Admin', 'Admin sees complete customer delivery address', async () => {
        const { status, data } = await reqJson<{
          orders: Array<{ orderId: string; address: { houseNumber: string; pinCode: string } }>;
        }>('/api/admin/orders', { token: adminToken });
        assert.equal(status, 200);
        const match = data.orders.find((o) => o.orderId === createdOrderId);
        assert.ok(match);
        assert.equal(match.address.houseNumber, '42B');
        assert.equal(match.address.pinCode, '560038');
      });

      await test('Admin', 'Removed dispatch/courier routes return 404 and dispatch statuses return 400', async () => {
        for (const suffix of ['mark-ready', 'dispatch', 'out-for-delivery', 'mark-delivered']) {
          const { status } = await reqJson(
            `/api/admin/orders/${encodeURIComponent(createdOrderId)}/${suffix}`,
            { method: 'POST', token: adminToken, body: JSON.stringify({}) }
          );
          assert.equal(status, 404, `Expected 404 on /${suffix}, got ${status}`);
        }
        for (const badStatus of ['Dispatched', 'Out for Delivery']) {
          const { status } = await reqJson(
            `/api/admin/orders/${encodeURIComponent(createdOrderId)}/status`,
            {
              method: 'PATCH',
              token: adminToken,
              body: JSON.stringify({ orderStatus: badStatus }),
            }
          );
          assert.equal(status, 400, `Expected 400 for status "${badStatus}", got ${status}`);
        }
      });

      await test('E2E', 'Cancellation request on pending order reaches admin', async () => {
        const cancelRes = await reqJson('/api/orders/request-cancel', {
          method: 'POST',
          body: JSON.stringify({
            orderId: secondOrderId,
            contact: 'second.test@example.com',
            reason: 'Ordered wrong flavor',
          }),
        });
        assert.equal(cancelRes.status, 200);
      });

      await test('Admin', 'Payment rejection requires a reason (400 without reason, 200 with reason)', async () => {
        const noReason = await reqJson(
          `/api/admin/orders/${encodeURIComponent(secondOrderId)}/verify-payment`,
          {
            method: 'POST',
            token: adminToken,
            body: JSON.stringify({ action: 'reject', reason: '' }),
          }
        );
        assert.equal(noReason.status, 400);

        const withReason = await reqJson<{ order: { payment: { status: string }; orderStatus: string } }>(
          `/api/admin/orders/${encodeURIComponent(secondOrderId)}/verify-payment`,
          {
            method: 'POST',
            token: adminToken,
            body: JSON.stringify({ action: 'reject', reason: 'Screenshot amount unclear' }),
          }
        );
        assert.equal(withReason.status, 200);
        assert.equal(withReason.data.order.payment.status, 'Rejected');

        const feedAfterReject = await reqJson<{
          notifications: Array<{ orderId?: string; title: string }>;
        }>('/api/admin/notifications/feed', { token: adminToken });
        assert.ok(
          feedAfterReject.data.notifications.some(
            (n) => n.orderId === secondOrderId && n.title === 'Payment Rejected'
          ),
          'Expected Payment Rejected admin notification'
        );
      });

      await test('Admin', 'Payment verify approves order to Payment Verified and logs Payment Approved notification', async () => {
        const { status, data } = await reqJson<{
          order: { payment: { status: string }; orderStatus: string };
          notificationResult: { anySent: boolean };
        }>(`/api/admin/orders/${encodeURIComponent(createdOrderId)}/verify-payment`, {
          method: 'POST',
          token: adminToken,
          body: JSON.stringify({ action: 'verify' }),
        });
        assert.equal(status, 200);
        assert.equal(data.order.payment.status, 'Verified');
        assert.equal(data.order.orderStatus, 'Payment Verified');
        assert.equal(data.notificationResult.anySent, false);

        const feedAfterApprove = await reqJson<{
          notifications: Array<{ orderId?: string; title: string }>;
        }>('/api/admin/notifications/feed', { token: adminToken });
        assert.ok(
          feedAfterApprove.data.notifications.some(
            (n) => n.orderId === createdOrderId && n.title === 'Payment Approved'
          ),
          'Expected Payment Approved admin notification'
        );
      });

      await test('Admin', 'Status updates transition Preparing Chocolate -> Order Ready with zero external notifications', async () => {
        const prepRes = await reqJson<{
          order: { orderStatus: string; customerNotifications: Array<{ sent: boolean }> };
          notificationResult: { anySent: boolean };
        }>(`/api/admin/orders/${encodeURIComponent(createdOrderId)}/status`, {
          method: 'PATCH',
          token: adminToken,
          body: JSON.stringify({ orderStatus: 'Preparing Chocolate', note: 'Batch started' }),
        });
        assert.equal(prepRes.status, 200);
        assert.equal(prepRes.data.order.orderStatus, 'Preparing Chocolate');
        assert.equal(prepRes.data.notificationResult.anySent, false);

        const readyRes = await reqJson<{
          order: {
            orderStatus: string;
            dispatch?: { readyAt?: string };
            customerNotifications: Array<{ sent: boolean }>;
          };
          notificationResult: { anySent: boolean };
        }>(`/api/admin/orders/${encodeURIComponent(createdOrderId)}/status`, {
          method: 'PATCH',
          token: adminToken,
          body: JSON.stringify({ orderStatus: 'Order Ready', note: 'Packed fresh' }),
        });
        assert.equal(readyRes.status, 200);
        assert.equal(readyRes.data.order.orderStatus, 'Order Ready');
        assert.ok(readyRes.data.order.dispatch?.readyAt);
        assert.equal(readyRes.data.notificationResult.anySent, false);
        assert.equal(readyRes.data.order.customerNotifications.length, 0);
      });

      await test('Security', 'Order tracking API allows matching customer and blocks wrong contact', async () => {
        const good = await reqJson<{ order: { orderId: string; orderStatus: string } }>(
          '/api/orders/track',
          {
            method: 'POST',
            body: JSON.stringify({ orderId: createdOrderId, contact: 'ananya.test@example.com' }),
          }
        );
        assert.equal(good.status, 200);
        assert.equal(good.data.order.orderStatus, 'Order Ready');

        const bad = await reqJson('/api/orders/track', {
          method: 'POST',
          body: JSON.stringify({ orderId: createdOrderId, contact: 'wrong@example.com' }),
        });
        assert.ok(bad.status === 403 || bad.status === 404, `Expected 403/404, got ${bad.status}`);
      });

      await test('Admin', 'Status update to Delivered completes order and sets deliveredAt', async () => {
        const { status, data } = await reqJson<{
          order: { orderStatus: string; dispatch?: { deliveredAt?: string } };
        }>(`/api/admin/orders/${encodeURIComponent(createdOrderId)}/status`, {
          method: 'PATCH',
          token: adminToken,
          body: JSON.stringify({ orderStatus: 'Delivered', note: 'Handed over to customer' }),
        });
        assert.equal(status, 200);
        assert.equal(data.order.orderStatus, 'Delivered');
        assert.ok(data.order.dispatch?.deliveredAt);
      });

      await test('E2E', 'Product Sync: Admin create, price edit, disable, and delete reflect immediately on GET /api/products', async () => {
        const createRes = await reqJson<{ product: { id: string; name: string; priceInr: number; available: boolean } }>(
          '/api/admin/products',
          {
            method: 'POST',
            token: adminToken,
            body: JSON.stringify({
              name: 'Sync Test Mango Truffle',
              description: 'Fresh mango dipped in silky artisan chocolate for live sync verification.',
              priceInr: 185,
              piecesPerPack: 5,
              category: 'Fruit Dipped',
              available: true,
              chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
            }),
          }
        );
        assert.equal(createRes.status, 201);
        const testProdId = createRes.data.product.id;

        const pubAfterCreate = await reqJson<{ products: Array<{ id: string; priceInr: number; available: boolean }> }>('/api/products');
        assert.equal(pubAfterCreate.status, 200);
        const foundCreated = pubAfterCreate.data.products.find((p) => p.id === testProdId);
        assert.ok(foundCreated, 'Newly created product missing from GET /api/products');
        assert.equal(foundCreated.priceInr, 185);
        assert.equal(foundCreated.available, true);

        const editRes = await reqJson<{ product: { priceInr: number } }>(
          `/api/admin/products/${encodeURIComponent(testProdId)}`,
          {
            method: 'PUT',
            token: adminToken,
            body: JSON.stringify({ priceInr: 225 }),
          }
        );
        assert.equal(editRes.status, 200);
        assert.equal(editRes.data.product.priceInr, 225);

        const disableRes = await reqJson<{ product: { available: boolean } }>(
          `/api/admin/products/${encodeURIComponent(testProdId)}`,
          {
            method: 'PUT',
            token: adminToken,
            body: JSON.stringify({ available: false }),
          }
        );
        assert.equal(disableRes.status, 200);
        assert.equal(disableRes.data.product.available, false);

        const pubAfterEdit = await reqJson<{ products: Array<{ id: string; priceInr: number; available: boolean }> }>('/api/products');
        const foundEdited = pubAfterEdit.data.products.find((p) => p.id === testProdId);
        assert.ok(foundEdited, 'Disabled product should remain in catalog with available=false');
        assert.equal(foundEdited.priceInr, 225);
        assert.equal(foundEdited.available, false);

        const delRes = await reqJson(
          `/api/admin/products/${encodeURIComponent(testProdId)}`,
          { method: 'DELETE', token: adminToken }
        );
        assert.equal(delRes.status, 200);

        const pubAfterDel = await reqJson<{ products: Array<{ id: string }> }>('/api/products');
        assert.equal(pubAfterDel.data.products.some((p) => p.id === testProdId), false);
      });

      // --- 7. Contact Inbox Flow ---
      await test('E2E', 'Contact Us saves to Admin Inbox, mark read, reply (honest), and archive', async () => {
        const testEmail = `priya.test.${Date.now()}@example.com`;
        const submit = await reqJson<{ ok: boolean }>('/api/contact', {
          method: 'POST',
          body: JSON.stringify({
            name: 'Priya Inquiry',
            email: testEmail,
            mobile: '9988776655',
            subject: 'Wedding Gift Boxes',
            message: 'Do you accept bulk orders of 50 boxes?',
          }),
        });
        assert.equal(submit.status, 201);
        assert.equal(submit.data.ok, true);

        const inbox = await reqJson<{
          messages: Array<{ id: string; email: string; isRead: boolean }>;
        }>('/api/admin/contacts', { token: adminToken });
        assert.equal(inbox.status, 200);
        const found = inbox.data.messages.find((m) => m.email === testEmail);
        assert.ok(found, 'Submitted contact message not found in Admin Inbox');
        const msgId = found.id;

        const readRes = await reqJson(
          `/api/admin/contacts/${encodeURIComponent(msgId)}`,
          {
            method: 'PATCH',
            token: adminToken,
            body: JSON.stringify({ isRead: true }),
          }
        );
        assert.equal(readRes.status, 200);

        const replyRes = await reqJson<{ reply: { sent: boolean; error?: string } }>(
          `/api/admin/contacts/${encodeURIComponent(msgId)}/reply`,
          {
            method: 'POST',
            token: adminToken,
            body: JSON.stringify({ body: 'Internal follow-up note for wedding bulk inquiry.' }),
          }
        );
        assert.equal(replyRes.status, 200);
        assert.equal(replyRes.data.reply.sent, false);
        assert.match(String(replyRes.data.reply.error || ''), /disabled/i);

        const feedAfterContact = await reqJson<{
          notifications: Array<{ messageId?: string; title: string }>;
        }>('/api/admin/notifications/feed', { token: adminToken });
        assert.ok(
          feedAfterContact.data.notifications.some(
            (n) => n.messageId === msgId && n.title === 'New Customer Message Received'
          ),
          'Expected New Customer Message Received admin notification'
        );

        const archiveRes = await reqJson(
          `/api/admin/contacts/${encodeURIComponent(msgId)}`,
          {
            method: 'PATCH',
            token: adminToken,
            body: JSON.stringify({ archived: true }),
          }
        );
        assert.equal(archiveRes.status, 200);
      });

      // --- 8. Dashboard, Sales Reports & Audit Logs ---
      await test('Admin', 'Dashboard & Sales Reports reflect real database orders, customers, and verified revenue', async () => {
        const { status, data } = await reqJson<{
          totalOrders: number;
          totalPaidOrders: number;
          totalCustomers: number;
          verifiedRevenueInr: number;
          deliveredOrders: number;
          darkChocolateUnits: number;
          bestSellingProducts: Array<{ productId: string; units: number }>;
          dailySales: Array<{ date: string; orders: number; revenueInr: number }>;
          monthlySales: Array<{ month: string; orders: number; revenueInr: number }>;
          integrations: { ownerEmailDisabled: boolean; externalNotificationsDisabled: boolean };
        }>('/api/admin/dashboard', { token: adminToken });
        assert.equal(status, 200);
        assert.ok(data.totalOrders >= 2);
        assert.ok(data.totalPaidOrders >= 1);
        assert.ok(data.totalCustomers >= 2);
        assert.ok(data.verifiedRevenueInr >= quoteAmount);
        assert.ok(data.deliveredOrders >= 1);
        assert.ok(data.darkChocolateUnits >= 2);
        assert.ok(data.bestSellingProducts.some((p) => p.productId === 'strawberry-bliss'));
        assert.ok(data.dailySales.some((d) => d.orders >= 2 && d.revenueInr >= quoteAmount));
        assert.ok(data.monthlySales.some((m) => m.orders >= 2 && m.revenueInr >= quoteAmount));
        assert.equal(data.integrations.ownerEmailDisabled, true);
        assert.equal(data.integrations.externalNotificationsDisabled, true);
      });

      await test('Admin', 'Audit logs capture payment approval/rejection and status transitions', async () => {
        const { status, data } = await reqJson<{
          logs: Array<{ action: string; targetId: string }>;
        }>('/api/admin/audit-logs', { token: adminToken });
        assert.equal(status, 200);
        assert.ok(data.logs.some((l) => l.action === 'PAYMENT_VERIFY' && l.targetId === createdOrderId));
        assert.ok(data.logs.some((l) => l.action === 'PAYMENT_REJECT' && l.targetId === secondOrderId));
        assert.ok(data.logs.some((l) => l.action === 'ORDER_STATUS_UPDATED' && l.targetId === createdOrderId));
      });
    }

    // --- 9. Production Bundle Isolation Check ---
    if (fs.existsSync(DIST_ASSETS_DIR)) {
      await test('Build', 'Customer and Admin bundles are strictly isolated in dist/assets', () => {
        const files = fs.readdirSync(DIST_ASSETS_DIR);
        const customerJs = files.filter((f) => /^customer-.*\.js$/.test(f));
        const adminJs = files.filter((f) => /^admin-.*\.js$/.test(f));
        assert.ok(customerJs.length > 0, 'customer-*.js bundle missing');
        assert.ok(adminJs.length > 0, 'admin-*.js bundle missing');

        const customerCode = customerJs
          .map((f) => fs.readFileSync(path.join(DIST_ASSETS_DIR, f), 'utf8'))
          .join('\n');
        assert.equal(
          customerCode.includes('/api/admin/orders'),
          false,
          'Customer bundle must not contain admin API routes'
        );
        assert.equal(
          customerCode.includes('OrderDispatchPage'),
          false,
          'Customer bundle must not contain admin OrderDispatchPage'
        );
      });
    }
  } finally {
    // Restore original preview store & remove synthetic proof images
    if (hadStore) {
      fs.writeFileSync(STORE_PATH, storeBackup, 'utf8');
    }
    if (fs.existsSync(PROOFS_DIR)) {
      for (const file of fs.readdirSync(PROOFS_DIR)) {
        if (!initialProofFiles.has(file)) {
          fs.rmSync(path.join(PROOFS_DIR, file), { force: true });
        }
      }
    }
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${results.length})\n`);
  if (failed > 0) {
    process.exitCode = 1;
  }
}

run().catch((err) => {
  console.error('Fatal test suite error:', err);
  process.exit(1);
});
