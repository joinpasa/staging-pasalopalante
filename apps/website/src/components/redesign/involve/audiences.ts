import type { GHLFormAudience } from "@/components/GHLFormEmbed";
import type { RibbonTone } from "@/lib/ribbon";
import type { PartnerGroupKey } from "./partnerGroups";
import doorTwo from "@/assets/getinvolved-door-2.jpg";
import doorOne from "@/assets/getinvolved-door-1.jpg";
import educator from "@/assets/home/story-06.webp";
import carer from "@/assets/kindness-act.jpg";

export type AudienceKey = "schools" | "nonprofits" | "ambassadors" | "municipalities" | "companies" | "partners";

export interface AudienceConfig {
  key: AudienceKey;
  path: string;
  /** the audience's own colour (label, photo block, form field) */
  color: string;
  /** type colour on that field */
  ink: "navy" | "white";
  /** ribbon gradient that reads on the field */
  ribbon: RibbonTone;
  /** the steps ribbon just under the hero (white field): a different pair from the hero's */
  stepsRibbon: RibbonTone;
  /** photo on the right (or left) of the hero */
  photo: { src: string; srcSet?: string; position?: string; aspect: string };
  /** a short loop of real footage, if this audience has one */
  video?: { name: string; position?: string };
  /** hero photo on the left instead of the right */
  flip?: boolean;
  /** GoHighLevel survey: kept exactly as on the live site */
  formId: string;
  formAudience: GHLFormAudience;
  /** partner groups shown as proof (see partnerGroups.ts: groups fold the sheet's free-text categories together) */
  groups?: PartnerGroupKey[];
}

/**
 * The five audience pages plus the partner application, as one family: same template, each with its own colour,
 * real photo, ribbon and proof. Form ids are the live GoHighLevel surveys (never change them here).
 */
export const AUDIENCES: Record<AudienceKey, AudienceConfig> = {
  schools: {
    key: "schools",
    path: "/get-involved/schools",
    color: "#00a3e0",
    ink: "navy",
    ribbon: "sun",
    stepsRibbon: "ember",
    photo: { src: educator, position: "50% 30%", aspect: "4 / 5" },
    formId: "OqzUF77KFz5ITOzB1fqi",
    formAudience: "schools",
    groups: ["education"],
  },
  nonprofits: {
    key: "nonprofits",
    path: "/get-involved/nonprofits",
    color: "#d81b60",
    ink: "white",
    ribbon: "sun",
    stepsRibbon: "sky",
    photo: { src: carer, position: "60% 40%", aspect: "5 / 4" },
    flip: true,
    formId: "Edsaxkyfgv3WcWT0Ga9O",
    formAudience: "nonprofits",
    groups: ["nonprofits"],
  },
  ambassadors: {
    key: "ambassadors",
    path: "/get-involved/ambassadors",
    color: "#fdb813",
    ink: "navy",
    ribbon: "sky",
    stepsRibbon: "sunset",
    photo: { src: "/involve/img/ambassadors-900.webp", srcSet: "/involve/img/ambassadors-900.webp 900w, /involve/img/ambassadors-1600.webp 1600w", position: "78% 40%", aspect: "4 / 5" },
    formId: "xJ4tStNKJBn0QgQZb896",
    formAudience: "ambassadors",
  },
  municipalities: {
    key: "municipalities",
    path: "/get-involved/municipalities",
    color: "#39b54a",
    ink: "navy",
    ribbon: "sun",
    stepsRibbon: "sky",
    photo: { src: doorTwo, position: "50% 30%", aspect: "5 / 4" },
    video: { name: "naranjito", position: "50% 50%" },
    flip: true,
    formId: "zDSXQsaqkVRmj7xZ3WIT",
    formAudience: "municipalities",
    groups: ["municipalities"],
  },
  companies: {
    key: "companies",
    path: "/get-involved/companies",
    color: "#f37023",
    ink: "navy",
    ribbon: "sky",
    stepsRibbon: "sun",
    photo: { src: "/involve/img/companies-900.webp", srcSet: "/involve/img/companies-900.webp 900w, /involve/img/companies-1600.webp 1600w", position: "45% 40%", aspect: "5 / 4" },
    formId: "leYKa0jMyupZbzUjDi2v",
    formAudience: "companies",
    groups: ["companies"],
  },
  partners: {
    key: "partners",
    path: "/partners/apply",
    color: "#00b2a9",
    ink: "navy",
    ribbon: "ember",
    stepsRibbon: "sunset",
    photo: { src: doorOne, position: "50% 40%", aspect: "5 / 4" },
    formId: "Od6Vms5T0VCdams7JT9b",
    formAudience: "partners",
    groups: ["education", "nonprofits", "companies", "media"],
  },
};

/** The doors shown on the hub and at the foot of each audience page, in this order. */
export const DOOR_ORDER: AudienceKey[] = ["schools", "nonprofits", "companies", "municipalities", "ambassadors"];
