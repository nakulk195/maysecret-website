import { campaign } from './campaign';
import christmasDesktopBackgroundImage from '../assets/images/diwali/bg-desktop.jpeg';
import christmasMobileBackgroundImage from '../assets/images/diwali/bg-mobile.jpeg';

describe('The Christmas Glow Edit campaign configuration', () => {
  it('uses the Christmas skincare copy and retains dynamic product-derived offers', () => {
    expect(campaign.campaignLabel).toBe('MaySecret Presents • The Christmas Glow Edit');
    expect(campaign.heading).toBe('Unwrap Your Glow.');
    expect(campaign.primaryCTA.label).toBe('Shop Christmas Offers');
    expect(campaign.secondaryCTA.href).toBe('/shop');
    expect(campaign.announcementText).toBe('The Christmas Glow Edit ✦ Festive Skincare Offers ✦ Free Shipping');
    expect(campaign.announcementText).not.toMatch(/begins|ends|limited time/i);
    expect(campaign.offerPercentage).toBe(55);
    expect(campaign.featuredComboPrice).toBe('₹1,149');
    expect(campaign.featuredComboSavings).toBe('Save ₹1,349');
    expect(campaign.featuredComboDiscount).toBe(54);
  });

  it('keeps decorative backgrounds separate from the responsive product campaign media', () => {
    expect(campaign.heroDesktopBackgroundImage).toBe(christmasDesktopBackgroundImage);
    expect(campaign.heroMobileBackgroundImage).toBe(christmasMobileBackgroundImage);
    expect(campaign.heroDesktopBackgroundImage).not.toBe(campaign.heroDesktopImage);
    expect(campaign.heroMobileBackgroundImage).not.toBe(campaign.heroMobileImage);
    expect(campaign.heroTabletImage).toBe(campaign.heroDesktopImage);
  });
});
