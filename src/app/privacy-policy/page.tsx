import type { Metadata } from "next";
import { CONTACT_EMAIL, LEGAL_LAST_UPDATED, SITE_OPERATOR } from "@/lib/legal";
import { JsonLd } from "@/components/seo/json-ld";
import { pageSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/site";

const TITLE = "Privacy Policy";
const DESCRIPTION = `What information ${SITE_OPERATOR} collects from readers and members, how it is used, and how to have it removed.`;

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, pathname: "/privacy-policy" });

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-foreground-muted">
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <JsonLd data={pageSchema({ name: TITLE, description: DESCRIPTION, pathname: "/privacy-policy" })} />
      <h1 className="mb-2 text-2xl font-bold text-foreground">Privacy Policy</h1>
      <p className="mb-8 text-xs text-foreground-subtle">
        Last updated: {LEGAL_LAST_UPDATED}
      </p>

      <div className="flex flex-col gap-8">
        <Section title="Overview">
          <p>
            This policy explains what information {SITE_OPERATOR}
            (&quot;we&quot;, &quot;us&quot;) collects when you use this site,
            how it&apos;s used, and the choices you have. By using the site,
            you agree to the practices described here.
          </p>
        </Section>

        <Section title="Information we collect">
          <p>
            <strong className="text-foreground">Usage data.</strong> Standard
            technical data such as pages visited, referring site, device/
            browser type, and approximate country. Cloudflare Web Analytics counts
            visits for us without cookies and without tracking you across sites.
          </p>
          <p>
            <strong className="text-foreground">Google Analytics.</strong> It uses cookies (their names start with
            &quot;_ga&quot;) to show us which pages get read and how people find the site. In Europe and the UK it
            loads only if you allow it. Everywhere, it stays off if your browser sends the Global Privacy Control
            signal, and you can turn it on or off under &quot;Cookie settings&quot; at the bottom of any page. We have
            turned off its advertising features.
          </p>
          <p>
            <strong className="text-foreground">Local storage &amp; cookies.</strong>{" "}
            We use your browser&apos;s local storage to remember preferences
            such as light/dark theme and, if you are not signed in, the games you follow. If you
            sign in, we set one cookie that keeps you signed in for 30 days.
          </p>
          <p>
            <strong className="text-foreground">Accounts.</strong> Signing in is optional and uses
            Google. We store only the account number Google gives us, so we can recognize you next
            time. We do not store your Google name, email address or photo.
          </p>
          <p>
            <strong className="text-foreground">What you post.</strong> Your public name, bio,
            platforms, followed games, points, comments and game reviews are visible to everyone. Votes, reports
            and the members you follow are stored with your account. Tips are seen only by our
            team, unless we publish a story from one, which then credits your public name.
          </p>
          <p>
            <strong className="text-foreground">Notifications.</strong> If you turn on notifications for a device, we
            store the address your browser gives us for sending them. For story alerts we also store which games you want
            to hear about and your time zone, without linking them to your account. We count how many alerts are sent and
            opened, not who opened them. All of it goes when you turn notifications off, and the address for replies also
            goes when you delete your account.
          </p>
          <p>
            <strong className="text-foreground">AI moderation.</strong> An AI reads new comments, reviews and tips to
            check them, and may reply to comments in public.
          </p>
        </Section>

        <Section title="Cookies & advertising">
          <p>
            We may work with third-party advertising partners, including
            Google. Google and its partners may use cookies (such as the
            DoubleClick DART cookie) to serve ads based on your visits to
            this site and other sites on the internet. You can opt out of
            personalized advertising by visiting Google&apos;s{" "}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-accent hover:text-accent-hover"
            >
              Ads Settings
            </a>
            .
          </p>
        </Section>

        <Section title="Third-party services">
          <p>
            We use third-party services to run the site, including Cloudflare for hosting
            and storing accounts and comments, Google for signing in and counting visits, a game database (RAWG) whose pictures
            your browser loads directly, and (optionally)
            advertising providers. These services may process
            data on our behalf under their own privacy policies.
          </p>
        </Section>

        <Section title="Children's privacy">
          <p>
            This site is not directed at children under 13, and we do not
            knowingly collect personal information from children under 13.
          </p>
        </Section>

        <Section title="Your choices">
          <ul className="list-disc space-y-1 pl-5">
            <li>Turn Google Analytics on or off under &quot;Cookie settings&quot; at the bottom of any page.</li>
            <li>Clear local storage/cookies via your browser settings to reset preferences.</li>
            <li>Edit your profile or delete any comment at any time.</li>
            <li>Delete your account on the account page. That removes your profile, comments, reviews, votes and tips from our database at once.</li>
            <li>Opt out of personalized ads via Google Ads Settings (linked above).</li>
          </ul>
        </Section>

        <Section title="Changes to this policy">
          <p>
            We may update this policy from time to time. The &quot;Last
            updated&quot; date above reflects the most recent revision.
            Continued use of the site after a change constitutes acceptance
            of the updated policy.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions about this policy? Email{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-accent hover:text-accent-hover"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </Section>
      </div>
    </div>
  );
}
