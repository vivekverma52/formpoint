"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/shadcn/button";
import { Input, Select } from "@/components/shadcn/field";

/**
 * Uploads directly from the browser to the same-origin `/api/**` proxy, NOT a Server Action.
 * The previous version posted the file through a `"use server"` form action -- Next.js buffers
 * a Server Action's entire body in memory before it even reaches the function, capped at 1MB by
 * default, which is fine for the PHOTO/LOGO/BROCHURE types but hard-rejects any real video
 * before the request goes anywhere near the backend's own 10MB/VideoShrinker handling (caught
 * live: a real upload attempt 500'd with "Body exceeded 1 MB limit" before this existed). A
 * plain fetch to a Route Handler isn't subject to that Server-Actions-specific cap, and the
 * `/api/**` proxy already attaches the real session token the same way a Server Action would.
 *
 * <p>This form previously had no way to set `mediaKind` at all -- every video defaulted to
 * STANDARD, so an uploaded video could never appear in the public Shorts feed (`GET
 * /shorts/recommended` only shows `media_kind = 'REEL'`), no matter how successfully it
 * uploaded. Caught live: a real upload "succeeded" with nothing visibly wrong, then never
 * showed up on /shorts, because there was no way to have asked for REEL in the first place.
 */
export function UploadMediaForm({ institutionId }: { institutionId: string }) {
  const router = useRouter();
  const [type, setType] = useState("PHOTO");
  const [mediaKind, setMediaKind] = useState("STANDARD");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file");
    const url = String(fd.get("url") ?? "").trim();
    if ((!(file instanceof File) || file.size === 0) && !url) {
      setMessage({ ok: false, text: "Choose a file, or paste a video URL." });
      return;
    }
    if (mediaKind === "REEL" && (!(file instanceof File) || file.size === 0)) {
      setMessage({ ok: false, text: "A reel has to be an uploaded file, not a URL -- its length has to be verified from the real file." });
      return;
    }
    if (!(file instanceof File) || file.size === 0) fd.delete("file");
    if (!url) fd.delete("url");

    setPending(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/colleges/${encodeURIComponent(institutionId)}/media`, { method: "POST", body: fd });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ ok: false, text: body?.message ?? `Upload failed (${res.status}).` });
      } else {
        setMessage({ ok: true, text: mediaKind === "REEL" ? "Uploaded -- now showing publicly on /shorts." : "Uploaded." });
        form.reset();
        setType("PHOTO");
        setMediaKind("STANDARD");
        router.refresh();
      }
    } catch {
      setMessage({ ok: false, text: "The service couldn't be reached." });
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <Select label="Type" name="type" required value={type} onChange={(e) => { setType(e.target.value); if (e.target.value !== "VIDEO") setMediaKind("STANDARD"); }} options={[
        { value: "LOGO", label: "Logo" }, { value: "PHOTO", label: "Photo" },
        { value: "BROCHURE", label: "Brochure (PDF)" }, { value: "VIDEO", label: "Video" },
      ]} />
      {type === "VIDEO" && (
        <Select label="Kind" name="mediaKind" required value={mediaKind} onChange={(e) => setMediaKind(e.target.value)}
          hint={mediaKind === "REEL"
            ? "Public the moment it's uploaded, on the site's Shorts feed -- 60 seconds or shorter, uploaded file only (no URL), and requires an active partner agreement for this college."
            : "Shown only in your own college's gallery here, not the public Shorts feed."}
          options={[
            { value: "STANDARD", label: "Standard video (your gallery only)" },
            { value: "REEL", label: "Reel (public Shorts feed)" },
          ]} />
      )}
      <Input label="File" name="file" type="file" accept="image/png,image/jpeg,application/pdf,video/mp4" hint="PNG, JPG, PDF or MP4 -- large videos are compressed automatically to fit. For a YouTube video, leave this empty and paste the link below." />
      <Input label="Video link" name="url" type="url" placeholder="https://youtube.com/…" hint={mediaKind === "REEL" ? "Not available for a reel -- upload a file instead." : "Only for the Video type"} disabled={mediaKind === "REEL"} />
      <Input label="Position" name="sortOrder" type="number" defaultValue={0} min={0} hint="Lower numbers show first" />
      <Button type="submit" loading={pending} className="justify-self-start"><Upload aria-hidden /> {pending ? "Uploading…" : "Upload"}</Button>
      {message && <p className={message.ok ? "text-emerald-600" : "text-red-600"} role="status">{message.text}</p>}
    </form>
  );
}
