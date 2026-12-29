import Link from "next/link";
import Icon from "@/components/Icon";
import type { Rate } from "@/lib/content";

/**
 * Shared membership comparison used on the home page and /rates.
 * Desktop reads as a real comparison table; small screens get stacked plans.
 */
export default function RateTable({ rates }: { rates: Rate[] }) {
  const features = Array.from(new Set(rates.flatMap((rate) => rate.features)));

  return (
    <div>
      <div className="hidden lg:block">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">Compare Aether Gym membership plans</caption>
          <thead>
            <tr>
              <th scope="col" className="w-[18%] pb-6 align-bottom text-sm font-medium text-ink/60">
                Compare plans
              </th>
              {rates.map((rate) => (
                <th
                  key={rate.value}
                  scope="col"
                  className={`border-l border-ink/15 px-6 pb-6 align-bottom xl:px-8 ${
                    rate.featured ? "bg-gold/[0.14]" : ""
                  }`}
                >
                  <div className="flex min-h-7 flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-ink">{rate.name}</span>
                    {rate.featured && (
                      <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-chalk">
                        Most popular
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap items-end gap-2">
                    <span className="price-plan text-ink">{rate.price}</span>
                    <span className="pb-1 text-sm text-ink/60">{rate.unit}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-ink/15">
              <th scope="row" className="py-5 pr-4 align-top text-sm font-medium text-ink/60">
                Best for
              </th>
              {rates.map((rate) => (
                <td
                  key={rate.value}
                  className={`border-l border-ink/15 px-6 py-5 align-top text-[15px] leading-6 text-ink/75 xl:px-8 ${
                    rate.featured ? "bg-gold/[0.14]" : ""
                  }`}
                >
                  {rate.note}
                </td>
              ))}
            </tr>
            {features.map((feature) => (
              <tr key={feature} className="border-t border-ink/15">
                <th scope="row" className="py-4 pr-4 align-top text-[15px] font-medium leading-6 text-ink">
                  {feature}
                </th>
                {rates.map((rate) => {
                  const included = rate.features.includes(feature);
                  return (
                    <td
                      key={rate.value}
                      className={`border-l border-ink/15 px-6 py-4 align-middle xl:px-8 ${
                        rate.featured ? "bg-gold/[0.14]" : ""
                      }`}
                    >
                      {included ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-chalk">
                          <Icon name="check" className="h-3.5 w-3.5" />
                          <span className="sr-only">Included</span>
                        </span>
                      ) : (
                        <span className="text-ink/40">
                          <span aria-hidden="true">—</span>
                          <span className="sr-only">Not included</span>
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr className="border-t border-ink/15">
              <td className="py-6 pr-4" />
              {rates.map((rate) => (
                <td
                  key={rate.value}
                  className={`border-l border-ink/15 px-6 py-6 align-middle xl:px-8 ${
                    rate.featured ? "bg-gold/[0.14]" : ""
                  }`}
                >
                  <Link
                    href={`/join?plan=${rate.value}`}
                    className={`${rate.featured ? "btn-dark" : "btn-outline-dark"} w-full px-3! text-sm! xl:px-4! xl:text-[15px]!`}
                  >
                    Choose {rate.name}
                    <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:hidden">
        {rates.map((rate) => (
          <article
            key={rate.value}
            className={`min-w-0 border border-ink/15 p-5 sm:p-6 ${rate.featured ? "bg-gold/[0.14]" : "bg-white/35"}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-ink">{rate.name}</h3>
              {rate.featured && (
                <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-chalk">
                  Most popular
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-end gap-x-2 gap-y-1">
              <span className="price-card text-ink">{rate.price}</span>
              <span className="pb-1 text-sm text-ink/60">{rate.unit}</span>
            </div>
            <p className="mt-3 text-[15px] leading-6 text-ink/70">{rate.note}</p>
            <ul className="mt-5 space-y-2.5 border-t border-ink/15 pt-5">
              {rate.features.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-[15px] leading-6 text-ink">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-chalk">
                    <Icon name="check" className="h-3 w-3" />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
            <Link
              href={`/join?plan=${rate.value}`}
              className={`${rate.featured ? "btn-dark" : "btn-outline-dark"} mt-6 w-full`}
            >
              Choose {rate.name}
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
