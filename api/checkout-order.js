const Razorpay = require('razorpay');
const {
  authenticateRequest,
  buildQuote,
  clearQuotedCartItems,
  createOrderFromQuote,
  getClients,
  getRequiredEnv,
  validateSavedQuote,
  verifyCapturedRazorpayPayment,
  verifyRazorpaySignature,
} = require('./lib/checkout');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  try {
    const { paymentMethod, address, bogoBundle, couponCode, razorpayResponse } = req.body || {};
    if (!address?.fullName || !address?.mobileNumber || !address?.houseNo || !address?.city || !address?.state || !address?.pincode) {
      throw new Error('A complete delivery address is required.');
    }
    if (!['COD', 'Razorpay'].includes(paymentMethod)) throw new Error('Unsupported payment method.');

    const { auth, admin } = getClients();
    const user = await authenticateRequest(req, auth);
    let quote;
    let finalizationClaimed = false;

    if (paymentMethod === 'COD') {
      quote = await buildQuote({ admin, userId: user.id, bogoBundle, couponCode });
    } else {
      verifyRazorpaySignature(razorpayResponse);
      const { data: intent, error } = await admin
        .from('checkout_intents')
        .select('*')
        .eq('razorpay_order_id', razorpayResponse.razorpay_order_id)
        .eq('user_id', user.id)
        .maybeSingle();
      if (error || !intent) throw new Error('This payment order is invalid.');
      if (intent.status === 'completed') {
        const { data: completedOrder } = await admin.from('orders').select('*').eq('razorpay_order_id', intent.razorpay_order_id).maybeSingle();
        if (completedOrder) return res.status(200).json({ success: true, order: completedOrder, alreadyCompleted: true });
        throw new Error('This payment order has already been processed.');
      }
      if (new Date(intent.expires_at).getTime() < Date.now()) throw new Error('This payment order has expired. Please try again.');

      const razorpay = new Razorpay({ key_id: getRequiredEnv('RAZORPAY_KEY_ID'), key_secret: getRequiredEnv('RAZORPAY_KEY_SECRET') });
      const razorpayOrder = await razorpay.orders.fetch(razorpayResponse.razorpay_order_id);
      if (
        Number(razorpayOrder.amount) !== Math.round(Number(intent.amount) * 100) ||
        String(razorpayOrder.notes?.checkout_intent_id || '') !== String(intent.id) ||
        String(razorpayOrder.notes?.user_id || '') !== user.id
      ) throw new Error('The payment amount does not match the secure checkout.');

      await verifyCapturedRazorpayPayment(razorpay, razorpayResponse, intent.amount);

      const { error: claimError } = await admin.from('checkout_finalizations').insert({
        razorpay_order_id: intent.razorpay_order_id,
        user_id: user.id,
      });
      if (claimError) {
        const { data: finalization } = await admin
          .from('checkout_finalizations')
          .select('order_id')
          .eq('razorpay_order_id', intent.razorpay_order_id)
          .eq('user_id', user.id)
          .maybeSingle();
        if (finalization?.order_id) {
          const { data: existingOrder } = await admin.from('orders').select('*').eq('id', finalization.order_id).maybeSingle();
          if (existingOrder) return res.status(200).json({ success: true, order: existingOrder, alreadyCompleted: true });
        }
        throw new Error('This payment is already being finalized. Please refresh your orders shortly.');
      }
      finalizationClaimed = true;
      quote = intent.quote;
      // An existing 15-minute Razorpay intent was generated while the campaign
      // was active. Honour that paid intent after the public banner switches off
      // so a customer is never charged for an order the server then rejects.
      await validateSavedQuote(admin, quote, { allowExpiredPromotion: true });
    }

    try {
      const order = await createOrderFromQuote({
        admin,
        userId: user.id,
        quote,
        address,
        paymentMethod,
        paymentStatus: paymentMethod === 'Razorpay' ? 'Paid' : 'Pending',
        razorpayResponse: paymentMethod === 'Razorpay' ? razorpayResponse : null,
      });
      if (paymentMethod === 'Razorpay') {
        await admin.from('checkout_finalizations').update({ order_id: order.id, completed_at: new Date().toISOString() }).eq('razorpay_order_id', razorpayResponse.razorpay_order_id);
        await admin.from('checkout_intents').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('razorpay_order_id', razorpayResponse.razorpay_order_id);
      }
      await clearQuotedCartItems(admin, user.id, quote);
      return res.status(200).json({ success: true, order });
    } catch (error) {
      if (finalizationClaimed) {
        await admin.from('checkout_finalizations').delete().eq('razorpay_order_id', razorpayResponse.razorpay_order_id).eq('user_id', user.id);
      }
      throw error;
    }
  } catch (error) {
    console.error('[checkout-order]', error.message);
    return res.status(error.message.includes('Authentication') || error.message.includes('session') ? 401 : 400).json({ success: false, error: error.message || 'Could not complete checkout.' });
  }
};
