import { useEffect, useState } from 'react';

// True once `active` has stayed on for `ms`: the free Render server may be waking up.
export function useSlow(active, ms = 5000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!active) return undefined;
    const t = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(t);
  }, [active, ms]);
  return slow;
}
