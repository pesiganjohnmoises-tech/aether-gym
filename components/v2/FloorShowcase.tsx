"use client";

import { useState } from "react";
import Image from "next/image";

export type FloorZone = {
  title: string;
  detail: string;
  image: string;
  alt: string;
};

export default function FloorShowcase({ zones }: { zones: FloorZone[] }) {
  const [active, setActive] = useState(0);
  const total = String(zones.length).padStart(2, "0");

  return (
    <div className="v2-floor">
      <div className="v2-floor__media">
        {zones.map((zone, index) => (
          <figure
            key={zone.title}
            className={`v2-floor__shot${index === active ? " is-active" : ""}`}
            aria-hidden={index !== active}
          >
            <Image
              src={zone.image}
              alt={index === active ? zone.alt : ""}
              fill
              sizes="(max-width: 899px) 92vw, 48vw"
              className="v2-floor__img"
              preload={index === 0}
            />
          </figure>
        ))}
      </div>

      <div className="v2-floor__list">
        <p className="v2-floor__hint">
          <span className="v2-mono">The floor</span>
          <span className="v2-mono" aria-hidden="true">
            {String(active + 1).padStart(2, "0")} / {total}
          </span>
        </p>

        {zones.map((zone, index) => {
          const isActive = index === active;
          return (
            <button
              key={zone.title}
              type="button"
              className={`v2-floor__item${isActive ? " is-active" : ""}`}
              aria-pressed={isActive}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onClick={() => setActive(index)}
            >
              <span className="v2-floor__num v2-mono" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="v2-floor__body">
                <span className="v2-floor__name">{zone.title}</span>
                <span className="v2-floor__detail">{zone.detail}</span>
              </span>
              <span className="v2-floor__dot" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
