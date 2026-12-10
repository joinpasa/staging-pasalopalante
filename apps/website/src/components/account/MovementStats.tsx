import { useAccountPledgeTotal } from "@/hooks/useAccountData";
import { useAccountCopy } from "./copy";
import { RollNumber, SkeletonBlock } from "./ui";

/**
 * The whole movement, on a bright field: the live count of acts pledged (the same figure as the rest of the site).
 * Team rule (3 Dec 2026): show the live pledged count, not "acts logged".
 */
export default function MovementStats() {
  const { c, lang } = useAccountCopy();
  const { data: pledged, isLoading } = useAccountPledgeTotal();

  return (
    <section className="overflow-hidden rounded-[3px] bg-[#00a3e0] text-[#0e234b]" aria-labelledby="acc-movement-title">
      <div className="flex flex-col gap-5 p-5 md:flex-row md:items-end md:justify-between md:p-8">
        <div>
          <h2 id="acc-movement-title" className="m-0 text-[17px] font-extrabold">
            {c.movementHeading}
          </h2>
          <p className="m-0 mt-3 flex flex-col items-start">
            {isLoading || pledged === undefined ? (
              <SkeletonBlock className="h-16 w-72 !bg-white" />
            ) : (
              <span className="bg-white px-[0.16em] pb-[0.04em] text-[48px] font-extrabold leading-[1.05] tracking-[-0.04em] md:text-[72px]">
                <RollNumber value={pledged} locale={lang} duration={1.8} />
              </span>
            )}
            <span className="-mt-0.5 ms-2 -rotate-1 bg-[#fdb813] px-[0.4em] py-[0.12em] text-[17px] font-extrabold md:text-[20px]">{c.movementLabel}</span>
          </p>
        </div>
        <div className="md:max-w-[19rem] md:text-end">
          <p className="m-0 text-[20px] font-extrabold leading-tight md:text-[24px]">{c.movementGoal}</p>
          <p className="m-0 mt-2 text-[13.5px] font-bold">{c.movementLive}</p>
        </div>
      </div>
    </section>
  );
}
