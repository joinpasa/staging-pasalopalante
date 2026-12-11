import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { useShow, whoIs, type TrackedPledge } from "./api";

/** Which companies are named on the public page's front row. Nobody appears there until they are switched on here. */
export default function FrontRowTab({ pledges, trackerKey, onExample }: { pledges: TrackedPledge[]; trackerKey: string | null; onExample?: (id: string, shown: boolean) => void }) {
  const show = useShow(trackerKey);
  const companies = pledges.filter((p) => p.kind === "company" && p.state === "counted");
  const on = companies.filter((p) => p.shown).length;

  function flip(p: TrackedPledge) {
    if (onExample) return onExample(p.id, !p.shown);
    show.mutate({ id: p.id, shown: !p.shown }, { onError: () => void toast.error("That didn't save. Please try again in a moment.") });
  }

  return (
    <>
      <div className="ft-filters">
        <p className="ft-lede">
          Switch a company on to give it a chair on the page, with its name and country.{" "}
          {companies.length > 0 && (
            <strong>
              {on} of {companies.length} {on === 1 ? "has" : "have"} a chair.
            </strong>
          )}
        </p>
        <a href="/fashion" target="_blank" rel="noopener" className="ft-btn ft-btn--end">
          See the page
          <ArrowUpRight size={19} aria-hidden="true" />
        </a>
      </div>
      {companies.length === 0 ? (
        <p className="ft-empty">No companies have pledged yet. Each one that does will wait here for you to give it a chair.</p>
      ) : (
        <ul className="ft-rows">
          {companies.map((p) => (
            <li key={p.id}>
              <span className="ft-rows__who">
                <strong>{whoIs(p)}</strong>
                <span>{[p.country, `${p.acts.toLocaleString("en-US")} acts of kindness`].filter(Boolean).join(", ")}</span>
              </span>
              <button type="button" role="switch" aria-checked={p.shown} aria-label={`${whoIs(p)} on the front row`} className="ft-switch" onClick={() => flip(p)}>
                <span aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
