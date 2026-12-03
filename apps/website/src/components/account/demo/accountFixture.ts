import type { BadgeDef } from "@shared/lib/badges";
import type { AccountFixture, DailyIdea } from "../data/types";

/**
 * Sample data for the local demo of the account page (/account?demo=1 on a dev server only).
 * Everyone here is made up: first names with an initial, varied countries, no real people.
 * Only imported by AccountDemo.tsx, which only loads in development builds.
 */

const day = (iso: string) => `${iso}T15:00:00.000Z`;

const STAGES = [3, 7, 12, 18, 25, 33, 42, 50];

function badge(
  id: string,
  sort: number,
  kind: string,
  name: string,
  name_es: string,
  description: string,
  description_es: string,
  criteria: BadgeDef["criteria"],
): BadgeDef {
  return {
    id,
    kind,
    sort_order: sort,
    icon: null,
    name,
    name_es,
    name_fr: null,
    name_de: null,
    description,
    description_es,
    description_fr: null,
    description_de: null,
    criteria,
  };
}

const catalogue: BadgeDef[] = [
  badge("streak", 0, "streak", "Kindness Streak", "Racha de Bondad", "Log an act on as many days in a row as you can. Your best run counts.", "Registra un acto tantos días seguidos como puedas. Cuenta tu mejor racha.", { type: "streak", stages: [1, 2, 3, 5, 10, 20, 50] }),
  badge("good_word", 10, "act_type", "Good Word", "Buena Palabra", "Log “Gave” + “Compliment”", "Registra “Di” + “Cumplido”", { type: "acts", stages: STAGES }),
  badge("listener", 20, "act_type", "Deep Listener", "Escucha Profunda", "Log “Gave” + “Listened”", "Registra “Di” + “Escucha”", { type: "acts", stages: STAGES }),
  badge("gift_giver", 30, "act_type", "Gift Giver", "Dador de Regalos", "Log “Gave” + “Gift”", "Registra “Di” + “Regalo”", { type: "acts", stages: STAGES }),
  badge("open_hand", 40, "act_type", "Open Hand", "Mano Abierta", "Log “Gave” + “Donated” or “Treated”", "Registra “Di” + “Donación” o “Invitación”", { type: "acts", stages: STAGES }),
  badge("sleeves_up", 50, "act_type", "Helping Hand", "Mano Amiga", "Log “Gave” + “Helped out” or “Volunteered”", "Registra “Di” + “Ayuda” o “Voluntariado”", { type: "acts", stages: STAGES }),
  badge("hug_dealer", 60, "act_type", "Hug Dealer", "Repartidor de Abrazos", "Log “Gave” or “Received” + “Hug”", "Registra “Di” o “Recibí” + “Abrazo”", { type: "acts", stages: STAGES }),
  badge("grateful_heart", 70, "act_type", "Grateful Heart", "Corazón Agradecido", "Log any act as “Received”", "Registra cualquier acto como “Recibí”", { type: "acts", stages: STAGES }),
  badge("kindness_spotter", 80, "act_type", "Kindness Spotter", "Observador de Bondad", "Log any act as “Witnessed”", "Registra cualquier acto como “Presencié”", { type: "acts", stages: STAGES }),
  badge("wave_maker", 90, "reach", "Wave Maker", "Creador de Olas", "Share or scan a “QR code”", "Comparte o escanea un “código QR”", { type: "reach", stages: STAGES }),
];

const progress = (badge_id: string, current_count: number, target: number, stage: number, max_stage = 8) => ({
  badge_id,
  current_count,
  target,
  stage,
  max_stage,
});

const act = (id: string, mode: string, type_tag: string | null, date: string, reactions: number, description: string | null) => ({
  id,
  description,
  mode,
  type_tag,
  created_at: day(date),
  status: "published",
  reaction_count: reactions,
  first_name: "Maya",
  photo_paths: null,
});

const IDEAS: Record<string, DailyIdea[]> = {
  en: [
    { title: "Leave a note of thanks for someone who keeps your building clean", why: "The people who look after shared spaces are rarely thanked by name. A few words can carry them through the week.", time_minutes: 5 },
    { title: "Send a voice message to a friend you haven't spoken to in a while", why: "Hearing a familiar voice out of the blue tells someone they're remembered.", time_minutes: 3 },
    { title: "Offer your seat, your place in line or your umbrella", why: "Small, visible kindness in public spaces tends to be copied by the people who see it.", time_minutes: 1 },
  ],
  es: [
    { title: "Deja una nota de agradecimiento a quien mantiene limpio tu edificio", why: "Quienes cuidan los espacios que compartimos casi nunca reciben las gracias por su nombre. Unas palabras pueden alegrarles la semana.", time_minutes: 5 },
    { title: "Envía un mensaje de voz a una amistad con la que no hablas hace tiempo", why: "Escuchar una voz conocida sin esperarlo le dice a alguien que lo recuerdas.", time_minutes: 3 },
    { title: "Ofrece tu asiento, tu turno en la fila o tu paraguas", why: "La bondad pequeña y visible en lugares públicos suele contagiarse a quien la ve.", time_minutes: 1 },
  ],
};

/**
 * "new": someone who has just signed up (no acts, no pledge, nobody invited yet), to show the
 * empty states. Anything else: an active member with a ripple of 14 / 31 / 52.
 */
export function buildAccountFixture(lang: string, variant: string | null = null): AccountFixture {
  const active = buildActive(lang);
  if (variant !== "new") return active;
  return {
    ...active,
    profile: { ...active.profile, displayName: "Leo T.", firstName: "Leo", lastName: "T.", country: "Chile", createdAt: day("2026-12-02"), helpRole: null },
    acts: [],
    streak: { current_streak: 0, longest_streak: 0, total_acts: 0 },
    badges: {
      catalogue,
      progress: Object.fromEntries(
        catalogue.map((b) => [b.id, progress(b.id, 0, b.id === "streak" ? 1 : 3, 0, b.id === "streak" ? 7 : 8)]),
      ),
      stages: {},
    },
    commitments: { items: [], publishedActs: 0 },
    group: null,
    reach: { peopleReached: 0, directJoins: 0, rippleCounts: [], directConnections: 0, connectionRipples: [] },
    referralStats: { joined_count: 0, pledge_total: 0, acts_count: 0 },
    invitees: { available: true, rows: [] },
    handOffs: [],
    longestChain: 0,
  };
}

function buildActive(lang: string): AccountFixture {
  return {
    profile: {
      userId: "demo-user",
      email: "maya.demo@example.com",
      displayName: "Maya R.",
      firstName: "Maya",
      lastName: "R.",
      country: "Puerto Rico",
      avatarUrl: null,
      createdAt: day("2026-10-14"),
      helpRole: "ambassador",
      orgName: null,
      hasPassword: false,
      referralCode: "demo-maya",
      onboardingSeen: true,
    },
    acts: [
      act("demo-a1", "performed", "treated", "2026-12-02", 6, "Paid for the coffee of the person behind me in line"),
      act("demo-a2", "received", null, "2026-11-30", 3, "A neighbour fixed my bike tyre before I left for work"),
      act("demo-a3", "performed", "compliment", "2026-11-28", 9, "Wrote a thank-you note to my son's teacher"),
      act("demo-a4", "witnessed", null, "2026-11-25", 4, "Saw a teenager help an older man carry his groceries up the stairs"),
      act("demo-a5", "performed", "listened", "2026-11-22", 5, "Called my grandmother just to listen to her stories"),
      act("demo-a6", "performed", "donated", "2026-11-19", 11, "Dropped off blankets at the local shelter"),
      act("demo-a7", "received", null, "2026-11-16", 1, null),
      act("demo-a8", "performed", "compliment", "2026-11-13", 2, "Told the bus driver how much I appreciate the morning hello"),
      act("demo-a9", "witnessed", null, "2026-11-11", 7, "A kid shared his umbrella with a stranger at the bus stop"),
      act("demo-a10", "performed", "volunteered", "2026-11-08", 8, "Joined a beach clean-up with my neighbours"),
      act("demo-a11", "received", null, "2026-11-05", 3, "A stranger chased me down the street to return my wallet"),
      act("demo-a12", "performed", "treated", "2026-11-02", 4, "Bought lunch for a coworker having a hard week"),
    ],
    streak: { current_streak: 4, longest_streak: 7, total_acts: 12 },
    badges: {
      catalogue,
      progress: {
        streak: progress("streak", 7, 10, 4, 7),
        good_word: progress("good_word", 2, 3, 0),
        listener: progress("listener", 1, 3, 0),
        gift_giver: progress("gift_giver", 0, 3, 0),
        open_hand: progress("open_hand", 3, 7, 1),
        sleeves_up: progress("sleeves_up", 1, 3, 0),
        hug_dealer: progress("hug_dealer", 0, 3, 0),
        grateful_heart: progress("grateful_heart", 3, 7, 1),
        kindness_spotter: progress("kindness_spotter", 2, 3, 0),
        wave_maker: progress("wave_maker", 97, 50, 8),
      },
      stages: { streak: 4, open_hand: 1, grateful_heart: 1, wave_maker: 8 },
    },
    commitments: {
      items: [{ id: "demo-c1", pledge_count: 25, type: "individual", created_at: day("2026-10-14") }],
      publishedActs: 12,
    },
    group: {
      org: { id: "demo-org", name: "Sunrise Reading Circle", logo_url: null, chapter: null },
      isLeader: false,
      stats: { member_count: 18, total_acts: 142, total_pledged: 900 },
      parentStats: null,
      commitment: null,
    },
    // 14 + 31 + 52 = 97 people reached
    reach: { peopleReached: 97, directJoins: 11, rippleCounts: [24, 40], directConnections: 14, connectionRipples: [31, 52] },
    referralStats: { joined_count: 11, pledge_total: 186, acts_count: 64 },
    invitees: {
      available: true,
      rows: [
        { displayName: "Ana R.", country: "Puerto Rico", joinedAt: day("2026-12-01") },
        { displayName: "Kwame O.", country: "Ghana", joinedAt: day("2026-11-28") },
        { displayName: "Priya S.", country: "India", joinedAt: day("2026-11-26") },
        { displayName: "Lucas M.", country: "Brazil", joinedAt: day("2026-11-23") },
        { displayName: "Sofía G.", country: "Mexico", joinedAt: day("2026-11-20") },
        { displayName: "Jonas B.", country: "Germany", joinedAt: day("2026-11-17") },
        { displayName: "Amara N.", country: "Nigeria", joinedAt: day("2026-11-12") },
        { displayName: "Mei L.", country: "Singapore", joinedAt: day("2026-11-09") },
        { displayName: "Daniel K.", country: "Canada", joinedAt: day("2026-11-04") },
        { displayName: null, country: "United States", joinedAt: day("2026-10-30") },
        { displayName: "Omar F.", country: "Morocco", joinedAt: day("2026-10-22") },
      ],
    },
    handOffs: [
      { userId: "demo-h1", name: "Rafael", connectedAt: day("2026-11-30"), country: "Spain", direction: "passed_to" },
      { userId: "demo-h2", name: "Chloe", connectedAt: day("2026-11-14"), country: "France", direction: "passed_to" },
      { userId: "demo-h3", name: "Inés", connectedAt: day("2026-10-14"), country: "Puerto Rico", direction: "received_from" },
    ],
    longestChain: 5,
    ideas: IDEAS[lang] ?? IDEAS.en,
  };
}
