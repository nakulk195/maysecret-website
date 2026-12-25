import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase, Product } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { resolveSupabaseProductId } from '../utils/productIdResolver';
import { getErrorMessage, withTimeout } from '../utils/safeAsync';
import { safeGetItem, safeRemoveItem, safeSetItem } from '../utils/safeStorage';
import { BOGO_CAMPAIGN_ID, BOGO_PRODUCTS, BogoBundleSelection, BogoPrimaryProduct, isBogoCampaignActive } from '../config/bogoCampaign';
import { getBogoLinePrice, isBogoBundleComplete, isBogoBundleItem as isBundleItem } from '../utils/bogoPricing';
import { products as catalogueProducts } from '../utils/productData';

const BOGO_BUNDLE_STORAGE_KEY = 'maysecret_bogo_bundle';

const readBogoBundle = (): BogoBundleSelection | null => {
  try {
    const stored = safeGetItem(BOGO_BUNDLE_STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (
      parsed?.campaignId !== BOGO_CAMPAIGN_ID ||
      typeof parsed?.primaryProductId !== 'string' ||
      !Array.isArray(parsed?.includedProductIds) ||
      parsed.includedProductIds.length !== 2
    ) return null;
    return parsed as BogoBundleSelection;
  } catch {
    return null;
  }
};

// Types
export interface CartItem {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  cartProduct?: Product;
}

interface CartContextType {
  cart: CartItem[];
  loading: boolean;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  addBogoBundle: (primaryProduct: BogoPrimaryProduct) => Promise<void>;
  clearCart: () => Promise<void>;
  reloadCart: () => Promise<void>;
  getCartTotal: () => number;
  getCartCount: () => number;
  bogoBundle: BogoBundleSelection | null;
  hasActiveBogoBundle: boolean;
  isBogoBundleItem: (productId: string) => boolean;
  getCartItemPrice: (item: CartItem) => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

interface CartProviderProps {
  children: ReactNode;
}

export const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [bogoBundle, setBogoBundle] = useState<BogoBundleSelection | null>(() => readBogoBundle());

  const persistBogoBundle = (bundle: BogoBundleSelection | null) => {
    setBogoBundle(bundle);
    if (bundle) {
      safeSetItem(BOGO_BUNDLE_STORAGE_KEY, JSON.stringify(bundle));
    } else {
      safeRemoveItem(BOGO_BUNDLE_STORAGE_KEY);
    }
  };

  const readGuestCart = (): CartItem[] => {
    try {
      const stored = safeGetItem('guest_cart');
      const parsed = stored ? JSON.parse(stored) : [];
      return normalizeCartRows(parsed);
    } catch {
      return [];
    }
  };

  const saveGuestCart = (items: CartItem[]) => {
    safeSetItem('guest_cart', JSON.stringify(items));
  };

  const normalizeCartRows = (rows: any[]): CartItem[] => {
    const byProduct = new Map<string, CartItem>();

    for (const item of rows || []) {
      if (!item?.product_id) continue;

      const productId = String(item.product_id);
      const quantity = Math.max(1, Number(item.quantity || 1));
      const existing = byProduct.get(productId);

      if (existing) {
        existing.quantity = Math.max(existing.quantity, quantity);
        if (!existing.cartProduct && item.products) {
          existing.cartProduct = item.products;
        }
        continue;
      }

      byProduct.set(productId, {
        id: item.id,
        user_id: item.user_id,
        product_id: productId,
        quantity,
        cartProduct: item.products
      });
    }

    return Array.from(byProduct.values());
  };

  const upsertUserCartItem = useCallback(async (product: Product, quantity: number = 1) => {
    if (!user) {
      throw new Error('User is required to update Supabase cart.');
    }

    const resolvedProductId = await resolveSupabaseProductId(product);
    const { data: existingRows, error: queryError } = await withTimeout(supabase
      .from('cart')
      .select('id, quantity')
      .eq('user_id', user.id)
      .eq('product_id', resolvedProductId)
      .order('created_at', { ascending: true })
      .limit(1),
      10000,
      'Cart update timed out'
    );

    if (queryError) throw queryError;

    const existingItem = existingRows?.[0];

    if (existingItem) {
      const newQuantity = Math.max(1, Number(existingItem.quantity || 1) + quantity);
      const { error: updateError } = await withTimeout(supabase
        .from('cart')
        .update({ quantity: newQuantity })
        .eq('id', existingItem.id)
        .eq('user_id', user.id),
        10000,
        'Cart update timed out'
      );

      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await withTimeout(supabase
        .from('cart')
        .insert({
          user_id: user.id,
          product_id: resolvedProductId,
          product_name: product.name,
          product_image: product.image,
          product_price: product.price,
          quantity
        }),
        10000,
        'Cart add timed out'
      );

      if (insertError) throw insertError;
    }

    return resolvedProductId;
  }, [user]);

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      if (!user) {
        setCart(readGuestCart());
        return;
      }

      const guestCart = readGuestCart();
      if (guestCart.length > 0) {
        for (const item of guestCart) {
          if (item.cartProduct) {
            await upsertUserCartItem(item.cartProduct, item.quantity);
          }
        }
        // Guest entries use catalogue numbers. Once they are moved into the
        // authenticated cart, preserve the bundle selection with the real UUIDs.
        const guestBundle = readBogoBundle();
        if (guestBundle?.campaignId === BOGO_CAMPAIGN_ID) {
          try {
            const resolvedIds = await Promise.all(guestBundle.includedProductIds.map(id => resolveSupabaseProductId({ id })));
            const selectedProductId = await resolveSupabaseProductId({ id: guestBundle.primaryProductId });
            persistBogoBundle({
              campaignId: BOGO_CAMPAIGN_ID,
              primaryProductId: selectedProductId,
              includedProductIds: [resolvedIds[0], resolvedIds[1]],
            });
          } catch {
            // A normal-priced cart is safer than retaining an unresolvable discount.
            persistBogoBundle(null);
          }
        }
        safeRemoveItem('guest_cart');
      }

      const { data, error } = await withTimeout(supabase
        .from('cart')
        .select(`
          *,
          products:product_id (
            id,
            name,
            description,
            price,
            original_price,
            image,
            stock,
            category,
            is_featured,
            rating,
            reviews,
            created_at,
            updated_at
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: true }),
        10000,
        'Cart load timed out'
      );

      if (error) throw error;
      setCart(normalizeCartRows(data || []));
    } catch (error) {
      console.error('Error loading cart:', getErrorMessage(error));
      setCart([]);
    } finally {
      setLoading(false);
    }
  }, [user, upsertUserCartItem]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const addToCart = async (product: Product, quantity: number = 1) => {
    const localProductId = String(product.id);

    if (
      isBogoCampaignActive() &&
      isBogoBundleComplete(cart, bogoBundle) &&
      (isBundleItem(localProductId, bogoBundle) || Number(product.id) === BOGO_PRODUCTS.sunscreen || Number(product.id) === BOGO_PRODUCTS.serum)
    ) {
      throw new Error('This BOGO bundle is fixed at one of each product. Remove the bundle before adding either item separately.');
    }

    try {
      if (user) {
        const resolvedProductId = await upsertUserCartItem(product, quantity);

        setCart(prev => {
          const existingIndex = prev.findIndex(item => item.product_id === resolvedProductId);
          if (existingIndex >= 0) {
            return prev.map((item, index) =>
              index === existingIndex
                ? { ...item, quantity: item.quantity + quantity, cartProduct: item.cartProduct || product }
                : item
            );
          }

          return [
            ...prev,
            {
              id: `cart_${Date.now()}_${resolvedProductId}`,
              user_id: user.id,
              product_id: resolvedProductId,
              quantity,
              cartProduct: product
            }
          ];
        });
      } else {
        setCart(prev => {
          const existingIndex = prev.findIndex(item => item.product_id === localProductId);
          const nextCart = existingIndex >= 0
            ? prev.map((item, index) =>
                index === existingIndex
                  ? { ...item, quantity: item.quantity + quantity, cartProduct: item.cartProduct || product }
                  : item
              )
            : [
                ...prev,
                {
                  id: `guest_cart_${Date.now()}_${localProductId}`,
                  user_id: 'guest',
                  product_id: localProductId,
                  quantity,
                  cartProduct: product
                }
              ];

          saveGuestCart(nextCart);
          return nextCart;
        });
      }
    } catch (error) {
      console.error(
        `[CartContext] Error adding product ${localProductId} to cart:`,
        error instanceof Error ? error.message : error
      );
      throw error;
    }
  };

  const addBogoBundle = async (primaryProduct: BogoPrimaryProduct) => {
    if (!isBogoCampaignActive()) {
      throw new Error('This BOGO offer is not active right now.');
    }

    const sunscreen = catalogueProducts.find(product => product.id === BOGO_PRODUCTS.sunscreen);
    const serum = catalogueProducts.find(product => product.id === BOGO_PRODUCTS.serum);
    if (!sunscreen || !serum) throw new Error('The BOGO products are unavailable.');
    if (!sunscreen.stock || !serum.stock) throw new Error('This offer is unavailable because one of the products is out of stock.');

    const productIds = user
      ? await Promise.all([sunscreen, serum].map(product => resolveSupabaseProductId(product)))
      : [String(sunscreen.id), String(serum.id)];

    if (cart.some(item => productIds.includes(String(item.product_id)))) {
      throw new Error('Remove Sunscreen Spray and Rice Brightening Serum from your cart before adding the BOGO bundle.');
    }

    if (user) {
      const { data, error } = await supabase
        .from('cart')
        .select('product_id')
        .eq('user_id', user.id)
        .in('product_id', productIds);
      if (error) throw error;
      if (data?.length) {
        throw new Error('Remove Sunscreen Spray and Rice Brightening Serum from your cart before adding the BOGO bundle.');
      }
    }

    // Clear stale, incomplete browser metadata before creating a new bundle.
    if (bogoBundle) persistBogoBundle(null);

    try {
      await addToCart(sunscreen as unknown as Product, 1);
      await addToCart(serum as unknown as Product, 1);
      const primaryProductId = primaryProduct === BOGO_PRODUCTS.sunscreen ? productIds[0] : productIds[1];
      persistBogoBundle({
        campaignId: BOGO_CAMPAIGN_ID,
        primaryProductId,
        includedProductIds: [productIds[0], productIds[1]],
      });
    } catch (error) {
      // Do not leave a partially-created bundle in the cart when the second add fails.
      try {
        if (user) {
          await supabase.from('cart').delete().eq('user_id', user.id).in('product_id', productIds);
          setCart(previous => previous.filter(item => !productIds.includes(String(item.product_id))));
        } else {
          setCart(previous => {
            const nextCart = previous.filter(item => !productIds.includes(String(item.product_id)));
            saveGuestCart(nextCart);
            return nextCart;
          });
        }
      } finally {
        persistBogoBundle(null);
      }
      throw error;
    }
  };

  const removeFromCart = async (productId: string) => {
    try {
      if (user) {
        // Resolve product_id to UUID if needed
        let resolvedProductId: string;
        try {
          resolvedProductId = await resolveSupabaseProductId({ id: productId });
        } catch (resolveError) {
          console.error(
            `[CartContext] Failed to resolve product UUID for removal ${productId}:`,
            resolveError instanceof Error ? resolveError.message : resolveError
          );
          throw resolveError;
        }

        const removesBundle = isBogoBundleComplete(cart, bogoBundle) && isBundleItem(resolvedProductId, bogoBundle);
        const productIdsToRemove = removesBundle ? bogoBundle.includedProductIds : [resolvedProductId];
        const { error } = await withTimeout(supabase
          .from('cart')
          .delete()
          .eq('user_id', user.id)
          .in('product_id', productIdsToRemove),
          10000,
          'Cart remove timed out'
        );

        if (error) {
          console.error(
            `[CartContext] Supabase delete error for product ${resolvedProductId}:`,
            error
          );
          throw error;
        }

        setCart(prev => prev.filter(item => !productIdsToRemove.includes(item.product_id)));
        if (removesBundle) persistBogoBundle(null);
      } else {
        const removesBundle = isBogoBundleComplete(cart, bogoBundle) && isBundleItem(productId, bogoBundle);
        const productIdsToRemove = removesBundle ? bogoBundle.includedProductIds : [productId];
        setCart(prev => {
          const nextCart = prev.filter(item => !productIdsToRemove.includes(item.product_id));
          saveGuestCart(nextCart);
          return nextCart;
        });
        if (removesBundle) persistBogoBundle(null);
      }
    } catch (error) {
      console.error(
        `[CartContext] Error removing product ${productId} from cart:`,
        error instanceof Error ? error.message : error
      );
      throw error;
    }
  };

  const updateQuantity = async (productId: string, newQuantity: number) => {
    try {
      if (user) {
        // Resolve product_id to UUID if needed
        let resolvedProductId: string;
        try {
          resolvedProductId = await resolveSupabaseProductId({ id: productId });
        } catch (resolveError) {
          console.error(
            `[CartContext] Failed to resolve product UUID for quantity update ${productId}:`,
            resolveError instanceof Error ? resolveError.message : resolveError
          );
          throw resolveError;
        }

        if (isBogoBundleComplete(cart, bogoBundle) && isBundleItem(resolvedProductId, bogoBundle)) {
          throw new Error('BOGO items stay paired at one each. Remove the bundle to change it.');
        }
        const safeQuantity = Math.max(1, Number(newQuantity || 1));
        const { data: existingRows, error: queryError } = await withTimeout(supabase
          .from('cart')
          .select('id')
          .eq('user_id', user.id)
          .eq('product_id', resolvedProductId)
          .order('created_at', { ascending: true })
          .limit(1),
          10000,
          'Cart quantity update timed out'
        );

        if (queryError) {
          console.error(
            `[CartContext] Supabase query error for quantity update ${resolvedProductId}:`,
            queryError
          );
          throw queryError;
        }

        const existingItem = existingRows?.[0];
        if (!existingItem) {
          setCart(prev => prev.filter(item => item.product_id !== resolvedProductId));
          return;
        }

        const { error } = await withTimeout(supabase
          .from('cart')
          .update({ quantity: safeQuantity })
          .eq('id', existingItem.id)
          .eq('user_id', user.id),
          10000,
          'Cart quantity update timed out'
        );

        if (error) {
          console.error(
            `[CartContext] Supabase update error for product ${resolvedProductId}:`,
            error
          );
          throw error;
        }

        setCart(prev =>
          prev.map(item =>
            item.product_id === resolvedProductId
              ? { ...item, quantity: safeQuantity }
              : item
          )
        );
      } else {
        const safeQuantity = Math.max(1, Number(newQuantity || 1));
        if (isBogoBundleComplete(cart, bogoBundle) && isBundleItem(productId, bogoBundle)) {
          throw new Error('BOGO items stay paired at one each. Remove the bundle to change it.');
        }
        setCart(prev => {
          const nextCart = prev.map(item =>
            item.product_id === productId
              ? { ...item, quantity: safeQuantity }
              : item
          );
          saveGuestCart(nextCart);
          return nextCart;
        });
      }
    } catch (error) {
      console.error(
        `[CartContext] Error updating quantity for product ${productId}:`,
        error instanceof Error ? error.message : error
      );
      throw error;
    }
  };

  const clearCart = async () => {
    try {
      if (user) {
        const { error } = await withTimeout(supabase
          .from('cart')
          .delete()
          .eq('user_id', user.id),
          10000,
          'Cart clear timed out'
        );

        if (error) throw error;
      } else {
        safeRemoveItem('guest_cart');
      }
      setCart([]);
      persistBogoBundle(null);
    } catch (error) {
      console.error('Error clearing cart:', error);
      throw error;
    }
  };

  const getCartTotal = () => {
    const bundleIsComplete = isBogoCampaignActive() && isBogoBundleComplete(cart, bogoBundle);
    return cart.reduce((total, item) => {
      const price = Number(item.cartProduct?.price || 0);
      return total + getBogoLinePrice(item.product_id, price * item.quantity, bogoBundle, bundleIsComplete);
    }, 0);
  };

  const hasActiveBogoBundle = isBogoCampaignActive() && isBogoBundleComplete(cart, bogoBundle);
  const isBogoBundleItem = (productId: string) => isBundleItem(productId, bogoBundle);
  const getCartItemPrice = (item: CartItem) => {
    const price = Number(item.cartProduct?.price || 0) * item.quantity;
    return getBogoLinePrice(item.product_id, price, bogoBundle, hasActiveBogoBundle);
  };

  const getCartCount = () => {
    return cart.reduce((count, item) => count + item.quantity, 0);
  };

  const value: CartContextType = {
    cart,
    loading,
    addToCart,
    removeFromCart,
    updateQuantity,
    addBogoBundle,
    clearCart,
    reloadCart: loadCart,
    getCartTotal,
    getCartCount,
    bogoBundle,
    hasActiveBogoBundle,
    isBogoBundleItem,
    getCartItemPrice,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};




