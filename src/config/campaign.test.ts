import { campaign } from './campaign';

describe('The Glow Edit campaign configuration', () => {
  it('uses permanent skincare copy and retains dynamic product-derived offers', () => {
    expect(campaign.campaignLabel).toBe('MaySecret • The Glow Edit');
    expect(campaign.heading).toBe('Your Glow. Your Ritual.');
    expect(campaign.primaryCTA.label).toBe('Shop Skincare');
    expect(campaign.announcementText).toContain('MaySecret Festive Glow');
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
