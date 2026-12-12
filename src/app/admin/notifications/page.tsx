import Link from "next/link";
import { adminGet, adminSession, qs } from "@/lib/admin";
import { CheckedForm } from "../CheckedForm";
import { TEMPLATE_CATEGORIES, TEMPLATE_CHANNELS, TEMPLATE_LANGUAGES, templateFormValues, templateVariables } from "../fields";
import { columnsOf, DataTable, Facts, Flash, LoadError, OpButton, rowsOf } from "../ui";
import s from "../admin.module.css";

export const metadata = { title: "Notification templates" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Row = Record<string, unknown>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
const BODY_KEYS = ["body", "bodyTemplate", "content", "template"];
const text = (r: Row, keys: string[]) => { for (const k of keys) if (typeof r[k] === "string") return r[k] as string; return ""; };
const pretty = (c: string) => c.charAt(0) + c.slice(1).toLowerCase().replace(/_/g, " ");

/**
 * GET /admin/notifications/templates?code=&channel=, POST (always a new DRAFT version, never an in-place edit),
 * POST /templates/{id}/approve (only APPROVED templates are ever sent). Approve lives in the review panel so a
 * template is read before it goes live.
 */
export default async function TemplatesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const code = one(sp.code).toUpperCase().replace(/[^A-Z0-9_]/g, "").slice(0, 64);
  const channel = TEMPLATE_CHANNELS.includes(one(sp.channel)) ? one(sp.channel) : "";
  const view = one(sp.view), from = one(sp.from);
  const { token } = await adminSession();
  const back = "/admin/notifications";
  const res = await adminGet<unknown>("notification", `${back}/templates${qs({ code, channel })}`, token);
  const rows = res.ok ? rowsOf(res.data) : [];
  const idOf = (r: Row) => String(r.id ?? r.templateId ?? "");
  const here = (extra: Record<string, string | undefined>) => `${back}${qs({ code, channel, ...extra })}`;

  const reviewing = view ? rows.find((r) => idOf(r) === view) : undefined;
  const source = from ? rows.find((r) => idOf(r) === from) : undefined;
  const values = source ? templateFormValues(source) : { channel: "EMAIL", language: "en", category: "TRANSACTIONAL" };
  const v = (k: string) => (values as Record<string, string>)[k] ?? "";
  // Only a DRAFT can be approved; APPROVED and older (e.g. superseded) versions are read-only.
  const isDraft = (r: Row) => String(r.status ?? "").toUpperCase() === "DRAFT";

  return (
    <>
      <div className={s.title}>
        <div><h1>Notification templates</h1><p>The wording of every email and in-app message. Saving makes a new draft; only approved versions are sent.</p></div>
        <Link href={`${back}#new`} className={s.btn} style={{ display: "inline-flex", alignItems: "center" }}>New template</Link>
      </div>
      <Flash sp={sp} />

      {reviewing && (
        <section className={s.card} aria-labelledby="review-title">
          <div className={s.title}>
            <h2 id="review-title">Review {text(reviewing, ["code", "templateCode"]) || "template"}</h2>
            <Link href={here({})} className={s.rowLink}>Close</Link>
          </div>
          <Facts data={Object.fromEntries(Object.entries(reviewing).filter(([k]) => !BODY_KEYS.includes(k) && k !== "subject"))} />
          <div>
            <p className={s.note} style={{ fontWeight: 600 }}>Subject</p>
            <p style={{ margin: "2px 0 10px" }}>{text(reviewing, ["subject", "title"]) || "—"}</p>
            <p className={s.note} style={{ fontWeight: 600 }}>Body</p>
            <pre style={{ margin: "4px 0 0", padding: 12, borderRadius: 10, background: "var(--panel-2)", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 13, maxHeight: 360, overflow: "auto" }}>
              {text(reviewing, BODY_KEYS) || "—"}
            </pre>
          </div>
          <p className={s.note}>
            Variables: {templateVariables(`${text(reviewing, ["subject", "title"])} ${text(reviewing, BODY_KEYS)}`).map((x) => `{{${x}}}`).join(", ") || "none"}.
            Every sender must pass these, or the send is blocked and logged as a render error.
          </p>
          <div className={s.toolbar}>
            {isDraft(reviewing) && <OpButton op="template.approve" back={back} fields={{ id: idOf(reviewing) }} tone="primary">Approve this version</OpButton>}
            <Link href={`${here({ from: idOf(reviewing) })}#new`} className={s.op}>Start a new version from this</Link>
          </div>
        </section>
      )}

      <section className={s.card}>
        <form className={s.toolbar} action={back} method="get" role="search">
          <input name="code" placeholder="Code, e.g. APPLICATION_SUBMITTED" defaultValue={code} aria-label="Template code" />
          <select name="channel" defaultValue={channel} aria-label="Channel">
            <option value="">All channels</option>
            {TEMPLATE_CHANNELS.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}
          </select>
          <button type="submit">Filter</button>
          {(code || channel) && <Link href={back}>Clear</Link>}
        </form>
        {!res.ok ? <LoadError message={res.message} /> : (
          <DataTable rows={rows} empty={code || channel ? "No templates match." : "No templates yet."}
            columns={columnsOf(rows, ["code", "channel", "language", "version", "status", "subject"], ["id", "templateId", ...BODY_KEYS, "dltTemplateId"], 6)}
            actions={(r) => idOf(r) ? (
              <Link href={here({ view: idOf(r) })} className={s.op} data-tone={isDraft(r) ? "primary" : undefined}>{isDraft(r) ? "Review & approve" : "View"}</Link>
            ) : null} />
        )}
      </section>

      <section className={s.card} id="new">
        <h2>{source ? `New version of ${v("code")}` : "New template"}</h2>
        <p className={s.note}>
          Put variables in double braces, e.g. <code>{"{{studentName}}"}</code>. Saving creates a draft version: whatever is approved now keeps
          sending until you approve this one. SMS, WhatsApp and push have no provider yet, so their sends are logged as suppressed.
        </p>
        <CheckedForm check="template" key={from || "blank"}>
          <input type="hidden" name="op" value="template.create" />
          <input type="hidden" name="back" value={back} />
          <label>Code<input name="code" required pattern="[A-Z][A-Z0-9_]{1,63}" defaultValue={v("code")} placeholder="APPLICATION_SUBMITTED" /></label>
          <label>Channel
            <select name="channel" required defaultValue={v("channel")}>
              {TEMPLATE_CHANNELS.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}
            </select>
          </label>
          <label>Language
            <select name="language" required defaultValue={v("language")}>
              {TEMPLATE_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </label>
          <label>Category
            <select name="category" required defaultValue={v("category")}>
              {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}
            </select>
          </label>
          <label data-wide>Subject or title (email, push, in-app)<input name="subject" maxLength={200} defaultValue={v("subject")} placeholder="Your application to {{collegeName}} is submitted" /></label>
          <label data-wide>Body<textarea name="body" required maxLength={20000} data-code defaultValue={v("body")} /></label>
          <label>DLT template ID (SMS only)<input name="dltTemplateId" inputMode="numeric" pattern="\d{10,25}" defaultValue={v("dltTemplateId")} /></label>
          <button type="submit" className={s.btn}>Save as draft</button>
        </CheckedForm>
      </section>
    </>
  );
}
