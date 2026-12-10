// TEMPORARY test page for the 3D globe (remove before committing).
import KindnessGlobe from "@/components/brand/KindnessGlobe";
import { useCountryCounts } from "@/components/home/data";

export default function GlobeLab() {
  const { data = [] } = useCountryCounts(true);
  return (
    <div style={{ background: "#fff6e0", minHeight: "100vh", padding: 40 }}>
      <p data-testid="count">{data.length} countries</p>
      <div style={{ width: 640, maxWidth: "100%", margin: "0 auto" }}>
        <KindnessGlobe countries={data} label="Countries where people have pledged" />
      </div>
    </div>
  );
}
