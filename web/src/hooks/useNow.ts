import { useEffect, useState } from "react";

/**
 * A coarse clock for elapsed-time readouts. Only ticks while `active`, so an
 * idle page does no work. Returns epoch seconds, matching job timestamps.
 */
export function useNow(active: boolean, interval = 1000): number {
  const [now, setNow] = useState(() => Date.now() / 1000);

  useEffect(() => {
    if (!active) return;
    setNow(Date.now() / 1000);
    const timer = window.setInterval(() => setNow(Date.now() / 1000), interval);
    return () => window.clearInterval(timer);
  }, [active, interval]);

  return now;
}
