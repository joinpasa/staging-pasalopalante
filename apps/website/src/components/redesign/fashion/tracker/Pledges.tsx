import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { roleName, safeSite, saveCsv, viaName, whoIs, type TrackedPledge } from "./api";
import Segments from "./Segments";

type Kind = "all" | "company" | "person";
const STEP = 50;
const day = (at: string) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function Pledges({ pledges }: { pledges: TrackedPledge[] }) {
  const [kind, setKind] = useState<Kind>("all");
  const [q, setQ] = useState("");
  const [most, setMost] = useState(STEP);
  const list = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return pledges.filter((p) => {
      if (kind !== "all" && p.kind !== kind) return false;
      const text = [p.company, p.name, p.email, p.website, p.country, roleName(p.role), viaName(p.via)].join(" ").toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [pledges, kind, q]);
  return (
    <>
      <div className="ft-filters">
        <Segments
          label="Show"
          value={kind}
          onChange={setKind}
          options={[
            { value: "all", label: "Everyone" },
            { value: "company", label: "Companies" },
            { value: "person", label: "People" },
          ]}
        />
        <label className="ft-search">
          <Search size={19} aria-hidden="true" />
          <span className="sr-only">Search the pledges</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a name or country" />
        </label>
        <button type="button" className="ft-btn ft-btn--end" onClick={() => saveCsv(list)} disabled={!list.length}>
          <Download size={19} aria-hidden="true" />
          Download as a spreadsheet
        </button>
      </div>

      {list.length === 0 ? (
        <p className="ft-empty">{pledges.length ? "No pledge matches that." : "No pledges yet. The first one will appear here within a couple of minutes."}</p>
      ) : (
        <div className="ft-tablewrap">
          <table className="ft-table">
            <thead>
              <tr>
                <th scope="col">Who</th>
                <th scope="col">What they do</th>
                <th scope="col">Country</th>
                <th scope="col" className="ft-r">
                  Acts of kindness
                </th>
                <th scope="col">Came from</th>
                <th scope="col">Pledged on</th>
              </tr>
            </thead>
            <tbody>
              {list.slice(0, most).map((p) => {
                const site = safeSite(p.website);
                return (
                  <tr key={p.id}>
                    <td data-who>
                      <strong>{whoIs(p)}</strong>
                      <span>
                        {p.kind === "company" && p.name && <span>{p.name}</span>}
                        {site && (
                          <a href={site.href} target="_blank" rel="noopener noreferrer nofollow">
                            {site.text}
                          </a>
                        )}
                        {p.email && <a href={`mailto:${p.email}`}>{p.email}</a>}
                      </span>
                      <span className="ft-mini">
                        {[roleName(p.role), p.country, viaName(p.via), day(p.at)].filter(Boolean).map((x) => (
                          <span key={x}>{x}</span>
                        ))}
                      </span>
                    </td>
                    <td data-wide>{roleName(p.role)}</td>
                    <td data-wide>{p.country ?? "Not said"}</td>
                    <td data-acts className="ft-r tabular">
                      <span>
                        <strong>{p.acts.toLocaleString("en-US")}</strong>
                        <span className="ft-acts">acts</span>
                        {p.state === "checking" && <em>being confirmed</em>}
                      </span>
                    </td>
                    <td data-wide>{viaName(p.via)}</td>
                    <td data-wide className="whitespace-nowrap">
                      {day(p.at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {list.length > most && (
        <button type="button" className="ft-btn ft-more" onClick={() => setMost(most + STEP)}>
          Show {Math.min(STEP, list.length - most)} more
        </button>
      )}
      <p className="ft-foot">An email address appears only when that person ticked the box saying LA Fashion Closet may write to them.</p>
    </>
  );
}
