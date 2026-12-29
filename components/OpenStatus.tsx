"use client";

import { useEffect, useState } from "react";
import type { ScheduleDay } from "@/lib/content";

type Status = { open: boolean; label: string };

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatMinutes(total: number) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return minutes ? `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}` : `${hour12} ${suffix}`;
}

const CLOSED: ScheduleDay = { open: null, close: null };

function getStatus(schedule: ScheduleDay[], now = new Date()): Status {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";

  const day = Math.max(0, DAY_NAMES.indexOf(part("weekday")));
  const minutes = Number(part("hour")) * 60 + Number(part("minute"));
  const today = schedule[day] ?? CLOSED;

  if (today.open !== null && today.close !== null && minutes >= today.open && minutes < today.close) {
    return { open: true, label: `Open now · until ${formatMinutes(today.close)}` };
  }

  // Next opening: later today if we're before opening, otherwise scan the coming days.
  const startsToday = today.open !== null && minutes < today.open;
  for (let offset = 0; offset < 7; offset += 1) {
    const index = (day + offset) % 7;
    const daySchedule = schedule[index] ?? CLOSED;
    if (daySchedule.open === null || daySchedule.close === null) continue;
    if (offset === 0 && !startsToday) continue;
    const dayLabel = offset === 0 ? "" : `${DAY_NAMES[index]} `;
    return { open: false, label: `Closed · opens ${dayLabel}${formatMinutes(daySchedule.open)}` };
  }

  return { open: false, label: "Closed" };
}

export default function OpenStatus({
  schedule,
  className = "",
}: {
  schedule: ScheduleDay[];
  className?: string;
}) {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    const update = () => setStatus(getStatus(schedule));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [schedule]);

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[13px] font-medium leading-none text-paper/75 ${className}`}
    >
      <span className="relative flex h-2 w-2">
        {status?.open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${status ? (status.open ? "bg-emerald-400" : "bg-red-400/80") : "bg-paper/30"}`} />
      </span>
      <span>{status ? status.label : "Gym hours"}</span>
    </span>
  );
}
