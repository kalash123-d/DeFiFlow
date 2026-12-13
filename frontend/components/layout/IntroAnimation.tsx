
"use client";

import { useEffect, useState } from "react";
import { Layers3 } from "lucide-react";

interface IntroAnimationProps {
  onComplete: () => void;
}

export default function IntroAnimation({
  onComplete,
}: IntroAnimationProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 2400);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, 3100);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-[#07111D] transition-opacity duration-700 ${
        exiting ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="intro-glow absolute h-72 w-72 rounded-full bg-teal-400/10 blur-[100px]" />

      <div className="relative flex flex-col items-center">
        <div className="intro-logo flex h-24 w-24 items-center justify-center rounded-[28px] border border-teal-300/30 bg-gradient-to-br from-teal-300/20 to-teal-900/10 shadow-[0_0_80px_rgba(45,212,191,0.18)]">
          <Layers3
            size={48}
            strokeWidth={1.5}
            className="text-teal-300"
          />
        </div>

        <h1 className="intro-title mt-7 text-4xl font-bold tracking-tight text-white">
          DeFi<span className="text-teal-400">Flow</span>
        </h1>

        <p className="intro-subtitle mt-3 text-[10px] font-medium tracking-[0.35em] text-teal-300">
          DECENTRALIZED FINANCE
        </p>

        <div className="mt-9 h-[2px] w-32 overflow-hidden rounded-full bg-white/10">
          <div className="intro-progress h-full rounded-full bg-teal-400" />
        </div>
      </div>
    </div>
  );
}
