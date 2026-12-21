import { escapeHtml } from "./ops.ts";

/**
 * The email someone gets the moment they first pre-register on /meditation-day, in the language they signed up in.
 *
 * (21 Dec 2026, Simone: "make sure we send the email to anyone who signs up automatically. So this will replace the
 * old email ... MAKE SURE THE YOUTUBE LINK IS IN THE EMAIL") On the day it is the live-links email: our YouTube link
 * as a big button and written out in full, with the times. Its words follow the clock when it is sent: before our
 * broadcast (Heartfulness's own live link too), while we are live, and afterwards (the recording, same link).
 * Sent through the site's own email queue, so it doesn't depend on HighLevel. Used by meditation-register.
 */

const SITE = "https://pasalopalante.com";
const PAGE = `${SITE}/meditation-day`;
const ASSETS = "https://passkindnessforward.com/email";
const LOGO = "https://partners.passkindnessforward.com/hub/kf-logo-2x.png";
const QUESTIONS = "socials@passkindnessforward.com";
const NAVY = "#0e234b";
const INK = "#33415e";
const MUTED = "#6b7790";

/** our broadcast on YouTube: live, then the recording at the same address */
const OUR_LIVE = "https://www.youtube.com/live/ZqMITlgRJIM";
/** Heartfulness's own stream, on until ours begins */
const HEARTFULNESS_LIVE = "https://www.youtube.com/live/KHdQ2b-SuMU";
/** 14:30 UTC = 10:30 AM Puerto Rico = 8:00 PM India */
const START = Date.UTC(2026, 11, 21, 14, 30);
/** after this the email speaks of the recording (the site keeps the player on top until then too) */
const LIVE_UNTIL = Date.UTC(2026, 11, 21, 15, 30);

type Phase = "before" | "live" | "after";

const FOLLOW: { handle: string; url: string }[] = [
  { handle: "@passkindnessforward", url: "https://www.instagram.com/passkindnessforward/" },
  { handle: "@joinpasa", url: "https://www.instagram.com/joinpasa/" },
  { handle: "@te.amo_pr", url: "https://www.instagram.com/te.amo_pr/" },
];

const WORDS = {
  en: {
    subject: {
      before: "Your live link for United Nations World Meditation Day",
      live: "We're live now: United Nations World Meditation Day",
      after: "Watch United Nations World Meditation Day with Daaji",
    },
    preheader: {
      before: "Monday 21 December, live on YouTube with Daaji of Heartfulness. Here's your link.",
      live: "We're live on YouTube right now with Daaji of Heartfulness. Here's your link.",
      after: "The whole broadcast with Daaji of Heartfulness is on YouTube. Here's your link.",
    },
    kicker: "United Nations World Meditation Day · Monday 21 December",
    title: {
      before: (n: string) => `Here's your live link, ${n}`,
      live: (n: string) => `We're live now, ${n}`,
      after: (n: string) => `Here's the recording, ${n}`,
    },
    body: {
      before:
        "Thank you for pre-registering. On Monday 21 December we sit together with Daaji of Heartfulness for a free 20-minute guided meditation, live on YouTube. Millions of people around the world will pause with us.",
      live: "Thank you for signing up. We're live on YouTube right now with Daaji of Heartfulness, for a free 20-minute guided meditation. Join us, there's still time.",
      after:
        "Thank you for signing up. Our broadcast with Daaji of Heartfulness has finished, and the whole guided meditation is on YouTube for you to watch whenever you like.",
    },
    button: { before: "Join our live on YouTube", live: "Join the live now", after: "Watch the recording" },
    linkLabel: "Our YouTube link:",
    heartfulness: "Until we begin, Heartfulness is live on their own channel:",
    when: "When",
    times: [
      ["8:00 PM", "India (IST)"],
      ["9:30 AM", "New York (EST)"],
      ["10:30 AM", "Puerto Rico (AST)"],
      ["2:30 PM", "UK"],
    ],
    askTitle: "One small ask",
    ask: "Forward this email to 3 people who could use 20 minutes of calm, or share",
    follow: "Follow along",
    why: "You're receiving this because you pre-registered for United Nations World Meditation Day on pasalopalante.com.",
    questions: "Questions? Write to us at",
    org: "Kindness Forward · Pásalo Pa'lante, an initiative of Te Amo PR",
    hi: (n: string) => `Hi ${n},`,
    sign: "With love,\nThe Kindness Forward team",
  },
  es: {
    subject: {
      before: "Tu enlace en vivo para el Día Mundial de la Meditación de las Naciones Unidas",
      live: "Estamos en vivo: Día Mundial de la Meditación de las Naciones Unidas",
      after: "Mira el Día Mundial de la Meditación de las Naciones Unidas con Daaji",
    },
    preheader: {
      before: "Lunes 21 de diciembre, en vivo en YouTube con Daaji de Heartfulness. Aquí tienes tu enlace.",
      live: "Estamos en vivo en YouTube ahora mismo con Daaji de Heartfulness. Aquí tienes tu enlace.",
      after: "Toda la transmisión con Daaji de Heartfulness está en YouTube. Aquí tienes tu enlace.",
    },
    kicker: "Día Mundial de la Meditación de las Naciones Unidas · Lunes 21 de diciembre",
    title: {
      before: (n: string) => `Aquí tienes tu enlace en vivo, ${n}`,
      live: (n: string) => `Estamos en vivo, ${n}`,
      after: (n: string) => `Aquí tienes la grabación, ${n}`,
    },
    body: {
      before:
        "Gracias por preinscribirte. El lunes 21 de diciembre nos sentamos juntos con Daaji de Heartfulness para una meditación guiada gratuita de 20 minutos, en vivo en YouTube. Millones de personas en todo el mundo harán esta pausa con nosotros.",
      live: "Gracias por inscribirte. Estamos en vivo en YouTube ahora mismo con Daaji de Heartfulness, en una meditación guiada gratuita de 20 minutos. Únete, todavía estás a tiempo.",
      after:
        "Gracias por inscribirte. Nuestra transmisión con Daaji de Heartfulness ya terminó, y la meditación guiada completa está en YouTube para que la veas cuando quieras.",
    },
    button: { before: "Ver nuestra transmisión en YouTube", live: "Únete a la transmisión", after: "Ver la grabación" },
    linkLabel: "Nuestro enlace de YouTube:",
    heartfulness: "Hasta que empecemos, Heartfulness está en vivo en su propio canal:",
    when: "Cuándo",
    times: [
      ["8:00 p. m.", "India (IST)"],
      ["9:30 a. m.", "Nueva York (EST)"],
      ["10:30 a. m.", "Puerto Rico (AST)"],
      ["2:30 p. m.", "Reino Unido"],
    ],
    askTitle: "Un pequeño favor",
    ask: "Reenvía este correo a 3 personas a quienes les vendrían bien 20 minutos de calma, o comparte",
    follow: "Síguenos",
    why: "Recibes este correo porque te preinscribiste para el Día Mundial de la Meditación de las Naciones Unidas en pasalopalante.com.",
    questions: "¿Preguntas? Escríbenos a",
    org: "Kindness Forward · Pásalo Pa'lante, una iniciativa de Te Amo PR",
    hi: (n: string) => `Hola, ${n}:`,
    sign: "Con cariño,\nEl equipo de Kindness Forward",
  },
};


function bar(height: number) {
  const cell = (c: string) => `<td width="25%" style="height:${height}px;line-height:${height}px;font-size:0;background:${c}">&nbsp;</td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cell("#00a3e0")}${cell("#d81b60")}${cell("#f37023")}${cell("#fdb813")}</tr></table>`;
}

export function meditationThanksEmail(o: { firstName: string; lang: string; reminders: boolean; whatsapp: boolean; now?: number }) {
  const w = o.lang === "es" ? WORDS.es : WORDS.en;
  const now = o.now ?? Date.now();
  const phase: Phase = now < START ? "before" : now < LIVE_UNTIL ? "live" : "after";
  const plainName = o.firstName.trim() || (o.lang === "es" ? "amigo" : "friend");
  const font = "font-family:Montserrat,'Segoe UI',Arial,Helvetica,sans-serif";
  const subject = w.subject[phase];
  const shortLink = OUR_LIVE.replace("https://www.", "");

  const times = w.times
    .map(
      ([t, place]) =>
        `<td width="50%" valign="top" style="padding:8px 6px"><div style="${font};font-size:22px;line-height:1.15;font-weight:800;color:${NAVY}">${t}</div><div style="${font};font-size:13px;line-height:1.4;font-weight:600;color:${INK}">${place}</div></td>`,
    )
    .reduce((rows: string[], cell, i) => {
      if (i % 2 === 0) rows.push(cell);
      else rows[rows.length - 1] += cell;
      return rows;
    }, [])
    .map((r) => `<tr>${r}</tr>`)
    .join("");

  const follow = FOLLOW.map(
    (f) =>
      `<a href="${f.url}" style="display:inline-block;margin:0 14px 8px 0;${font};font-size:14px;font-weight:700;color:${NAVY};text-decoration:none"><img src="${ASSETS}/icons/instagram.png" width="16" height="16" alt="" style="vertical-align:-3px;border:0;margin-right:6px">${f.handle}</a>`,
  ).join("");

  const whenBlock =
    phase === "after"
      ? ""
      : `<tr><td style="padding:22px 32px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#e3f5fc;border-radius:8px"><tr><td style="padding:14px 12px 10px">
<div style="${font};font-size:13px;font-weight:800;color:${NAVY};padding:0 6px 2px">${escapeHtml(w.when)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${times}</table>
</td></tr></table>
</td></tr>`;

  const heartfulnessBlock =
    phase === "before"
      ? `<tr><td style="padding:14px 32px 0">
<p style="margin:0;${font};font-size:14px;line-height:1.55;color:${INK}">${escapeHtml(w.heartfulness)} <a href="${HEARTFULNESS_LIVE}" style="color:#0086ba;font-weight:700">${HEARTFULNESS_LIVE.replace("https://www.", "")}</a></p>
</td></tr>`
      : "";

  const html = `<!doctype html>
<html lang="${o.lang === "es" ? "es" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#eef6fb">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(w.preheader[phase])}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef6fb"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden">
<tr><td>${bar(8)}</td></tr>
<tr><td style="padding:26px 32px 18px"><a href="${SITE}"><img src="${LOGO}" width="170" alt="Kindness Forward" style="display:block;width:170px;height:auto;border:0"></a></td></tr>
<tr><td style="padding:0 32px"><a href="${OUR_LIVE}"><img src="${ASSETS}/meditation-day-hero.jpg" width="536" alt="" style="display:block;width:100%;max-width:536px;height:auto;border:0;border-radius:8px"></a></td></tr>
<tr><td style="padding:26px 32px 0">
<span style="display:inline-block;background:${NAVY};color:#ffffff;${font};font-size:13px;font-weight:800;line-height:1.3;padding:6px 10px;border-radius:3px">${escapeHtml(w.kicker)}</span>
<h1 style="margin:16px 0 14px;${font};font-size:28px;line-height:1.2;font-weight:800;color:${NAVY}">${escapeHtml(w.title[phase](plainName))}</h1>
<p style="margin:0;${font};font-size:16px;line-height:1.6;color:${INK}">${escapeHtml(w.body[phase])}</p>
</td></tr>
<tr><td style="padding:22px 32px 0">
<a href="${OUR_LIVE}" style="display:inline-block;background:#d81b60;color:#ffffff;${font};font-size:17px;font-weight:800;text-decoration:none;padding:16px 28px;border-radius:6px">${escapeHtml(w.button[phase])}&nbsp;&rarr;</a>
<p style="margin:14px 0 0;${font};font-size:15px;line-height:1.5;color:${INK}">${escapeHtml(w.linkLabel)} <a href="${OUR_LIVE}" style="color:#0086ba;font-weight:800">${shortLink}</a></p>
</td></tr>
${heartfulnessBlock}
${whenBlock}
<tr><td style="padding:24px 32px 0">
<h2 style="margin:0 0 8px;${font};font-size:19px;line-height:1.3;font-weight:800;color:${NAVY}">${escapeHtml(w.askTitle)}</h2>
<p style="margin:0;${font};font-size:15px;line-height:1.55;color:${INK}">${escapeHtml(w.ask)} <a href="${PAGE}" style="color:#0086ba;font-weight:700">pasalopalante.com/meditation-day</a>.</p>
</td></tr>
<tr><td style="padding:24px 32px 0"><div style="border-top:1.5px solid #dcecf5"></div></td></tr>
<tr><td style="padding:18px 32px 4px">
<div style="${font};font-size:13px;font-weight:800;color:${NAVY};margin:0 0 10px">${escapeHtml(w.follow)}</div>
${follow}
<div style="${font};font-size:13px;font-weight:700;color:${NAVY};margin:2px 0 0">#PassKindnessForward</div>
</td></tr>
<tr><td style="padding:16px 32px 24px">
<p style="margin:0 0 6px;${font};font-size:12px;line-height:1.5;color:${MUTED}">${escapeHtml(w.why)}</p>
<p style="margin:0 0 6px;${font};font-size:12px;line-height:1.5;color:${MUTED}">${escapeHtml(w.questions)} <a href="mailto:${QUESTIONS}" style="color:${MUTED}">${QUESTIONS}</a></p>
<p style="margin:0;${font};font-size:12px;line-height:1.5;color:${MUTED}">${escapeHtml(w.org)}</p>
</td></tr>
<tr><td>${bar(6)}</td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    w.hi(plainName),
    "",
    w.body[phase],
    "",
    `${w.button[phase]}: ${OUR_LIVE}`,
    ...(phase === "before" ? [`${w.heartfulness} ${HEARTFULNESS_LIVE}`] : []),
    ...(phase === "after" ? [] : ["", `${w.when}: ${w.times.map(([t, p]) => `${t} ${p}`).join(" · ")}`]),
    "",
    `${w.askTitle}: ${w.ask} ${PAGE}`,
    "",
    w.sign,
    "",
    `${w.follow}: ${FOLLOW.map((f) => f.handle).join(", ")} · #PassKindnessForward`,
    w.why,
    `${w.questions} ${QUESTIONS}`,
  ].join("\n");

  return { subject, html, text };
}
