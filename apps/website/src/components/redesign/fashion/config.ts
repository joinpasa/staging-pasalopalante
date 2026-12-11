/*
 * /fashion, "Kindness is fashionable": the pledge page for the fashion industry, in collaboration with LA Fashion
 * Closet. Everything the team might change is here or in copy.ts.
 */

/** The name this page's pledges are kept under (public.campaign_pledges; CAMPAIGNS in supabase/functions/submit-commitment). */
export const CAMPAIGN = "fashion";

export const PAGE_URL = "https://passkindnessforward.com/fashion";
export const LAFC_URL = "https://lafashioncloset.com";
export const LAFC_INSTAGRAM = "https://www.instagram.com/lafashioncloset";
export const PRESS_URL = "/media";

/** Global Kindness Season's goal. */
export const GOAL = 1_000_000_000;

/** What someone does in fashion: the same list as CAMPAIGNS.fashion in submit-commitment. Labels are in copy.ts. */
export const ROLES = ["designer", "retail", "model", "agency", "beauty", "photo-press", "show", "student", "other"] as const;
export type Role = (typeof ROLES)[number];

/** The stops on the measuring tape. 11 is our own number (11.11). */
export const STOPS = {
  organization: [11, 25, 50, 100, 250, 500, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000],
  individual: [1, 3, 5, 11, 25, 50, 100, 250, 500, 1_000],
} as const;
export const START = { organization: 1_000, individual: 11 } as const;
/** The most submit-commitment takes in one go. */
export const MOST = { organization: 1_000_000_000, individual: 10_000 } as const;

const P = "/fashion/";
export const PHOTOS = {
  wings: { avif: `${P}wings-1920.avif`, avifSmall: `${P}wings-1200.avif`, webp: `${P}wings-1920.webp`, webpSmall: `${P}wings-1200.webp` },
  hands: `${P}hand-in-hand.webp`,
};
/** The gowns on each pillar's rail, in the order of copy.ts's pillars (their words are there too). */
export const RACKS = [
  [`${P}look-pink.webp`, `${P}rack-pink-2.webp`, `${P}rack-pink-3.webp`],
  [`${P}look-blue.webp`, `${P}rack-blue-2.webp`, `${P}rack-blue-3.webp`],
  [`${P}look-gold.webp`, `${P}rack-gold-2.webp`, `${P}rack-gold-3.webp`],
  [`${P}look-orange.webp`, `${P}rack-orange-2.webp`, `${P}rack-orange-3.webp`],
];
export const LAFC_LOGO = `${P}la-fashion-closet.webp`;
export const LAFC_LOGO_SIZE = { width: 1108, height: 332 };
export const KF_LOGO_WHITE = "/logo-PKF-white-horizontal@2x.png";
export const KF_LOGO_COLOUR = "/logo-PKF-horizontal-color@2x.png";
