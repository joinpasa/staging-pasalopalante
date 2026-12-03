import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Mail, Phone } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { EASE } from "@/lib/motion";
import { pt } from "@/lib/ribbon";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { RiseHeadline } from "@/components/home/motion";
import { useActCopy } from "@/components/redesign/act/copy";
import "@/components/redesign/act/act.css";

const CONTENT = {
  en: {
    rolesEyebrow: "What these roles look like",
    rolesHeading: "Ready to do more than pledge?",
    rolesBody:
      "We're looking for people and organizations who want to help carry this further than a single act of kindness. If that's you, here's what each role looks like and how we'll support you.",
    roles: [
      {
        title: "Do acts of kindness myself",
        body:
          "The foundation of the movement. Commit to your own acts of kindness during Global Kindness Season (Nov 1, 2026 – Jan 31, 2027) and help us reach a billion. No leadership role required, just you, showing up. Every pledge counts toward the world record.",
      },
      {
        title: "Champion (influencer or promoter)",
        body:
          "Use your platform, your voice, and your network to spread the movement. Whether you have a thousand followers or a million, Champions help kindness go viral. Contribute to a world record of kindness through inspiring and activating your community to pay kindness forward.",
      },
      {
        title: "Ambassador (country leader)",
        body:
          "Help us bring Pásalo Pa'lante to your country. As an Ambassador, you'll be the regional anchor, coordinating with local schools, businesses, faith communities, media, and grassroots leaders. We provide a national activation playbook, branding, direct support from our team, and a global network of fellow country leaders.",
      },
      {
        title: "Civic or political leader",
        body:
          "Mayors, council members, agency heads, and public sector leaders ready to bring kindness to their constituents. You'll get a municipal activation guide built on what worked across all 78 Puerto Rico municipalities in 2025, plus support for coordinating with schools, public services, and community partners in your region.",
      },
      {
        title: "Join the team (volunteer opportunities)",
        body:
          "We need welcoming, creative people across every part of this movement: fundraising, content creation, social media, education outreach, translation, logistics, and more. Tell us what you're good at (or what you want to learn), and we'll find the right place for you. Bring your skills. Bring your ideas. We welcome both.",
      },
      {
        title: "Group leader (schools, companies, nonprofits, NGOs, faith communities and more)",
        body:
          "Activate the pay-it-forward kindness movement throughout your community. Whether you lead a classroom of 30 or a company of 3,000, you'll get a turnkey activation toolkit, ready-to-use materials, a measurement system that connects your group's impact to the global total, and direct support from our team to make it easy.",
      },
    ],
    getEyebrow: "What you get",
    getHeading: "We've built the infrastructure. You bring the people.",
    getIntro:
      "When you sign up as a Champion, Ambassador, Civic Leader, Volunteer, or Group Leader, we'll send you:",
    getBullets: [
      "A welcome email with everything you need to get started",
      "A 30-minute welcome call to align on your goals and answer your questions",
      "An activation kit with branding, templates, and Kindness Cards",
      "A measurement dashboard to track your community's impact",
      "Access to the global network of leaders coordinating Global Kindness Season",
      "Ongoing support from our team in the lead-up to and during Global Kindness Season (Nov 1, 2026 – Jan 31, 2027)",
    ],
    getOutro:
      "This is a movement built by partnership. We're deeply grateful for every person and organization stepping in, and we're open to collaboration of all kinds. If you have questions before you sign up, reach out anytime:",
    contactEmail: "info@passkindnessforward.com",
    contactPhone: "(787) 705-0778",
  },
  es: {
    rolesEyebrow: "Cómo se ven estos roles",
    rolesHeading: "¿Listo para hacer más que prometer?",
    rolesBody:
      "Buscamos personas y organizaciones que quieran llevar esto más allá de un solo acto de bondad. Si eres tú, así se ve cada rol y así te apoyaremos.",
    roles: [
      {
        title: "Hacer actos de bondad yo mismo/a",
        body:
          "La base del movimiento. Comprométete con tus propios actos de bondad durante la Temporada Global de la Bondad (1 nov 2026 – 31 ene 2027) y ayúdanos a llegar a mil millones. No se requiere un rol de liderazgo, solo tú, presente. Cada promesa cuenta para el récord mundial.",
      },
      {
        title: "Champion (influencer o promotor)",
        body:
          "Usa tu plataforma, tu voz y tu red para difundir el movimiento. Ya sea que tengas mil seguidores o un millón, los Champions ayudan a que la bondad se vuelva viral. Contribuye a un récord mundial de bondad inspirando y activando a tu comunidad para que sigan pasando la bondad.",
      },
      {
        title: "Embajador (líder de país)",
        body:
          "Ayúdanos a llevar Pásalo Pa'lante a tu país. Como Embajador, serás el ancla regional, coordinando con escuelas, empresas, comunidades de fe, medios y líderes comunitarios. Proveemos un playbook nacional de activación, marca, apoyo directo de nuestro equipo y una red global de líderes de país.",
      },
      {
        title: "Líder cívico o político",
        body:
          "Alcaldes, legisladores, jefes de agencias y líderes del sector público listos para llevar la bondad a su gente. Tendrás una guía municipal de activación basada en lo que funcionó en los 78 municipios de Puerto Rico en 2025, más apoyo para coordinar con escuelas, servicios públicos y socios comunitarios de tu región.",
      },
      {
        title: "Únete al equipo (oportunidades de voluntariado)",
        body:
          "Necesitamos personas creativas y acogedoras en cada parte de este movimiento: recaudación de fondos, creación de contenido, redes sociales, alcance educativo, traducción, logística y más. Dinos en qué eres bueno (o qué quieres aprender) y encontraremos el lugar adecuado para ti. Trae tus habilidades. Trae tus ideas. Bienvenidas ambas.",
      },
      {
        title: "Líder de grupo (escuelas, empresas, sin fines de lucro, ONGs, comunidades de fe y más)",
        body:
          "Activa el movimiento de bondad pásalo pa'lante en toda tu comunidad. Lideres un salón de 30 o una empresa de 3,000, tendrás un kit de activación llave en mano, materiales listos, un sistema de medición que conecta el impacto de tu grupo con el total global y apoyo directo de nuestro equipo para hacerlo fácil.",
      },
    ],
    getEyebrow: "Lo que recibes",
    getHeading: "Construimos la infraestructura. Tú traes a las personas.",
    getIntro:
      "Cuando te inscribas como Champion, Embajador, Líder Cívico, Voluntario o Líder de Grupo, te enviaremos:",
    getBullets: [
      "Un correo de bienvenida con todo lo que necesitas para comenzar",
      "Una llamada de bienvenida de 30 minutos para alinear tus metas y responder tus preguntas",
      "Un kit de activación con marca, plantillas y Tarjetas de Bondad",
      "Un dashboard de medición para seguir el impacto de tu comunidad",
      "Acceso a la red global de líderes coordinando la Temporada Global de la Bondad",
      "Apoyo continuo de nuestro equipo antes y durante la Temporada Global de la Bondad (1 nov 2026 – 31 ene 2027)",
    ],
    getOutro:
      "Este es un movimiento construido por alianzas. Estamos profundamente agradecidos con cada persona y organización que se suma, y estamos abiertos a colaboraciones de todo tipo. Si tienes preguntas antes de inscribirte, escríbenos cuando quieras:",
    contactEmail: "info@passkindnessforward.com",
    contactPhone: "(787) 705-0778",
  },
};

/** One real photo and one colour per role, in the order of CONTENT.roles. */
const ROLE_LOOK = [
  { img: "/act/cap-hug-1200.webp", small: "/act/cap-hug-700.webp", pos: "50% 30%", colour: "#d81b60", ink: "#fff" },
  { img: "/act/stairs-1000.webp", small: "/act/stairs-700.webp", pos: "50% 40%", colour: "#00a3e0", ink: "#fff" },
  { img: "/act/parade-1400.webp", small: "/act/parade-800.webp", pos: "50% 50%", colour: "#f37023", ink: "#fff" },
  { img: "/act/office-1200.webp", small: "/act/office-800.webp", pos: "55% 40%", colour: "#39b54a", ink: "#0e234b" },
  { img: "/act/volunteer-1200.webp", small: "/act/volunteer-800.webp", pos: "70% 40%", colour: "#00b2a9", ink: "#0e234b" },
  { img: "/act/highfive-1400.webp", small: "/act/highfive-800.webp", pos: "45% 40%", colour: "#fdb813", ink: "#0e234b" },
];

/**
 * Dec 2026 redesign of the roles below the pledge form. One sticky photo frame on the left that changes, with a
 * wipe, to the real people of whichever role is in the middle of the screen (its one motion moment), wrapped by a
 * ribbon; the roles read as a numbered list on the right. Phones get each photo above its role. Then "What you get"
 * on a full gold field, where each tick draws itself in as it arrives.
 */
export default function CommitRoles() {
  const { lang } = useLanguage();
  const c = CONTENT[lang as keyof typeof CONTENT] ?? CONTENT.en;
  const ac = useActCopy();
  const curated = lang === "en" || lang === "es";
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const els = itemRefs.current.filter(Boolean) as HTMLLIElement[];
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-46% 0px -46% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [c.roles.length]);

  const look = ROLE_LOOK[active] ?? ROLE_LOOK[0];

  return (
    <>
      <section className="act-roles relative overflow-x-clip py-20 md:py-28" aria-labelledby="roles-title">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            <p className="text-[1.05rem] font-bold text-pkf-orange lg:col-span-2">{c.rolesEyebrow}</p>
            <div className="lg:col-span-2 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-20">
              <div aria-hidden="true">
              <RiseHeadline
                as="p"
                className="act-h2 font-[850] text-pkf-navy"
                lines={
                  curated
                    ? [
                        { segs: [{ text: ac.roles.line1 }], className: "hl-light" },
                        { segs: [{ text: ac.roles.line2 }], className: "hl-heavy" },
                      ]
                    : [{ segs: [{ text: c.rolesHeading }], className: "hl-heavy" }]
                }
              />
              </div>
              <p className="lede mt-5 max-w-[48ch] font-medium lg:mt-2">{c.rolesBody}</p>
            </div>
          </div>
          <h2 id="roles-title" className="sr-only">{c.rolesHeading}</h2>

          <div className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            {/* the sticky frame (wide screens) */}
            <div className="relative hidden lg:block">
              <div className="sticky top-[120px]">
                <div className="relative">
                  {/* the ribbon swings in under the photo, passes behind it and leaves past its top-left corner,
                      so it never reaches the text column */}
                  <div className="pointer-events-none absolute -bottom-[110px] -left-[110px] -top-[50px] right-0 z-0">
                    <SectionRibbon
                      anchors={[pt(-0.14, 0.84), pt(0.36, 1.0), pt(0.86, 0.84), pt(0.88, 0.3), pt(0.5, 0.09), pt(-0.22, 0.17)]}
                      tone="ember"
                      wmin={52}
                      wmax={62}
                      tip={170}
                      base={580}
                      minScale={0.9}
                      px={62}
                      pxSmall={40}
                      duration={1.8}
                    />
                  </div>
                  <div className="act-frame relative z-[1] aspect-[4/5] w-full">
                    <AnimatePresence initial={false}>
                      <motion.img
                        key={look.img}
                        src={look.img}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        style={{ objectPosition: look.pos }}
                        initial={reduce ? { opacity: 0 } : { clipPath: "inset(100% 0% 0% 0%)", scale: 1.12 }}
                        animate={reduce ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 1 }}
                        transition={{ duration: reduce ? 0.2 : 0.85, ease: EASE }}
                      />
                    </AnimatePresence>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.p
                        key={active}
                        className="absolute bottom-5 left-5 right-5 z-[2] text-[1.35rem] font-extrabold leading-tight"
                        initial={reduce ? false : { clipPath: "inset(0% 100% 0% 0%)" }}
                        animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                        exit={reduce ? undefined : { clipPath: "inset(0% 0% 0% 100%)" }}
                        transition={{ duration: 0.5, ease: EASE, delay: 0.15 }}
                      >
                        <span className="tag-bar act-tilt-l" style={{ background: look.colour, color: look.ink }}>
                          {c.roles[active]?.title.split(" (")[0]}
                        </span>
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>

            {/* the roles */}
            <ol className="space-y-2">
              {c.roles.map((r, i) => {
                const l = ROLE_LOOK[i % ROLE_LOOK.length];
                return (
                  <li
                    key={r.title}
                    ref={(el) => (itemRefs.current[i] = el)}
                    data-index={i}
                    className={`act-role ${i === active ? "is-active" : ""}`}
                    style={{ ["--role-colour" as string]: l.colour }}
                  >
                    <div className="act-frame mb-5 aspect-[16/10] lg:hidden">
                      <img src={l.small} alt="" loading="lazy" decoding="async" style={{ objectPosition: l.pos }} />
                    </div>
                    <span className="act-role__num" style={{ color: l.ink }}>{i + 1}</span>
                    <h3 className="act-role__title">{r.title}</h3>
                    <p className="act-role__body">{r.body}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      <section className="act-get relative overflow-hidden py-20 md:py-28" aria-labelledby="get-title">
        <div className="mx-auto grid max-w-[1320px] gap-12 px-5 md:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:px-14">
          <div>
            <p className="text-[1.05rem] font-bold">{c.getEyebrow}</p>
            <h2 id="get-title" className="act-h2 mt-3">
              {curated ? (
                <>
                  <span className="hl-light block">{ac.get.line1}</span>
                  <span className="hl-heavy mt-2 block">
                    <span className="tag-bar tag-bar--white act-tilt-l inline-block">{ac.get.line2}</span>
                  </span>
                </>
              ) : (
                <span className="hl-heavy">{c.getHeading}</span>
              )}
            </h2>
            <p className="lede mt-6 max-w-[44ch] font-semibold">{c.getIntro}</p>
          </div>

          <div>
            <ul>
              {c.getBullets.map((b, i) => (
                <li key={b} className="act-get__item">
                  <span className="act-get__tick" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
                      <motion.path
                        d="M4.5 12.8l4.6 4.6L19.6 6.9"
                        stroke="#d81b60"
                        strokeWidth="3.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={reduce ? false : { pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true, margin: "0px 0px -12% 0px" }}
                        transition={{ duration: 0.55, ease: EASE, delay: 0.15 + i * 0.12 }}
                      />
                    </svg>
                  </span>
                  <span className="act-get__text">{b}</span>
                </li>
              ))}
            </ul>
            <p className="mt-10 max-w-[60ch] text-[1.05rem] font-semibold leading-relaxed">{c.getOutro}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={`mailto:${c.contactEmail}`} className="act-handle">
                <Mail size={18} aria-hidden="true" />
                {c.contactEmail}
              </a>
              <a href={`tel:${c.contactPhone.replace(/[^\d+]/g, "")}`} className="act-handle">
                <Phone size={18} aria-hidden="true" />
                {c.contactPhone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
