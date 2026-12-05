import { useRef, useState } from 'react';
import { ArrowDownRight, Calendar, Download, Pause, Play } from 'lucide-react';
import { downloadPrintableMenu } from '../utils/menuDownload';

interface HeroSectionProps {
  onExploreMenu: () => void;
  onBookTable: () => void;
}

export function HeroSection({ onExploreMenu, onBookTable }: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  return (
    <section
      id="home"
      className="relative min-h-[78vh] lg:min-h-[84vh] flex items-end overflow-hidden bg-[#1E1B18]"
    >
      {/* Full-bleed Looping Cafe Walkthrough Video */}
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        poster="/src/assets/images/hero_cafe_walkthrough_interior_1796456417199.jpg"
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="/videos/cafe_walkthrough.mp4" type="video/mp4" />
      </video>

      {/* Measured Scrim for WCAG AA Contrast */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#1E1B18]/90 via-[#1E1B18]/45 to-[#1E1B18]/30"
        aria-hidden="true"
      />

      {/* Video Play/Pause Control */}
      <div className="absolute top-6 right-4 sm:right-8 z-20">
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? 'Pause cafe walkthrough video' : 'Play cafe walkthrough video'}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium tracking-wide text-[#FAF7F2] bg-[#1E1B18]/70 backdrop-blur-md border border-[#FAF7F2]/25 rounded-md hover:bg-[#1E1B18]/90 transition-colors whitespace-nowrap shrink-0"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
              <span>Pause Walkthrough</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
              <span>Play Walkthrough</span>
            </>
          )}
        </button>
      </div>

      {/* Hero Editorial Copy */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 pt-28 sm:pb-20">
        <div className="max-w-3xl">
          <p className="text-xs sm:text-sm font-medium text-[#FAF7F2]/80 tracking-wide mb-4">
            Vijay Nagar, Indore · Free High-Speed Wi-Fi · Work-Friendly Seating
          </p>
          <h1
            className="font-serif font-semibold text-[#FAF7F2] leading-[1.06] tracking-tight text-balance mb-5"
            style={{ fontSize: 'clamp(2.25rem, 4.5vw, 4rem)' }}
          >
            Great Coffee, Fresh Oven Plates &amp; Cozy Corners to Work.
          </h1>
          <p className="text-base sm:text-lg text-[#FAF7F2]/85 max-w-2xl leading-relaxed mb-8">
            Freshly brewed espresso, crispy flatbreads, creamy desserts, and dedicated Jain meals
            with no onion or garlic—all in one bright space.
          </p>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onExploreMenu}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#FAF7F2] bg-[#C85A32] rounded-md hover:bg-[#A64623] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore Menu</span>
              <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onBookTable}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#FAF7F2] border border-[#FAF7F2]/40 bg-[#1E1B18]/40 backdrop-blur-sm rounded-md hover:bg-[#FAF7F2] hover:text-[#1E1B18] transition-colors whitespace-nowrap shrink-0"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Book a Table</span>
            </button>

            <button
              type="button"
              onClick={downloadPrintableMenu}
              className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#FAF7F2]/90 hover:text-[#FAF7F2] underline underline-offset-4 decoration-[#FAF7F2]/40 hover:decoration-[#C85A32] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Menu</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
