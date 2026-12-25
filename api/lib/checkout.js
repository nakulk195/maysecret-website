const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const BOGO_CAMPAIGN_ID = 'festive-glow-bogo-999';
const BOGO_PRICE = 999;
const BOGO_PRODUCT_NUMBERS = [1, 2];

const getRequiredEnv = (name, fallbackName) => {
  const value = process.env[name] || (fallbackName ? process.env[fallbackName] : undefined);
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
};

const getClients = () => {
  const url = getRequiredEnv('SUPABASE_URL', 'REACT_APP_SUPABASE_URL');
  const anonKey = getRequiredEnv('SUPABASE_ANON_KEY', 'REACT_APP_SUPABASE_ANON_KEY');
  const serviceRoleKey = getRequiredEnv('SUPABASE_SERVICE_ROLE_KEY');
  return {
    auth: createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } }),
    admin: createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } }),
  };
};

const parseCampaignDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getCampaign = () => ({
  enabled: process.env.BOGO_CAMPAIGN_ENABLED === 'true',
  startAt: parseCampaignDate(process.env.BOGO_CAMPAIGN_START_AT),
  endAt: parseCampaignDate(process.env.BOGO_CAMPAIGN_END_AT),
});

const isCampaignActive = (now = new Date()) => {
  const { enabled, startAt, endAt } = getCampaign();
  return Boolean(enabled && startAt && endAt && endAt > startAt && now >= startAt && now < endAt);
};

const toNumber = (value) => Number(value || 0);
const normalizeProduct = (product) => Array.isArray(product) ? product[0] : product;

const calculateCouponDiscount = (coupon, subtotal) => {
  if (coupon.discount_type === 'fixed') return Math.min(toNumber(coupon.discount_value), subtotal);
  if (coupon.discount_type === 'percentage') return Math.min(Math.round((subtotal * toNumber(coupon.discount_value)) / 100), subtotal);
  if (coupon.discount_type === 'final_price') return Math.max(0, subtotal - Math.max(0, toNumber(coupon.discount_value)));
  return 0;
};

const applyCoupon = async (admin, couponCode, subtotal) => {
  if (!couponCode) return { discount: 0, coupon: null };
  const { data, error } = await admin
    .from('coupons')
    .select('id, code, discount_type, discount_value, min_order, active, expiry_date')
    .ilike('code', String(couponCode).trim().toUpperCase())
    .maybeSingle();

  if (error) throw new Error('Could not validate the coupon.');
  if (!data || !data.active) throw new Error('This coupon is not active.');
  if (data.expiry_date && new Date(data.expiry_date).getTime() < Date.now()) throw new Error('This coupon has expired.');
  if (subtotal < toNumber(data.min_order)) throw new Error(`Minimum order should be ₹${toNumber(data.min_order).toLocaleString('en-IN')}.`);

  const discount = calculateCouponDiscount(data, subtotal);
  if (data.discount_type !== 'free_shipping' && discount <= 0) throw new Error('This coupon cannot be applied to your cart.');
  return { discount, coupon: data };
};

const loadCart = async (admin, userId) => {
  const { data, error } = await admin
    .from('cart')
    .select('product_id, quantity, products:product_id(id, product_number, name, image, price, stock)')
    .eq('user_id', userId);
  if (error) throw new Error('Could not load the cart for checkout.');
  if (!data?.length) throw new Error('Your cart is empty.');

  const lines = data.map((row) => ({ ...row, products: normalizeProduct(row.products) }));
  for (const line of lines) {
    if (!line.products || !Number.isInteger(Number(line.quantity)) || Number(line.quantity) < 1) {
      throw new Error('Your cart contains an invalid product quantity.');
    }
    if (toNumber(line.products.stock) < Number(line.quantity)) {
      throw new Error(`${line.products.name || 'A product'} is out of stock or no longer available in the requested quantity.`);
    }
  }
  return lines;
};

const validateBogoSelection = (cartLines, bundle) => {
  if (!isCampaignActive()) throw new Error('The BOGO campaign is not active.');
  if (!bundle || bundle.campaignId !== BOGO_CAMPAIGN_ID || !Array.isArray(bundle.includedProductIds) || bundle.includedProductIds.length !== 2) {
    throw new Error('The BOGO bundle is invalid.');
  }

  const included = cartLines.filter(line => BOGO_PRODUCT_NUMBERS.includes(Number(line.products.product_number)));
  if (included.length !== 2 || included.some(line => Number(line.quantity) !== 1)) {
    throw new Error('The BOGO offer requires exactly one Rice Brightening Serum and one Sunscreen Spray.');
  }
  const productNumbers = new Set(included.map(line => Number(line.products.product_number)));
  if (productNumbers.size !== 2 || !productNumbers.has(1) || !productNumbers.has(2)) {
    throw new Error('The BOGO products do not match the current campaign.');
  }

  const expectedIds = new Set(included.map(line => String(line.product_id)));
  const suppliedIds = new Set(bundle.includedProductIds.map(String));
  if (suppliedIds.size !== 2 || [...expectedIds].some(id => !suppliedIds.has(id)) || !expectedIds.has(String(bundle.primaryProductId))) {
    throw new Error('The BOGO product selection is invalid.');
  }
  return included;
};

const buildQuote = async ({ admin, userId, bogoBundle, couponCode }) => {
  const cartLines = await loadCart(admin, userId);
  const isBogo = Boolean(bogoBundle);
  const bogoLines = isBogo ? validateBogoSelection(cartLines, bogoBundle) : [];
  if (isBogo && couponCode) throw new Error('Coupons cannot be combined with the BOGO offer.');

  const lines = cartLines.map((line) => {
    const isPromotionProduct = bogoLines.some(bogoLine => String(bogoLine.product_id) === String(line.product_id));
    const unitPrice = isPromotionProduct
      ? String(line.product_id) === String(bogoBundle.primaryProductId) ? BOGO_PRICE : 0
      : toNumber(line.products.price);
    return {
      productId: String(line.product_id),
      productNumber: Number(line.products.product_number),
      name: line.products.name || 'Product',
      image: line.products.image || '',
      quantity: Number(line.quantity),
      unitPrice,
      regularUnitPrice: toNumber(line.products.price),
      promotionId: isPromotionProduct ? BOGO_CAMPAIGN_ID : null,
    };
  });

  const subtotal = lines.reduce((total, line) => total + line.unitPrice * line.quantity, 0);
  const { discount, coupon } = isBogo ? { discount: 0, coupon: null } : await applyCoupon(admin, couponCode, subtotal);
  const promotion = isBogo ? {
    id: BOGO_CAMPAIGN_ID,
    name: 'MAY SECRET – FESTIVE GLOW SALE',
    bundlePrice: BOGO_PRICE,
    primaryProductId: String(bogoBundle.primaryProductId),
  } : null;

  return {
    lines,
    subtotal,
    discount,
    total: Math.max(0, subtotal - discount),
    promotion,
    coupon: coupon ? { id: coupon.id, code: coupon.code, discount: coupon.discount_type } : null,
  };
};

const validateSavedQuote = async (admin, quote, { allowExpiredPromotion = false } = {}) => {
  if (quote?.promotion?.id === BOGO_CAMPAIGN_ID && !allowExpiredPromotion && !isCampaignActive()) {
    throw new Error('The BOGO campaign has expired.');
  }
  const ids = (quote?.lines || []).map(line => line.productId);
  if (!ids.length) throw new Error('This checkout quote is invalid.');
  const { data, error } = await admin.from('products').select('id, stock').in('id', ids);
  if (error || !data) throw new Error('Could not validate current product stock.');
  const stockById = new Map(data.map(product => [String(product.id), toNumber(product.stock)]));
  for (const line of quote.lines) {
    if ((stockById.get(String(line.productId)) || 0) < Number(line.quantity)) {
      throw new Error('A product in this order is no longer available in the requested quantity.');
    }
  }
};

const createOrderFromQuote = async ({ admin, userId, quote, address, paymentMethod, paymentStatus, razorpayResponse }) => {
  const orderPayload = {
    user_id: userId,
    total_amount: quote.total,
    status: 'processing',
    payment_method: paymentMethod,
    payment_status: paymentStatus,
    order_status: 'Confirmed',
    address_id: address?.id || null,
    address: JSON.stringify(address),
    promotion: quote.promotion,
    payment_id: razorpayResponse?.razorpay_payment_id || null,
    razorpay_order_id: razorpayResponse?.razorpay_order_id || null,
    razorpay_signature: razorpayResponse?.razorpay_signature || null,
  };
  const { data: order, error: orderError } = await admin.from('orders').insert(orderPayload).select().single();
  if (orderError || !order) throw new Error('Could not save the order.');

  const orderItems = quote.lines.map(line => ({
    order_id: order.id,
    product_id: line.productId,
    product_number: line.productNumber,
    product_name: line.name,
    product_image: line.image,
    product_price: line.regularUnitPrice,
    quantity: line.quantity,
    price: line.unitPrice,
    promotion_id: line.promotionId,
  }));
  const { error: itemsError } = await admin.from('order_items').insert(orderItems);
  if (itemsError) {
    await admin.from('orders').delete().eq('id', order.id);
    throw new Error('Could not save the order items.');
  }
  return order;
};

const clearQuotedCartItems = async (admin, userId, quote) => {
  const ids = quote.lines.map(line => line.productId);
  const { error } = await admin.from('cart').delete().eq('user_id', userId).in('product_id', ids);
  if (error) {
    // The order is already durable at this point. Do not return a failed
    // checkout after a captured payment; the next cart refresh will surface
    // any remaining lines for support to resolve.
    console.error('[checkout] Order saved but cart cleanup failed:', error.message);
    return false;
  }
  return true;
};

const getBearerToken = (req) => {
  const value = req.headers.authorization || '';
  return value.startsWith('Bearer ') ? value.slice(7) : '';
};

const authenticateRequest = async (req, auth) => {
  const token = getBearerToken(req);
  if (!token) throw new Error('Authentication is required.');
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data?.user) throw new Error('Your session is invalid or expired. Please sign in again.');
  return data.user;
};

const verifyRazorpaySignature = (response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = response || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) throw new Error('Missing payment verification details.');
  const secret = getRequiredEnv('RAZORPAY_KEY_SECRET');
  const expected = crypto.createHmac('sha256', secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  const received = Buffer.from(String(razorpay_signature), 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  if (received.length !== expectedBuffer.length || !crypto.timingSafeEqual(received, expectedBuffer)) {
    throw new Error('Payment signature verification failed.');
  }
};

const verifyCapturedRazorpayPayment = async (razorpay, response, expectedAmount) => {
  const payment = await razorpay.payments.fetch(response.razorpay_payment_id);
  if (
    String(payment.order_id || '') !== String(response.razorpay_order_id) ||
    Number(payment.amount) !== Math.round(Number(expectedAmount) * 100) ||
    String(payment.currency || '').toUpperCase() !== 'INR'
  ) {
    throw new Error('The Razorpay payment does not match the secure checkout.');
  }

  // Order creation requests automatic capture. If the account has not captured
  // an authorised payment yet, capture it server-side before fulfillment.
  if (payment.status === 'authorized') {
    try {
      await razorpay.payments.capture(payment.id, Number(payment.amount), payment.currency);
    } catch (error) {
      // Auto-capture can win this race; the authoritative re-fetch below decides.
      console.warn('[checkout] Razorpay capture attempt did not complete:', error.message);
    }
  }

  const verifiedPayment = await razorpay.payments.fetch(response.razorpay_payment_id);
  if (verifiedPayment.status !== 'captured') {
    throw new Error('Payment is not captured yet. Please do not retry the payment; contact support if the amount was debited.');
  }
  return verifiedPayment;
};

module.exports = {
  authenticateRequest,
  buildQuote,
  clearQuotedCartItems,
  createOrderFromQuote,
  getClients,
  getRequiredEnv,
  validateBogoSelection,
  validateSavedQuote,
  verifyCapturedRazorpayPayment,
  verifyRazorpaySignature,
};
