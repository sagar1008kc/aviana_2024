import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { analyticsConfigured } from "@/lib/analytics";

export const metadata: Metadata = { title: "Terms & Privacy", description: "Terms of use, privacy and disclaimers for Avianaa." };

const UPDATED = "December 15, 2026";
const CONTACT = "info.drsk0@gmail.com";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="space-y-2">
      <h2 id={`${id}-h`} className="text-2xl font-bold">{title}</h2>
      <div className="space-y-2 leading-relaxed text-ink-soft">{children}</div>
    </section>
  );
}

export default function LegalPage() {
  return (
    <article className="mx-auto max-w-3xl">
      <PageTitle eyebrow="Avianaa" title="Terms & Privacy">
        <p>Last updated: {UPDATED}</p>
      </PageTitle>

      <div className="card-flat space-y-8 p-5 sm:p-8">
        <Section id="about" title="1. About these terms">
          <p>Avianaa (the &ldquo;Site&rdquo;) is operated by Aviana Creation (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the Site you agree to these terms. If you do not agree, please do not use the Site.</p>
          <p>The Site is made for children to use with the permission and guidance of a parent, guardian or teacher. A parent or guardian accepts these terms on behalf of a child and is responsible for the child&apos;s use of the Site.</p>
        </Section>

        <Section id="disclaimer" title="2. Educational content only">
          <p>Everything on the Site, including lessons, quizzes, games, life-skills activities and stories, is general information for learning practice and entertainment. It is not medical, psychological, safety, legal, financial or other professional advice, and it does not replace a teacher, counselor, doctor or other qualified professional.</p>
          <p>If you are worried about a child&apos;s health, safety or wellbeing, contact a qualified professional. In an emergency, call your local emergency number (911 in the U.S.).</p>
          <p>Levels, scores, badges and certificates are for practice and motivation only. They are not official assessments, grades, transcripts, accredited qualifications or school placements. The Site is not affiliated with, approved by or endorsed by any school, district, state or government body.</p>
        </Section>

        <Section id="privacy" title="3. Privacy">
          <p><strong>Information stored on your device.</strong> At present, learning progress, certificates, scores, diary entries and settings are saved in your browser on your device. You can download a backup or delete this information at any time from the <Link className="link" href="/settings/">Settings</Link> page, or by clearing your browser&apos;s data.</p>
          <p><strong>Personal information.</strong> Children should not enter personal details such as full names, addresses, phone numbers, school names or photos. The optional name for certificates can be a first name or nickname.</p>
          <p><strong>Technical information.</strong> Like most websites, our hosting and service providers may automatically process technical information, such as IP address, browser type and pages requested, to deliver, secure and maintain the Site.</p>
          {analyticsConfigured() && <p><strong>Anonymous visit statistics.</strong> We use Umami, a privacy-focused analytics service, to count visits and see which pages, games and lessons are used, so we can improve them. It uses no cookies and no advertising, and it does not store IP addresses. It records the page, the date and time, roughly where the visit came from (country, region and city), the type of device, browser and screen, the website that linked here, how long the visit lasted, and simple in-game actions such as &ldquo;game opened&rdquo;, &ldquo;level finished&rdquo; or &ldquo;story finished&rdquo;. Names and anything typed by a child are never sent. Browsers set to &ldquo;Do Not Track&rdquo; are not counted, and a grown-up can switch it off for a device on the <Link className="link" href="/settings/#privacy">Settings</Link> page.</p>}
          <p><strong>Other websites and services.</strong> Some pages link to third parties, such as Amazon and YouTube. Their own terms and privacy policies apply, and we are not responsible for their content or practices.</p>
          <p><strong>Changes.</strong> If we add features that collect or store personal information, such as accounts, we will update this page before those features go live and, where the law requires, obtain a parent&apos;s or guardian&apos;s consent before collecting personal information from a child.</p>
        </Section>

        <Section id="products" title="4. Books, products and links">
          <p>The Site may show or link to books and other products, including our own. Purchases are made with the third-party seller under its terms. Product descriptions and availability can change without notice.</p>
        </Section>

        <Section id="use" title="5. Using the Site">
          <p>Please use the Site only for personal, non-commercial learning. Do not misuse it, try to disrupt or gain unauthorized access to it, or copy, scrape, resell or redistribute its content.</p>
        </Section>

        <Section id="ip" title="6. Our content">
          <p>The Site&apos;s content, including text, questions, illustrations, characters, logos and the Avianaa and Aviana Creation names, belongs to Aviana Creation or its licensors and is protected by copyright and trademark laws. Except for printing your own certificates and pages for personal use, you may not copy or reuse it without our written permission.</p>
        </Section>

        <Section id="changes" title="7. Changes to the Site and these terms">
          <p>We may change, add, suspend or remove any part of the Site at any time, including adding new features or paid options. We may also update these terms. The &ldquo;Last updated&rdquo; date shows the latest version, and continuing to use the Site after an update means you accept the updated terms.</p>
        </Section>

        <Section id="warranty" title="8. No warranty">
          <p>The Site is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the fullest extent permitted by law, we make no warranties of any kind, express or implied, including that the Site will be accurate, complete, uninterrupted, error-free or fit for a particular purpose, or that information saved on your device will not be lost.</p>
        </Section>

        <Section id="liability" title="9. Limitation of liability">
          <p>To the fullest extent permitted by law, Aviana Creation and its owners, creators and partners are not liable for any indirect, incidental, special, consequential or punitive damages, or for any loss of data, arising from or related to the Site or its content. Our total liability for any claim relating to the Site is limited to the amount you paid us to use the Site in the 12 months before the claim, if any. Some places do not allow certain limits, so some of these limits may not apply to you.</p>
        </Section>

        <Section id="contact" title="10. Contact">
          <p>Questions about these terms or privacy? Email <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
        </Section>
      </div>
    </article>
  );
}
