import { redirect } from "next/navigation";
import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { uploadMediaAction } from "../../actions";
import { Flash, LoadError, OpButton } from "../../ui";
import s from "../../college-admin.module.css";

export const metadata = { title: "Media" };

interface MediaItem { mediaId: string; type: "LOGO" | "PHOTO" | "BROCHURE" | "VIDEO"; url: string; sortOrder: number }

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** /colleges/{id}/media[/type/{mediaId}/file]. Multiple uploads per type are just repeat submissions — the gallery below accumulates every one, sorted by sortOrder. */
export default async function CollegeMediaPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const res = await collegeAdminGet<MediaItem[]>("autofill", `/colleges/${id}/media`, token);
  const back = "/college-admin/media";

  async function upload(fd: FormData) {
    "use server";
    const type = String(fd.get("type") ?? "");
    const sortOrder = Number(fd.get("sortOrder") ?? 0) || 0;
    const file = fd.get("file");
    const url = String(fd.get("url") ?? "").trim();
    const result = await uploadMediaAction(id, type, sortOrder, file instanceof File ? file : null, url || null);
    redirect(`${back}?${result.ok ? "done" : "error"}=${encodeURIComponent(result.message)}`);
  }

  return (
    <>
      <div className={s.title}><div><h1>Media</h1><p>Logo, photos, brochure and video — shown on your college's page. Images and PDFs are checked against their real file content, not just the filename.</p></div></div>
      <Flash sp={sp} />

      <div className={s.card}>
        <h2>Add media</h2>
        <form action={upload} className={s.form}>
          <label>Type
            <select name="type" required defaultValue="PHOTO">
              <option value="LOGO">Logo</option>
              <option value="PHOTO">Photo</option>
              <option value="BROCHURE">Brochure (PDF)</option>
              <option value="VIDEO">Video</option>
            </select>
          </label>
          <label>File (image/PDF — or leave empty for a video URL below)<input name="file" type="file" accept="image/png,image/jpeg,application/pdf,video/mp4" /></label>
          <label>Video URL (YouTube etc. — only for Video)<input name="url" type="url" placeholder="https://" /></label>
          <label>Sort order<input name="sortOrder" type="number" defaultValue={0} min={0} /></label>
          <button type="submit" className={s.btn}>Upload</button>
        </form>
      </div>

      {!res.ok ? <LoadError message={res.message} /> : res.data.length === 0 ? (
        <p className={s.empty}>No media uploaded yet.</p>
      ) : (
        <div className={s.mediaGrid}>
          {res.data.slice().sort((a, b) => a.sortOrder - b.sortOrder).map((m) => (
            <div key={m.mediaId} className={s.mediaCard}>
              <div className={s.mediaThumb}>
                {m.type === "BROCHURE" ? <span>PDF</span>
                  : m.type === "VIDEO" && !m.url.startsWith("/colleges/") ? <span>Video link</span>
                  : <img src={m.url.startsWith("/colleges/") ? `/api${m.url}` : m.url} alt={m.type} loading="lazy" />}
              </div>
              <div className={s.mediaMeta}>
                <span>{m.type} · #{m.sortOrder}</span>
                <OpButton op="media.delete" back={back} fields={{ institutionId: id, mediaId: m.mediaId }} tone="danger">Delete</OpButton>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
