import { escapeHtml } from "./ops.ts";

/**
 * The thank-you email for a World Meditation Day pre-registration (Simone, 10 Dec 2026): sent once, the moment someone
 * pre-registers on /meditation-day for the first time, in the language they signed up in. It confirms the date and
 * times, and says what comes next: the livestream link, the special guests as we reveal them, more details, and promo
 * materials to share. Sent through the site's own email queue (like the Partners Hub welcome), so it doesn't depend
 * on HighLevel. Used by meditation-register.
 */

const SITE = "https://pasalopalante.com";
const PAGE = `${SITE}/meditation-day`;
const ASSETS = "https://passkindnessforward.com/email";
const LOGO = "https://partners.passkindnessforward.com/hub/kf-logo-2x.png";
const QUESTIONS = "socials@passkindnessforward.com";
const NAVY = "#0e234b";
const INK = "#33415e";
const MUTED = "#6b7790";

const FOLLOW: { handle: string; url: string }[] = [
  { handle: "@passkindnessforward", url: "https://www.instagram.com/passkindnessforward/" },
  { handle: "@joinpasa", url: "https://www.instagram.com/joinpasa/" },
  { handle: "@te.amo_pr", url: "https://www.instagram.com/te.amo_pr/" },
];

const WORDS = {
  en: {
    subject: "You're on the list for United Nations World Meditation Day, 21 December",
    preheader: "Monday 21 December, a live global broadcast with Daaji, Heartfulness and special guests.",
    kicker: "United Nations World Meditation Day · Monday 21 December",
    title: (n: string) => `You're on the list, ${n}`,
    body1:
      "Thank you for pre-registering. On Monday 21 December, millions of people around the world will pause together to meditate, pray or sit in silence, and you'll be one of them.",
    body2: "Daaji and Heartfulness will lead the live global broadcast, with special guests joining from around the world.",
    when: "When",
    times: [
      ["8:00 PM", "India (IST)"],
      ["9:30 AM", "New York (EST)"],
      ["10:30 AM", "Puerto Rico (AST)"],
      ["2:30 PM", "UK"],
    ],
    nextTitle: "What we'll send you",
    next: [
      "The livestream link, before the day",
      "Our special guests, as we reveal them, and more details about the broadcast",
      "Promo materials you can share to invite your friends, family and community",
    ],
    reminderEmail: "A reminder by email as the day gets close",
    reminderBoth: "A reminder by email and on WhatsApp as the day gets close",
    cta: "See the 21 December page",
    share: "Know someone who would love this? Forward this email, or share",
    follow: "Follow along",
    why: "You're receiving this because you pre-registered for United Nations World Meditation Day on pasalopalante.com.",
    questions: "Questions? Write to us at",
    org: "Kindness Forward · Pásalo Pa'lante, an initiative of Te Amo PR",
    hi: (n: string) => `Hi ${n},`,
    sign: "With love,\nThe Kindness Forward team",
  },
  es: {
    subject: "Ya tienes tu lugar para el Día Mundial de la Meditación de las Naciones Unidas, 21 de diciembre",
    preheader: "Lunes 21 de diciembre, una transmisión global en vivo con Daaji, Heartfulness e invitados especiales.",
    kicker: "Día Mundial de la Meditación de las Naciones Unidas · Lunes 21 de diciembre",
    title: (n: string) => `Ya tienes tu lugar, ${n}`,
    body1:
      "Gracias por preinscribirte. El lunes 21 de diciembre, millones de personas en todo el mundo harán una pausa juntas para meditar, orar o estar en silencio, y tú serás parte de ese momento.",
    body2: "Daaji y Heartfulness guiarán la transmisión global en vivo, con invitados especiales de todo el mundo.",
    when: "Cuándo",
    times: [
      ["8:00 p. m.", "India (IST)"],
      ["9:30 a. m.", "Nueva York (EST)"],
      ["10:30 a. m.", "Puerto Rico (AST)"],
      ["2:30 p. m.", "Reino Unido"],
    ],
    nextTitle: "Lo que te enviaremos",
    next: [
      "El enlace de la transmisión, antes del día",
      "Nuestros invitados especiales, a medida que los anunciemos, y más detalles de la transmisión",
      "Materiales promocionales para invitar a tu familia, tus amistades y tu comunidad",
    ],
    reminderEmail: "Un recordatorio por correo cuando se acerque el día",
    reminderBoth: "Un recordatorio por correo y por WhatsApp cuando se acerque el día",
    cta: "Ver la página del 21 de diciembre",
    share: "¿Conoces a alguien a quien le encantaría? Reenvía este correo o comparte",
    follow: "Síguenos",
    why: "Recibes este correo porque te preinscribiste para el Día Mundial de la Meditación de las Naciones Unidas en pasalopalante.com.",
    questions: "¿Preguntas? Escríbenos a",
    org: "Kindness Forward · Pásalo Pa'lante, una iniciativa de Te Amo PR",
    hi: (n: string) => `Hola, ${n}:`,
    sign: "Con cariño,\nEl equipo de Kindness Forward",
  },
};

/** the brand colours, one per point in the list */
const DOTS = ["#d81b60", "#f37023", "#fdb813", "#00a3e0"];

function bar(height: number) {
  const cell = (c: string) => `<td width="25%" style="height:${height}px;line-height:${height}px;font-size:0;background:${c}">&nbsp;</td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cell("#00a3e0")}${cell("#d81b60")}${cell("#f37023")}${cell("#fdb813")}</tr></table>`;
}

export function meditationThanksEmail(o: { firstName: string; lang: string; reminders: boolean; whatsapp: boolean }) {
  const w = o.lang === "es" ? WORDS.es : WORDS.en;
  const plainName = o.firstName.trim() || (o.lang === "es" ? "amigo" : "friend");
  const points = [...w.next];
  if (o.reminders) points.push(o.whatsapp ? w.reminderBoth : w.reminderEmail);
  const font = "font-family:Montserrat,'Segoe UI',Arial,Helvetica,sans-serif";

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

  const list = points
    .map(
      (t, i) =>
        `<tr><td width="22" valign="top" style="padding:7px 0 0"><div style="width:10px;height:10px;border-radius:5px;background:${DOTS[i % DOTS.length]}"></div></td><td style="${font};padding:2px 0 10px;font-size:15px;line-height:1.5;color:${INK}">${escapeHtml(t)}</td></tr>`,
    )
    .join("");

  const follow = FOLLOW.map(
    (f) =>
      `<a href="${f.url}" style="display:inline-block;margin:0 14px 8px 0;${font};font-size:14px;font-weight:700;color:${NAVY};text-decoration:none"><img src="${ASSETS}/icons/instagram.png" width="16" height="16" alt="" style="vertical-align:-3px;border:0;margin-right:6px">${f.handle}</a>`,
  ).join("");

  const html = `<!doctype html>
<html lang="${o.lang === "es" ? "es" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(w.subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#eef6fb">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(w.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef6fb"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden">
<tr><td>${bar(8)}</td></tr>
<tr><td style="padding:26px 32px 18px"><a href="${SITE}"><img src="${LOGO}" width="170" alt="Kindness Forward" style="display:block;width:170px;height:auto;border:0"></a></td></tr>
<tr><td style="padding:0 32px"><img src="${ASSETS}/meditation-day-hero.jpg" width="536" alt="" style="display:block;width:100%;max-width:536px;height:auto;border:0;border-radius:8px"></td></tr>
<tr><td style="padding:26px 32px 0">
<span style="display:inline-block;background:${NAVY};color:#ffffff;${font};font-size:13px;font-weight:800;line-height:1.3;padding:6px 10px;border-radius:3px">${escapeHtml(w.kicker)}</span>
<h1 style="margin:16px 0 14px;${font};font-size:28px;line-height:1.2;font-weight:800;color:${NAVY}">${escapeHtml(w.title(plainName))}</h1>
<p style="margin:0 0 12px;${font};font-size:16px;line-height:1.6;color:${INK}">${escapeHtml(w.body1)}</p>
<p style="margin:0;${font};font-size:16px;line-height:1.6;color:${INK}">${escapeHtml(w.body2)}</p>
</td></tr>
<tr><td style="padding:22px 32px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#e3f5fc;border-radius:8px"><tr><td style="padding:14px 12px 10px">
<div style="${font};font-size:13px;font-weight:800;color:${NAVY};padding:0 6px 2px">${escapeHtml(w.when)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${times}</table>
</td></tr></table>
</td></tr>
<tr><td style="padding:24px 32px 0">
<h2 style="margin:0 0 10px;${font};font-size:19px;line-height:1.3;font-weight:800;color:${NAVY}">${escapeHtml(w.nextTitle)}</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${list}</table>
</td></tr>
<tr><td style="padding:14px 32px 0">
<a href="${PAGE}" style="display:inline-block;background:#d81b60;color:#ffffff;${font};font-size:16px;font-weight:800;text-decoration:none;padding:15px 26px;border-radius:6px">${escapeHtml(w.cta)} &rarr;</a>
</td></tr>
<tr><td style="padding:18px 32px 0">
<p style="margin:0;${font};font-size:14px;line-height:1.55;color:${INK}">${escapeHtml(w.share)} <a href="${PAGE}" style="color:#0086ba;font-weight:700">pasalopalante.com/meditation-day</a>.</p>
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
    w.body1,
    w.body2,
    "",
    `${w.when}: ${w.times.map(([t, p]) => `${t} ${p}`).join(" · ")}`,
    "",
    `${w.nextTitle}:`,
    ...points.map((t) => `- ${t}`),
    "",
    `${w.cta}: ${PAGE}`,
    "",
    w.sign,
    "",
    `${w.follow}: ${FOLLOW.map((f) => f.handle).join(", ")} · #PassKindnessForward`,
    w.why,
    `${w.questions} ${QUESTIONS}`,
  ].join("\n");

  return { subject: w.subject, html, text };
}
