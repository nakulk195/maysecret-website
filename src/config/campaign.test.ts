import { campaign } from './campaign';
import heroDesktopBackgroundImage from '../assets/images/Hero_Img/bg-desktop.jpeg';
import heroMobileBackgroundImage from '../assets/images/Hero_Img/bg-mobile.png';

describe('The Christmas Glow Edit campaign configuration', () => {
  it('uses the Christmas skincare copy and retains dynamic product-derived offers', () => {
    expect(campaign.campaignLabel).toBe('MaySecret Presents • The Christmas Glow Edit');
    expect(campaign.heading).toBe('Unwrap Your Glow.');
    expect(campaign.primaryCTA.label).toBe('Shop Christmas Offers');
    expect(campaign.secondaryCTA.href).toBe('/shop');
    expect(campaign.announcementText).toBe('CHRISTMAS & NEW YEAR GLOW EDIT ✦ FESTIVE SKINCARE OFFERS ✦ BUY 1 GET 1 FREE ✦');
    expect(campaign.announcementText).not.toMatch(/begins|ends|limited time/i);
    expect(campaign.offerPercentage).toBe(55);
    expect(campaign.featuredComboPrice).toBe('₹1,149');
    expect(campaign.featuredComboSavings).toBe('Save ₹1,349');
    expect(campaign.featuredComboDiscount).toBe(54);
  });

  it('keeps decorative backgrounds separate from the responsive product campaign media', () => {
    expect(campaign.heroDesktopBackgroundImage).toBe(heroDesktopBackgroundImage);
    expect(campaign.heroMobileBackgroundImage).toBe(heroMobileBackgroundImage);
    expect(campaign.heroDesktopBackgroundImage).not.toBe(campaign.heroDesktopImage);
    expect(campaign.heroMobileBackgroundImage).not.toBe(campaign.heroMobileImage);
    expect(campaign.heroTabletImage).toBe(campaign.heroDesktopImage);
  });
});
