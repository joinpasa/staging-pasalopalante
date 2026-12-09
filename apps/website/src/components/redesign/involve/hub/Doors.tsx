import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { FadeUp, RiseHeadline } from "@/components/home/motion";
import { AUDIENCES, type AudienceKey } from "../audiences";
import { useInvolveCopy } from "../copy";

const ORDER: AudienceKey[] = ["schools", "nonprofits", "companies", "municipalities", "partners"];

/** Title, one line and the call to action for each organization door, from the existing translations. */
export function useDoorText() {
  const { t } = useLanguage();
  const p = t.getInvolvedPage;
  const f = t.getInvolvedForms;
  const c = useInvolveCopy();
  return {
    schools: { title: f.schoolsHeading, body: p.groupSchoolsBody, cta: p.groupSchoolsCta, alt: c.audiences.schools.alt },
    nonprofits: { title: f.nonprofitsHeading, body: p.groupNonprofitsBody, cta: p.groupNonprofitsCta, alt: c.audiences.nonprofits.alt },
    companies: { title: f.companiesHeading, body: p.groupCompaniesBody, cta: p.groupCompaniesCta, alt: c.audiences.companies.alt },
    municipalities: { title: f.municipalitiesHeading, body: p.groupMunicipalitiesBody, cta: p.groupMunicipalitiesCta, alt: c.audiences.municipalities.alt },
    ambassadors: { title: f.ambassadorsHeading, body: p.groupAmbassadorsBody, cta: p.groupAmbassadorsCta, alt: c.audiences.ambassadors.alt },
    partners: { title: f.partnersHeading, body: t.partnersPage.joinBody, cta: t.partnersPage.becomePartner, alt: c.audiences.partners.alt },
  } as Record<AudienceKey, { title: string; body: string; cta: string; alt: string }>;
}

/**
 * "For organizations": five doors side by side as tall photo panels. The open door widens and shows its line and
 * link; hovering or focusing another one opens that one instead. Below 1280px wide the same doors show as open cards.
 */
export default function Doors() {
  const c = useInvolveCopy().hub;
  const text = useDoorText();
  const [open, setOpen] = useState<AudienceKey>("schools");

  return (
    <section id="doors" className="scroll-mt-20 bg-white py-20 md:py-28">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <FadeUp>
              <p className="inv-kicker text-pkf-magenta">{c.doorsEyebrow}</p>
            </FadeUp>
            <RiseHeadline
              className="display-lg mt-5 text-pkf-navy"
              lines={[
                { className: "hl-light", segs: [{ text: c.doors1 }] },
                { className: "hl-heavy", segs: [{ text: c.doors2 }] },
              ]}
            />
          </div>
          <FadeUp delay={0.1} className="lg:col-span-5">
            <p className="lede font-medium">{c.doorsBody}</p>
          </FadeUp>
        </div>

        {/* wide screens: expanding panels */}
        <div className="inv-doors mt-12 hidden xl:flex">
          {ORDER.map((key) => {
            const a = AUDIENCES[key];
            const d = text[key];
            const isOpen = open === key;
            const ink = a.ink === "white" ? "text-white" : "text-pkf-navy";
            return (
              <Link
                key={key}
                to={a.path}
                className="inv-door"
                data-open={isOpen}
                onMouseEnter={() => setOpen(key)}
                onFocus={() => setOpen(key)}
                aria-label={`${d.title}: ${d.cta}`}
              >
                <img src={a.photo.src} srcSet={a.photo.srcSet} sizes="40vw" alt={d.alt} loading="lazy" decoding="async" style={{ objectPosition: a.photo.position }} />
                <div className={`inv-door__panel ${ink}`} style={{ background: a.color }}>
                  <p className={`font-850 leading-[1.05] tracking-[-0.02em] ${isOpen ? "text-[1.9rem]" : "text-[1.05rem]"} transition-[font-size] duration-500`}>{d.title}</p>
                  <div className="inv-door__more">
                    <div>
                      <p className="mt-3 max-w-[46ch] text-[0.98rem] font-medium leading-relaxed">{d.body}</p>
                      <span className="mt-4 inline-flex items-center gap-2 text-base font-extrabold">
                        {d.cta}
                        <ArrowRight size={18} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* phones, tablets and small laptops: the doors as open cards (two across on tablets, three then two on small laptops) */}
        <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-5 xl:hidden">
          {ORDER.map((key, i) => {
            const a = AUDIENCES[key];
            const d = text[key];
            const ink = a.ink === "white" ? "text-white" : "text-pkf-navy";
            return (
              <FadeUp as="li" key={key} delay={i * 0.04} className={i < 3 ? "lg:col-span-2" : i === ORDER.length - 1 ? "md:col-span-2 lg:col-span-3" : "lg:col-span-3"}>
                <Link to={a.path} className="block h-full overflow-hidden rounded-[6px]" style={{ background: a.color }}>
                  <div className="relative h-44 lg:h-56">
                    <img src={a.photo.src} srcSet={a.photo.srcSet} sizes="100vw" alt={d.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: a.photo.position }} />
                  </div>
                  <div className={`p-5 ${ink}`}>
                    <p className="text-2xl font-850 leading-tight tracking-[-0.02em]">{d.title}</p>
                    <p className="mt-2 text-[0.95rem] font-medium leading-relaxed">{d.body}</p>
                    <span className="mt-3 inline-flex items-center gap-2 font-extrabold">
                      {d.cta}
                      <ArrowRight size={18} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </FadeUp>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
