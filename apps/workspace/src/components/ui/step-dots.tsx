import { useId, type CSSProperties } from "react";
import { cn } from "@pakfactory/ui/lib/utils";

/** In px: a dot, the space between, and the line of the current step. */
const DOT = 8;
const GAP = 8;
const LINE = 32;
const STEP = DOT + GAP;

type StepDotsProps = { current: number; total: number; className?: string };

/**
 * A line for the current step, a dot for the others. On a step change the front edge of the line
 * leaves first and the back edge follows, so the line stretches to the next dot. The filter joins
 * shapes of one colour that are close, so the line pulls away from the dot it leaves like a drop.
 */
export function StepDots({ current, total, className }: StepDotsProps) {
  const filterId = useId();
  const steps = Array.from({ length: total }, (_, index) => index + 1);
  const front = "var(--motion-slow) cubic-bezier(0.3, 0, 0.1, 1)";
  const back = "var(--motion-reveal) cubic-bezier(0.45, 0, 0.3, 1) 100ms";
  // Forward, the right edge is the front. On the first step the buyer can only have come back.
  const forward = current > 1;
  const line: CSSProperties = {
    left: (current - 1) * STEP,
    right: (total - current) * STEP,
    transition: `left ${forward ? back : front}, right ${forward ? front : back}`,
  };

  return (
    <div
      className={cn("relative h-2 transition-[width] duration-500 ease-out motion-reduce:transition-none", className)}
      style={{ width: (total - 1) * STEP + LINE }}
    >
      <p className="sr-only">
        Step {current} of {total}
      </p>
      {/* Steps to come. They sit at the right, where the line leaves room. */}
      {steps.map((step) => (
        <span
          key={step}
          aria-hidden
          className="absolute top-0 size-2 rounded-full bg-border"
          style={{ right: (total - step) * STEP }}
        />
      ))}
      <div aria-hidden className="absolute inset-0" style={{ filter: `url(#${filterId})` }}>
        {/* Steps done, at the left. */}
        {steps.slice(0, current).map((step) => (
          <span
            key={step}
            className="absolute top-0 size-2 rounded-full bg-primary"
            style={{ left: (step - 1) * STEP }}
          />
        ))}
        <span className="absolute inset-y-0 rounded-full bg-primary motion-reduce:transition-none!" style={line} />
      </div>
      <svg aria-hidden className="absolute size-0">
        <filter id={filterId} x="-50%" y="-200%" width="200%" height="500%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
          <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -10.5" result="joined" />
          <feComposite in="SourceGraphic" in2="joined" operator="over" />
        </filter>
      </svg>
    </div>
  );
}
