const crypto = require('crypto');
const Razorpay = require('razorpay');
const { authenticateRequest, buildQuote, getClients, getRequiredEnv } = require('./lib/checkout');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  try {
    const { auth, admin } = getClients();
    const user = await authenticateRequest(req, auth);
    const quote = await buildQuote({ admin, userId: user.id, bogoBundle: req.body?.bogoBundle, couponCode: req.body?.couponCode });
    if (quote.total <= 0) return res.status(400).json({ success: false, error: 'The order total must be greater than zero.' });

    const razorpay = new Razorpay({ key_id: getRequiredEnv('RAZORPAY_KEY_ID'), key_secret: getRequiredEnv('RAZORPAY_KEY_SECRET') });
    const intentId = crypto.randomUUID();
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(quote.total * 100),
      currency: 'INR',
      receipt: `ms_${intentId.slice(0, 18)}`,
      payment_capture: 1,
      notes: { checkout_intent_id: intentId, user_id: user.id },
    });

    const { error } = await admin.from('checkout_intents').insert({
      id: intentId,
      user_id: user.id,
      razorpay_order_id: razorpayOrder.id,
      amount: quote.total,
      quote,
      expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    });
    if (error) throw new Error('Could not prepare this secure checkout. Please try again.');

    return res.status(200).json({ success: true, order: razorpayOrder, quote: { total: quote.total, subtotal: quote.subtotal, discount: quote.discount } });
  } catch (error) {
    console.error('[create-order]', error.message);
    return res.status(error.message.includes('Authentication') || error.message.includes('session') ? 401 : 400).json({ success: false, error: error.message || 'Unable to create payment order.' });
  }
};
