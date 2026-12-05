import { useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Clock, Users, X } from 'lucide-react';
import {
  formatSupabaseError,
  isNetworkFetchError,
  saveFallbackReservation,
  saveReservationId,
  supabase,
  supabaseConfigError,
  type SupabaseReservationRow,
} from '../lib/supabase';

interface ReservationModalProps {
  isOpen: boolean;
  myReservations: SupabaseReservationRow[];
  myReservationsError?: string | null;
  onClose: () => void;
  onReservationCreated: (reservation: SupabaseReservationRow) => void;
}

const TIME_SLOTS = ['9:00 AM', '11:30 AM', '1:30 PM', '5:00 PM', '7:30 PM', '9:00 PM'];
const SEATING_ZONES = ['Sunlit Atrium', 'Roastery Bar', 'Courtyard Patio'] as const;

export function ReservationModal({
  isOpen,
  myReservations,
  myReservationsError = null,
  onClose,
  onReservationCreated,
}: ReservationModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [activeTab, setActiveTab] = useState<'book' | 'mine'>('book');
  const [customerName, setCustomerName] = useState('');
  const [guests, setGuests] = useState(2);
  const [reservationDate, setReservationDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState('7:30 PM');
  const [seatingZone, setSeatingZone] = useState<(typeof SEATING_ZONES)[number]>('Sunlit Atrium');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<SupabaseReservationRow | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    if (!trimmedName || !reservationDate || !timeSlot) {
      setError('Please enter your name, date, and preferred time slot.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let row: SupabaseReservationRow;

      if (supabaseConfigError) {
        row = saveFallbackReservation({
          customer_name: trimmedName,
          reservation_date: reservationDate,
          time_slot: timeSlot,
          guests,
          seating_zone: seatingZone,
        });
      } else {
        const { data, error: insertError } = await supabase
          .from('reservations')
          .insert([
            {
              customer_name: trimmedName,
              reservation_date: reservationDate,
              time_slot: timeSlot,
              guests,
              seating_zone: seatingZone,
            },
          ])
          .select()
          .single();

        if (insertError) {
          if (isNetworkFetchError(insertError)) {
            console.warn('Supabase fetch blocked; saving reservation to localStorage fallback.');
            row = saveFallbackReservation({
              customer_name: trimmedName,
              reservation_date: reservationDate,
              time_slot: timeSlot,
              guests,
              seating_zone: seatingZone,
            });
          } else {
            console.error('Supabase reservations insert error:', insertError);
            throw new Error(
              formatSupabaseError(insertError, 'Could not save your table reservation.')
            );
          }
        } else if (!data) {
          throw new Error('Reservation insert returned no data from Supabase.');
        } else {
          row = data as SupabaseReservationRow;
          saveReservationId(row.id);
        }
      }

      setConfirmed(row);
      onReservationCreated(row);
      setCustomerName('');
    } catch (err: unknown) {
      if (isNetworkFetchError(err)) {
        console.warn('Network fetch blocked; saving reservation to localStorage fallback.');
        const fallbackRow = saveFallbackReservation({
          customer_name: trimmedName,
          reservation_date: reservationDate,
          time_slot: timeSlot,
          guests,
          seating_zone: seatingZone,
        });
        setConfirmed(fallbackRow);
        onReservationCreated(fallbackRow);
        setCustomerName('');
      } else {
        console.error('Reservation submission failed:', err);
        setError(formatSupabaseError(err, 'Unable to book table.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1B18]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Reserve a Table"
    >
      <div className="w-full max-w-lg bg-[#FAF7F2] text-[#1E1B18] border border-[#1E1B18]/15 rounded-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 pt-5 pb-3 border-b border-[#1E1B18]/12">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-5 h-5 text-[#C85A32]" aria-hidden="true" />
              <h2 className="font-serif text-xl font-semibold">Table Reservations</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmed(null);
                onClose();
              }}
              aria-label="Close reservation modal"
              className="p-2 text-[#5A524A] hover:text-[#1E1B18] rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('book')}
              className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'book'
                  ? 'bg-[#1E1B18] text-[#FAF7F2]'
                  : 'bg-[#F3EDE3] text-[#5A524A] hover:text-[#1E1B18]'
              }`}
            >
              Book a Table
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mine')}
              className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors tabular-nums ${
                activeTab === 'mine'
                  ? 'bg-[#1E1B18] text-[#FAF7F2]'
                  : 'bg-[#F3EDE3] text-[#5A524A] hover:text-[#1E1B18]'
              }`}
            >
              My Reservations ({myReservations.length})
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto">
          {activeTab === 'mine' ? (
            myReservationsError ? (
              <div
                role="alert"
                className="p-4 bg-[#F3EDE3] border border-[#C85A32]/40 rounded-lg text-xs text-[#1E1B18]"
              >
                <strong className="text-[#C85A32]">Supabase Error:</strong> {myReservationsError}
              </div>
            ) : myReservations.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="font-serif text-lg text-[#1E1B18]">No table reservations yet</p>
                <p className="text-sm text-[#5A524A]">
                  Your confirmed table bookings will appear here and stay saved even if you refresh the page.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {myReservations.map((res) => (
                  <div
                    key={String(res.id)}
                    className="p-4 bg-white border border-[#1E1B18]/12 rounded-lg space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-[#1E1B18]">{res.customer_name}</p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Confirmed</span>
                      </span>
                    </div>
                    <p className="text-xs text-[#5A524A] tabular-nums flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
                      <span>
                        {res.reservation_date} · {res.time_slot} · {res.guests}{' '}
                        {res.guests === 1 ? 'Guest' : 'Guests'} · {res.seating_zone}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : confirmed ? (
            <div className="p-6 bg-[#F3EDE3] border border-[#1E1B18]/12 rounded-lg space-y-4">
              <div className="flex items-center gap-2 text-[#C85A32]">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Table Confirmed
                </span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#1E1B18]">
                {confirmed.seating_zone}
              </h3>
              <p className="text-sm text-[#5A524A]">
                We look forward to hosting <strong>{confirmed.customer_name}</strong> for{' '}
                <strong className="tabular-nums">{confirmed.guests}</strong>{' '}
                {confirmed.guests === 1 ? 'guest' : 'guests'} on{' '}
                <strong className="tabular-nums">{confirmed.reservation_date}</strong> at{' '}
                <strong className="tabular-nums">{confirmed.time_slot}</strong>.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmed(null);
                    setActiveTab('mine');
                  }}
                  className="flex-1 py-2.5 text-xs font-semibold border border-[#1E1B18]/25 text-[#1E1B18] rounded-md hover:border-[#1E1B18] transition-colors"
                >
                  View My Reservations
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmed(null);
                    onClose();
                  }}
                  className="flex-1 py-2.5 text-xs font-semibold bg-[#1E1B18] text-[#FAF7F2] rounded-md hover:bg-[#C85A32] transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="res-name" className="block text-xs font-medium text-[#5A524A] mb-1">
                  Guest Name
                </label>
                <input
                  id="res-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Priya Verma"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="res-date" className="block text-xs font-medium text-[#5A524A] mb-1">
                    Date
                  </label>
                  <input
                    id="res-date"
                    type="date"
                    min={today}
                    required
                    value={reservationDate}
                    onChange={(e) => setReservationDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="res-guests" className="block text-xs font-medium text-[#5A524A] mb-1">
                    Party Size
                  </label>
                  <div className="relative flex items-center">
                    <Users className="w-4 h-4 text-[#5A524A] absolute left-3 pointer-events-none" aria-hidden="true" />
                    <select
                      id="res-guests"
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md tabular-nums"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((count) => (
                        <option key={count} value={count}>
                          {count} {count === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#5A524A] mb-1.5">
                  Time Slot (IST)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`py-2 px-2 text-xs font-medium rounded-md border transition-colors tabular-nums ${
                        timeSlot === slot
                          ? 'bg-[#1E1B18] text-[#FAF7F2] border-[#1E1B18]'
                          : 'bg-white text-[#1E1B18] border-[#1E1B18]/20 hover:border-[#C85A32]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#5A524A] mb-1.5">
                  Seating Zone
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SEATING_ZONES.map((zone) => (
                    <button
                      key={zone}
                      type="button"
                      onClick={() => setSeatingZone(zone)}
                      className={`py-2 px-3 text-xs font-medium rounded-md border transition-colors ${
                        seatingZone === zone
                          ? 'bg-[#C85A32] text-[#FAF7F2] border-[#C85A32]'
                          : 'bg-white text-[#1E1B18] border-[#1E1B18]/20 hover:border-[#1E1B18]'
                      }`}
                    >
                      {zone}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-xs text-[#C85A32] font-medium" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 text-sm font-semibold text-[#FAF7F2] bg-[#C85A32] hover:bg-[#A64623] disabled:opacity-60 rounded-md transition-colors"
              >
                {submitting ? 'Confirming Table...' : 'Confirm Reservation'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
