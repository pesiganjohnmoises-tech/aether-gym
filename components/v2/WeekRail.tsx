"use client";

import { useEffect, useRef } from "react";
import type { WeekDay } from "@/lib/v2-home";

const PINNED_QUERY = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

export default function WeekRail({ days }: { days: WeekDay[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const view = viewRef.current;
    const track = trackRef.current;
    if (!wrap || !view || !track) return;

    const media = window.matchMedia(PINNED_QUERY);
    let frame = 0;
    let shift = 0;

    const measure = () => {
      if (!media.matches) return;
      const style = window.getComputedStyle(view);
      const available = view.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      shift = Math.max(0, track.scrollWidth - available);
      wrap.style.height = shift > 0 ? `${window.innerHeight + shift * 1.15}px` : "";
    };

    const paint = () => {
      frame = 0;
      if (!media.matches) return;
      const total = wrap.offsetHeight - window.innerHeight;
      const progress = total > 0 ? Math.min(1, Math.max(0, -wrap.getBoundingClientRect().top / total)) : 0;
      track.style.transform = `translate3d(${(-progress * shift).toFixed(2)}px, 0, 0)`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    const applyMode = () => {
      if (media.matches) {
        wrap.classList.add("is-pinned");
        measure();
        paint();
      } else {
        wrap.classList.remove("is-pinned");
        wrap.style.height = "";
        track.style.transform = "";
        if (barRef.current) barRef.current.style.transform = "";
        shift = 0;
      }
    };

    const onResize = () => {
      if (!media.matches) return;
      applyMode();
    };

    applyMode();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    media.addEventListener("change", applyMode);

    let resizeObserver: ResizeObserver | undefined;
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(track);
    }

    document.fonts?.ready.then(() => {
      if (media.matches) applyMode();
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      media.removeEventListener("change", applyMode);
      resizeObserver?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      wrap.classList.remove("is-pinned");
      wrap.style.height = "";
      track.style.transform = "";
    };
  }, []);

  return (
    <div className="v2-week" ref={wrapRef}>
      <div className="v2-week__sticky">
        <div
          className="v2-week__viewport"
          ref={viewRef}
          tabIndex={0}
          role="group"
          aria-label="Opening hours by day"
        >
          <ol className="v2-week__track" ref={trackRef}>
            {days.map((item, index) => (
              <li key={item.day} className="v2-week__day">
                <span className="v2-week__index v2-mono">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="v2-week__name">{item.day}</h3>
                <p className={`v2-week__hours${item.open ? "" : " is-closed"}`}>{item.hours}</p>
                <p className="v2-week__note">
                  {item.open
                    ? index === 5
                      ? "Weekend hours · Walk-ins welcome"
                      : "Open gym · Walk-ins welcome"
                    : "Rest day"}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <div className="v2-week__progress" aria-hidden="true">
          <span ref={barRef} />
        </div>
      </div>
    </div>
  );
}
