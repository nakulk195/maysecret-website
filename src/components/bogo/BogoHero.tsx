import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import desktopBackground from '../../assets/images/campaign/bogo-hero-desktop.jpeg';
import mobileBackground from '../../assets/images/campaign/bogo-hero-mobile.png';
import bundleComposition from '../../assets/images/campaign/bogo-bundle-card.png';
import { BOGO_BUNDLE_PRICE, BOGO_REGULAR_PRICE, BOGO_SAVINGS } from '../../config/bogoCampaign';
import CampaignCountdown from './CampaignCountdown';

const BogoHero: React.FC = () => (
  <section className="bogo-festive-hero relative isolate overflow-hidden text-white">
    <picture className="absolute inset-0 -z-20">
      <source media="(max-width: 767px)" srcSet={mobileBackground} />
      <img
        src={desktopBackground}
        alt=""
        className="h-full w-full object-cover object-[56%_center] md:object-center"
      />
    </picture>
    <div className="bogo-festive-hero-overlay absolute inset-0 -z-10" />

    <svg className="bogo-pine bogo-pine-left" viewBox="0 0 150 130" fill="none" aria-hidden="true">
      <path d="M4 124C36 87 70 47 137 7" stroke="#315B43" strokeWidth="4" strokeLinecap="round" />
      <path d="M20 105 8 77m24 8L18 57m26 9L37 37m28 17L55 26m32 13L80 13m-51 86 27-6m-14-18 27-8m-12-12 25-10m-8-13 24-10" stroke="#78936A" strokeWidth="5" strokeLinecap="round" />
      <path d="M86 38V25m0 3-7-7m7 7 7-7m-31 37V45m0 5-7-7m7 7 7-7" stroke="#E8C77E" strokeWidth="1.5" />
      <circle cx="86" cy="43" r="4" fill="#C52C46" stroke="#E8C77E" />
      <circle cx="55" cy="62" r="4" fill="#E8C77E" />
    </svg>
    <svg className="bogo-pine bogo-pine-right" viewBox="0 0 150 130" fill="none" aria-hidden="true">
      <path d="M4 124C36 87 70 47 137 7" stroke="#315B43" strokeWidth="4" strokeLinecap="round" />
      <path d="M20 105 8 77m24 8L18 57m26 9L37 37m28 17L55 26m32 13L80 13m-51 86 27-6m-14-18 27-8m-12-12 25-10m-8-13 24-10" stroke="#78936A" strokeWidth="5" strokeLinecap="round" />
      <path d="M86 38V25m0 3-7-7m7 7 7-7m-31 37V45m0 5-7-7m7 7 7-7" stroke="#E8C77E" strokeWidth="1.5" />
      <circle cx="86" cy="43" r="4" fill="#C52C46" stroke="#E8C77E" />
      <circle cx="55" cy="62" r="4" fill="#E8C77E" />
    </svg>
    <div className="bogo-festive-snowfall absolute inset-0 -z-5" aria-hidden="true" />
    <div className="bogo-festive-snow-wave absolute inset-x-0 bottom-0 z-0" aria-hidden="true" />

    <div className="bogo-festive-layout relative z-10 mx-auto grid max-w-7xl items-center gap-2 px-4 pb-0 pt-7 sm:px-6 sm:pt-10 md:min-h-[610px] md:grid-cols-[minmax(0,1fr)_minmax(320px,.88fr)] md:gap-8 md:px-10 md:py-12 lg:min-h-[670px] lg:px-12">
      <div className="bogo-festive-copy order-1 mx-auto w-full max-w-2xl text-center md:mx-0 md:text-left">
        <p className="bogo-eyebrow inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFF9F5] sm:text-xs">
          <Sparkles className="h-3.5 w-3.5 text-[#E8C77E]" aria-hidden="true" /> MAY SECRET PRESENTS
        </p>
        <p className="mt-2 font-serif text-[13px] font-semibold tracking-[0.13em] text-[#E8C77E] sm:mt-4 sm:text-base md:text-lg">CHRISTMAS &amp; NEW YEAR GLOW EDITION</p>
        <h1 className="mt-2 font-serif text-[2.35rem] font-bold leading-[0.98] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">BUY 1 GET 1 FREE</h1>
        <p className="mt-2 text-lg font-bold leading-tight text-[#FFF9F5] sm:mt-4 sm:text-2xl md:text-3xl">DOUBLE THE GLOW.<br />PAY JUST ₹{BOGO_BUNDLE_PRICE.toLocaleString('en-IN')}.</p>
        <p className="mx-auto mt-2 max-w-xl text-xs leading-[1.55] text-[#FFF9F5]/90 sm:mt-3 sm:text-sm sm:leading-6 md:mx-0 md:text-base">
          Choose your favourite skincare essential and receive the other one absolutely FREE.
          <span className="block text-[#E8C77E]">Rice Brightening Serum + Sunscreen Spray.</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[10px] sm:mt-4 sm:gap-x-4 sm:text-xs md:justify-start md:text-sm">
          <span className="font-extrabold text-[#FFF9F5]">₹{BOGO_BUNDLE_PRICE.toLocaleString('en-IN')} OFFER</span>
          <span className="text-[#FFF9F5]/75">₹{BOGO_REGULAR_PRICE.toLocaleString('en-IN')} ORIGINAL VALUE</span>
          <span className="font-bold text-[#E8C77E]">SAVE ₹{BOGO_SAVINGS.toLocaleString('en-IN')}</span>
        </div>

        <CampaignCountdown className="bogo-hero-countdown mt-3 justify-center sm:mt-4 md:justify-start" />

        <div className="bogo-hero-actions mt-3 flex flex-wrap justify-center gap-2 sm:mt-5 sm:gap-3 md:justify-start">
          <Link to="/offers/bogo-999" className="bogo-hero-primary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#E8C77E] px-5 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#541525] transition duration-200 hover:-translate-y-0.5 hover:bg-[#FFF3D6] active:scale-[0.98] sm:min-h-[48px] sm:px-6 sm:text-sm">
            SHOP BOGO OFFER <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/offers/bogo-999" className="bogo-hero-secondary inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/55 bg-white/10 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-white transition duration-200 hover:bg-white/20 active:scale-[0.98] sm:min-h-[48px] sm:px-6 sm:text-sm">
            EXPLORE OFFER
          </Link>
        </div>
      </div>

      <div className="bogo-festive-product-stage order-2 mx-auto flex w-full max-w-[370px] items-center justify-center sm:max-w-md md:max-w-md lg:max-w-lg">
        <Sparkles className="bogo-product-sparkle bogo-product-sparkle-one" aria-hidden="true" />
        <Sparkles className="bogo-product-sparkle bogo-product-sparkle-two" aria-hidden="true" />
        <img
          src={bundleComposition}
          alt="MAY SECRET Sunscreen Spray and Rice Brightening Serum festive BOGO bundle"
          className="bogo-festive-bundle-image block h-auto w-full object-contain"
          loading="eager"
        />
      </div>
    </div>
  </section>
);

export default BogoHero;
