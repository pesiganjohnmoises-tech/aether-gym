"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import { hoursFor, type GymInfo } from "@/lib/content";
import { mapSearchLink, telLink } from "@/lib/links";

const explore = [
  { href: "#floor", label: "The floor" },
  { href: "#coaches", label: "Coaches" },
  { href: "#week", label: "A week at Aether" },
  { href: "#rates", label: "Rates & coaching" },
  { href: "#shakes", label: "Fuel bar" },
  { href: "#faq", label: "FAQ" },
];

export default function V2Footer({ gym }: { gym: GymInfo }) {
  const trainingHours = hoursFor(gym.schedule);
  const mapLink = mapSearchLink(gym.address);
  const phoneHref = gym.phone ? telLink(gym.phone) : "";
  const prefix = (usePathname() ?? "/") === "/" ? "" : "/";

  return (
    <footer className="v2-footer">
      <div className="v2-wrap">
        <div className="v2-footer__top">
          <div className="v2-footer__brand">
            <a href={`${prefix}#top`} className="v2-footer__brandlink" aria-label="Aether Gym — back to top">
              <Image
                src="/images/aether-logo.webp"
                alt=""
                width={500}
                height={500}
                sizes="56px"
                className="v2-footer__logo"
              />
              <span>
                Aether <em>Gym</em>
              </span>
            </a>
            <p className="v2-footer__pitch">
              Tagudin&apos;s strength training community. Show up, put in the work, and forge a stronger version of
              yourself — one rep at a time.
            </p>
            <p className="v2-footer__motto">{gym.motto}</p>
          </div>

          <div className="v2-footer__col">
            <h2 className="v2-footer__title">Explore</h2>
            <ul>
              {explore.map((item) => (
                <li key={item.href}>
                  <a href={`${prefix}${item.href}`}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="v2-footer__col">
            <h2 className="v2-footer__title">Visit</h2>
            <ul>
              <li>
                <a href={mapLink} target="_blank" rel="noreferrer">
                  <Icon name="location" className="v2-footer__icon" />
                  <span>{gym.address}</span>
                </a>
              </li>
              <li>
                <a href={`mailto:${gym.email}`}>
                  <Icon name="mail" className="v2-footer__icon" />
                  <span>{gym.email}</span>
                </a>
              </li>
              {gym.phone && (
                <li>
                  <a href={phoneHref}>
                    <Icon name="phone" className="v2-footer__icon" />
                    <span>{gym.phone}</span>
                  </a>
                </li>
              )}
              <li>
                <a href={gym.messenger} target="_blank" rel="noreferrer">
                  <Icon name="messenger" className="v2-footer__icon" />
                  <span>Chat on Messenger</span>
                </a>
              </li>
              <li>
                <a href={gym.facebook} target="_blank" rel="noreferrer">
                  <Icon name="facebook" className="v2-footer__icon" />
                  <span>Facebook page</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="v2-footer__col">
            <h2 className="v2-footer__title">Training hours</h2>
            <ul className="v2-footer__hours">
              {trainingHours.map((row) => (
                <li key={row.days}>
                  <span>{row.days}</span>
                  <span className={row.time === "Closed" ? "is-closed" : undefined}>{row.time}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="v2-footer__bottom">
          <p>© 2026 {gym.name} Tagudin</p>
          <p>Built for every lifter.</p>
          <div className="v2-footer__legal">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
