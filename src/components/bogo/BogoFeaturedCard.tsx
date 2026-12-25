import React from 'react';
import { ArrowRight, Gift } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BOGO_BUNDLE_PRICE, BOGO_REGULAR_PRICE, BOGO_SAVINGS } from '../../config/bogoCampaign';
import bundleComposition from '../../assets/images/campaign/bogo-bundle-card.png';

const BogoFeaturedCard: React.FC = () => {
  return (
    <article className="featured-product-card featured-bogo-card relative flex h-full flex-col overflow-hidden rounded-xl border text-[#123a30] shadow-md">
      <Link to="/offers/bogo-999" className="block">
        <div className="product-card-image relative flex items-center justify-center overflow-hidden">
          <img
            className="featured-bogo-card-image h-full w-full object-contain"
            src={bundleComposition}
            alt="MAY SECRET festive glow duo: Sunscreen Spray and Rice Brightening Serum"
            loading="lazy"
          />
          <span className="absolute left-3 top-3 rounded-full bg-[#0b4a3a] px-3 py-1 text-[10px] font-extrabold tracking-[0.08em] text-[#fff8e8] shadow-sm sm:text-xs">BUY 1 GET 1 FREE</span>
        </div>
      </Link>
      <div className="product-card-content flex flex-1 flex-col">
        <div className="flex-1">
          <div className="mb-2 flex items-center gap-1.5 text-[#a47326]"><Gift className="h-3.5 w-3.5" /><span className="text-[10px] font-bold uppercase tracking-[0.12em]">Festive Bundle</span></div>
          <h3 className="product-card-title">MAY SECRET FESTIVE GLOW DUO</h3>
          <p className="mb-2 text-xs leading-5 text-[#52675f]">Sunscreen Spray + Rice Brightening Serum</p>
          <div className="product-card-price">
            <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-3"><span className="text-base font-bold sm:text-lg">₹{BOGO_BUNDLE_PRICE.toLocaleString('en-IN')}</span><s className="text-xs text-[#71827b] sm:text-sm">₹{BOGO_REGULAR_PRICE.toLocaleString('en-IN')}</s></div>
            <span className="mt-2 inline-flex min-h-[28px] items-center rounded-full bg-[#bd7c18] px-2.5 py-1 text-[10px] font-semibold text-white shadow-[0_6px_18px_rgba(189,124,24,0.22)] sm:text-xs">SAVE ₹{BOGO_SAVINGS.toLocaleString('en-IN')}</span>
          </div>
        </div>
        <div className="product-card-actions mt-auto border-t pt-3">
          <Link to="/offers/bogo-999" className="flex w-full items-center justify-center gap-2 rounded-lg px-2 py-2 text-center text-xs font-semibold text-white transition-all duration-200 sm:text-sm">View Offer <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </article>
  );
};

export default BogoFeaturedCard;
