"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";

type SpotlightCardProps = {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  tilt?: boolean;
};

export default function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(255, 255, 255, 0.28)",
  tilt = true,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState({ x: 50, y: 50 });
  const [active, setActive] = useState(false);
  const [tiltTransform, setTiltTransform] = useState("");

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== "undefined" &&
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setCoords({ x, y });
    setActive(true);

    if (tilt) {
      const rotateY = ((x - 50) / 50) * 4;
      const rotateX = ((50 - y) / 50) * 4;
      setTiltTransform(
        `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`
      );
    }
  };

  const handleMouseLeave = () => {
    setActive(false);
    setTiltTransform("");
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: tiltTransform || undefined,
      }}
      className={`relative overflow-hidden transition-transform duration-300 ease-out lg:will-change-transform ${className}`}
    >
      {/* Cursor-following radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: active ? 1 : 0,
          background: `radial-gradient(360px circle at ${coords.x}% ${coords.y}%, ${spotlightColor}, transparent 65%)`,
        }}
      />
      {children}
    </div>
  );
}
