import heroProductImage from '../assets/images/Hero_Img/combo-hero.png';
import heroDesktopBackgroundImage from '../assets/images/Hero_Img/bg-desktop.jpeg';
import heroMobileBackgroundImage from '../assets/images/Hero_Img/bg-mobile.png';
import { products } from '../utils/productData';
import { calculateDiscountPercentage, calculateSavingsAmount } from '../utils/pricing';

export type CampaignTheme = 'christmas';
export type CampaignMediaType = 'image';

export type CampaignCTA = {
  label: string;
  href: string;
};

export type CampaignColors = {
  primary: string;
  secondary: string;
  accent: string;
  deep: string;
  soft: string;
};

const glowCombo = products.find((product) => product.id === 3);
const maxDiscount = Math.max(
  ...products.map((product) => calculateDiscountPercentage(product.originalPrice, product.price) ?? 0)
);
const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
const glowComboPrice = glowCombo ? formatCurrency(glowCombo.price) : '';
const glowComboOriginalPrice = glowCombo?.originalPrice ? formatCurrency(glowCombo.originalPrice) : '';
const glowComboSavings = glowCombo ? calculateSavingsAmount(glowCombo.originalPrice, glowCombo.price) : null;
const glowComboDiscount = glowCombo ? calculateDiscountPercentage(glowCombo.originalPrice, glowCombo.price) : null;

export type CampaignConfig = {
  campaignName: string;
  campaignLabel: string;
  campaignTheme: CampaignTheme;
  heading: string;
  subHeading: string;
  description: string;
  accentColors: CampaignColors;
  gradientColors: { hero: string; announcement: string };
  heroDesktopImage: string;
  heroTabletImage: string;
  heroMobileImage: string;
  heroDesktopBackgroundImage: string;
  heroMobileBackgroundImage: string;
  featuredPromoMedia: string;
  heroImageFit: 'contain' | 'cover';
  heroImagePosition: string;
  heroMediaType: CampaignMediaType;
  heroMediaAlt: string;
  offerPercentage: number;
  announcementText: string;
  primaryCTA: CampaignCTA;
  secondaryCTA: CampaignCTA;
  featuredComboName: string;
  featuredComboPrice: string;
  featuredComboOriginalPrice: string;
  featuredComboSavings: string;
  featuredComboDiscount: number | null;
  featuredComboCtaText: string;
  featuredComboHref: string;
  offerChips: string[];
  trustPoints: string[];
  showAnnouncementBar: boolean;
  showOfferBadge: boolean;
  showFloatingComboCard: boolean;
  showTrustStrip: boolean;
  showSecondaryCTA: boolean;
  showRating: boolean;
  showSavings: boolean;
  showOriginalPrice: boolean;
  showPriceCard: boolean;
  backgroundEffects: { glow: boolean };
};

export const campaign: CampaignConfig = {
  campaignName: 'MaySecret The Christmas Glow Experience',
  campaignLabel: 'MaySecret Presents • The Christmas Glow Edit',
  campaignTheme: 'christmas',
  heading: 'Unwrap Your Glow.',
  subHeading: 'A Little Christmas Magic, A Lot More Glow.',
  description: 'Celebrate the season with Korean-inspired skincare essentials and festive savings made for your everyday glow.',
  accentColors: {
    primary: '#8B1E2D',
    secondary: '#173B4D',
    accent: '#D8B66D',
    deep: '#0B1F2A',
    soft: '#FFF8EE',
  },
  gradientColors: {
    hero: 'linear-gradient(122deg, #0B1F2A 0%, #173B4D 52%, #0B1F2A 100%)',
    announcement: 'linear-gradient(90deg, #72152A 0%, #A51D35 50%, #72152A 100%)',
  },
  heroDesktopImage: heroProductImage,
  heroTabletImage: heroProductImage,
  heroMobileImage: heroProductImage,
  heroDesktopBackgroundImage: heroDesktopBackgroundImage,
  heroMobileBackgroundImage: heroMobileBackgroundImage,
  featuredPromoMedia: heroProductImage,
  heroImageFit: 'contain',
  heroImagePosition: 'center',
  heroMediaType: 'image',
  heroMediaAlt: 'MaySecret Sunscreen Spray and Rice Brightening Serum in a Christmas skincare composition',
  offerPercentage: maxDiscount,
  announcementText: 'CHRISTMAS & NEW YEAR GLOW EDIT ✦ FESTIVE SKINCARE OFFERS ✦ BUY 1 GET 1 FREE ✦',
  primaryCTA: { label: 'Shop Christmas Offers', href: '/shop' },
  secondaryCTA: { label: 'Explore Combos', href: '/shop' },
  featuredComboName: 'Glow Combo Pack',
  featuredComboPrice: glowComboPrice,
  featuredComboOriginalPrice: glowComboOriginalPrice,
  featuredComboSavings: glowComboSavings === null ? '' : `Save ${formatCurrency(glowComboSavings)}`,
  featuredComboDiscount: glowComboDiscount,
  featuredComboCtaText: 'Shop Glow Combo',
  featuredComboHref: '/product/3',
  offerChips: [`Up to ${maxDiscount}% Off`, 'Combo Packs from ₹899', 'Free Shipping', 'Cash on Delivery'],
  trustPoints: ['Korean Inspired', 'Premium Ingredients', 'Cruelty Free', 'Customer Favourite'],
  showAnnouncementBar: true,
  showOfferBadge: false,
  showFloatingComboCard: true,
  showTrustStrip: true,
  showSecondaryCTA: true,
  showRating: true,
  showSavings: true,
  showOriginalPrice: true,
  showPriceCard: true,
  backgroundEffects: { glow: false },
};
