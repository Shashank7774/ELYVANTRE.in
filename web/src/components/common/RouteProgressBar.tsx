"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function RouteProgressBar() {
  const pathname = usePathname();
  const isFirstRef = useRef(true);
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);

  // Trigger instant gold progress bar the moment an internal link is clicked
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = (event.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href || !href.startsWith("/") || target.getAttribute("target") === "_blank") {
        return;
      }
      if (href === pathname) return;
      setVisible(true);
      setWidth(28);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname]);

  useEffect(() => {
    if (isFirstRef.current) {
      isFirstRef.current = false;
      return;
    }

    const t1 = window.setTimeout(() => {
      setVisible(true);
      setWidth(78);
    }, 0);
    const t2 = window.setTimeout(() => setWidth(100), 180);
    const t3 = window.setTimeout(() => {
      setVisible(false);
      setWidth(0);
    }, 460);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [pathname]);

  if (!visible && width === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[110] h-[3px]"
    >
      <div
        className="progress-gloss relative h-full bg-gradient-to-r from-[#9a8060] via-[#f5e6c8] to-[#c6a77a] shadow-[0_0_12px_rgba(198,167,122,0.85)] transition-all duration-200 ease-out"
        style={{ width: `${width}%`, opacity: visible ? 1 : 0 }}
      >
        <span className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-[#fff5df] shadow-[0_0_10px_rgba(245,230,200,0.95)]" />
      </div>
    </div>
  );
}
