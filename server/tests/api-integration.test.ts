import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { ensureDefaultOwner } from '../src/utils/initOwner';

describe('SuperSwart API Integration Test Suite', () => {
  let server: http.Server;
  let baseUrl: string;
  let ownerToken: string;
  let salesmanToken: string;
  let testCustomerId: string;
  const testPhone = `01799${Math.floor(100000 + Math.random() * 900000)}`;

  before(async () => {
    // 1. Connect to MongoDB
    const isConnected = await connectDatabase();
    assert.ok(isConnected, 'Database must be connected for integration testing');

    // 2. Ensure default owner exists
    await ensureDefaultOwner();

    // 3. Start Express server on random free port
    const app = createApp();
    server = http.createServer(app);

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const address = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${address.port}`;
        console.log(`[Integration Test] Server running at ${baseUrl}`);
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
  });

  describe('1. Health, Root & Middleware Integration', () => {
    it('GET / returns active API metadata', async () => {
      const res = await fetch(`${baseUrl}/`);
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.status, 'active');
      assert.equal(json.health, '/api/health');
    });

    it('GET /api/health verifies live system and database connectivity', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.status, 'ok');
      assert.equal(json.database.isConnected, true);
      assert.equal(json.database.state, 'connected');
    });

    it('GET /api/non-existent-endpoint triggers 404 handler', async () => {
      const res = await fetch(`${baseUrl}/api/non-existent-endpoint`);
      assert.equal(res.status, 404);
      const json = await res.json();
      assert.equal(json.error, 'NOT_FOUND');
    });

    it('enforces Helmet security headers on responses', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    });

    it('allows CORS from official production frontend domain', async () => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://client-superswart.vercel.app' },
      });
      assert.equal(res.headers.get('access-control-allow-origin'), 'https://client-superswart.vercel.app');
    });

    it('blocks arbitrary third-party .vercel.app domains from CORS', async () => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil-attacker.vercel.app' },
      });
      assert.equal(res.headers.get('access-control-allow-origin'), null);
    });

    it('allows project-scoped Vercel preview deployments', async () => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://client-preview1-hossenabir694-8414s-projects.vercel.app' },
      });
      assert.equal(
        res.headers.get('access-control-allow-origin'),
        'https://client-preview1-hossenabir694-8414s-projects.vercel.app'
      );
    });
  });

  describe('2. Authentication & Authorization Integration', () => {
    it('POST /api/auth/login rejects invalid credentials with 401', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'wrong@example.com',
          password: 'badpassword123',
        }),
      });
      assert.equal(res.status, 401);
      const json = await res.json();
      assert.equal(json.error, 'UNAUTHORIZED');
      // Verify RateLimit headers are attached
      assert.ok(
        res.headers.has('ratelimit') ||
        res.headers.has('ratelimit-limit') ||
        res.headers.has('x-ratelimit-limit')
      );
    });

    it('POST /api/auth/login accepts owner login and returns valid JWT', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'owner@superswart.com',
          password: 'owner123456',
        }),
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(json.data.token, 'JWT token must be present');
      assert.equal(json.data.user.role, 'owner');
      ownerToken = json.data.token;
    });

    it('POST /api/auth/login accepts salesman login and returns salesman JWT', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'salesman1@superswart.com',
          password: 'salesman123456',
        }),
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(json.data.token, 'JWT token must be present');
      assert.equal(json.data.user.role, 'salesman');
      salesmanToken = json.data.token;
    });

    it('GET /api/auth/me returns current user profile with valid Bearer token', async () => {
      const res = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.role, 'owner');
    });

    it('GET /api/auth/me rejects request without Authorization header', async () => {
      const res = await fetch(`${baseUrl}/api/auth/me`);
      assert.equal(res.status, 401);
    });

    it('GET /api/auth/me rejects tampered or expired token', async () => {
      const res = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: 'Bearer invalid.tampered.token' },
      });
      assert.equal(res.status, 401);
    });

    it('forbids salesmen from accessing owner-only endpoints (Role-based access)', async () => {
      // /api/audit-logs is owner-restricted
      const res = await fetch(`${baseUrl}/api/audit-logs`, {
        headers: { Authorization: `Bearer ${salesmanToken}` },
      });
      assert.equal(res.status, 403);
    });
  });

  describe('3. Store Settings Integration', () => {
    it('GET /api/settings returns SuperSwart store settings', async () => {
      const res = await fetch(`${baseUrl}/api/settings`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.shopName, 'SuperSwart');
    });
  });

  describe('4. Customer Management & Loyalty Points Integration', () => {
    it('POST /api/customers registers a new customer profile', async () => {
      const res = await fetch(`${baseUrl}/api/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          name: 'Integration Test Customer',
          phone: testPhone,
          email: 'integration.test@example.com',
          address: 'Mirpur, Dhaka',
        }),
      });
      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.phone, testPhone);
      assert.equal(json.data.points, 0);
      assert.equal(json.data.tier, 'regular');
      testCustomerId = json.data._id;
    });

    it('POST /api/customers rejects duplicate phone number', async () => {
      const res = await fetch(`${baseUrl}/api/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          name: 'Duplicate Phone Customer',
          phone: testPhone,
        }),
      });
      assert.equal(res.status, 409); // Conflict
    });

    it('GET /api/customers/by-phone/:phone retrieves existing customer', async () => {
      const res = await fetch(`${baseUrl}/api/customers/by-phone/${testPhone}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data._id, testCustomerId);
    });
  });

  describe('5. Products & Expiry Alerts Integration', () => {
    it('GET /api/products returns product catalog with pagination', async () => {
      const res = await fetch(`${baseUrl}/api/products?limit=5`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(Array.isArray(json.data.items));
      assert.ok(json.data.pagination);
    });

    it('GET /api/products hides purchasePrice for salesman (Data Privacy)', async () => {
      const res = await fetch(`${baseUrl}/api/products?limit=5`, {
        headers: { Authorization: `Bearer ${salesmanToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      for (const item of json.data.items) {
        assert.equal(item.purchasePrice, undefined, 'Salesmen must not see purchasePrice');
      }
    });

    it('GET /api/products/expiry/alerts returns expiry metrics and windows', async () => {
      const res = await fetch(`${baseUrl}/api/products/expiry/alerts?window=all`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok('totalExpiring' in json.data);
      assert.ok('expiredCount' in json.data);
      assert.ok('within7DaysCount' in json.data);
      assert.ok('within15DaysCount' in json.data);
      assert.ok('within30DaysCount' in json.data);
      assert.ok('totalStockValueAtRisk' in json.data);
    });
  });

  describe('6. POS Checkout & Loyalty Accrual Integration', () => {
    it('POST /api/sales completes sale and awards loyalty points', async () => {
      // 1. Pick an active product with stock
      const prodRes = await fetch(`${baseUrl}/api/products?limit=1&stockStatus=in_stock`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const prodJson = await prodRes.json();
      if (!prodJson.data.items || prodJson.data.items.length === 0) {
        console.log('Skipping sale checkout integration: no in_stock product available');
        return;
      }

      const product = prodJson.data.items[0];
      const initialStock = product.stock;
      const buyQty = 1;
      const unitPrice = product.sellingPrice;
      const subtotal = Number((buyQty * unitPrice).toFixed(2));
      const paidAmount = Math.ceil(subtotal + 100);

      // 2. Execute sale
      const saleRes = await fetch(`${baseUrl}/api/sales`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          items: [{ productId: product._id, qty: buyQty }],
          customerId: testCustomerId,
          customerPhone: testPhone,
          paymentMethod: 'cash',
          paidAmount,
          discountType: 'flat',
          discountValue: 0,
        }),
      });

      assert.equal(saleRes.status, 201);
      const saleJson = await saleRes.json();
      assert.equal(saleJson.success, true);
      assert.ok(saleJson.data.invoiceNo.startsWith('INV-'));
      assert.equal(saleJson.data.total, subtotal);
      assert.equal(saleJson.data.paidAmount, paidAmount);
      assert.equal(saleJson.data.changeAmount, Number((paidAmount - subtotal).toFixed(2)));

      // Expected points: 1 pt per ৳100
      const expectedPoints = Math.floor(subtotal / 100);
      assert.equal(saleJson.data.pointsEarned, expectedPoints);

      // 3. Verify stock deduction
      const verifyProdRes = await fetch(`${baseUrl}/api/products/${product._id}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const verifyProdJson = await verifyProdRes.json();
      assert.equal(verifyProdJson.data.stock, initialStock - buyQty);

      // 4. Verify customer points balance updated
      const verifyCustRes = await fetch(`${baseUrl}/api/customers/${testCustomerId}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const verifyCustJson = await verifyCustRes.json();
      assert.equal(verifyCustJson.data.points, expectedPoints);
      assert.equal(verifyCustJson.data.totalSpent, subtotal);
      assert.equal(verifyCustJson.data.visitCount, 1);

      // 5. Data Privacy: Verify salesman cannot see wholesale cost or profit in customer profile recent sales
      const salesmanCustRes = await fetch(`${baseUrl}/api/customers/${testCustomerId}`, {
        headers: { Authorization: `Bearer ${salesmanToken}` },
      });
      assert.equal(salesmanCustRes.status, 200);
      const salesmanCustJson = await salesmanCustRes.json();
      assert.ok(salesmanCustJson.data.recentSales.length > 0);
      const salesmanRecentSale = salesmanCustJson.data.recentSales[0];
      assert.equal(salesmanRecentSale.totalCost, undefined, 'Salesman must not see sale totalCost');
      assert.equal(salesmanRecentSale.profit, undefined, 'Salesman must not see sale profit');
      assert.equal(salesmanRecentSale.items[0].unitCost, undefined, 'Salesman must not see item unitCost');

      // 6. Data Privacy: Verify owner CAN see wholesale cost and profit in customer profile recent sales
      const ownerRecentSale = verifyCustJson.data.recentSales[0];
      assert.ok(ownerRecentSale.totalCost !== undefined, 'Owner must see sale totalCost');
      assert.ok(ownerRecentSale.profit !== undefined, 'Owner must see sale profit');
      assert.ok(ownerRecentSale.items[0].unitCost !== undefined, 'Owner must see item unitCost');
    });
  });

  describe('Security: ReDoS & Regex Injection Resistance', () => {
    it('GET /api/products handles dangerous regex strings without hanging or erroring', async () => {
      const redosQuery = encodeURIComponent('((a+)+)+$');
      const res = await fetch(`${baseUrl}/api/products?q=${redosQuery}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(Array.isArray(json.data.items));
    });

    it('GET /api/customers handles unclosed brackets and regex metacharacters safely', async () => {
      const malformedQuery = encodeURIComponent('[unclosed(regex.*+');
      const res = await fetch(`${baseUrl}/api/customers?search=${malformedQuery}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
    });

    it('GET /api/users handles catastrophic regex payloads safely', async () => {
      const redosQuery = encodeURIComponent('(a|aa)+$');
      const res = await fetch(`${baseUrl}/api/users?q=${redosQuery}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
    });

    it('GET /api/purchase-orders handles regex payloads safely', async () => {
      const redosQuery = encodeURIComponent('PO-.*+?^${}()|[]');
      const res = await fetch(`${baseUrl}/api/purchase-orders?q=${redosQuery}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
    });
  });
});
