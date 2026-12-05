import { useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Users, X } from 'lucide-react';
import type { TableReservation } from '../data/menuData';

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReservationCreated: (reservation: TableReservation) => void;
}

const TIME_SLOTS = ['9:00 AM', '11:30 AM', '1:30 PM', '5:00 PM', '7:30 PM', '9:00 PM'];
const SEATING_ZONES: TableReservation['seatingPreference'][] = [
  'Sunlit Atrium',
  'Roastery Bar',
  'Courtyard Patio',
];

export function ReservationModal({
  isOpen,
  onClose,
  onReservationCreated,
}: ReservationModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState(2);
  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState('7:30 PM');
  const [seatingPreference, setSeatingPreference] =
    useState<TableReservation['seatingPreference']>('Sunlit Atrium');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<TableReservation | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !phone.trim() || !date || !timeSlot) {
      setError('Please complete your name, phone number, date, and preferred time.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestName: guestName.trim(),
          phone: phone.trim(),
          guests,
          date,
          timeSlot,
          seatingPreference,
          dietaryNotes: dietaryNotes.trim(),
        }),
      });
      const data = (await res.json()) as {
        reservation?: TableReservation;
        error?: string;
      };
      if (!res.ok || !data.reservation) {
        throw new Error(data.error || 'Could not confirm your table reservation.');
      }

      setConfirmed(data.reservation);
      onReservationCreated(data.reservation);
      setGuestName('');
      setPhone('');
      setDietaryNotes('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to book table.');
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
        <div className="px-6 py-5 border-b border-[#1E1B18]/12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-[#C85A32]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold">Reserve a Table</h2>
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

        <div className="p-6 overflow-y-auto">
          {confirmed ? (
            <div className="p-6 bg-[#F3EDE3] border border-[#1E1B18]/12 rounded-lg space-y-4">
              <div className="flex items-center gap-2 text-[#C85A32]">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Table Reserved
                </span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#1E1B18]">
                {confirmed.reservationCode} · {confirmed.seatingPreference}
              </h3>
              <p className="text-sm text-[#5A524A]">
                We look forward to hosting {confirmed.guestName} for{' '}
                <strong className="tabular-nums">{confirmed.guests}</strong>{' '}
                {confirmed.guests === 1 ? 'guest' : 'guests'} on{' '}
                <strong className="tabular-nums">{confirmed.date}</strong> at{' '}
                <strong className="tabular-nums">{confirmed.timeSlot}</strong>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setConfirmed(null);
                  onClose();
                }}
                className="w-full py-2.5 text-xs font-semibold bg-[#1E1B18] text-[#FAF7F2] rounded-md hover:bg-[#C85A32] transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="res-name" className="block text-xs font-medium text-[#5A524A] mb-1">
                    Guest Name
                  </label>
                  <input
                    id="res-name"
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Priya Verma"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="res-phone" className="block text-xs font-medium text-[#5A524A] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="res-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98260 00000"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                  />
                </div>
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
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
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
                      onClick={() => setSeatingPreference(zone)}
                      className={`py-2 px-3 text-xs font-medium rounded-md border transition-colors ${
                        seatingPreference === zone
                          ? 'bg-[#C85A32] text-[#FAF7F2] border-[#C85A32]'
                          : 'bg-white text-[#1E1B18] border-[#1E1B18]/20 hover:border-[#1E1B18]'
                      }`}
                    >
                      {zone}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="res-notes" className="block text-xs font-medium text-[#5A524A] mb-1">
                  Dietary or Table Notes (Optional)
                </label>
                <input
                  id="res-notes"
                  type="text"
                  value={dietaryNotes}
                  onChange={(e) => setDietaryNotes(e.target.value)}
                  placeholder="e.g., Jain meals required, window booth"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                />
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
