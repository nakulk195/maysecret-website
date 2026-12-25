/* eslint-disable @typescript-eslint/no-var-requires */
export {};

// These focused tests exercise the server quote rules with an in-memory
// Supabase query shape; no credentials, network, or payment gateway are used.
const checkout = require('../../api/lib/checkout');

const bundle = {
  campaignId: 'festive-glow-bogo-999',
  primaryProductId: 'serum-id',
  includedProductIds: ['spray-id', 'serum-id'],
};

const bogoCart = [
  { product_id: 'spray-id', quantity: 1, products: { id: 'spray-id', product_number: 1, name: 'Sunscreen', image: '', price: 489, stock: 1 } },
  { product_id: 'serum-id', quantity: 1, products: { id: 'serum-id', product_number: 2, name: 'Serum', image: '', price: 769, stock: 1 } },
];

const adminForCart = (cart: any[]) => ({
  from: jest.fn(() => ({
    select: jest.fn(() => ({
      eq: jest.fn(async () => ({ data: cart, error: null })),
    })),
  })),
});

describe('secure BOGO server quote rules', () => {
  const environment = { ...process.env };

  beforeEach(() => {
    process.env.BOGO_CAMPAIGN_ENABLED = 'true';
    process.env.BOGO_CAMPAIGN_START_AT = '2020-01-01T00:00:00+05:30';
    process.env.BOGO_CAMPAIGN_END_AT = '2030-01-01T00:00:00+05:30';
  });

  afterAll(() => { process.env = environment; });

  it('prices a valid complete pair at ₹999 exactly once', async () => {
    const quote = await checkout.buildQuote({ admin: adminForCart(bogoCart), userId: 'user', bogoBundle: bundle });
    expect(quote.total).toBe(999);
    expect(quote.lines.map((line: any) => line.unitPrice).sort((a: number, b: number) => a - b)).toEqual([0, 999]);
  });

  it('rejects a duplicate/mismatched BOGO pair and out-of-stock products', async () => {
    await expect(checkout.buildQuote({
      admin: adminForCart([{ ...bogoCart[0], quantity: 2, products: { ...bogoCart[0].products, stock: 2 } }, bogoCart[1]]), userId: 'user', bogoBundle: bundle,
    })).rejects.toThrow('exactly one');
    await expect(checkout.buildQuote({
      admin: adminForCart([{ ...bogoCart[0], products: { ...bogoCart[0].products, stock: 0 } }, bogoCart[1]]), userId: 'user', bogoBundle: bundle,
    })).rejects.toThrow('out of stock');
  });

  it('rejects manipulated bundle product IDs and keeps a normal cart at its product price', async () => {
    await expect(checkout.buildQuote({
      admin: adminForCart(bogoCart), userId: 'user', bogoBundle: { ...bundle, includedProductIds: ['wrong', 'serum-id'] },
    })).rejects.toThrow('selection is invalid');
    const quote = await checkout.buildQuote({
      admin: adminForCart([{ product_id: 'normal', quantity: 1, products: { id: 'normal', product_number: 4, name: 'Normal', image: '', price: 1399, stock: 1 } }]),
      userId: 'user',
    });
    expect(quote.total).toBe(1399);
  });

  it('rejects a Razorpay payment with a mismatched amount even after a callback signature', async () => {
    const razorpay = { payments: { fetch: jest.fn(async () => ({ id: 'pay_1', order_id: 'order_1', amount: 1, currency: 'INR', status: 'captured' })) } };
    await expect(checkout.verifyCapturedRazorpayPayment(
      razorpay,
      { razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1' },
      999
    )).rejects.toThrow('does not match');
  });

  it('rejects an invalid Razorpay callback signature before finalization', () => {
    process.env.RAZORPAY_KEY_SECRET = 'test-secret';
    expect(() => checkout.verifyRazorpaySignature({
      razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'not-valid',
    })).toThrow('signature verification failed');
  });
});
