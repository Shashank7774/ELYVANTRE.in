"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function RouteProgressBar() {
  const pathname = usePathname();
  const isFirstRef = useRef(true);
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isFirstRef.current) {
      isFirstRef.current = false;
      return;
    }

    const t1 = window.setTimeout(() => {
      setVisible(true);
      setWidth(35);
    }, 0);
    const t2 = window.setTimeout(() => setWidth(85), 110);
    const t3 = window.setTimeout(() => setWidth(100), 260);
    const t4 = window.setTimeout(() => {
      setVisible(false);
      setWidth(0);
    }, 520);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [pathname]);

  if (!visible && width === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
    >
      <div
        className="progress-gloss h-full bg-gradient-to-r from-[#9a8060] via-[#f5e6c8] to-[#c6a77a] shadow-[0_0_12px_rgba(198,167,122,0.8)] transition-all duration-200 ease-out"
        style={{ width: `${width}%`, opacity: visible ? 1 : 0 }}
      />
    </div>
  );
}
