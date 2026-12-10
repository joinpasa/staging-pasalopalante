import ambassadorsPhoto from "@/assets/getinvolved-build-1.jpg";
import championsPhoto from "@/assets/getinvolved-door-3.jpg";

export type WayKey = "individuals" | "ambassadors" | "organizations" | "champions";

export interface Way {
  key: WayKey;
  color: string;
  ink: "navy" | "white";
  media: { kind: "video"; name: string } | { kind: "img"; src: string; srcSet?: string; position?: string };
}

/** The four ways to take part (the homepage's "four ways"), each with its own colour field and real media. */
export const WAYS: Way[] = [
  { key: "individuals", color: "#00a3e0", ink: "navy", media: { kind: "video", name: "umbrella" } },
  { key: "ambassadors", color: "#fdb813", ink: "navy", media: { kind: "img", src: ambassadorsPhoto, position: "50% 35%" } },
  {
    key: "organizations",
    color: "#d81b60",
    ink: "white",
    media: { kind: "img", src: "/involve/img/meal-card-800.webp", srcSet: "/involve/img/meal-card-800.webp 800w, /involve/img/meal-card-1400.webp 1400w", position: "30% 45%" },
  },
  { key: "champions", color: "#f37023", ink: "navy", media: { kind: "img", src: championsPhoto, position: "40% 40%" } },
];
