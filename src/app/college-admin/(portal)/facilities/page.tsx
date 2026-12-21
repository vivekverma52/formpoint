import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { LoadError } from "../../ui";
import { FacilitiesEditor } from "./FacilitiesEditor";
import { HighlightsEditor } from "./HighlightsEditor";

export const metadata = { title: "Facilities & highlights" };

interface FacilityDto { facilityCode: string; detail: string | null }

export default async function FacilitiesPage() {
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const [facilities, highlightsRaw] = await Promise.all([
    collegeAdminGet<FacilityDto[]>("autofill", `/colleges/${id}/facilities`, token),
    collegeAdminGet<{ highlights: string }>("autofill", `/colleges/${id}/highlights`, token),
  ]);
  // GET /colleges/{id}/highlights returns the raw jsonb column as a JSON *string*, not an array — parse it.
  let highlights: string[] = [];
  if (highlightsRaw.ok) { try { highlights = JSON.parse(highlightsRaw.data.highlights); } catch { highlights = []; } }

  return (
    <>
      <h1 className="sr-only">Facilities & highlights</h1>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {!facilities.ok ? <LoadError message={facilities.message} /> : (
          <FacilitiesEditor institutionId={id} initial={facilities.data.map((f) => ({ facilityCode: f.facilityCode, detail: f.detail ?? "" }))} />
        )}
        {!highlightsRaw.ok ? <LoadError message={highlightsRaw.message} /> : <HighlightsEditor institutionId={id} initial={highlights} />}
      </div>
    </>
  );
}
