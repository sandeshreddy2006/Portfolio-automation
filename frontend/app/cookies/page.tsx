import type { Metadata } from "next";
import Link from "next/link";
import CookieControls from "../cookie-controls";
import LegalPage, { CONTACT_EMAIL } from "../legal-page";
import styles from "../legal.module.css";

export const metadata: Metadata = {
  title: "Cookie Policy | Portfolabs",
  description: "See which cookies Portfolabs uses and manage your cookie settings.",
};

const cookies = [
  { name: "portfolabs_cookie_preference", purpose: "Remembers your optional-cookie choice; it never controls sign-in.", duration: "180 days" },
  { name: "portfolabs_session", purpose: "Keeps you signed in to your Portfolabs account.", duration: "7 days" },
  { name: "portfolabs_challenge", purpose: "Connects an email verification, password setup, or account deletion step to your browser.", duration: "10 minutes" },
  { name: "portfolabs_oauth", purpose: "Protects the request when you sign in with or connect Google.", duration: "10 minutes" },
];

export default function CookiesPage() {
  return (
    <LegalPage current="/cookies" title="Cookie Policy" updated="22 November 2026">
      <p>Portfolabs uses essential cookies when you sign in, verify your email, or use account security features. These cookies are separate from optional-cookie preferences. You do not need to accept optional cookies to create an account, sign in, or manage a portfolio. Blocking essential cookies in your browser may prevent these features from working.</p>
      <CookieControls settings />

      <h2>Cookies we use</h2>
      <p>On our production site, the three sign-in cookie names below begin with <code>__Host-</code>. They are restricted to the site that set them and sent over HTTPS.</p>
      <dl className={styles.cookieList}>
        {cookies.map(({ name, purpose, duration }) => (
          <div key={name}>
            <dt><code>{name}</code></dt>
            <dd>{purpose} Expires after {duration}.</dd>
          </div>
        ))}
      </dl>

      <h2>Your optional-cookie choice</h2>
      <p>We remember either choice for up to 180 days using a preference cookie and browser local storage. Declining leaves optional cookies off and does not sign you out. You can change your preference here at any time. Earlier acceptance of essential cookies is not treated as optional-cookie consent. Clearing site data resets your preference.</p>

      <h2>Analytics and third-party services</h2>
      <p>Portfolabs doesn’t currently set advertising or analytics cookies, whichever option you choose. If we introduce new optional-cookie purposes or providers, we will update this policy and ask for a new choice before enabling them. If you choose to continue with Google, Google may use its own cookies while you are on its website. <a href="https://policies.google.com/technologies/cookies">Read Google’s cookie policy</a>.</p>

      <h2>Questions</h2>
      <p>See our <Link href="/privacy">Privacy Policy</Link> for how we handle your data, or email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
    </LegalPage>
  );
}
