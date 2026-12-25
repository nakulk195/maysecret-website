import React, { useEffect, useState } from 'react';
import { bogoCampaign } from '../../config/bogoCampaign';

type Countdown = { days: number; hours: number; minutes: number; seconds: number; ended: boolean };

const getCountdown = (): Countdown => {
  const end = bogoCampaign.endAt?.getTime();
  const remaining = end ? Math.max(0, end - Date.now()) : 0;
  return {
    days: Math.floor(remaining / 86_400_000),
    hours: Math.floor((remaining / 3_600_000) % 24),
    minutes: Math.floor((remaining / 60_000) % 60),
    seconds: Math.floor((remaining / 1_000) % 60),
    ended: remaining === 0,
  };
};

const CampaignCountdown: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [countdown, setCountdown] = useState<Countdown>(getCountdown);

  useEffect(() => {
    const interval = window.setInterval(() => setCountdown(getCountdown()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  if (countdown.ended) {
    return <p className={`text-sm font-semibold ${className}`}>This offer has ended.</p>;
  }

  const units: Array<[string, number]> = [
    ['Days', countdown.days], ['Hours', countdown.hours], ['Minutes', countdown.minutes], ['Seconds', countdown.seconds],
  ];

  return (
    <div className={`flex flex-wrap gap-2 ${className}`} aria-label="Time remaining for the Festive Glow Sale">
      {units.map(([label, value]) => (
        <div key={label} className="min-w-[50px] rounded-md border border-[#E8C77E]/65 bg-[#FFF9F5] px-1.5 py-1 text-center text-[#351B22] shadow-[0_2px_8px_rgba(53,27,34,0.08)]">
          <strong className="block text-base leading-none tabular-nums">{String(value).padStart(2, '0')}</strong>
          <span className="mt-1 block text-[8px] font-bold uppercase tracking-[0.1em] text-[#72152A]">{label}</span>
        </div>
      ))}
    </div>
  );
};

export default CampaignCountdown;
