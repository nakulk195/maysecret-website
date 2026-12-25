export const BOGO_CAMPAIGN_ID = 'festive-glow-bogo-999';
export const BOGO_BUNDLE_PRICE = 999;
export const BOGO_REGULAR_PRICE = 1258;
export const BOGO_SAVINGS = BOGO_REGULAR_PRICE - BOGO_BUNDLE_PRICE;
export const BOGO_TIME_ZONE = 'Asia/Kolkata';

// Product numbers are the existing catalogue IDs. They deliberately remain
// separate from the campaign price so the normal product prices never change.
export const BOGO_PRODUCTS = {
  sunscreen: 1,
  serum: 2,
} as const;

export type BogoPrimaryProduct = typeof BOGO_PRODUCTS.sunscreen | typeof BOGO_PRODUCTS.serum;

export type BogoBundleSelection = {
  campaignId: typeof BOGO_CAMPAIGN_ID;
  primaryProductId: string;
  includedProductIds: [string, string];
};

const configuredStart = process.env.REACT_APP_BOGO_CAMPAIGN_START_AT?.trim() || '';
const configuredEnd = process.env.REACT_APP_BOGO_CAMPAIGN_END_AT?.trim() || '';
const isEnabled = process.env.REACT_APP_BOGO_CAMPAIGN_ENABLED === 'true';

const parseDate = (value: string): Date | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const bogoCampaign = {
  id: BOGO_CAMPAIGN_ID,
  name: 'MAY SECRET – FESTIVE GLOW SALE',
  price: BOGO_BUNDLE_PRICE,
  regularPrice: BOGO_REGULAR_PRICE,
  savings: BOGO_SAVINGS,
  products: BOGO_PRODUCTS,
  timeZone: BOGO_TIME_ZONE,
  startAt: parseDate(configuredStart),
  endAt: parseDate(configuredEnd),
  enabled: isEnabled,
} as const;

export type CampaignWindow = {
  enabled: boolean;
  startAt: Date | null;
  endAt: Date | null;
};

export const isCampaignWindowActive = (campaignWindow: CampaignWindow, now: Date = new Date()): boolean => {
  const { enabled, startAt, endAt } = campaignWindow;
  if (!enabled || !startAt || !endAt || endAt <= startAt) return false;
  return now >= startAt && now < endAt;
};

/** A campaign is live only when it is explicitly enabled and fully dated. */
export const isBogoCampaignActive = (now: Date = new Date()): boolean => isCampaignWindowActive(bogoCampaign, now);

export const getBogoCampaignStatus = (now: Date = new Date()): 'active' | 'upcoming' | 'ended' | 'unconfigured' => {
  const { enabled, startAt, endAt } = bogoCampaign;
  if (!enabled || !startAt || !endAt || endAt <= startAt) return 'unconfigured';
  if (now < startAt) return 'upcoming';
  if (now >= endAt) return 'ended';
  return 'active';
};

export const formatBogoCampaignEnd = (): string | null => {
  if (!bogoCampaign.endAt) return null;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: BOGO_TIME_ZONE,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(bogoCampaign.endAt);
};
