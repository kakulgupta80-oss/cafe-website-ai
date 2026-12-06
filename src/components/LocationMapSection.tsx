import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Marker,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
  useMarkerRef,
} from '@vis.gl/react-google-maps';
import {
  Check,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Layers,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { CAFE_INFO } from '../data/menuData';

function getIndoreOpenStatus(): { isOpen: boolean; label: string; timeText: string } {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const totalMinutes = hour * 60 + minute;
  const openMinutes = CAFE_INFO.openHour * 60;
  const closeMinutes = CAFE_INFO.closeHour * 60 + CAFE_INFO.closeMinute;
  const isOpen = totalMinutes >= openMinutes && totalMinutes < closeMinutes;

  const displayTime = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(now);

  return {
    isOpen,
    label: isOpen ? 'Open Now · Closes 11:30 PM IST' : 'Closed Now · Opens 8:00 AM IST',
    timeText: `${displayTime} IST`,
  };
}

interface ResolvedPlace {
  lat: number;
  lng: number;
  formattedAddress: string;
}

const CONFIGURED_MAP_ID = (
  (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined) ?? ''
).trim();

function InteractiveCafeMap() {
  const placesLib = useMapsLibrary('places');
  const apiStatus = useApiLoadingStatus();
  const map = useMap('aroma-ember-map');
  const [advancedMarkerRef, advancedMarker] = useAdvancedMarkerRef();
  const [markerRef, legacyMarker] = useMarkerRef();

  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [advancedMarkersAvailable, setAdvancedMarkersAvailable] = useState(false);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!placesLib || fetchedRef.current) return;
    fetchedRef.current = true;

    let cancelled = false;

    const lookupVijayNagar = async () => {
      try {
        const response = await placesLib.Place.searchByText({
          textQuery: 'Vijay Nagar, Indore, Madhya Pradesh, India',
          fields: ['location', 'formattedAddress', 'displayName'],
          region: 'in',
        });

        if (cancelled) return;

        const first = response.places?.[0];
        const loc = first?.location;
        if (loc) {
          setResolvedPlace({
            lat: loc.lat(),
            lng: loc.lng(),
            formattedAddress:
              first.formattedAddress || 'Vijay Nagar, Indore, Madhya Pradesh, India',
          });
        } else {
          setPlaceError('Unable to locate Vijay Nagar coordinates from Places API.');
        }
      } catch (err: unknown) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setPlaceError('Unable to load live map placement. Please use Google Maps directions below.');
      }
    };

    void lookupVijayNagar();

    return () => {
      cancelled = true;
    };
  }, [placesLib]);

  const handleRecenter = useCallback(() => {
    if (map && resolvedPlace) {
      map.panTo({ lat: resolvedPlace.lat, lng: resolvedPlace.lng });
      map.setZoom(16);
      setInfoOpen(true);
    }
  }, [map, resolvedPlace]);

  const directionsUrl = resolvedPlace
    ? `https://www.google.com/maps/search/?api=1&query=${resolvedPlace.lat},${resolvedPlace.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        'Vijay Nagar, Indore, Madhya Pradesh, India'
      )}`;

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE ||
    placeError
  ) {
    return (
      <div className="h-[420px] w-full rounded-lg border border-[#1E1B18]/15 bg-[#FAF7F2] flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="w-8 h-8 text-[#C85A32] mb-3" aria-hidden="true" />
        <h3 className="font-serif text-xl font-semibold text-[#1E1B18] mb-2">
          Aroma &amp; Ember · Vijay Nagar, Indore
        </h3>
        <p className="text-sm text-[#5A524A] max-w-sm mb-5">
          {placeError || 'Map preview unavailable right now.'} {CAFE_INFO.addressLine1},{' '}
          {CAFE_INFO.addressLine2}.
        </p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#1E1B18] text-[#FAF7F2] rounded-md hover:bg-[#C85A32] transition-colors"
        >
          <span>Open Directions in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    );
  }

  if (!resolvedPlace) {
    return (
      <div className="h-[420px] w-full rounded-lg border border-[#1E1B18]/15 bg-[#FAF7F2] flex flex-col items-center justify-center p-6 text-center">
        <Compass className="w-7 h-7 text-[#C85A32] animate-spin mb-2" aria-hidden="true" />
        <p className="text-sm font-medium text-[#5A524A]">
          Locating Vijay Nagar, Indore on Google Maps...
        </p>
      </div>
    );
  }

  const useAdvancedMarker = Boolean(CONFIGURED_MAP_ID) && advancedMarkersAvailable;
  const activeAnchor = useAdvancedMarker ? advancedMarker : legacyMarker;

  return (
    <div className="relative h-[420px] w-full rounded-lg overflow-hidden border border-[#1E1B18]/15 bg-[#FAF7F2]">
      <GoogleMap
        id="aroma-ember-map"
        {...(CONFIGURED_MAP_ID ? { mapId: CONFIGURED_MAP_ID } : {})}
        defaultCenter={{ lat: resolvedPlace.lat, lng: resolvedPlace.lng }}
        defaultZoom={15}
        mapTypeId={mapTypeId}
        gestureHandling="cooperative"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onMapCapabilitiesChanged={(ev) => {
          const caps = ev.map.getMapCapabilities();
          setAdvancedMarkersAvailable(Boolean(caps?.isAdvancedMarkersAvailable));
        }}
        style={{ width: '100%', height: '100%' }}
      >
        {useAdvancedMarker ? (
          <AdvancedMarker
            ref={advancedMarkerRef}
            position={{ lat: resolvedPlace.lat, lng: resolvedPlace.lng }}
            title="Aroma & Ember — Vijay Nagar, Indore"
            onClick={() => setInfoOpen((prev) => !prev)}
          >
            <Pin
              background="#C85A32"
              borderColor="#1E1B18"
              glyphColor="#FAF7F2"
              scale={1.15}
            />
          </AdvancedMarker>
        ) : (
          <Marker
            ref={markerRef}
            position={{ lat: resolvedPlace.lat, lng: resolvedPlace.lng }}
            title="Aroma & Ember — Vijay Nagar, Indore"
            clickable
            onClick={() => setInfoOpen((prev) => !prev)}
          />
        )}

        {infoOpen && activeAnchor && (
          <InfoWindow anchor={activeAnchor} onCloseClick={() => setInfoOpen(false)} maxWidth={260}>
            <div className="p-1 text-[#1E1B18] space-y-1.5">
              <p className="font-serif font-semibold text-base leading-tight">
                {CAFE_INFO.name}
              </p>
              <p className="text-xs text-[#5A524A] leading-snug">
                {CAFE_INFO.addressLine1}
                <br />
                {resolvedPlace.formattedAddress}
              </p>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32] hover:underline pt-1"
              >
                <span>Open Directions</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={handleRecenter}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#FAF7F2]/95 text-[#1E1B18] border border-[#1E1B18]/20 rounded-md shadow-sm hover:bg-[#1E1B18] hover:text-[#FAF7F2] transition-colors"
        >
          <Compass className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
          <span>Center Cafe</span>
        </button>
        <button
          type="button"
          onClick={() => setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#FAF7F2]/95 text-[#1E1B18] border border-[#1E1B18]/20 rounded-md shadow-sm hover:bg-[#1E1B18] hover:text-[#FAF7F2] transition-colors"
        >
          <Layers className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
          <span>{mapTypeId === 'roadmap' ? 'Satellite View' : 'Street View'}</span>
        </button>
      </div>
    </div>
  );
}

export function LocationMapSection() {
  const [copiedPhone, setCopiedPhone] = useState(false);
  const openStatus = useMemo(() => getIndoreOpenStatus(), []);

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(CAFE_INFO.whatsapp);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1500);
    } catch {
      // Ignore clipboard failure in restricted iframes
    }
  };

  return (
    <section id="contact" className="py-14 sm:py-16 bg-[#F3EDE3] border-b border-[#1E1B18]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#C85A32] mb-2">
              Find Us in Indore
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1E1B18] tracking-tight text-balance">
              Visit Aroma &amp; Ember, Vijay Nagar
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border self-start md:self-auto ${
              openStatus.isOpen
                ? 'bg-[#1E1B18] text-[#FAF7F2] border-[#1E1B18]'
                : 'bg-[#FAF7F2] text-[#5A524A] border-[#1E1B18]/20'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
            <span>{openStatus.label}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-[#FAF7F2] border border-[#1E1B18]/12 rounded-lg p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#C85A32] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1E1B18]">Address</p>
                  <p className="text-[#5A524A]">
                    {CAFE_INFO.addressLine1}
                    <br />
                    {CAFE_INFO.addressLine2}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#C85A32] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1E1B18]">Opening Hours</p>
                  <p className="text-[#5A524A] tabular-nums">{CAFE_INFO.hoursDisplay}</p>
                  <p className="text-xs text-[#8A7F74] tabular-nums mt-0.5">
                    Current Indore time: {openStatus.timeText}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#C85A32] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1E1B18]">Call for Tables</p>
                  <a
                    href={`tel:${CAFE_INFO.phone.replace(/\s+/g, '')}`}
                    className="text-[#5A524A] hover:text-[#C85A32] tabular-nums"
                  >
                    {CAFE_INFO.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MessageCircle className="w-4 h-4 text-[#C85A32] mt-1 shrink-0" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-semibold text-[#1E1B18]">WhatsApp</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[#5A524A] tabular-nums">{CAFE_INFO.whatsapp}</span>
                    <button
                      type="button"
                      onClick={copyPhone}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#C85A32] hover:underline"
                    >
                      {copiedPhone ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy number</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#1E1B18]/10 text-xs text-[#5A524A]">
              2 minutes from Meghdoot Garden · Free valet parking · Ground-floor wheelchair access.
            </div>
          </div>

          <div className="lg:col-span-7">
            <InteractiveCafeMap />
          </div>
        </div>
      </div>
    </section>
  );
}
