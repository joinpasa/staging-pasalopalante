import AudiencePage from "@/components/redesign/involve/audience/AudiencePage";

/**
 * Municipalities and civic leaders (Dec 2026 redesign, local only): the shared audience template in its own colour, photo and proof.
 * The GoHighLevel form (id, fields, validation, submit target) is unchanged; see components/redesign/involve/audiences.ts.
 */
export default function MunicipalitiesPage() {
  return <AudiencePage audience="municipalities" />;
}
