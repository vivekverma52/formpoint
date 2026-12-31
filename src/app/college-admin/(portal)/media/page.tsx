import { FileText, ImageIcon, PlayCircle, Upload } from "lucide-react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EmptyBlock } from "@/components/console/kit";
import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { Flash, LoadError, OpButton } from "../../ui";
import { UploadMediaForm } from "./UploadMediaForm";

export const metadata = { title: "Photos & media" };

interface MediaItem { mediaId: string; type: "LOGO" | "PHOTO" | "BROCHURE" | "VIDEO"; url: string; sortOrder: number }

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const TYPE_LABEL: Record<MediaItem["type"], string> = { LOGO: "Logo", PHOTO: "Photo", BROCHURE: "Brochure", VIDEO: "Video" };
/** Files the service stores come back as a /colleges/… path (served through the /api proxy); links stay as they are. */
const srcOf = (url: string) => (url.startsWith("/colleges/") ? `/api${url}` : url);

/** /colleges/{id}/media[/type/{mediaId}/file]. Multiple uploads per type are just repeat submissions — the gallery below accumulates every one, sorted by sortOrder. */
export default async function CollegeMediaPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const res = await collegeAdminGet<MediaItem[]>("autofill", `/colleges/${id}/media`, token);
  const back = "/college-admin/media";

  const items = res.ok ? res.data.slice().sort((a, b) => a.sortOrder - b.sortOrder) : [];

  return (
    <>
      <h1 className="sr-only">Photos & media</h1>
      <Flash sp={sp} />

      <div className="grid items-start gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <SectionCard icon={<Upload />} title="Add media" description="Images and PDFs are checked against their real file content, not just the file name.">
          <UploadMediaForm institutionId={id} />
        </SectionCard>

        <SectionCard icon={<ImageIcon />} tone="violet" title="Your media" delay={0.14}
          description={res.ok ? `${items.length} item${items.length === 1 ? "" : "s"}, in the order students see them` : undefined}>
          {!res.ok ? <LoadError message={res.message} /> : items.length === 0 ? (
            <EmptyBlock icon={<ImageIcon />} title="No media yet">Upload your logo and a few campus photos so students recognise your college.</EmptyBlock>
          ) : (
            <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 2xl:grid-cols-4">
              {items.map((m) => (
                <li key={m.mediaId} className="group overflow-hidden rounded-xl border border-border bg-background/50 transition-colors hover:border-primary/40">
                  <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-muted">
                    {m.type === "BROCHURE" ? (
                      <a href={srcOf(m.url)} target="_blank" rel="noopener noreferrer" className="grid justify-items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
                        <FileText className="size-8" aria-hidden /> Open PDF
                      </a>
                    ) : m.type === "VIDEO" && !m.url.startsWith("/colleges/") ? (
                      <a href={m.url} target="_blank" rel="noopener noreferrer" className="grid justify-items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
                        <PlayCircle className="size-8" aria-hidden /> Watch video
                      </a>
                    ) : m.type === "VIDEO" ? (
                      // An uploaded (not embedded-URL) video was previously rendered with <img>, which
                      // just shows a broken image icon -- real <video> playback instead.
                      <video src={srcOf(m.url)} controls preload="metadata" className="size-full object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- served through the API proxy at its stored size
                      <img src={srcOf(m.url)} alt={`${TYPE_LABEL[m.type]} ${m.sortOrder}`} loading="lazy"
                        className={m.type === "LOGO" ? "max-h-[70%] max-w-[70%] object-contain" : "size-full object-cover transition-transform duration-500 group-hover:scale-105"} />
                    )}
                    <span className="absolute top-2 left-2 rounded-full bg-card/90 px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur">{TYPE_LABEL[m.type]}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="text-xs text-muted-foreground tabular-nums">Position {m.sortOrder}</span>
                    <OpButton op="media.delete" back={back} fields={{ institutionId: id, mediaId: m.mediaId }} tone="danger">Delete</OpButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </>
  );
}
