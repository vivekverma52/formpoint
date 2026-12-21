import type { Metadata } from "next";
import { Breadcrumbs, Container, PageHeader } from "@/components/ui";
import styles from "./privacy.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How FormPoint collects, uses and protects your data across formpoint.in and the FormPoint Autofill browser extension.",
  alternates: { canonical: "/privacy" },
  robots: { index: true, follow: true },
};

const LAST_UPDATED = "22 December 2026";

/** A single static legal page, deliberately not CMS-driven (unlike /news) --
 * this content changes rarely and needs to stay exactly as reviewed, not
 * editable ad hoc from the ops console. */
export default function PrivacyPolicyPage() {
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Privacy Policy" }]} />
      <PageHeader
        eyebrow={`Last updated ${LAST_UPDATED}`}
        title="Privacy Policy"
        description="This policy covers formpoint.in, the FormPoint mobile experience, and the FormPoint Autofill browser extension."
      />
      <article className={styles.article} style={{ maxWidth: "70ch", display: "grid", gap: 28, lineHeight: 1.7, marginBottom: 48 }}>
        <section>
          <h2>1. Who we are</h2>
          <p>
            FormPoint helps students in India discover colleges and courses, check entrance-exam cutoffs and
            scholarships, and apply to multiple institutions through one saved profile instead of retyping the same
            details on every exam portal. This policy explains what information we collect to do that, how we use
            it, and the choices you have.
          </p>
        </section>

        <section>
          <h2>2. Information we collect</h2>
          <p>We collect information you give us directly when you create and complete your FormPoint profile, including:</p>
          <ul>
            <li><b>Identity details:</b> full name, date of birth, gender, category/caste category, nationality, religion and minority status (where applicable to an exam's eligibility rules).</li>
            <li><b>Contact details:</b> email address and phone number.</li>
            <li><b>Address:</b> permanent and correspondence address, city, state and pincode.</li>
            <li><b>Academic details:</b> school/college history, marks and percentages, and entrance-exam scores you add.</li>
            <li><b>Financial details:</b> annual family income, where an exam or scholarship requires it for eligibility.</li>
            <li><b>Identity and government-ID numbers:</b> PAN and similar documents you choose to add, stored to help pre-fill official forms. We never ask for or store your Aadhaar number, OTPs, passwords, or payment card details through autofill — our browser extension is built to actively refuse to fill those fields even if a form asks for them.</li>
            <li><b>Documents:</b> photographs, signatures and certificates you upload for use on application forms.</li>
            <li><b>Account credentials:</b> your password is stored only as a secure one-way hash; our systems never see or store it in plain text. Signed-in sessions use short-lived authentication tokens instead of your password.</li>
          </ul>
          <p>
            We also collect limited technical information automatically, such as device identifiers and basic usage
            events (for example, which pages you visit on formpoint.in), to keep the service working reliably and to
            improve it.
          </p>
        </section>

        <section>
          <h2>3. How the FormPoint Autofill browser extension works</h2>
          <p>
            The extension only acts on a page when you click its icon. At that point it reads your saved FormPoint
            profile from our backend and fills in the form fields on the open, supported exam-portal page that match
            your profile — name, date of birth, address, academic marks, and similar fields. It:
          </p>
          <ul>
            <li>never runs automatically in the background or reads any tab you haven't clicked the icon on;</li>
            <li>never fills password, OTP, CAPTCHA, UPI/card, PIN or DigiLocker fields, by design;</li>
            <li>never submits a form on your behalf — you always review and submit it yourself;</li>
            <li>only talks to the FormPoint backend and the specific exam portals it supports, never any other site.</li>
          </ul>
        </section>

        <section>
          <h2>4. How we use your information</h2>
          <p>We use the information above to:</p>
          <ul>
            <li>create and maintain your profile so you can apply without re-entering the same details on every portal;</li>
            <li>match you to colleges, courses, scholarships and exams you're likely eligible for;</li>
            <li>fill in and help you submit official application forms on your behalf, at your request;</li>
            <li>send you relevant updates (exam deadlines, shortlisted college recommendations, scholarship matches) — you can opt out of non-essential emails at any time;</li>
            <li>detect and prevent fraud, abuse, and security issues;</li>
            <li>improve FormPoint's own features based on aggregated, de-identified usage patterns.</li>
          </ul>
          <p>We do not use your data to determine your creditworthiness or for lending, and we do not use it for anything unrelated to the purposes above.</p>
        </section>

        <section>
          <h2>5. Who we share information with</h2>
          <p>We do not sell your personal information. We share it only where necessary to provide the service you asked for:</p>
          <ul>
            <li><b>Partner colleges/institutions:</b> only the details needed to process an application you submit to that specific college, and only once you submit it.</li>
            <li><b>Government exam portals:</b> only when you use FormPoint to fill and submit a form on that official portal — the portal operator is a separate, independent party once the form is submitted there.</li>
            <li><b>Payment processors:</b> for application or service fees you choose to pay through FormPoint; we do not store your card/UPI details ourselves.</li>
            <li><b>Service providers:</b> infrastructure and communication providers (hosting, email/SMS delivery) who process data only on our instructions and under confidentiality obligations.</li>
            <li><b>Legal requirements:</b> if required by law, court order, or to protect the rights, safety or property of FormPoint or others.</li>
          </ul>
        </section>

        <section>
          <h2>6. How we protect your information</h2>
          <p>
            Sensitive profile fields are encrypted at rest. Access to student data is restricted to systems and staff
            roles that need it to operate the service, and administrative actions on student data are logged. No
            method of storage or transmission is perfectly secure, but we work to protect your information using
            industry-standard practices.
          </p>
        </section>

        <section>
          <h2>7. Your choices and rights</h2>
          <p>
            You can view and update most of your profile directly from your account. You can request a copy of your
            data, ask us to correct it, or request deletion of your account and associated data at any time from
            within your account settings or by contacting us (below). We'll action deletion requests subject to any
            records we're legally required to keep.
          </p>
        </section>

        <section>
          <h2>8. Students under 18</h2>
          <p>
            Many entrance exams are taken by students under 18. Where a feature requires it, we ask for a parent or
            guardian's consent before linking a minor's account to a parent, and parents can request removal of their
            child's data by contacting us.
          </p>
        </section>

        <section>
          <h2>9. Changes to this policy</h2>
          <p>
            We may update this policy from time to time. If we make material changes, we'll update the "last
            updated" date above and, where appropriate, notify you directly.
          </p>
        </section>

        <section>
          <h2>10. Contact us</h2>
          <p>
            Questions about this policy or your data? Write to us at{" "}
            <a href="mailto:info@formpoint.in">info@formpoint.in</a>.
          </p>
        </section>
      </article>
    </Container>
  );
}
