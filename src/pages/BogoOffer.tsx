import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Gift, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import CampaignCountdown from '../components/bogo/CampaignCountdown';
import { BOGO_BUNDLE_PRICE, BOGO_REGULAR_PRICE, BOGO_SAVINGS, BOGO_PRODUCTS, formatBogoCampaignEnd, getBogoCampaignStatus, isBogoCampaignActive } from '../config/bogoCampaign';
import { useCart } from '../contexts/CartContext';
import { useToast } from '../contexts/ToastContext';
import desktopHeroImage from '../assets/images/campaign/bogo-hero-desktop.jpeg';
import mobileHeroImage from '../assets/images/campaign/bogo-hero-mobile.png';
import bundleComposition from '../assets/images/campaign/bogo-bundle-card.png';
import serumProductImage from '../assets/images/campaign/serum-product.jpeg';
import sunscreenProductImage from '../assets/images/campaign/sunscreen-spray.jpeg';

const BogoOffer: React.FC = () => {
  const { addBogoBundle } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [isAdding, setIsAdding] = useState(false);
  const [isActive, setIsActive] = useState(() => isBogoCampaignActive());
  const [status, setStatus] = useState(() => getBogoCampaignStatus());

  useEffect(() => {
    const refreshCampaign = () => {
      setIsActive(isBogoCampaignActive());
      setStatus(getBogoCampaignStatus());
    };
    refreshCampaign();
    const interval = window.setInterval(refreshCampaign, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    const title = 'MAY SECRET BOGO Offer – Buy 1 Get 1 Free at ₹999';
    document.title = title;
    const description = 'Shop MAY SECRET Rice Brightening Serum and Sunscreen Spray together for just ₹999. Enjoy our limited-time Buy 1 Get 1 Free skincare offer.';
    const entries: Array<[string, string, string]> = [
      ['name', 'description', description],
      ['property', 'og:title', title],
      ['property', 'og:description', description],
      ['property', 'og:image', bundleComposition],
    ];
    const nodes = entries.map(([attribute, key, content]) => {
      let node = document.head.querySelector(`meta[${attribute}="${key}"]`) as HTMLMetaElement | null;
      const created = !node;
      if (!node) { node = document.createElement('meta'); node.setAttribute(attribute, key); document.head.appendChild(node); }
      const oldContent = node.getAttribute('content');
      node.setAttribute('content', content);
      return { node, created, oldContent };
    });
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const createdCanonical = !canonical;
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    const previousCanonical = canonical.getAttribute('href');
    canonical.href = `${window.location.origin}/offers/bogo-999`;
    return () => {
      document.title = previousTitle;
      nodes.forEach(({ node, created, oldContent }) => created ? node.remove() : node.setAttribute('content', oldContent || ''));
      if (createdCanonical) canonical?.remove(); else canonical?.setAttribute('href', previousCanonical || '');
    };
  }, []);

  const chooseOffer = async (primaryProduct: 1 | 2) => {
    if (!isActive) { showToast('This BOGO offer is not active right now.', 'info'); return; }
    setIsAdding(true);
    try {
      await addBogoBundle(primaryProduct);
      showToast('Your BOGO bundle is in the cart at ₹999.', 'success');
      navigate('/cart');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not add the offer. Please try again.', 'error');
    } finally { setIsAdding(false); }
  };

  if (!isActive) {
    const message = status === 'upcoming' ? 'This festive offer has not started yet.' : status === 'ended' ? 'This festive offer has ended.' : 'This festive offer is not configured yet.';
    return <section className="mx-auto flex min-h-[55vh] max-w-2xl flex-col items-center justify-center px-5 py-16 text-center"><Gift className="h-12 w-12 text-amber-700" /><h1 className="mt-5 font-serif text-4xl text-slate-900">Festive Glow Sale</h1><p className="mt-3 text-slate-600">{message}</p><Link to="/shop" className="mt-7 rounded-full bg-slate-900 px-6 py-3 font-bold text-white">Shop skincare</Link></section>;
  }

  const options = [
    { primary: BOGO_PRODUCTS.serum, title: 'BUY BRIGHTENING SERUM', free: 'Get Sunscreen Spray FREE.', image: serumProductImage },
    { primary: BOGO_PRODUCTS.sunscreen, title: 'BUY SUNSCREEN SPRAY', free: 'Get Rice Brightening Serum FREE.', image: sunscreenProductImage },
  ] as const;

  return (
    <main className="bg-[#fffaf2] text-slate-900">
      <section className="bogo-offer-page-hero relative isolate overflow-hidden px-5 py-12 text-center text-white sm:py-16">
        <picture className="absolute inset-0 -z-20"><source media="(max-width: 767px)" srcSet={mobileHeroImage} /><img src={desktopHeroImage} alt="" className="h-full w-full object-cover object-center" /></picture>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(4,48,38,.9),rgba(4,48,38,.7),rgba(4,48,38,.52))]" />
        <div className="relative mx-auto max-w-3xl rounded-[1.5rem] border border-[#f7dfa7]/40 bg-[#06342a]/78 px-5 py-7 shadow-[0_20px_44px_rgba(1,20,15,.35)] backdrop-blur-md sm:px-8 sm:py-9"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#f7dfa7]">MAY SECRET PRESENTS</p><p className="mt-3 text-sm font-semibold tracking-[.12em] text-[#fff0c9]">CHRISTMAS &amp; NEW YEAR GLOW EDITION</p><h1 className="mt-3 font-serif text-4xl font-bold sm:text-6xl">BUY 1 GET 1 FREE</h1><p className="mt-5 text-xl font-semibold text-[#fff6e6] sm:text-3xl">DOUBLE THE GLOW. PAY JUST ₹999.</p><CampaignCountdown className="mt-7 justify-center" /></div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-amber-200 bg-gradient-to-br from-white to-amber-50 p-5 shadow-sm"><img className="h-72 w-full object-contain sm:h-96" src={bundleComposition} alt="MAY SECRET Sunscreen Spray and Rice Brightening Serum festive BOGO bundle" /></div>
          <div><p className="text-sm font-bold uppercase tracking-[.16em] text-amber-800">One purchase · Two essentials</p><h2 className="mt-3 font-serif text-4xl leading-tight">Your complete glow duo.</h2><p className="mt-4 text-slate-600">Choose your favourite first. You will receive one Rice Brightening Serum and one Sunscreen Spray in every offer bundle.</p><div className="mt-6 rounded-2xl border border-amber-200 bg-white p-5"><p className="text-sm text-slate-500">Regular combined price <s>₹{BOGO_REGULAR_PRICE.toLocaleString('en-IN')}</s></p><p className="mt-1 text-4xl font-black text-[#0c2d36]">₹{BOGO_BUNDLE_PRICE}</p><p className="mt-1 font-bold text-emerald-700">You save ₹{BOGO_SAVINGS}</p></div></div>
        </div>
      </section>

      <section className="bg-white px-5 py-12 sm:py-16"><div className="mx-auto max-w-6xl"><div className="text-center"><p className="text-sm font-bold uppercase tracking-[.16em] text-amber-800">How would you like to shop?</p><h2 className="mt-2 font-serif text-3xl">Choose your offer</h2></div><div className="mt-8 grid gap-5 md:grid-cols-2">{options.map(option => <article key={option.primary} className="flex flex-col rounded-3xl border border-amber-200 bg-[#fffaf2] p-6 shadow-sm"><img className="mx-auto h-44 w-full object-contain" src={option.image} alt={option.primary === BOGO_PRODUCTS.serum ? 'Rice Brightening Serum' : 'MAY SECRET Sunscreen Spray'} /><h3 className="mt-4 text-xl font-black">{option.title}</h3><p className="mt-2 text-slate-600">{option.free}</p><p className="mt-5 text-3xl font-black text-[#0c2d36]">₹{BOGO_BUNDLE_PRICE}</p><button type="button" disabled={isAdding} onClick={() => chooseOffer(option.primary)} className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#0c2d36] px-5 py-3 text-sm font-bold uppercase tracking-wide text-white disabled:opacity-60">{isAdding ? 'Adding…' : 'Choose this offer'} <ArrowRight className="h-4 w-4" /></button></article>)}</div></div></section>

      <section className="mx-auto max-w-5xl px-5 py-14"><h2 className="text-center font-serif text-3xl">How the offer works</h2><div className="mt-8 grid gap-4 sm:grid-cols-3">{['Select your preferred product.', 'Get the second product FREE.', 'Receive both products for ₹999.'].map((step, index) => <div key={step} className="rounded-2xl bg-white p-5 text-center shadow-sm"><span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-900">{index + 1}</span><p className="mt-3 font-medium">{step}</p></div>)}</div></section>

      <section className="bg-[#f2e8d8] px-5 py-14"><div className="mx-auto max-w-4xl"><h2 className="text-center font-serif text-3xl">Offer FAQ</h2><div className="mt-8 grid gap-3">{[
        ['What products are included?', 'One Rice Brightening Serum and one MAY SECRET Sunscreen Spray.'],
        ['Can I choose which product I want first?', 'Yes. Choose either product as your selected item; both products are included.'],
        ['What is the total offer price?', 'The complete two-product offer is ₹999.'],
        ['Will I receive both products?', 'Yes. The bundle contains both products.'],
        ['Can I use another coupon with this offer?', 'No. Coupons cannot be combined with this BOGO offer.'],
        ['What happens if one product is out of stock?', 'The bundle cannot be purchased until both included products are available.'],
        ['What is the offer expiry date?', formatBogoCampaignEnd() ? `The offer ends ${formatBogoCampaignEnd()} (India time).` : 'The offer end is set in the current campaign configuration.'],
      ].map(([question, answer]) => <details key={question} className="rounded-xl bg-white px-5 py-4 shadow-sm"><summary className="cursor-pointer font-bold">{question}</summary><p className="mt-3 text-sm leading-6 text-slate-600">{answer}</p></details>)}</div></div></section>

      <section className="bg-[#0c2d36] px-5 py-14 text-center text-white"><ShieldCheck className="mx-auto h-7 w-7 text-amber-200" /><h2 className="mt-3 font-serif text-3xl">Your skincare glow starts here.</h2><button type="button" onClick={() => chooseOffer(BOGO_PRODUCTS.serum)} disabled={isAdding} className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-amber-100 px-6 py-3 text-sm font-bold text-[#0c2d36] disabled:opacity-60">Claim your BOGO offer – ₹999 <Check className="h-4 w-4" /></button></section>
    </main>
  );
};

export default BogoOffer;
