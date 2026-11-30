// src/lib/createFormsGroups.js
const T = (af, en) => ({ af, en });

export const GROUP_CATS = [
  { value: "safety", icon: "🛡️", af: "Veiligheid", en: "Safety & watch" },
  { value: "buysell", icon: "🛒", af: "Koop & Verkoop", en: "Buy & Sell" },
  { value: "jobs", icon: "💼", af: "Werk", en: "Jobs" },
  { value: "church", icon: "⛪", af: "Kerk", en: "Church" },
  { value: "sport", icon: "⚽", af: "Sport & skole", en: "Sports & schools" },
  { value: "business", icon: "🤝", af: "Besigheid", en: "Business" },
  { value: "events", icon: "📅", af: "Gebeurtenisse", en: "Events" },
  { value: "farming", icon: "🌾", af: "Boerdery", en: "Farming" },
  { value: "other", icon: "💬", af: "Ander", en: "Other" },
];

export const GROUP_LANGS = [
  { value: "af", af: "Afrikaans", en: "Afrikaans" },
  { value: "en", af: "Engels", en: "English" },
  { value: "both", af: "Albei", en: "Both" },
];

// Tidy a pasted link: add https, drop ?tracking and trailing slash
export function cleanInviteUrl(raw) {
  let u = String(raw || "").trim().split(/\s+/)[0] || "";
  if (!u) return "";
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  u = u.replace(/^http:\/\//i, "https://").replace("://www.whatsapp.com", "://whatsapp.com");
  return u.split("?")[0].split("#")[0].replace(/\/+$/, "");
}

const LINK_OK =
  /^https:\/\/(chat\.whatsapp\.com\/[A-Za-z0-9]{15,30}|whatsapp\.com\/channel\/[A-Za-z0-9]{10,40})$/;

export const isInviteUrl = (raw) => LINK_OK.test(cleanInviteUrl(raw));

export const GROUP_FORMS = {
  group: {
    icon: "👥",
    table: "whatsapp_groups",
    bucket: null,
    mine: null,
    live: false,
    seeHref: "/groups",
    title: T("Plaas jou WhatsApp-groep", "Add your WhatsApp group"),
    intro: T(
      "Gratis. Ons keur dit gou goed, dan kan almal in Brandfort jou groep vind.",
      "Free. We approve it quickly, then everyone in Brandfort can find your group."
    ),
    rules: T(
      "Net vir groepe waarvan jy 'n admin is. Die skakel word openbaar, so moenie private groepe plaas nie.",
      "Only for groups you admin. The link becomes public, so don't add private groups."
    ),
    fields: [
      {
        name: "group_name",
        kind: "text",
        required: true,
        max: 60,
        label: T("Groep se naam", "Group name"),
        placeholder: T("bv. Brandfort Buurtwag", "e.g. Brandfort Neighbourhood Watch"),
      },
      {
        name: "category",
        kind: "chips",
        default: "other",
        options: GROUP_CATS,
        label: T("Waarvoor is die groep?", "What is the group for?"),
      },
      {
        name: "purpose",
        kind: "textarea",
        required: true,
        max: 200,
        label: T("Vertel mense kortliks waaroor dit gaan", "Tell people briefly what it's for"),
        placeholder: T(
          "bv. Waarskuwings en nuus oor veiligheid in die dorp",
          "e.g. Safety alerts and news for the town"
        ),
      },
      {
        name: "language",
        kind: "chips",
        default: "both",
        options: GROUP_LANGS,
        label: T("Taal", "Language"),
      },
      {
        name: "rules",
        kind: "textarea",
        max: 300,
        label: T("Groepreëls (opsioneel)", "Group rules (optional)"),
        placeholder: T("bv. Geen spam, geen politiek", "e.g. No spam, no politics"),
      },
      {
        name: "invite_url",
        kind: "text",
        required: true,
        max: 120,
        label: T("Uitnodigingskakel", "Invite link"),
        placeholder: "https://chat.whatsapp.com/...",
        hint: T(
          "In WhatsApp: Groepinligting, Nooi via skakel, Kopieer skakel.",
          "In WhatsApp: Group info, Invite via link, Copy link."
        ),
      },
      {
        name: "consent",
        kind: "chips",
        required: true,
        options: [
          {
            value: "yes",
            icon: "✅",
            af: "Ja, ek is 'n admin en die skakel mag openbaar wees",
            en: "Yes, I'm an admin and the link may be public",
          },
        ],
        label: T("Bevestig dat jy 'n admin is", "Confirm you're an admin"),
      },
      {
        name: "name",
        kind: "text",
        required: true,
        max: 40,
        label: T("Jou naam (groep-admin)", "Your name (group admin)"),
        hint: T("Gebruik jou regte naam.", "Please use your real name."),
      },
    ],
    validate: (v, lang) => {
      if ((v.group_name || "").trim().length < 3)
        return T("Die groep se naam is te kort.", "The group name is too short.")[lang];
      if ((v.purpose || "").trim().length < 10)
        return T(
          "Vertel mense asseblief ietsie meer oor die groep (minstens 10 karakters).",
          "Please tell people a bit more about the group (at least 10 characters)."
        )[lang];
      if (!isInviteUrl(v.invite_url))
        return T(
          "Dit lyk nie soos 'n WhatsApp-uitnodigingskakel nie. Dit begin gewoonlik met chat.whatsapp.com/",
          "That doesn't look like a WhatsApp invite link. It usually starts with chat.whatsapp.com/"
        )[lang];
      if ((v.name || "").trim().length < 2)
        return T("Jou naam is te kort.", "Your name is too short.")[lang];
      return null;
    },
    build: (v) => ({
      name: v.group_name.trim(),
      category: v.category,
      purpose: v.purpose.trim(),
      language: v.language,
      rules: (v.rules || "").trim() || null,
      invite_url: cleanInviteUrl(v.invite_url),
      consent_public: v.consent === "yes",
      admin_name: v.name.trim(),
    }),
  },
};
