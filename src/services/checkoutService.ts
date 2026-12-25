import { User } from '@supabase/supabase-js';
import { CartItem } from '../contexts/CartContext';
import { BogoBundleSelection } from '../config/bogoCampaign';
import { supabase } from '../lib/supabase';
import { loadRazorpay } from '../utils/razorpay';
import { getErrorMessage, withTimeout } from '../utils/safeAsync';
import { safeRemoveItem } from '../utils/safeStorage';
import { ShipmentService } from './shipmentService';

export interface CheckoutAddress {
  id?: string;
  fullName: string;
  mobileNumber: string;
  emailAddress: string;
  houseNo: string;
  apartment?: string;
  area?: string;
  landmark?: string;
  pincode: string;
  city: string;
  state: string;
  country: string;
}

interface CheckoutParams {
  user: User;
  cart: CartItem[];
  /** Display-only amount. The server deliberately ignores it. */
  totalAmount: number;
  address: CheckoutAddress;
  clearCart: () => Promise<void>;
  bogoBundle?: BogoBundleSelection | null;
  couponCode?: string;
}

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

const getAccessToken = async (): Promise<string> => {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) throw new Error('Your session has expired. Please sign in again.');
  return data.session.access_token;
};

const postSecureCheckout = async <T>(path: string, body: Record<string, unknown>): Promise<T> => {
  const accessToken = await getAccessToken();
  const response = await withTimeout(
    fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(body),
    }),
    15000,
    'Checkout request timed out'
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) throw new Error(data.error || 'Unable to complete secure checkout.');
  return data as T;
};

const createRazorpayOrder = (bogoBundle?: BogoBundleSelection | null, couponCode?: string) =>
  postSecureCheckout<{ order: any }>('/api/create-order', { bogoBundle, couponCode });

const finalizeCheckout = (
  paymentMethod: 'COD' | 'Razorpay',
  address: CheckoutAddress,
  bogoBundle?: BogoBundleSelection | null,
  couponCode?: string,
  razorpayResponse?: RazorpayResponse
) => postSecureCheckout<{ order: any }>('/api/checkout-order', {
  paymentMethod,
  address,
  bogoBundle,
  couponCode,
  razorpayResponse,
});

const afterOrderSaved = async (order: any, clearCart: () => Promise<void>) => {
  // The API has already removed only the checked-out cart lines. Reloading here
  // refreshes UI state without deleting products added in another tab.
  try {
    await clearCart();
  } catch (cartError) {
    console.error('[checkoutService] Order saved but cart refresh failed:', getErrorMessage(cartError));
  }
  safeRemoveItem('shipping_address');
  await ShipmentService.createShipmentForOrderSafely(order.id);
  return order;
};

export const createCashOnDeliveryOrder = async ({ user, cart, address, clearCart, bogoBundle, couponCode }: CheckoutParams) => {
  if (!user || !cart.length) throw new Error('Your cart is empty');
  if (!address) throw new Error('Please select a delivery address');
  const { order } = await finalizeCheckout('COD', address, bogoBundle, couponCode);
  return afterOrderSaved(order, clearCart);
};

export const startRazorpayCheckout = async ({ user, cart, address, clearCart, bogoBundle, couponCode }: CheckoutParams) => {
  if (!user || !cart.length) throw new Error('Your cart is empty');
  if (!address) throw new Error('Please select a delivery address');

  const isLoaded = await loadRazorpay();
  if (!isLoaded || !window.Razorpay) throw new Error('Razorpay could not be loaded. Please try again.');

  const { order: razorpayOrder } = await createRazorpayOrder(bogoBundle, couponCode);
  const razorpayKeyId = process.env.REACT_APP_RAZORPAY_KEY_ID;
  if (!razorpayKeyId) throw new Error('Razorpay key is not configured');

  return new Promise<any>((resolve, reject) => {
    const options = {
      key: razorpayKeyId,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      name: 'MAY SECRET',
      description: 'Premium skincare products',
      order_id: razorpayOrder.id,
      handler: async (response: RazorpayResponse) => {
        try {
          const { order } = await finalizeCheckout('Razorpay', address, bogoBundle, couponCode, response);
          resolve(await afterOrderSaved(order, clearCart));
        } catch (error) {
          console.error('[checkoutService] Payment completed but checkout finalization failed:', getErrorMessage(error));
          reject(error);
        }
      },
      prefill: {
        name: address.fullName || user.user_metadata?.full_name || user.email || 'Customer',
        email: address.emailAddress || user.email || '',
        contact: address.mobileNumber || '',
      },
      notes: { user_id: user.id },
      theme: { color: '#111827' },
      modal: { ondismiss: () => reject(new Error('Payment cancelled')) },
    };
    new window.Razorpay(options).open();
  });
};
