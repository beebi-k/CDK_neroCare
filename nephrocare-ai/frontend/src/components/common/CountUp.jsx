import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

/** Counts a number up once when it first appears. Non-numeric values render as they are. */
export default function CountUp({ value, duration = 0.8 }) {
  const reduce = useReducedMotion();
  const n = typeof value === "number" ? value : /^\d+(\.\d+)?$/.test(String(value)) ? Number(value) : null;
  const decimals = n !== null && String(value).includes(".") ? String(value).split(".")[1].length : 0;
  const [shown, setShown] = useState(n === null || reduce ? value : 0);
  const done = useRef(false);
  useEffect(() => {
    if (n === null || reduce) { setShown(value); return; }
    if (done.current) { setShown(value); return; }
    done.current = true;
    const c = animate(0, n, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(v.toFixed(decimals)) });
    return () => c.stop();
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{shown}</>;
}
