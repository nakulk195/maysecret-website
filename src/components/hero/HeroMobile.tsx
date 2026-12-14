import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { campaign } from '../../config/campaign';

const HeroMobile: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
    className="campaign-hero-mobile campaign-mobile-editorial relative z-[60] overflow-hidden px-4 pb-7 pt-5 text-white md:hidden"
    style={{
      backgroundImage: campaign.gradientColors.hero,
      ['--campaign-primary' as string]: campaign.accentColors.primary,
      ['--campaign-secondary' as string]: campaign.accentColors.secondary,
      ['--campaign-accent' as string]: campaign.accentColors.accent,
    }}
  >
    <img
      src={campaign.heroMobileBackgroundImage}
      alt=""
      aria-hidden="true"
      className="campaign-mobile-bg absolute inset-0 h-full w-full object-cover"
      loading="eager"
    />
    <div className="campaign-snowfall" aria-hidden="true" />

    <div className="relative z-10 mx-auto flex max-w-md flex-col gap-5">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="campaign-mobile-intro"
      >
        <p className="campaign-mobile-kicker"><Sparkles className="h-3.5 w-3.5" /> {campaign.campaignLabel}</p>
        <h1>{campaign.heading}</h1>
        <p className="campaign-mobile-subheading">{campaign.subHeading}</p>
        <p className="campaign-mobile-description">{campaign.description}</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: shouldReduceMotion ? 0 : [0, -4, 0] }}
        transition={{ opacity: { duration: 0.48, delay: 0.08 }, scale: { duration: 0.48, delay: 0.08 }, y: { duration: 6, repeat: shouldReduceMotion ? 0 : Infinity, ease: 'easeInOut' } }}
        className="campaign-mobile-stage"
      >
        <img src={campaign.heroMobileImage} alt={campaign.heroMediaAlt} loading="eager" />
        <div className="campaign-mobile-offer">
          <span>{campaign.featuredComboName}</span>
          {campaign.featuredComboDiscount !== null && <b>{campaign.featuredComboDiscount}% OFF</b>}
          <strong>{campaign.featuredComboPrice}</strong>
          <s>{campaign.featuredComboOriginalPrice}</s>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.16 }}
        className="flex flex-col gap-3"
      >
        <button type="button" onClick={() => window.location.href = campaign.primaryCTA.href} className="campaign-mobile-primary">
          {campaign.primaryCTA.label} <ArrowRight className="h-4 w-4" />
        </button>
        {campaign.showSecondaryCTA && (
          <button type="button" onClick={() => window.location.href = campaign.secondaryCTA.href} className="campaign-mobile-secondary">
            {campaign.secondaryCTA.label}
          </button>
        )}
      </motion.div>
    </div>
    </section>
  );
};

export default HeroMobile;
