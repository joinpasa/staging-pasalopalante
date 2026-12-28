import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, Flame, Heart, Menu, User, X } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAuth } from "@shared/contexts/AuthContext";
import { useUI } from "@shared/contexts/UIContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import SubNav from "@/components/SubNav";
import LanguageMenu from "@/components/home/LanguageMenu";
import { useHomeCopy } from "@/components/home/copy";
import { supabase } from "@shared/integrations/supabase/client";
import { isSatelliteDomain } from "@shared/lib/canonicalDomain";
import { EASE } from "@/lib/motion";

const SCROLL_THRESHOLD = 24;
const HIDE_AFTER = 480;

type NavItem = { label: string; href?: string; anchor?: string; onClick?: () => void };

/**
 * Site navbar, light on every page (Dec 2026 redesign): white bar, navy type, the official Kindness Forward and
 * Pásalo Pa'lante logos, three grouped menus and one clear "Make a pledge" button. On the homepage it starts
 * transparent over the white hero and gains its hairline once you scroll; it tucks away while you scroll down and
 * comes back as soon as you scroll up. On phones the menu opens as a full-height light sheet.
 */
const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>("involved");
  const { t, lang } = useLanguage();
  const nav = useHomeCopy().nav;
  const { user } = useAuth();
  const reduce = useReducedMotion();
  // On a satellite marketing domain (e.g. passkindnessforward.com), the session cookie is scoped to
  // pasalopalante.com and never reaches here, so `user` is always null. "My Account" makes no claim either way and
  // still links through to the real account/login page on the canonical domain (via CanonicalDomainGate).
  const signedOutLabel = isSatelliteDomain() ? t.navbar.myAccount : t.navbar.signIn;
  const { anyShareFlowOpen, openShareModal, setNavbarMounted } = useUI();
  const [navStats, setNavStats] = useState<{ acts: number; streak: number }>({ acts: 0, streak: 0 });
  const location = useLocation();
  const navigate = useNavigate();
  const navLinksRef = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);
  // "/media/" is the same page as "/media" to a visitor.
  const pathname = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, "") : location.pathname;
  const isHome = pathname === "/";
  const hasSubNav = pathname === "/ideas" || pathname === "/media";
  const isSolid = !isHome || scrolled || mobileOpen;

  const navGroups: { key: string; label: string; items: NavItem[] }[] = [
    {
      key: "involved",
      label: t.navbar.getInvolved,
      items: [
        { label: t.navbar.individualPledge, anchor: "get-involved-inline" },
        { label: t.navbar.ambassadorProgram, href: "/get-involved/ambassadors" },
        { label: t.getInvolvedForms.schoolsHeading, href: "/get-involved/schools" },
        { label: t.getInvolvedForms.nonprofitsHeading, href: "/get-involved/nonprofits" },
        { label: t.getInvolvedForms.companiesHeading, href: "/get-involved/companies" },
        { label: t.getInvolvedForms.municipalitiesHeading, href: "/get-involved/municipalities" },
        { label: t.share.sectionCta, onClick: () => openShareModal() },
        { label: t.navbar.donateNow, href: "/donate" },
      ],
    },
    {
      key: "directory",
      label: t.navbar.groupDirectory,
      items: [
        { label: t.navbar.partners, href: "/partners" },
        { label: t.navbar.media, href: "/media" },
      ],
    },
    {
      key: "resources",
      label: t.navbar.groupResources,
      items: [
        // 9 Dec 2026: /about (the story page) first; the old "Our story" item jumped to a spot inside "Proof", so it
        // went; Contact and the 21 December page are now in the menu too
        { label: t.navbar.about, href: "/about" },
        { label: t.navbar.howItWorks, anchor: "how-it-works" },
        { label: t.navbar.proof, anchor: "proof" },
        { label: t.navbar.ideas, href: "/ideas" },
        { label: t.mapPage.title, href: "/map" },
        { label: t.navbar.live, href: "/live" },
        { label: lang === "es" ? "Día Mundial de la Meditación de las Naciones Unidas: la repetición" : "United Nations World Meditation Day: the replay", href: "/meditation-day" },
        { label: t.footer.contact, href: "/contact" },
      ],
    },
  ];

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > SCROLL_THRESHOLD);
      const down = y > lastY.current + 4;
      const up = y < lastY.current - 4;
      if (down && y > HIDE_AFTER) setHidden(true);
      else if (up || y <= HIDE_AFTER) setHidden(false);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Never tuck the bar away while a menu is open.
  useEffect(() => {
    if (openMenu || mobileOpen) setHidden(false);
  }, [openMenu, mobileOpen]);

  useEffect(() => {
    setNavbarMounted(true);
    return () => setNavbarMounted(false);
  }, [setNavbarMounted]);

  useEffect(() => {
    if (!openMenu) return;
    const onClick = (e: MouseEvent) => {
      if (navLinksRef.current && !navLinksRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenMenu(null);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  // Lock the page behind the open phone menu.
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    if (!user) {
      setNavStats({ acts: 0, streak: 0 });
      return;
    }
    let cancelled = false;
    (async () => {
      const [{ count }, { data }] = await Promise.all([
        supabase.from("acts_of_kindness").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "published"),
        supabase.rpc("user_streak", { _user_id: user.id }),
      ]);
      if (!cancelled) setNavStats({ acts: count || 0, streak: data?.[0]?.current_streak ?? 0 });
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  function goToAnchor(id: string) {
    // the homepage, or a page with a pledge form of its own (/fashion)
    if (isHome || document.getElementById(id)) smoothScrollTo(id);
    else navigate(`/#${id}`);
  }

  function runItem(item: NavItem, close: () => void) {
    close();
    if (item.onClick) item.onClick();
    else if (item.anchor) goToAnchor(item.anchor);
  }

  if (anyShareFlowOpen) return null;

  const itemClass = "block w-full rounded-[4px] px-3.5 py-2.5 text-start text-[0.94rem] font-medium text-pkf-navy transition-colors hover:bg-pkf-sky-wash";

  return (
    <motion.nav
      initial={reduce ? false : { y: -90 }}
      animate={{ y: hidden ? -90 : 0 }}
      transition={{ duration: 0.45, ease: EASE }}
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,top] duration-300 ${
        isSolid ? "bg-white shadow-[0_1px_0_#dcecf5,0_10px_30px_-24px_rgba(14,35,75,0.4)]" : "bg-transparent"
      }`}
      // phones: below the "Get the app" ribbon while that is up, so the logo and menu stay in reach
      style={{ top: "var(--install-ribbon-h, 0px)" }}
    >
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-5 md:px-10 lg:px-14">
        <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="Kindness Forward, home">
          <img
            src="/logo-PKF-horizontal-color.png"
            srcSet="/logo-PKF-horizontal-color.png 1x, /logo-PKF-horizontal-color@2x.png 2x"
            alt="Kindness Forward"
            width={274}
            height={80}
            className="h-9 w-auto md:h-10"
          />
          <span className="h-7 w-px bg-pkf-hair" aria-hidden="true" />
          <img src="/logo-PPL.png" alt="Pásalo Pa'lante" width={940} height={474} className="h-7 w-auto md:h-8" />
        </Link>

        <div className="hidden items-center gap-3 whitespace-nowrap xl:flex">
          <div ref={navLinksRef} className="flex items-center gap-1">
            {navGroups.map((group) => (
              <div key={group.key} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((v) => (v === group.key ? null : group.key))}
                  aria-haspopup="true"
                  aria-expanded={openMenu === group.key}
                  className={`flex items-center gap-1.5 rounded-[4px] px-3 py-2 text-[0.94rem] font-semibold text-pkf-navy transition-colors hover:bg-pkf-sky-wash ${
                    openMenu === group.key ? "bg-pkf-sky-wash" : ""
                  }`}
                >
                  {group.label}
                  <ChevronDown size={14} className={`transition-transform duration-200 ${openMenu === group.key ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                <AnimatePresence>
                  {openMenu === group.key && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: EASE }}
                      className="absolute start-0 top-[calc(100%+12px)] z-50 min-w-[250px] rounded-[6px] bg-white p-2 shadow-[0_0_0_1px_#dcecf5,0_28px_56px_-28px_rgba(14,35,75,0.5)]"
                    >
                      <span className="brand-strip mb-2 h-[3px] overflow-hidden rounded-[2px]" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                        <span />
                      </span>
                      {group.items.map((item) =>
                        item.href ? (
                          <Link key={item.label} to={item.href} onClick={() => setOpenMenu(null)} className={itemClass}>
                            {item.label}
                          </Link>
                        ) : (
                          <button key={item.label} type="button" onClick={() => runItem(item, () => setOpenMenu(null))} className={itemClass}>
                            {item.label}
                          </button>
                        ),
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          <LanguageMenu />

          {user ? (
            <Link
              to="/account"
              aria-label={t.navbar.myAccount}
              className="flex items-center gap-2 rounded-[4px] px-2.5 py-2 text-xs font-bold text-pkf-navy transition-colors hover:bg-pkf-sky-wash"
            >
              <User size={18} aria-hidden="true" />
              <span className="inline-flex items-center gap-1">
                <Heart size={13} className="fill-pkf-magenta text-pkf-magenta" aria-hidden="true" />
                {navStats.acts}
              </span>
              {navStats.streak > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Flame size={13} className="fill-pkf-orange text-pkf-orange" aria-hidden="true" />
                  {navStats.streak}
                </span>
              )}
            </Link>
          ) : (
            <Link to="/auth" className="rounded-[4px] px-3 py-2 text-[0.94rem] font-semibold text-pkf-navy transition-colors hover:bg-pkf-sky-wash">
              {signedOutLabel}
            </Link>
          )}

          <button type="button" onClick={() => goToAnchor("get-involved-inline")} className="btn-pkf !px-5 !py-3 text-[0.94rem]">
            {t.navbar.makePledge}
          </button>
        </div>

        <div className="flex items-center gap-2 xl:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              goToAnchor("get-involved-inline");
            }}
            className="btn-pkf hidden whitespace-nowrap !px-4 !py-2.5 text-sm sm:inline-flex"
          >
            {t.navbar.makePledge}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? nav.close : nav.open}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            className="grid h-11 w-11 place-items-center rounded-[4px] text-pkf-navy transition-colors hover:bg-pkf-sky-wash"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {hasSubNav && isSolid && <SubNav />}

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-menu"
            data-lenis-prevent
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: EASE }}
            // absolute under the bar (the bar itself is transformed, so `fixed` would not reach the viewport)
            className="absolute inset-x-0 top-full overflow-y-auto overscroll-contain bg-white xl:hidden"
            style={{ height: "calc(100dvh - 72px - var(--install-ribbon-h, 0px))" }}
          >
            <span className="brand-strip" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            <div className="flex min-h-full flex-col gap-2 px-5 pb-10 pt-6">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  goToAnchor("get-involved-inline");
                }}
                className="btn-pkf w-full !py-4 text-base"
              >
                {t.navbar.makePledge}
                <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
              </button>

              <div className="mt-4 divide-y divide-pkf-hair border-y border-pkf-hair">
                {navGroups.map((group, gi) => {
                  const open = mobileGroup === group.key;
                  return (
                    <motion.div
                      key={group.key}
                      initial={reduce ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: EASE, delay: 0.05 + gi * 0.06 }}
                    >
                      <button
                        type="button"
                        onClick={() => setMobileGroup(open ? null : group.key)}
                        aria-expanded={open}
                        className="flex w-full items-center justify-between py-4 text-start text-lg font-bold text-pkf-navy"
                      >
                        {group.label}
                        <ChevronDown size={18} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.28, ease: EASE }}
                            className="overflow-hidden"
                          >
                            <div className="flex flex-col pb-4">
                              {group.items.map((item) =>
                                item.href ? (
                                  <Link
                                    key={item.label}
                                    to={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className="py-2.5 text-base font-medium text-pkf-navy"
                                  >
                                    {item.label}
                                  </Link>
                                ) : (
                                  <button
                                    key={item.label}
                                    type="button"
                                    onClick={() => runItem(item, () => setMobileOpen(false))}
                                    className="py-2.5 text-start text-base font-medium text-pkf-navy"
                                  >
                                    {item.label}
                                  </button>
                                ),
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between gap-4">
                <LanguageMenu align="left" />
                {user ? (
                  <Link to="/account" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 text-sm font-semibold text-pkf-navy">
                    <User size={16} aria-hidden="true" /> {t.navbar.myAccount} · {navStats.acts} {t.account.acts}
                    {navStats.streak > 0 ? ` · ${navStats.streak} ${t.account.dayStreak}` : ""}
                  </Link>
                ) : (
                  <Link to="/auth" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-pkf-navy underline underline-offset-4">
                    {signedOutLabel}
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

export default Navbar;
