import { Check, CheckCircle2, Flame, Receipt, Truck } from 'lucide-react';
import { ORDER_STATUS_STEPS, type SupabaseOrderStatus } from '../lib/supabase';

interface OrderProgressTrackerProps {
  status: string;
}

function getStepIndex(status: string): number {
  const normalized = status.trim().toLowerCase();
  if (normalized === 'completed' || normalized === 'delivered') return 3;
  if (normalized === 'out for delivery' || normalized === 'ready') return 2;
  if (normalized === 'preparing') return 1;
  return 0;
}

const STEP_META: Record<
  SupabaseOrderStatus,
  {
    shortLabel: string;
    Icon: typeof Receipt;
  }
> = {
  Received: { shortLabel: 'Received', Icon: Receipt },
  Preparing: { shortLabel: 'Preparing', Icon: Flame },
  'Out for Delivery': { shortLabel: 'Out for Delivery', Icon: Truck },
  Completed: { shortLabel: 'Completed', Icon: CheckCircle2 },
};

export function OrderProgressTracker({ status }: OrderProgressTrackerProps) {
  const currentIndex = getStepIndex(status);

  return (
    <div
      className="py-2"
      aria-label={`Order progress: ${ORDER_STATUS_STEPS[currentIndex]}`}
    >
      <div className="grid grid-cols-4 gap-1 relative">
        {ORDER_STATUS_STEPS.map((step, index) => {
          const isCompleted = index < currentIndex || (currentIndex === 3 && index === 3);
          const isActive = index === currentIndex && currentIndex < 3;
          const isReached = index <= currentIndex;
          const { Icon, shortLabel } = STEP_META[step];

          return (
            <div key={step} className="relative flex flex-col items-center text-center">
              {/* Connector line to the left of step (for index > 0) */}
              {index > 0 && (
                <div
                  aria-hidden="true"
                  className={`absolute top-4 right-1/2 w-full h-0.5 -translate-y-1/2 transition-colors duration-300 ${
                    index <= currentIndex ? 'bg-[#C85A32]' : 'bg-[#1E1B18]/15'
                  }`}
                />
              )}

              {/* Step Node */}
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  isCompleted
                    ? 'bg-[#C85A32] border-[#C85A32] text-[#FAF7F2]'
                    : isActive
                      ? 'bg-[#FAF7F2] border-[#C85A32] text-[#C85A32] ring-4 ring-[#C85A32]/15'
                      : 'bg-[#FAF7F2] border-[#1E1B18]/20 text-[#5A524A]/60'
                }`}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                ) : (
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </div>

              {/* Step Label */}
              <span
                className={`mt-2 text-[11px] leading-tight px-0.5 ${
                  isReached
                    ? 'font-semibold text-[#1E1B18]'
                    : 'font-medium text-[#5A524A]/65'
                }`}
              >
                {shortLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
