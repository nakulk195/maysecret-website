import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { campaign } from '../../config/campaign';

type HeroDesktopProps = {
  heroImage: string;
};

const HeroDesktop: React.FC<HeroDesktopProps> = ({ heroImage }) => {
  const [heroOffset, setHeroOffset] = useState({ x: 0, y: 0 });
  const shouldReduceMotion = useReducedMotion();

  const handleHeroPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (window.matchMedia('(max-width: 1023px)').matches) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    setHeroOffset({
      x: ((event.clientX - bounds.left) / bounds.width - 0.5) * 14,
      y: ((event.clientY - bounds.top) / bounds.height - 0.5) * 10,
    });
  };

  return (
    <section
      className="campaign-hero campaign-editorial-hero relative z-[60] hidden w-full overflow-hidden text-white md:block"
      onPointerMove={handleHeroPointerMove}
      onPointerLeave={() => setHeroOffset({ x: 0, y: 0 })}
      style={{
        backgroundImage: campaign.gradientColors.hero,
        ['--campaign-primary' as string]: campaign.accentColors.primary,
        ['--campaign-secondary' as string]: campaign.accentColors.secondary,
        ['--campaign-accent' as string]: campaign.accentColors.accent,
      }}
    >
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={campaign.heroDesktopBackgroundImage}
          alt=""
          className="campaign-hero-background h-full w-full object-cover"
          loading="eager"
        />
        <div className="campaign-snowfall" />
      </div>

      <div className="campaign-editorial-layout relative mx-auto grid min-h-[720px] max-w-7xl items-center gap-6 px-8 py-12 lg:grid-cols-[0.82fr_1.18fr] lg:px-12 xl:min-h-[760px]">
        <div className="campaign-editorial-copy relative z-10 max-w-xl py-8">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="campaign-editorial-kicker"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {campaign.campaignLabel}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.62, delay: 0.05 }}
            className="campaign-editorial-title"
          >
            {campaign.heading}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, delay: 0.12 }}
            className="campaign-editorial-subheading"
          >
            {campaign.subHeading}
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, delay: 0.18 }}
            className="campaign-editorial-description"
          >
            {campaign.description}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={() => window.location.href = campaign.primaryCTA.href}
              className="campaign-editorial-primary"
            >
              {campaign.primaryCTA.label}
              <ArrowRight className="h-4 w-4" />
            </button>
            {campaign.showSecondaryCTA && (
              <button
                type="button"
                onClick={() => window.location.href = campaign.secondaryCTA.href}
                className="campaign-editorial-secondary"
              >
                {campaign.secondaryCTA.label}
              </button>
            )}
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.34 }}
            className="campaign-editorial-meta"
          >
            {campaign.offerChips.slice(2).join('  •  ')}
          </motion.p>
        </div>

        <div className="campaign-product-stage relative z-10 min-w-0">
          <motion.div
            aria-hidden="true"
            animate={{ rotate: shouldReduceMotion ? 0 : [0, 1.5, 0, -1.5, 0] }}
            transition={{ duration: 12, repeat: shouldReduceMotion ? 0 : Infinity, ease: 'easeInOut' }}
            className="campaign-stage-halo"
          />
          <span className="campaign-stage-spark campaign-stage-spark-one" aria-hidden="true" />
          <span className="campaign-stage-spark campaign-stage-spark-two" aria-hidden="true" />
          <span className="campaign-stage-spark campaign-stage-spark-three" aria-hidden="true" />

          <motion.div
            className="campaign-stage-image"
            animate={{
              x: heroOffset.x,
              y: heroOffset.y,
              scale: heroOffset.x || heroOffset.y ? 1.012 : 1,
            }}
            transition={{ type: 'spring', stiffness: 80, damping: 22 }}
          >
            <motion.img
              src={heroImage}
              alt={campaign.heroMediaAlt}
              loading="eager"
              initial={{ opacity: 0, scale: 0.94, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: shouldReduceMotion ? 0 : [0, -7, 0] }}
              transition={{ opacity: { duration: 0.62 }, scale: { duration: 0.62 }, y: { duration: 7, repeat: shouldReduceMotion ? 0 : Infinity, ease: 'easeInOut' } }}
              className="campaign-hero-media h-full w-full object-contain"
            />
          </motion.div>

          {campaign.showFloatingComboCard && (
            <motion.div
              initial={{ opacity: 0, scale: 0.88, rotate: -7 }}
              animate={{ opacity: 1, scale: 1, rotate: -3 }}
              transition={{ duration: 0.55, delay: 0.32 }}
              className="campaign-offer-seal"
            >
              <span className="campaign-offer-seal-label">Christmas combo</span>
              {campaign.featuredComboDiscount !== null && (
                <strong>{campaign.featuredComboDiscount}% <small>off</small></strong>
              )}
              <span className="campaign-offer-seal-name">{campaign.featuredComboName}</span>
              <div>
                <b>{campaign.featuredComboPrice}</b>
                <s>{campaign.featuredComboOriginalPrice}</s>
              </div>
              <p>{campaign.featuredComboSavings}</p>
              <button type="button" onClick={() => window.location.href = campaign.featuredComboHref}>
                {campaign.featuredComboCtaText} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroDesktop;
