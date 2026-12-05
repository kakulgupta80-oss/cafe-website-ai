import { useState } from 'react';
import { Check } from 'lucide-react';

const CAFE_HIGHLIGHTS = [
  {
    title: 'Fast & Free Wi-Fi All Day',
    detail:
      'Reliable high-speed fiber Wi-Fi with zero time limits, built for smooth Zoom calls, uploads, and remote work.',
  },
  {
    title: 'Dedicated Work-Friendly Spots',
    detail:
      'Quiet cushioned booths and wide oak tables with power sockets and USB-C charging ports at every seat.',
  },
  {
    title: 'Calm Music & Sunlit Seating',
    detail:
      'Bright indoor seating with natural light, indoor plants, and soft background music—comfortable for meetings or reading.',
  },
  {
    title: 'Separate Jain-Friendly Kitchen Bench',
    detail:
      'Dedicated cookware and prep area for 100% Jain meals made without onion, garlic, or root vegetables.',
  },
  {
    title: 'Free Valet Parking in Vijay Nagar',
    detail:
      'Easy drop-off right outside Plot 42, Scheme No. 54—no circling around for parking spots.',
  },
  {
    title: 'Open Early Till Late Night',
    detail:
      'Serving fresh breakfast coffee from 8:00 AM and warm wood-fired food right up to 11:30 PM every day.',
  },
];

export function WhyChooseUsSection() {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="about" className="py-16 sm:py-20 bg-[#F3EDE3] border-b border-[#1E1B18]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5">
            {imgError ? (
              <div className="h-full min-h-[340px] rounded-lg bg-[#FAF7F2] border border-[#1E1B18]/12 flex items-center justify-center p-8 text-center">
                <p className="font-serif text-xl text-[#1E1B18]">
                  Work-Friendly Cafe &amp; Roastery · Vijay Nagar, Indore
                </p>
              </div>
            ) : (
              <div className="h-full min-h-[340px] rounded-lg overflow-hidden border border-[#1E1B18]/12 bg-[#1E1B18]">
                <img
                  src="/src/assets/images/hero_cafe_walkthrough_interior_1796456417199.jpg"
                  alt="Sunlit seating, spacious tables, and coffee bar inside Aroma & Ember"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#C85A32] mb-2">
              Why Visit Aroma &amp; Ember
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1E1B18] tracking-tight text-balance mb-6">
              Your Everyday Spot for Work, Coffee &amp; Comfort
            </h2>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CAFE_HIGHLIGHTS.map((point) => (
                <li
                  key={point.title}
                  className="bg-[#FAF7F2] border border-[#1E1B18]/12 rounded-lg p-4 flex items-start gap-3"
                >
                  <span className="mt-0.5 w-5 h-5 rounded-sm bg-[#C85A32] text-[#FAF7F2] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#1E1B18] mb-1">{point.title}</h3>
                    <p className="text-xs sm:text-sm text-[#5A524A] leading-relaxed">
                      {point.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
