import { useLanguage } from "@shared/contexts/LanguageContext";

/**
 * Words for the redesigned account page (Dec 2026), English and Spanish.
 * Other languages fall back to English until they're translated; the older
 * strings the page still uses (roles, act modes, save/cancel) come from the
 * shared locale files as before.
 *
 * House style: warm full sentences, no exclamation marks, no all caps.
 */
const en = {
  // page + header
  eyebrow: "My kindness",
  greeting: (name: string) => (name ? `Hi, ${name}` : "Hi there"),
  memberSince: (date: string) => `Member since ${date}`,
  pledgeLabel: "My pledge",
  pledgeProgress: (done: number, total: number) => `${done} of ${total} acts done`,
  pledgeNone: "No pledge yet",
  pledgeMake: "Make your pledge",
  shareAct: "Share an act",
  invite: "Invite people",
  settings: "Settings",
  menu: "Account menu",

  // stats row
  statActs: "Acts shared",
  statPledge: "Acts pledged",
  statStreak: "Day streak",
  statReached: "People reached",
  statJoined: "Joined with your link",

  // tabs
  tabOverview: "Overview",
  tabRipple: "My ripple",
  tabInvites: "Invitations",
  tabActs: "My acts",
  tabBadges: "Badges",
  tabSettings: "Settings",
  tabsLabel: "Account sections",

  // ripple
  rippleHeading: "My ripple",
  rippleIntro:
    "Everyone who joins through you starts a ring of their own. This is how far your kindness has travelled so far.",
  peopleReached: (n: number): string => (n === 1 ? "person reached" : "people reached"),
  you: "You",
  ringName: (n: number) => `Ring ${n}`,
  ringDesc: (n: number): string =>
    n === 1
      ? "joined with your link or a hand-off"
      : n === 2
        ? "joined through the people you brought"
        : "joined further out, through their friends",
  ringPeople: (n: number) => (n === 1 ? "1 person" : `${n.toLocaleString("en")} people`),
  rippleMore: (n: number) => `and ${n.toLocaleString("en")} more`,
  rippleEmptyTitle: "Your ripple starts with one",
  rippleEmptyBody:
    "Send your link to one person. When they join, they appear here, and so does everyone they bring with them.",
  rippleAria: (reached: number, rings: number[]) =>
    reached === 0
      ? "Your ripple: no one has joined through you yet."
      : `Your ripple: ${reached} people reached. ${rings.map((c, i) => `Ring ${i + 1}: ${c}`).join(". ")}.`,
  seeRipple: "See my ripple",
  chainLabel: "Longest hand-off chain",
  chainValue: (n: number) => (n === 1 ? "1 step" : `${n} steps`),
  invitedPledges: "Acts pledged by people you invited",
  invitedActs: "Acts shared by people you invited",
  joinedWithLink: "Joined with your link",
  howHeading: "How your ripple grows",
  how: [
    { title: "Share your link", body: "Send it on WhatsApp, by email, or show your QR code." },
    { title: "They join and pledge", body: "Each person who joins with your link lands in your first ring." },
    { title: "It keeps going", body: "When they invite someone, that person joins your second ring, and so on." },
  ],
  handOffsHeading: "Hand-offs",
  handOffsBody: "People you passed kindness to in person, by scanning a Pass in the app.",
  handOffPassed: (name: string) => `You passed kindness to ${name}`,
  handOffReceived: (name: string) => `${name} passed kindness to you`,
  handOffBoth: (name: string) => `You and ${name} passed kindness to each other`,
  handOffsEmpty: "When you scan someone's Pass in the app, or they scan yours, the hand-off shows up here.",

  // invitations
  linkHeading: "Your invite link",
  linkBody: "Anyone who joins with this link becomes part of your ripple.",
  copy: "Copy link",
  copied: "Copied",
  copiedToast: "Invite link copied",
  copyFailed: "Couldn't copy the link. Please try again.",
  whatsapp: "WhatsApp",
  email: "Email",
  moreShare: "More ways",
  shareMessage: (link: string) =>
    `I've joined Kindness Forward, a worldwide movement of everyday kindness. Make your pledge with my link and let's pass kindness forward together: ${link} #PassKindnessForward`,
  emailSubject: "Join me in passing kindness forward",
  qrHeading: "Your QR code",
  qrBody: "Print it or show it on your phone. Scanning it opens your invite link.",
  qrTitle: "Kindness Forward invite QR code",
  milestonesHeading: "Milestones",
  milestonesBody: "People in your first ring, who joined with your link or a hand-off.",
  milestoneLabel: (n: number) => (n === 1 ? "First person" : `${n} people`),
  milestoneNext: (left: number, target: number) =>
    left === 1 ? `1 more person to reach ${target}` : `${left} more people to reach ${target}`,
  milestoneAll: "Every milestone reached. Thank you for carrying this so far.",
  timelineHeading: "Who joined through you",
  timelineJoined: "joined with your link",
  timelineNewMember: "A new member",
  timelineEmpty: "No one yet. The first person to join with your link will appear here.",
  timelineCountOnly: (n: number) =>
    n === 1
      ? "1 person has joined with your link. We keep their name private."
      : `${n} people have joined with your link. We keep their names private.`,
  showAll: (n: number) => `Show all ${n}`,
  showLess: "Show fewer",
  journeyHeading: "Your next steps",
  journeyBody: "The order we ask everyone to follow.",
  journey: [
    { title: "Join the movement", body: "You're in. Welcome." },
    { title: "Follow and share", body: "Get your daily dose of kindness, and send it to someone who needs a little hope." },
    { title: "Register your pledge", body: "Choose how many acts of kindness you'll do this season." },
    { title: "Amplify", body: "Invite people with your link and introduce us to people who can help it spread." },
  ],
  done: "Done",
  socialsHeading: "Follow and share",
  socialsBody: "Follow all three, then share our posts with your people.",
  follow: "Follow",
  pillarsHeading: "Know someone who can help it spread?",
  pillars: [
    { title: "Education", body: "Schools, universities, teachers" },
    { title: "Media", body: "Press, radio, TV, podcasts" },
    { title: "Kindness champions", body: "Athletes, artists, creators" },
    { title: "Organisations", body: "Nonprofits, faith groups, companies, local government" },
  ],
  pillarsLink: "See how they can take part",

  // overview
  passwordNudge: "Add a password so you can sign in without waiting for an email link.",
  passwordNudgeCta: "Set a password",
  ideaHeading: "Idea for today",
  nextIdea: "Another idea",
  moreIdeas: "More ideas",
  ideaError: "Today's ideas didn't load. Try again in a moment.",
  recentActs: "Recent acts",
  seeAll: "See all",
  movementHeading: "The whole movement",
  movementLabel: "acts of kindness pledged so far",
  movementGoal: "Join us in sparking 1 billion acts of kindness",
  movementLive: "Live, from every pledge made on the site.",
  quickInviteHeading: "Invite someone",
  quickInviteBody: "Your link brings people into your ripple.",
  rippleCardBody: "Ring by ring, the people your kindness has reached.",

  // pledge
  pledgeHeading: "My pledge",
  pledgeBody: (count: number) => `You've pledged ${count.toLocaleString("en")} acts of kindness this Global Kindness Season.`,
  pledgeEmpty: "Make your pledge toward 1 billion acts of kindness.",
  pledgeQuestion: "How many acts of kindness will you do this Global Kindness Season?",
  pledgeNote: "Your personal acts also count toward your group's total.",
  pledgeSave: "Save my pledge",
  pledgeChange: "Change",
  pastPledges: (n: number) => `Earlier pledges (${n})`,

  // acts
  actsHeading: "My acts",
  actsCount: (n: number) => (n === 1 ? "1 act shared" : `${n} acts shared`),
  actsAll: "All",
  actsEmpty: "You haven't shared an act yet. Your first one starts your streak.",
  actsFilterEmpty: "Nothing here yet.",
  deleteAct: "Delete",
  hearts: (n: number) => (n === 1 ? "1 heart" : `${n} hearts`),

  // badges
  badgesHeading: "Badges",
  badgesEarned: (n: number, total: number) => `${n} of ${total} earned`,
  streakHeading: "Kindness streak",
  streakDays: (n: number) => (n === 1 ? "1 day in a row" : `${n} days in a row`),
  streakBest: "Best run",
  streakTotal: "Your acts of kindness",
  badgeNext: (now: number, target: number) => `${now} of ${target} for the next stage`,
  badgeNew: "New",

  // settings
  passwordSetTitle: "Set a password",
  passwordChangeTitle: "Change password",
  passwordSetBody: "Add a password so you can sign in without an email link. It's optional.",
  passwordChangeBody: "Update the password you use to sign in.",
  passwordNew: "New password",
  passwordConfirm: "Confirm password",
  passwordShow: "Show password",
  passwordHide: "Hide password",
  passwordSave: "Save password",
  passwordUpdate: "Update password",
  passwordMismatch: "The passwords don't match. Watch out for a password manager filling in a different one.",
  passwordSaved: "Password set. You can now sign in with your email and password.",
  passwordUpdated: "Password updated.",
  profileHeading: "Profile, email and reminders",
  profileBody: "Change your name, country and public name, your email, your reminders, or delete your account.",
  openSettings: "Open account settings",
  signOutHeading: "Sign out",
  signedInAs: (email: string) => `Signed in as ${email}`,

  // demo
  demoBanner: "Demo with sample people and numbers. Nothing here is real, and nothing is saved.",
  demoNothingSaved: "This is the demo, so nothing was saved.",

  // bold header, ripple hero and the milestone game (Dec 2026, second pass)
  welcomeBack: "Welcome back,",
  shareRipple: "Share my ripple",
  rippleCopiedToast: "Link copied. Everyone who joins with it adds to your ripple.",
  rippleHeroLine: "Your kindness has travelled",
  rippleHeroRings: (n: number) => (n === 1 ? "across 1 ring" : `across ${n} rings`),
  ringTileDesc: (n: number): string =>
    n === 1 ? "joined with your link or a hand-off" : n === 2 ? "brought in by them" : "further out, through their friends",
  gameHeading: "Pass it on",
  gameBody: "Every person who joins with your link, or takes a hand-off from you, moves you along. Light up all five.",
  gameTiles: ["First spark", "Circle of three", "Ripple", "Wave", "Tide"] as string[],
  gameTileTarget: (n: number) => (n === 1 ? "1 person" : `${n} people`),
  gameLit: "Lit up",
  gameNextUp: "Next up",
  gameToGo: (n: number) => (n === 1 ? "1 to go" : `${n} to go`),
  gameProgress: (value: number, target: number) => `${value} of ${target}`,
  gameAllDone: "All five lit. Thank you for carrying kindness this far.",
  gameCount: (n: number): string => (n === 1 ? "person in your first ring" : "people in your first ring"),

  // sign in, sign up, reset password and settings
  countriesHeading: "Where your first ring lives",
  countriesCount: (n: number): string => (n === 1 ? "1 country" : `${n} countries`),
  countriesBody: "From the people who joined with your link or took a hand-off from you. Only you can see this.",

  authLine1: "Join us in sparking",
  authTag: "1 billion",
  authLine2: "acts of kindness",
  authPhotoNote: "Global Kindness Season, 1 November to 31 January",
  settingsEyebrow: "Account settings",
  settingsLine1: "Your account,",
  settingsLine2: "your way",
  settingsBody: "Your name and country, your email, a password, your reminders and the app, all in one place.",
  linkPillLabel: "Your link",
  photoTag1: "One link,",
  photoTag2: "many hands",
  nextStepsShort: "Your next step",
  stepOf: (i: number, n: number) => `Step ${i} of ${n}`,
  allStepsDone: "You've done all four steps. Keep your ripple growing.",
};

export type AccountCopy = typeof en;

const es: AccountCopy = {
  eyebrow: "Mi bondad",
  greeting: (name) => (name ? `Hola, ${name}` : "Hola"),
  memberSince: (date) => `Miembro desde ${date}`,
  pledgeLabel: "Mi compromiso",
  pledgeProgress: (done, total) => `${done} de ${total} actos hechos`,
  pledgeNone: "Aún sin compromiso",
  pledgeMake: "Haz tu compromiso",
  shareAct: "Comparte un acto",
  invite: "Invita a alguien",
  settings: "Ajustes",
  menu: "Menú de la cuenta",

  statActs: "Actos compartidos",
  statPledge: "Actos prometidos",
  statStreak: "Días seguidos",
  statReached: "Personas alcanzadas",
  statJoined: "Se unieron con tu enlace",

  tabOverview: "Resumen",
  tabRipple: "Mi onda",
  tabInvites: "Invitaciones",
  tabActs: "Mis actos",
  tabBadges: "Insignias",
  tabSettings: "Ajustes",
  tabsLabel: "Secciones de la cuenta",

  rippleHeading: "Mi onda",
  rippleIntro:
    "Cada persona que se une gracias a ti empieza su propio anillo. Así de lejos ha llegado tu bondad hasta ahora.",
  peopleReached: (n) => (n === 1 ? "persona alcanzada" : "personas alcanzadas"),
  you: "Tú",
  ringName: (n) => `Anillo ${n}`,
  ringDesc: (n) =>
    n === 1
      ? "se unieron con tu enlace o en persona"
      : n === 2
        ? "se unieron gracias a quienes tú trajiste"
        : "se unieron más lejos, a través de sus amistades",
  ringPeople: (n) => (n === 1 ? "1 persona" : `${n.toLocaleString("es")} personas`),
  rippleMore: (n) => `y ${n.toLocaleString("es")} más`,
  rippleEmptyTitle: "Tu onda empieza con una persona",
  rippleEmptyBody:
    "Envía tu enlace a una persona. Cuando se una, aparecerá aquí, y también todas las personas que traiga.",
  rippleAria: (reached, rings) =>
    reached === 0
      ? "Tu onda: todavía nadie se ha unido gracias a ti."
      : `Tu onda: ${reached} personas alcanzadas. ${rings.map((c, i) => `Anillo ${i + 1}: ${c}`).join(". ")}.`,
  seeRipple: "Ver mi onda",
  chainLabel: "Cadena más larga en persona",
  chainValue: (n) => (n === 1 ? "1 paso" : `${n} pasos`),
  invitedPledges: "Actos prometidos por quienes invitaste",
  invitedActs: "Actos compartidos por quienes invitaste",
  joinedWithLink: "Se unieron con tu enlace",
  howHeading: "Cómo crece tu onda",
  how: [
    { title: "Comparte tu enlace", body: "Envíalo por WhatsApp, por correo o muestra tu código QR." },
    { title: "Se unen y se comprometen", body: "Cada persona que se une con tu enlace llega a tu primer anillo." },
    { title: "Y sigue creciendo", body: "Cuando invitan a alguien, esa persona entra en tu segundo anillo, y así sucesivamente." },
  ],
  handOffsHeading: "En persona",
  handOffsBody: "Personas a quienes pasaste bondad en persona, escaneando un Pase en la app.",
  handOffPassed: (name) => `Pasaste bondad a ${name}`,
  handOffReceived: (name) => `${name} te pasó bondad`,
  handOffBoth: (name) => `Tú y ${name} se pasaron bondad`,
  handOffsEmpty: "Cuando escanees el Pase de alguien en la app, o escaneen el tuyo, aparecerá aquí.",

  linkHeading: "Tu enlace de invitación",
  linkBody: "Quien se una con este enlace pasa a formar parte de tu onda.",
  copy: "Copiar enlace",
  copied: "Copiado",
  copiedToast: "Enlace copiado",
  copyFailed: "No pudimos copiar el enlace. Inténtalo de nuevo.",
  whatsapp: "WhatsApp",
  email: "Correo",
  moreShare: "Más opciones",
  shareMessage: (link) =>
    `Me uní a Pásalo Pa'lante, un movimiento mundial de bondad cotidiana. Haz tu compromiso con mi enlace y pasemos la bondad pa'lante juntos: ${link} #PassKindnessForward`,
  emailSubject: "Únete conmigo a pasar la bondad pa'lante",
  qrHeading: "Tu código QR",
  qrBody: "Imprímelo o muéstralo en tu teléfono. Al escanearlo se abre tu enlace de invitación.",
  qrTitle: "Código QR de invitación de Pásalo Pa'lante",
  milestonesHeading: "Metas",
  milestonesBody: "Personas en tu primer anillo, que se unieron con tu enlace o en persona.",
  milestoneLabel: (n) => (n === 1 ? "Primera persona" : `${n} personas`),
  milestoneNext: (left, target) =>
    left === 1 ? `Falta 1 persona para llegar a ${target}` : `Faltan ${left} personas para llegar a ${target}`,
  milestoneAll: "Alcanzaste todas las metas. Gracias por llevar esto tan lejos.",
  timelineHeading: "Quién se unió gracias a ti",
  timelineJoined: "se unió con tu enlace",
  timelineNewMember: "Una persona nueva",
  timelineEmpty: "Nadie todavía. La primera persona que se una con tu enlace aparecerá aquí.",
  timelineCountOnly: (n) =>
    n === 1
      ? "1 persona se ha unido con tu enlace. Mantenemos su nombre en privado."
      : `${n} personas se han unido con tu enlace. Mantenemos sus nombres en privado.`,
  showAll: (n) => `Ver las ${n}`,
  showLess: "Ver menos",
  journeyHeading: "Tus próximos pasos",
  journeyBody: "El orden que pedimos a todo el mundo.",
  journey: [
    { title: "Únete al movimiento", body: "Ya estás dentro. Te damos la bienvenida." },
    { title: "Sigue y comparte", body: "Recibe tu dosis diaria de bondad y envíasela a alguien que necesite un poco de esperanza." },
    { title: "Registra tu compromiso", body: "Elige cuántos actos de bondad harás esta temporada." },
    { title: "Amplifica", body: "Invita a otras personas con tu enlace y preséntanos a quien pueda ayudar a que llegue más lejos." },
  ],
  done: "Hecho",
  socialsHeading: "Sigue y comparte",
  socialsBody: "Sigue las tres cuentas y comparte nuestras publicaciones con tu gente.",
  follow: "Seguir",
  pillarsHeading: "¿Conoces a alguien que pueda ayudar a que llegue más lejos?",
  pillars: [
    { title: "Educación", body: "Escuelas, universidades, docentes" },
    { title: "Medios", body: "Prensa, radio, TV, pódcasts" },
    { title: "Campeones de la bondad", body: "Deportistas, artistas, creadores" },
    { title: "Organizaciones", body: "Organizaciones sin fines de lucro, grupos de fe, empresas, gobiernos locales" },
  ],
  pillarsLink: "Mira cómo pueden participar",

  passwordNudge: "Añade una contraseña para entrar sin esperar un enlace por correo.",
  passwordNudgeCta: "Crear contraseña",
  ideaHeading: "Idea para hoy",
  nextIdea: "Otra idea",
  moreIdeas: "Más ideas",
  ideaError: "Las ideas de hoy no cargaron. Inténtalo de nuevo en un momento.",
  recentActs: "Actos recientes",
  seeAll: "Ver todos",
  movementHeading: "Todo el movimiento",
  movementLabel: "actos de bondad prometidos hasta ahora",
  movementGoal: "Únete para encender mil millones de actos de bondad",
  movementLive: "En vivo, de cada promesa hecha en el sitio.",
  quickInviteHeading: "Invita a alguien",
  quickInviteBody: "Tu enlace trae personas a tu onda.",
  rippleCardBody: "Anillo por anillo, las personas a las que ha llegado tu bondad.",

  pledgeHeading: "Mi compromiso",
  pledgeBody: (count) => `Te comprometiste a ${count.toLocaleString("es")} actos de bondad esta Global Kindness Season.`,
  pledgeEmpty: "Haz tu compromiso hacia mil millones de actos de bondad.",
  pledgeQuestion: "¿Cuántos actos de bondad harás esta Global Kindness Season?",
  pledgeNote: "Tus actos personales también cuentan para el total de tu grupo.",
  pledgeSave: "Guardar mi compromiso",
  pledgeChange: "Cambiar",
  pastPledges: (n) => `Compromisos anteriores (${n})`,

  actsHeading: "Mis actos",
  actsCount: (n) => (n === 1 ? "1 acto compartido" : `${n} actos compartidos`),
  actsAll: "Todos",
  actsEmpty: "Aún no has compartido un acto. El primero empieza tu racha.",
  actsFilterEmpty: "Todavía no hay nada aquí.",
  deleteAct: "Borrar",
  hearts: (n) => (n === 1 ? "1 corazón" : `${n} corazones`),

  badgesHeading: "Insignias",
  badgesEarned: (n, total) => `${n} de ${total} conseguidas`,
  streakHeading: "Racha de bondad",
  streakDays: (n) => (n === 1 ? "1 día seguido" : `${n} días seguidos`),
  streakBest: "Mejor racha",
  streakTotal: "Tus actos de bondad",
  badgeNext: (now, target) => `${now} de ${target} para la siguiente etapa`,
  badgeNew: "Nueva",

  passwordSetTitle: "Crea una contraseña",
  passwordChangeTitle: "Cambia tu contraseña",
  passwordSetBody: "Añade una contraseña para entrar sin un enlace por correo. Es opcional.",
  passwordChangeBody: "Actualiza la contraseña con la que entras.",
  passwordNew: "Nueva contraseña",
  passwordConfirm: "Confirma la contraseña",
  passwordShow: "Mostrar contraseña",
  passwordHide: "Ocultar contraseña",
  passwordSave: "Guardar contraseña",
  passwordUpdate: "Actualizar contraseña",
  passwordMismatch: "Las contraseñas no coinciden. Revisa que tu gestor de contraseñas no haya puesto otra.",
  passwordSaved: "Contraseña creada. Ya puedes entrar con tu correo y contraseña.",
  passwordUpdated: "Contraseña actualizada.",
  profileHeading: "Perfil, correo y recordatorios",
  profileBody: "Cambia tu nombre, país y nombre público, tu correo, tus recordatorios, o borra tu cuenta.",
  openSettings: "Abrir ajustes de la cuenta",
  signOutHeading: "Cerrar sesión",
  signedInAs: (email) => `Sesión iniciada como ${email}`,

  demoBanner: "Demostración con personas y cifras de ejemplo. Nada de esto es real y nada se guarda.",
  demoNothingSaved: "Es la demostración, así que no se guardó nada.",

  welcomeBack: "Hola de nuevo,",
  shareRipple: "Comparte mi onda",
  rippleCopiedToast: "Enlace copiado. Cada persona que se una con él se suma a tu onda.",
  rippleHeroLine: "Tu bondad ha llegado",
  rippleHeroRings: (n) => (n === 1 ? "a 1 anillo" : `a ${n} anillos`),
  ringTileDesc: (n) =>
    n === 1 ? "se unieron con tu enlace o en persona" : n === 2 ? "llegaron a través de ellas" : "más lejos, a través de sus amistades",
  gameHeading: "Pásalo",
  gameBody: "Cada persona que se une con tu enlace, o recibe bondad de ti en persona, te hace avanzar. Enciende las cinco.",
  gameTiles: ["Primera chispa", "Círculo de tres", "Onda", "Ola", "Marea"],
  gameTileTarget: (n) => (n === 1 ? "1 persona" : `${n} personas`),
  gameLit: "Encendida",
  gameNextUp: "La siguiente",
  gameToGo: (n) => (n === 1 ? "Falta 1" : `Faltan ${n}`),
  gameProgress: (value, target) => `${value} de ${target}`,
  gameAllDone: "Las cinco encendidas. Gracias por llevar la bondad tan lejos.",
  gameCount: (n) => (n === 1 ? "persona en tu primer anillo" : "personas en tu primer anillo"),

  countriesHeading: "Dónde vive tu primer anillo",
  countriesCount: (n) => (n === 1 ? "1 país" : `${n} países`),
  countriesBody: "Según las personas que se unieron con tu enlace o recibieron bondad de ti en persona. Solo tú puedes verlo.",

  authLine1: "Únete para encender",
  authTag: "mil millones",
  authLine2: "de actos de bondad",
  authPhotoNote: "Global Kindness Season, del 1 de noviembre al 31 de enero",
  settingsEyebrow: "Ajustes de la cuenta",
  settingsLine1: "Tu cuenta,",
  settingsLine2: "a tu manera",
  settingsBody: "Tu nombre y país, tu correo, una contraseña, tus recordatorios y la app, todo en un solo lugar.",
  linkPillLabel: "Tu enlace",
  photoTag1: "Un enlace,",
  photoTag2: "muchas manos",
  nextStepsShort: "Tu próximo paso",
  stepOf: (i, n) => `Paso ${i} de ${n}`,
  allStepsDone: "Completaste los cuatro pasos. Sigue haciendo crecer tu onda.",
};

const COPY: Record<string, AccountCopy> = { en, es };

/** The account page's words in the reader's language, English when there's no translation yet. */
export function useAccountCopy(): { c: AccountCopy; lang: string; locale: string } {
  const { lang } = useLanguage();
  return { c: COPY[lang] ?? en, lang, locale: lang };
}
