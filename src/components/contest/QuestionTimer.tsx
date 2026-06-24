"use client";

import { useEffect, useState } from "react";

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
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    setExpired(false);
    setRemaining(durationSeconds);
  }, [durationSeconds, startedAt]);

  useEffect(() => {
    const tick = () => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const left = Math.max(0, durationSeconds - elapsed);
      setRemaining(left);

      if (left <= 0 && !expired) {
        setExpired(true);
        onExpire();
      }
    };

    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [durationSeconds, startedAt, onExpire, expired]);

  const percent = (remaining / durationSeconds) * 100;
  const urgent = percent <= 25;

  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between text-xs text-slate-400">
        <span>Time remaining</span>
        <span className={urgent ? "text-nsmq-warning font-semibold" : ""}>
          {Math.ceil(remaining)}s
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full transition-all duration-100 ${
            urgent ? "bg-nsmq-warning" : "bg-nsmq-gold"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}