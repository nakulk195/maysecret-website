import { BOGO_BUNDLE_PRICE, BOGO_CAMPAIGN_ID, BogoBundleSelection } from '../config/bogoCampaign';

type BundleLine = { product_id: string; quantity: number };

export const isBogoBundleComplete = (
  items: BundleLine[],
  bundle: BogoBundleSelection | null
): bundle is BogoBundleSelection => {
  if (!bundle || bundle.campaignId !== BOGO_CAMPAIGN_ID) return false;
  const included = new Set(bundle.includedProductIds.map(String));
  if (included.size !== 2 || !included.has(String(bundle.primaryProductId))) return false;

  return bundle.includedProductIds.every(productId => {
    const item = items.find(cartItem => String(cartItem.product_id) === String(productId));
    return item?.quantity === 1;
  });
};

export const isBogoBundleItem = (productId: string, bundle: BogoBundleSelection | null): boolean =>
  Boolean(bundle?.includedProductIds.some(id => String(id) === String(productId)));

export const getBogoLinePrice = (
  productId: string,
  regularPrice: number,
  bundle: BogoBundleSelection | null,
  bundleIsComplete: boolean
): number => {
  if (!bundleIsComplete || !bundle) return regularPrice;
  return String(productId) === String(bundle.primaryProductId) ? BOGO_BUNDLE_PRICE : 0;
};
