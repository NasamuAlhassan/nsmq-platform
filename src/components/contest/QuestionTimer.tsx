"use client";

import { useEffect, useRef, useState } from "react";

interface QuestionTimerProps {
  durationSeconds: number;
  startedAt: number;
  onExpire: () => void;
}

export function QuestionTimer({
  durationSeconds,
  startedAt,
  onExpire,
}: QuestionTimerProps) {
  const [remaining, setRemaining] = useState(durationSeconds);
  const onExpireRef = useRef(onExpire);
  const firedRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    firedRef.current = false;
    setRemaining(durationSeconds);

    const tick = () => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const left = Math.max(0, durationSeconds - elapsed);
      setRemaining(left);

      if (left <= 0 && !firedRef.current) {
        firedRef.current = true;
        onExpireRef.current();
      }
    };

    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [durationSeconds, startedAt]);

  const percent = durationSeconds > 0 ? (remaining / durationSeconds) * 100 : 0;
  const urgent = percent <= 25;

  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between text-xs text-slate-400">
        <span>Time left</span>
        <span className={urgent ? "font-semibold text-nsmq-warning" : ""}>
          {Math.ceil(remaining)}s
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full transition-[width] duration-200 ${
            urgent ? "bg-nsmq-warning" : "bg-nsmq-gold"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}