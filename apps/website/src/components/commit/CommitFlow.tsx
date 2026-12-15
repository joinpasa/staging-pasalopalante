import { forwardRef, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Heart, Info, Check, ChevronsUpDown } from "lucide-react";

import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAuth } from "@shared/contexts/AuthContext";
import { supabase } from "@shared/integrations/supabase/client";
import { isRateLimitedError, pickRateLimitCheer } from "@shared/lib/rateLimitCheer";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { Label } from "@shared/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@shared/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@shared/components/ui/command";
import { COUNTRIES } from "@shared/data/countries";
import { cn } from "@shared/lib/utils";
import { submitPPLForm } from "@shared/lib/pplForm";
import { getAuthErrorMessage } from "@shared/lib/authErrors";
import { arrival } from "@/lib/attribution";
import { trackEvent } from "@/lib/analytics";
import { EASE } from "@/lib/motion";
import ProgressRibbon from "@/components/redesign/act/ProgressRibbon";
import { noBang, sentence, useActCopy, useCurated } from "@/components/redesign/act/copy";
import "@/components/redesign/act/act.css";

interface Props {
  onSuccess?: () => void;
  compact?: boolean;
  prefilledEmail?: string;
  onClearPrefilledEmail?: () => void;
  initialMode?: Mode;
}

type Mode = "individual" | "organization";
type HelpRole = "do_acts" | "champion" | "ambassador" | "civic" | "volunteer";
const HELP_ROLES: HelpRole[] = ["do_acts", "champion", "ambassador", "civic", "volunteer"];
type OrgType = "school" | "company" | "nonprofit" | "ngo" | "municipality" | "faith" | "other";
const ORG_TYPES: OrgType[] = ["school", "company", "nonprofit", "ngo", "municipality", "faith", "other"];

const GROUP_PRESETS = [100, 1000, 10000];
const LAST_STEP = 2;

/*
 * Dec 2026 redesign: the same pledge form, now in three steps (choose, about you, confirm) with a ribbon for a
 * progress bar. Every field, its id, its limits, the validation, the payload, the calls and the redirect are
 * exactly as before; the steps only change what is on screen at once. "Next" checks the fields on screen with the
 * browser's own validation (the same `required`, `type` and `min` rules the single form had), and the last step
 * submits through the unchanged handleSubmit.
 */
export default function CommitFlow({ onSuccess, compact = false, prefilledEmail, onClearPrefilledEmail, initialMode = "individual" }: Props) {
  const { t, lang } = useLanguage();
  const { user, signInWithMagicLink } = useAuth();
  const navigate = useNavigate();
  const ac = useActCopy();
  const curated = useCurated();
  const reduce = useReducedMotion();
  const [searchParams] = useSearchParams();
  // ?org=municipality (the municipalities flyer's QR code) opens the form on "My group" with that type picked.
  const orgParam = searchParams.get("org");
  const presetOrg: OrgType | "" = orgParam && ORG_TYPES.includes(orgParam as OrgType) ? (orgParam as OrgType) : "";
  const startMode: Mode = presetOrg ? "organization" : initialMode;
  const [mode, setMode] = useState<Mode>(startMode);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState(prefilledEmail ?? "");
  const [orgName, setOrgName] = useState("");
  const [chapter, setChapter] = useState("");
  const [orgWebsite, setOrgWebsite] = useState("");
  const [pledgeCount, setPledgeCount] = useState<number>(startMode === "organization" ? 100 : 10);
  const [pledgeText, setPledgeText] = useState<string>(startMode === "organization" ? "100" : "10");
  const setPledge = (n: number) => {
    setPledgeCount(n);
    setPledgeText(String(n));
  };
  // ?role=champion (from the homepage's Kindness Champions card) preselects the role.
  const [helpRole, setHelpRole] = useState<HelpRole | "">(() => {
    const r = searchParams.get("role");
    return r && HELP_ROLES.includes(r as HelpRole) ? (r as HelpRole) : "";
  });
  const [country, setCountry] = useState<string>("");
  const [countryOpen, setCountryOpen] = useState(false);
  const [orgType, setOrgType] = useState<OrgType | "">(presetOrg);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);

  // the steps (presentation only)
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const stepRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Sync email when prefilledEmail arrives or changes after mount
  // (e.g. ShareThanks loads it from sessionStorage in an effect).
  useEffect(() => {
    if (prefilledEmail) setEmail(prefilledEmail);
  }, [prefilledEmail]);

  // after a step change: bring the top of the form into view and put focus on the new step's heading
  useEffect(() => {
    if (!moved.current) return;
    const top = topRef.current;
    if (top) {
      const y = top.getBoundingClientRect().top;
      if (y < 72 || y > window.innerHeight * 0.6) {
        window.scrollTo({ top: window.scrollY + y - 96, behavior: reduce ? "auto" : "smooth" });
      }
    }
    const id = window.setTimeout(() => headingRef.current?.focus({ preventScroll: true }), reduce ? 0 : 380);
    return () => window.clearTimeout(id);
  }, [step, reduce]);

  function changeMode(v: string) {
    const nextMode = v as Mode;
    setMode(nextMode);
    if (nextMode === "organization" && pledgeCount < 100) setPledge(100);
  }

  /** The browser's own checks on the fields of the step on screen, plus the country check handleSubmit makes. */
  function stepIsValid(): boolean {
    const root = stepRef.current;
    if (root) {
      const fields = Array.from(root.querySelectorAll<HTMLInputElement>("input, textarea, select"));
      for (const f of fields) {
        if (!f.checkValidity()) {
          f.reportValidity();
          return false;
        }
      }
    }
    if (step === 1 && !country) {
      toast.error(t.commit.countryRequired);
      return false;
    }
    return true;
  }

  function goTo(i: number) {
    moved.current = true;
    setDir(i > step ? 1 : -1);
    setStep(Math.max(0, Math.min(LAST_STEP, i)));
  }

  function next() {
    if (!stepIsValid()) return;
    goTo(step + 1);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user && !termsAgreed) {
      toast.error(t.share.termsRequired);
      return;
    }
    if (!lastName.trim()) {
      toast.error(t.commit.lastNameRequired);
      return;
    }
    if (!country) {
      toast.error(t.commit.countryRequired);
      return;
    }
    setSubmitting(true);
    try {
      const payload =
        mode === "individual"
          ? {
              type: mode,
              first_name: firstName,
              last_name: lastName,
              email,
              pledge_count: pledgeCount,
              help_role: helpRole || null,
              country,
              lang,
            }
          : {
              type: mode,
              org_name: orgName,
              chapter,
              org_website: orgWebsite ? (/^https?:\/\//i.test(orgWebsite) ? orgWebsite : `https://${orgWebsite}`) : "",
              email,
              first_name: firstName,
              last_name: lastName,
              country,
              pledge_count: pledgeCount,
              org_type: orgType || null,
              lang,
            };

      const { error } = await supabase.functions.invoke("submit-commitment", {
        body: { ...payload, source: arrival() ?? null },
      });
      if (error) {
        const msg = isRateLimitedError(error) ? pickRateLimitCheer(lang) : error.message || t.commit.submitError;
        toast.error(msg);
        return;
      }
      trackEvent("pledge_submitted", { pledge_type: mode, ...(arrival() ?? {}) });
      // PPL Integration — sync to Airtable + GHL
      try {
        await submitPPLForm("pledge", {
          fullName: mode === "organization"
            ? `${firstName} ${lastName} (${orgName})`.trim()
            : `${firstName} ${lastName}`.trim(),
          email,
          country: country || undefined,
          pledgeCount,
          message: mode === "organization"
            ? `Org: ${orgName} | Type: ${orgType} | Chapter: ${chapter} | Website: ${orgWebsite}`
            : `Role: ${helpRole}`,
          mode,
          orgType: mode === "organization" ? orgType || undefined : undefined,
          helpRole: mode === "individual" ? helpRole || undefined : undefined,
        });
      } catch {
        // Non-fatal — commit already succeeded
      }
      if (!user && email) {
        // Not awaited — must not delay the redirect below. The "sent" page
        // still shows unconditionally, but if this actually failed (e.g. a
        // rate limit), surface it rather than silently pretending it worked.
        signInWithMagicLink(email, firstName || undefined).then(({ error }) => {
          if (error) toast.error(getAuthErrorMessage(error));
        });
      }
      onSuccess?.();
      navigate(user ? "/account?committed=1" : "/commit?sent=" + encodeURIComponent(email));
    } catch (err) {
      toast.error(t.commit.submitError);
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="text-center py-8">
        <Heart className="mx-auto mb-4 text-pkf-magenta fill-current" size={32} />
        <h3 className="text-2xl font-extrabold text-pkf-navy mb-2">{noBang(t.commit.thanks)}</h3>
        <p className="text-pkf-navy">{t.commit.thanksBody}</p>
      </div>
    );
  }

  // sentence case for the curated languages (the shared strings are in Title Case)
  const show = (s: string) => (curated ? sentence(s) : s);
  const helpRoleOptions: { value: HelpRole; label: string }[] = [
    { value: "do_acts", label: show(t.commit.helpRoleDoActs) },
    { value: "champion", label: show(t.commit.helpRoleChampion) },
    { value: "ambassador", label: show(t.commit.helpRoleAmbassador) },
    { value: "civic", label: show(t.commit.helpRoleCivic) },
    { value: "volunteer", label: show(t.commit.helpRoleVolunteer) },
  ];

  const orgTypeOptions: { value: OrgType; label: string }[] = [
    { value: "school", label: show(t.commit.orgTypeSchool) },
    { value: "company", label: show(t.commit.orgTypeCompany) },
    { value: "nonprofit", label: show(t.commit.orgTypeNonprofit) },
    { value: "ngo", label: show(t.commit.orgTypeNgo) },
    { value: "municipality", label: show(t.commit.orgTypeMunicipality) },
    { value: "faith", label: show(t.commit.orgTypeFaith) },
    { value: "other", label: show(t.commit.orgTypeOther) },
  ];

  const emailHint = curated ? ac.steps.emailHint : noBang(t.commit.emailHint);

  const lastNameLabel = (idPrefix: string) => (
    <Label htmlFor={`${idPrefix}-last`} className="flex items-center gap-1.5 h-5">
      {t.commit.lastNameLabel}
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" aria-label={t.commit.publicNameHint} className="act-info text-pkf-navy/70 hover:text-pkf-navy">
            <Info size={14} />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">{t.commit.publicNameHint}</TooltipContent>
      </Tooltip>
    </Label>
  );

  const countryField = (idPrefix: string) => (
    <div className="space-y-2">
      <Label htmlFor={`${idPrefix}-country`} className="flex items-center gap-1.5 h-5">{t.commit.countryLabel}</Label>
      <Popover open={countryOpen} onOpenChange={setCountryOpen}>
        <PopoverTrigger asChild>
          <Button
            id={`${idPrefix}-country`}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={countryOpen}
            className={cn("act-combobox w-full justify-between font-normal", country && "has-value")}
          >
            <span className="truncate">{country || t.commit.countryPlaceholder}</span>
            <ChevronsUpDown className="ms-2 h-4 w-4 shrink-0 opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto min-w-[--radix-popover-trigger-width] max-w-[min(28rem,calc(100vw-2rem))] p-0"
          align="start"
        >
          <Command>
            <CommandInput placeholder={t.commit.countryPlaceholder} />
            <CommandList>
              <CommandEmpty>{t.commit.countryEmpty}</CommandEmpty>
              <CommandGroup>
                {COUNTRIES.map((c) => (
                  <CommandItem
                    key={c}
                    value={c}
                    onSelect={() => {
                      setCountry(c);
                      setCountryOpen(false);
                    }}
                  >
                    <Check className={cn("me-2 h-4 w-4", country === c ? "opacity-100" : "opacity-0")} />
                    {c}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );

  const emailField = (idPrefix: string) => (
    <div className="space-y-2">
      <Label htmlFor={`${idPrefix}-email`} className="flex items-center gap-1.5 h-5">
        {t.commit.emailLabel}
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" aria-label={emailHint} className="act-info text-pkf-navy/70 hover:text-pkf-navy">
              <Info size={14} />
            </button>
          </TooltipTrigger>
          <TooltipContent>{emailHint}</TooltipContent>
        </Tooltip>
      </Label>
      <Input
        id={`${idPrefix}-email`}
        type="email"
        required
        maxLength={200}
        placeholder={t.commit.emailPlaceholder}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        readOnly={!!prefilledEmail}
        className={prefilledEmail ? "bg-muted/40" : undefined}
      />
      {prefilledEmail && onClearPrefilledEmail && (
        <button
          type="button"
          onClick={() => { onClearPrefilledEmail(); setEmail(""); }}
          className="text-xs font-bold text-pkf-sky hover:underline"
        >
          {t.share.notYou}
        </button>
      )}
    </div>
  );

  const stepLabels = curated
    ? ac.steps.labels
    : [t.commit.helpRoleLabel, t.commit.firstNameLabel, t.commit.submit];
  const stepOf = ac.steps.of.replace("{n}", String(step + 1));
  const roleLabel = helpRoleOptions.find((o) => o.value === helpRole)?.label;
  const orgTypeLabel = orgTypeOptions.find((o) => o.value === orgType)?.label;
  const publicName =
    mode === "organization"
      ? orgName.trim()
      : [firstName.trim(), lastName.trim() ? `${lastName.trim()[0]}.` : ""].filter(Boolean).join(" ");

  /* ---------------------------------------------------------------- step 1: choose */
  const chooseStep = (
    <div className="space-y-8">
      <div>
        <StepHeading ref={headingRef} eyebrow={stepOf} title={curated ? ac.steps.chooseTitle : t.commit.helpRoleLabel} />
        {curated && <p className="act-step__body">{ac.steps.chooseBody}</p>}
      </div>

      <div role="radiogroup" aria-label={curated ? ac.steps.chooseTitle : t.commit.helpRoleLabel} className="grid grid-cols-2 gap-3 sm:gap-4">
        {(
          [
            { value: "individual", label: curated ? ac.steps.me : t.commit.tabIndividual, note: ac.steps.meNote, img: "/act/smile-card-700.webp", pos: "30% 40%" },
            { value: "organization", label: curated ? ac.steps.group : t.commit.tabOrganization, note: ac.steps.groupNote, img: "/act/office-800.webp", pos: "60% 40%" },
          ] as const
        ).map((o) => {
          const on = mode === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => changeMode(o.value)}
              className={`act-choice ${on ? "is-on" : ""}`}
            >
              <span className="act-choice__photo">
                <img src={o.img} alt="" loading="lazy" decoding="async" style={{ objectPosition: o.pos }} />
              </span>
              <span className="act-choice__text">
                <span className="act-choice__label">{o.label}</span>
                {curated && <span className="act-choice__note">{o.note}</span>}
              </span>
              <span className="act-choice__tick" aria-hidden="true">
                <Check size={18} strokeWidth={3.2} />
              </span>
            </button>
          );
        })}
      </div>

      {mode === "individual" ? (
        <fieldset className="space-y-3">
          <legend className="act-legend">
            {curated ? ac.steps.roleTitle : t.commit.helpRoleLabel}
            {curated && <span className="act-legend__note">{ac.steps.roleNote}</span>}
          </legend>
          <div id="ind-role" role="radiogroup" aria-label={t.commit.helpRoleLabel} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {helpRoleOptions.map((o, i) => {
              const on = helpRole === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setHelpRole(o.value)}
                  className={`act-option ${on ? "is-on" : ""} ${i === helpRoleOptions.length - 1 ? "sm:col-span-2" : ""}`}
                >
                  <span className="act-option__box" aria-hidden="true">{on && <Check size={14} strokeWidth={3.4} />}</span>
                  {o.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <>
          <fieldset className="space-y-3">
            <legend className="act-legend">{curated ? ac.steps.orgTypeTitle : t.commit.orgTypeLabel}</legend>
            <div id="org-type" role="radiogroup" aria-label={t.commit.orgTypeLabel} className="flex flex-wrap gap-2">
              {orgTypeOptions.map((o) => {
                const on = orgType === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setOrgType(o.value)}
                    className={`act-chip ${on ? "is-on" : ""}`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-3">
            <Label htmlFor="pledge" className="act-legend whitespace-pre-line">
              {t.commit.orgPledgeLabel}
            </Label>
            <div className="flex flex-wrap items-center gap-2">
              {GROUP_PRESETS.map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setPledge(n)}
                  className={`act-chip act-chip--num ${pledgeCount === n ? "is-on" : ""}`}
                >
                  {n.toLocaleString(lang === "es" ? "es-PR" : "en-US")}
                </button>
              ))}
              <Input
                id="pledge"
                type="number"
                inputMode="numeric"
                min={100}
                max={1000000000}
                value={pledgeText}
                onChange={(e) => {
                  const raw = e.target.value;
                  setPledgeText(raw);
                  const parsed = parseInt(raw, 10);
                  if (Number.isFinite(parsed)) setPledgeCount(Math.min(1000000000, Math.max(1, parsed)));
                }}
                onBlur={() => {
                  const parsed = parseInt(pledgeText, 10);
                  const next = Number.isFinite(parsed)
                    ? Math.min(1000000000, Math.max(100, parsed))
                    : 100;
                  setPledge(next);
                }}
                className="act-num w-36"
              />
            </div>
            <p className="act-hint">{noBang(t.commit.pledgeHint)}</p>
          </div>
        </>
      )}
    </div>
  );

  /* ---------------------------------------------------------------- step 2: about you */
  const aboutStep =
    mode === "individual" ? (
      <div className="space-y-6">
        <div>
          <StepHeading ref={headingRef} eyebrow={stepOf} title={curated ? ac.steps.aboutTitle : t.commit.firstNameLabel} />
          {curated && <p className="act-step__body">{ac.steps.aboutBody}</p>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5">
          <div className="space-y-2">
            <Label htmlFor="ind-name" className="flex items-center gap-1.5 h-5">{t.commit.firstNameLabel}</Label>
            <Input
              id="ind-name"
              required
              maxLength={60}
              placeholder={t.commit.firstNamePlaceholder}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            {lastNameLabel("ind")}
            <Input
              id="ind-last"
              required
              maxLength={60}
              placeholder={t.commit.lastNamePlaceholder}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
          {emailField("ind")}
          {countryField("ind")}
        </div>
        <p className="act-hint">{t.commit.publicNameHint}</p>
      </div>
    ) : (
      <div className="space-y-6">
        <div>
          <StepHeading ref={headingRef} eyebrow={stepOf} title={curated ? ac.steps.aboutGroupTitle : t.commit.orgNameLabel} />
          {curated && <p className="act-step__body">{ac.steps.aboutBody}</p>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5 items-start">
          <div className="space-y-2">
            <Label htmlFor="org-name" className="flex items-center gap-1.5 h-5">{t.commit.orgNameLabel}</Label>
            <Input
              id="org-name"
              required
              maxLength={120}
              placeholder={t.commit.orgNamePlaceholder}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="org-web" className="flex items-center gap-1.5 h-5">{t.commit.orgWebsiteLabel}</Label>
            <Input
              id="org-web"
              type="text"
              inputMode="url"
              required
              maxLength={300}
              placeholder={t.commit.orgWebsitePlaceholder}
              value={orgWebsite}
              onChange={(e) => setOrgWebsite(e.target.value)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="org-chapter" className="flex items-center gap-1.5 h-5">{t.commit.chapterLabel}</Label>
            <Input
              id="org-chapter"
              maxLength={120}
              placeholder={t.commit.chapterPlaceholder}
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="org-name-contact" className="flex items-center gap-1.5 h-5">{t.commit.firstNameLabel}</Label>
            <Input
              id="org-name-contact"
              maxLength={60}
              placeholder={t.commit.firstNamePlaceholder}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            {lastNameLabel("org")}
            <Input
              id="org-last"
              required
              maxLength={60}
              placeholder={t.commit.lastNamePlaceholder}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
          {emailField("org")}
          {countryField("org")}
        </div>
        <p className="act-hint">{t.commit.publicNameHint}</p>
      </div>
    );

  /* ---------------------------------------------------------------- step 3: confirm */
  const confirmStep = (
    <div className="space-y-6">
      <div>
        <StepHeading ref={headingRef} eyebrow={stepOf} title={curated ? ac.steps.confirmTitle : t.commit.submit} />
        {curated && <p className="act-step__body">{ac.steps.confirmBody}</p>}
      </div>

      <motion.div
        className="act-pledge-card"
        initial={reduce ? false : { rotate: -4, y: 24, opacity: 0 }}
        animate={{ rotate: -1.2, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.15 }}
      >
        <span className="act-pledge-card__eyebrow">{curated ? ac.steps.cardEyebrow : t.commit.sectionEyebrow}</span>
        <span className="act-pledge-card__name">{publicName || "…"}</span>
        <span className="act-pledge-card__line">
          {mode === "organization"
            ? ac.steps.cardGroup.replace("{n}", pledgeCount.toLocaleString(lang === "es" ? "es-PR" : "en-US"))
            : ac.steps.cardMe}
        </span>
        <span className="act-pledge-card__meta">
          {mode === "organization" ? orgTypeLabel : roleLabel ? `${ac.steps.cardRole} ${roleLabel}` : null}
          {country && (
            <span>
              {mode === "organization" && orgTypeLabel ? ", " : roleLabel ? ", " : ""}
              {ac.steps.cardFrom.replace("{country}", country)}
            </span>
          )}
        </span>
        <span className="act-pledge-card__tag">#PassKindnessForward</span>
        <img src="/logo-PPL.png" alt="" aria-hidden="true" className="act-pledge-card__logo" />
      </motion.div>

      <button type="button" onClick={() => goTo(1)} className="act-edit">
        {ac.steps.edit}
      </button>

      {!user && (
        <label className="act-terms">
          <input
            type="checkbox"
            checked={termsAgreed}
            onChange={(e) => setTermsAgreed(e.target.checked)}
            className="act-check"
          />
          <span>
            {t.share.termsAgreePrefix}{" "}
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-bold text-pkf-navy underline decoration-pkf-sky decoration-2 underline-offset-2">
              {t.share.termsLink}
            </a>
            .
          </span>
        </label>
      )}
    </div>
  );

  const steps = [chooseStep, aboutStep, confirmStep];
  const slide = reduce
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, x: dir * 56, clipPath: dir > 0 ? "inset(0% 0% 0% 12%)" : "inset(0% 12% 0% 0%)" },
        animate: { opacity: 1, x: 0, clipPath: "inset(0% 0% 0% 0%)" },
        exit: { opacity: 0, x: dir * -40, clipPath: dir > 0 ? "inset(0% 10% 0% 0%)" : "inset(0% 0% 0% 10%)" },
      };

  return (
    <TooltipProvider delayDuration={150}>
      <div ref={topRef} className={`act-form ${compact ? "is-compact" : ""}`}>
        <ProgressRibbon step={step} labels={stepLabels} onJump={(i) => goTo(i)} ariaLabel={stepOf} />

        <form
          onSubmit={(e) => {
            // Enter on an earlier step moves on rather than sending the pledge.
            if (step < LAST_STEP) {
              e.preventDefault();
              next();
              return;
            }
            // Only the pledge button itself sends the pledge, never a button that changed under the pointer.
            const submitter = (e.nativeEvent as SubmitEvent).submitter;
            if (submitter && !submitter.hasAttribute("data-send")) {
              e.preventDefault();
              return;
            }
            handleSubmit(e);
          }}
          className="mt-8"
          noValidate={false}
        >
          <div className="relative">
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.div
                key={`${step}-${mode}`}
                ref={stepRef}
                {...slide}
                transition={{ duration: reduce ? 0 : 0.42, ease: EASE }}
              >
                {steps[step]}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="act-nav">
            {step > 0 ? (
              <button type="button" onClick={() => goTo(step - 1)} className="act-back">
                <ArrowLeft size={18} aria-hidden="true" />
                {ac.steps.back}
              </button>
            ) : (
              <span />
            )}
            {step < LAST_STEP ? (
              // separate keys: React must not turn the clicked Next button into the submit button mid-click
              <button key="next" type="button" onClick={next} className="btn-pkf act-next">
                {ac.steps.next}
                <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
              </button>
            ) : (
              <button key="send" type="submit" data-send="" disabled={submitting} className="btn-pkf act-next act-submit">
                {submitting ? t.commit.submitting : mode === "organization" ? t.commit.submitOrg : t.commit.submit}
                {!submitting && <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />}
              </button>
            )}
          </div>
          {step === LAST_STEP && mode === "organization" && (
            <p className="act-hint mt-4">{t.commit.orgCertify}</p>
          )}
        </form>
      </div>
    </TooltipProvider>
  );
}

const StepHeading = forwardRef<HTMLHeadingElement, { eyebrow: string; title: string }>(function StepHeading({ eyebrow, title }, ref) {
  return (
    <>
      <p className="act-step__eyebrow">{eyebrow}</p>
      <h2 ref={ref} tabIndex={-1} className="act-step__title">
        {title}
      </h2>
    </>
  );
});
