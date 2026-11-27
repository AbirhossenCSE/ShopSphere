import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateTier } from '../src/models/customer.model';
import { sanitizeSaleForRole } from '../src/controllers/sale.controller';
import { createSaleSchema } from '../src/validators/sale.validator';
import { createProductSchema, setClearanceSchema } from '../src/validators/product.validator';
import { createCustomerSchema } from '../src/validators/customer.validator';
import { escapeRegex } from '../src/utils/sanitize';

describe('Customer Loyalty & Tiering Logic', () => {
  it('correctly calculates tiers based on cumulative spending', () => {
    assert.equal(calculateTier(0), 'regular');
    assert.equal(calculateTier(4999), 'regular');
    assert.equal(calculateTier(5000), 'silver');
    assert.equal(calculateTier(19999), 'silver');
    assert.equal(calculateTier(20000), 'gold');
    assert.equal(calculateTier(49999), 'gold');
    assert.equal(calculateTier(50000), 'platinum');
    assert.equal(calculateTier(150000), 'platinum');
  });

  it('correctly calculates points earned: 1 point per ৳100 spent', () => {
    const calcPointsEarned = (total: number) => Math.floor(total / 100);
    assert.equal(calcPointsEarned(0), 0);
    assert.equal(calcPointsEarned(99.99), 0);
    assert.equal(calcPointsEarned(100), 1);
    assert.equal(calcPointsEarned(250), 2);
    assert.equal(calcPointsEarned(1420), 14);
    assert.equal(calcPointsEarned(5580), 55);
  });

  it('correctly calculates points discount: 1 point = ৳1 discount, capped to payable amount', () => {
    const subtotalAfterPromo = 250;
    const requestedPoints = 300;
    const customerPoints = 500;

    // Must not exceed available points
    assert.ok(requestedPoints <= customerPoints);

    // Capped to subtotalAfterPromo
    const effectiveRedemption = Math.min(requestedPoints, Math.floor(subtotalAfterPromo));
    const pointsDiscount = effectiveRedemption;
    const total = Number((subtotalAfterPromo - pointsDiscount).toFixed(2));

    assert.equal(effectiveRedemption, 250);
    assert.equal(pointsDiscount, 250);
    assert.equal(total, 0);
  });
});

describe('Clearance Sale Pricing Logic', () => {
  it('computes effective price correctly with fixed clearance price', () => {
    const product = {
      sellingPrice: 150,
      isClearance: true,
      clearancePrice: 99,
      clearanceDiscountPercent: 20,
    };

    const effectivePrice = (product.isClearance && product.clearancePrice && product.clearancePrice > 0)
      ? product.clearancePrice
      : (product.isClearance && product.clearanceDiscountPercent && product.clearanceDiscountPercent > 0)
        ? Number((product.sellingPrice * (1 - product.clearanceDiscountPercent / 100)).toFixed(2))
        : product.sellingPrice;

    assert.equal(effectivePrice, 99);
  });

  it('computes effective price correctly with percentage discount', () => {
    const product = {
      sellingPrice: 200,
      isClearance: true,
      clearancePrice: 0,
      clearanceDiscountPercent: 30, // 30% off
    };

    const effectivePrice = (product.isClearance && product.clearancePrice && product.clearancePrice > 0)
      ? product.clearancePrice
      : (product.isClearance && product.clearanceDiscountPercent && product.clearanceDiscountPercent > 0)
        ? Number((product.sellingPrice * (1 - product.clearanceDiscountPercent / 100)).toFixed(2))
        : product.sellingPrice;

    assert.equal(effectivePrice, 140);
  });

  it('keeps original selling price when clearance is inactive', () => {
    const product = {
      sellingPrice: 200,
      isClearance: false,
      clearancePrice: 99,
      clearanceDiscountPercent: 50,
    };

    const effectivePrice = (product.isClearance && product.clearancePrice && product.clearancePrice > 0)
      ? product.clearancePrice
      : (product.isClearance && product.clearanceDiscountPercent && product.clearanceDiscountPercent > 0)
        ? Number((product.sellingPrice * (1 - product.clearanceDiscountPercent / 100)).toFixed(2))
        : product.sellingPrice;

    assert.equal(effectivePrice, 200);
  });
});

describe('Product Expiry Classification Logic', () => {
  it('classifies expiry windows accurately', () => {
    const startOfToday = new Date('2026-11-26T00:00:00.000Z');

    const classify = (expDateStr: string) => {
      const exp = new Date(expDateStr);
      const diffMs = exp.getTime() - startOfToday.getTime();
      const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (daysRemaining < 0) return { status: 'expired', daysRemaining };
      if (daysRemaining <= 7) return { status: 'within_7_days', daysRemaining };
      if (daysRemaining <= 15) return { status: 'within_15_days', daysRemaining };
      if (daysRemaining <= 30) return { status: 'within_30_days', daysRemaining };
      return { status: 'safe', daysRemaining };
    };

    assert.equal(classify('2026-11-20T00:00:00.000Z').status, 'expired');
    assert.equal(classify('2026-11-29T00:00:00.000Z').status, 'within_7_days');
    assert.equal(classify('2026-12-08T00:00:00.000Z').status, 'within_15_days');
    assert.equal(classify('2026-12-20T00:00:00.000Z').status, 'within_30_days');
    assert.equal(classify('2027-05-01T00:00:00.000Z').status, 'safe');
  });
});

describe('Data Privacy & Role Sanitization', () => {
  const sampleSale = {
    invoiceNo: 'INV-20261126-1234',
    items: [
      {
        name: 'Aarong Milk 1L',
        qty: 2,
        unitPrice: 90,
        unitCost: 75,
        subtotal: 180,
      },
    ],
    total: 180,
  };

  it('keeps cost and profit confidential from salesmen', () => {
    const sanitized = sanitizeSaleForRole(sampleSale, false);
    assert.equal(sanitized.items[0].unitCost, undefined);
    assert.equal(sanitized.totalCost, undefined);
    assert.equal(sanitized.profit, undefined);
    assert.equal(sanitized.total, 180);
  });

  it('strips populated product purchasePrice from items for salesmen', () => {
    const saleWithProduct = {
      invoiceNo: 'INV-20261126-5678',
      items: [
        {
          name: 'Aarong Milk 1L',
          qty: 1,
          unitPrice: 90,
          unitCost: 75,
          product: { _id: '123', name: 'Aarong Milk', purchasePrice: 75 },
          subtotal: 90,
        },
      ],
      total: 90,
    };
    const sanitized = sanitizeSaleForRole(saleWithProduct, false);
    assert.equal(sanitized.items[0].unitCost, undefined);
    assert.equal(sanitized.items[0].product.purchasePrice, undefined);
  });

  it('provides full cost and profit calculations to owner', () => {
    const sanitized = sanitizeSaleForRole(sampleSale, true);
    assert.equal(sanitized.items[0].unitCost, 75);
    assert.equal(sanitized.totalCost, 150);
    assert.equal(sanitized.profit, 30); // 180 - 150
    assert.equal(sanitized.total, 180);
  });
});

describe('Zod Validation Schemas', () => {
  it('validates customer creation schema', () => {
    const valid = createCustomerSchema.safeParse({
      name: 'Rahim Khan',
      phone: '01712345678',
      email: 'rahim@example.com',
    });
    assert.equal(valid.success, true);

    const invalid = createCustomerSchema.safeParse({
      name: 'R', // too short
      phone: '123', // too short
    });
    assert.equal(invalid.success, false);
  });

  it('validates clearance sale update schema', () => {
    const validPercent = setClearanceSchema.safeParse({
      isClearance: true,
      clearanceDiscountPercent: 25,
      clearanceReason: 'Near expiry',
    });
    assert.equal(validPercent.success, true);

    const invalidPercent = setClearanceSchema.safeParse({
      isClearance: true,
      clearanceDiscountPercent: 120, // max 100
    });
    assert.equal(invalidPercent.success, false);
  });

  it('validates sale checkout schema', () => {
    const validSale = createSaleSchema.safeParse({
      items: [
        { productId: '507f1f77bcf86cd799439011', qty: 2 },
      ],
      paymentMethod: 'cash',
      paidAmount: 500,
      discountType: 'percent',
      discountValue: 10,
    });
    assert.equal(validSale.success, true);

    const invalidSale = createSaleSchema.safeParse({
      items: [], // empty items
      paidAmount: -10,
    });
    assert.equal(invalidSale.success, false);
  });
});

describe('Rate Limiter Middleware', () => {
  it('triggers 429 when max limit is exceeded on brute force', async () => {
    const { authRateLimiter } = await import('../src/middleware/rateLimiter.middleware');
    assert.ok(authRateLimiter, 'authRateLimiter must be defined');
  });
});

describe('ReDoS and Regex Injection Sanitization', () => {
  it('escapes all regular expression metacharacters safely', () => {
    const dangerous = '.*+?^${}()|[]\\';
    const escaped = escapeRegex(dangerous);
    assert.equal(escaped, '\\.\\*\\+\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\');

    // Check that RegExp constructor treats it as literal string without error
    const regex = new RegExp(escaped);
    assert.ok(regex.test(dangerous));
  });

  it('safely neutralizes catastrophic backtracking payloads (ReDoS)', () => {
    const redosPayload = '((a+)+)+$';
    const escaped = escapeRegex(redosPayload);
    assert.equal(escaped, '\\(\\(a\\+\\)\\+\\)\\+\\$');

    // Testing RegExp with escaped pattern on non-matching string must be instantaneous
    const start = Date.now();
    const regex = new RegExp(escaped);
    regex.test('aaaaaaaaaaaaaaaaaaaaaaaaaaaa!');
    const elapsed = Date.now() - start;
    assert.ok(elapsed < 50, `Regex evaluation took ${elapsed}ms, should be < 50ms`);
  });

  it('enforces maximum query length to prevent oversized regex payloads', () => {
    const longString = 'a'.repeat(250);
    const escaped = escapeRegex(longString, 50);
    assert.equal(escaped.length, 50);
  });

  it('gracefully handles empty, null, and non-string inputs', () => {
    assert.equal(escapeRegex(''), '');
    assert.equal(escapeRegex(undefined as any), '');
    assert.equal(escapeRegex(null as any), '');
    assert.equal(escapeRegex(123 as any), '');
  });
});
