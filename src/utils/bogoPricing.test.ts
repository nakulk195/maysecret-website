import { BOGO_BUNDLE_PRICE, BOGO_CAMPAIGN_ID, BogoBundleSelection } from '../config/bogoCampaign';
import { getBogoLinePrice, isBogoBundleComplete } from './bogoPricing';

describe('BOGO cart pricing', () => {
  const bundle: BogoBundleSelection = { campaignId: BOGO_CAMPAIGN_ID, primaryProductId: 'serum', includedProductIds: ['spray', 'serum'] };
  const pairedItems = [{ product_id: 'spray', quantity: 1 }, { product_id: 'serum', quantity: 1 }];

  it('charges ₹999 only once for the complete pair', () => {
    expect(isBogoBundleComplete(pairedItems, bundle)).toBe(true);
    expect(getBogoLinePrice('serum', 769, bundle, true)).toBe(BOGO_BUNDLE_PRICE);
    expect(getBogoLinePrice('spray', 489, bundle, true)).toBe(0);
  });

  it('uses normal prices if either product is missing or its quantity is changed', () => {
    expect(isBogoBundleComplete([{ product_id: 'serum', quantity: 1 }], bundle)).toBe(false);
    expect(isBogoBundleComplete([{ product_id: 'spray', quantity: 2 }, { product_id: 'serum', quantity: 1 }], bundle)).toBe(false);
    expect(getBogoLinePrice('spray', 489, bundle, false)).toBe(489);
  });
});
