import { campaign } from './campaign';

describe('The Diwali Glow Edit campaign configuration', () => {
  it('uses the Diwali skincare copy and retains dynamic product-derived offers', () => {
    expect(campaign.campaignLabel).toBe('MaySecret • The Diwali Glow Edit');
    expect(campaign.heading).toBe('Light Up Your Glow');
    expect(campaign.primaryCTA.label).toBe('Shop Diwali Glow');
    expect(campaign.secondaryCTA.href).toBe('#diwali-glow-combos');
    expect(campaign.announcementText).toBe('The Diwali Glow Edit ✦ Discover Your Festive Skincare ✦ Free Shipping');
    expect(campaign.announcementText).not.toMatch(/begins|ends|limited time/i);
    expect(campaign.offerPercentage).toBe(55);
    expect(campaign.featuredComboPrice).toBe('₹1,149');
    expect(campaign.featuredComboSavings).toBe('Save ₹1,349');
    expect(campaign.featuredComboDiscount).toBe(54);
  });

  it('keeps decorative backgrounds separate from the responsive product campaign media', () => {
    expect(campaign.heroDesktopBackgroundImage).not.toBe(campaign.heroDesktopImage);
    expect(campaign.heroMobileBackgroundImage).not.toBe(campaign.heroMobileImage);
    expect(campaign.heroTabletImage).toBe(campaign.heroDesktopImage);
  });
});
