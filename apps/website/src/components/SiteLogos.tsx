import { siteHome } from "@shared/lib/siteHome";

const KF = ({ className, lazy }: { className: string; lazy?: boolean }) => (
  <img
    src="/logo-PKF-horizontal-color.png"
    srcSet="/logo-PKF-horizontal-color.png 1x, /logo-PKF-horizontal-color@2x.png 2x"
    alt="Kindness Forward"
    width={274}
    height={80}
    className={`${className} w-auto`}
    loading={lazy ? "lazy" : undefined}
  />
);

const Pasalo = ({ className, lazy }: { className: string; lazy?: boolean }) => (
  <img src="/logo-PPL.png" alt="Pásalo Pa'lante" width={940} height={474} className={`${className} w-auto`} loading={lazy ? "lazy" : undefined} />
);

/** The header shows the logo of the address you are on. Previews, which have no address of their own, show both. */
export function HeaderLogos() {
  const home = siteHome();
  if (home?.id === "kf") return <KF className="h-10 md:h-11" />;
  if (home?.id === "pasalo") return <Pasalo className="h-11 md:h-12" />;
  return (
    <>
      <KF className="h-9 md:h-10" />
      <span className="h-7 w-px bg-pkf-hair" aria-hidden="true" />
      <Pasalo className="h-7 md:h-8" />
    </>
  );
}

/** The footer keeps both, with the logo of the address you are on first. */
export function FooterLogos() {
  const line = <span className="h-8 w-px bg-pkf-navy/20" aria-hidden="true" />;
  return siteHome()?.id === "pasalo" ? (
    <>
      <Pasalo className="h-11" lazy />
      {line}
      <KF className="h-8" lazy />
    </>
  ) : (
    <>
      <KF className="h-11" lazy />
      {line}
      <Pasalo className="h-8" lazy />
    </>
  );
}
