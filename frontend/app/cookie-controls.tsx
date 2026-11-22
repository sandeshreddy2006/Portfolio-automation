"use client";

import Link from "next/link";
import { useId, useSyncExternalStore } from "react";
import { acceptedCookiePreference, declinedCookiePreference, cookiePreferenceName, cookiePreferenceSeconds } from "@/lib/cookie-preference";

const changeEvent = "portfolabs-cookie-preference";
const storageKey = "portfolabs:optional-cookies:v1";
let memoryChoice: "allowed" | "declined" | undefined;

function preference() {
  const cookies = document.cookie.split(/;\s*/);
  if (cookies.includes(`${cookiePreferenceName}=${acceptedCookiePreference}`)) return "allowed";
  if (cookies.includes(`${cookiePreferenceName}=${declinedCookiePreference}`)) return "declined";
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (saved?.expires > Date.now() && (saved.choice === "allowed" || saved.choice === "declined")) return saved.choice as "allowed" | "declined";
  } catch { /* A choice can still be remembered for this visit. */ }
  return memoryChoice ?? "undecided";
}

function subscribe(notify: () => void) {
  window.addEventListener(changeEvent, notify);
  window.addEventListener("storage", notify);
  window.addEventListener("focus", notify);
  return () => {
    window.removeEventListener(changeEvent, notify);
    window.removeEventListener("storage", notify);
    window.removeEventListener("focus", notify);
  };
}

export function useCookiePreference() {
  return useSyncExternalStore(subscribe, preference, () => null);
}

export default function CookieControls({ settings = false }: { settings?: boolean }) {
  const current = useCookiePreference();
  const id = useId();

  function choose(allow: boolean) {
    const choice = allow ? "allowed" : "declined";
    memoryChoice = choice;
    // This preference never controls authentication or clears a session.
    document.cookie = `${cookiePreferenceName}=${allow ? acceptedCookiePreference : declinedCookiePreference}; Path=/; Max-Age=${cookiePreferenceSeconds}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ choice, expires: Date.now() + cookiePreferenceSeconds * 1000 }));
    } catch { /* Keep the in-memory preference when storage is unavailable. */ }
    window.dispatchEvent(new Event(changeEvent));
  }

  if (!settings && current !== "undecided") return null;

  return (
    <section className={settings ? "cookie-panel" : "cookie-panel cookie-panel-banner"} aria-labelledby={id}>
      <div className="cookie-panel-copy">
        <div className="cookie-heading"><span className="cookie-seal" aria-hidden="true">✳</span><span className="cookie-eyebrow">YOUR BROWSER. YOUR CHOICE.</span></div>
        <h2 id={id}>{settings ? "Your cookie preferences" : "A little privacy, by design."}</h2>
        <p>Essential cookies keep sign-in and account security working. They remain active when you use those features. Optional cookies are your choice.</p>
        <p>We currently use no analytics or advertising cookies. Accepting or declining below won’t affect sign-in. <Link href="/cookies">Read our Cookie Policy</Link></p>
        <div className="cookie-category"><span>Essential</span><strong>Always active for sign-in</strong></div>
        {settings && <p role="status" className="cookie-status">{current === "allowed" ? "Optional cookies accepted" : current === "declined" ? "Optional cookies declined" : current === "undecided" ? "Optional cookies off until you choose" : "Checking preference…"}</p>}
      </div>
      <div className="cookie-actions">
        <button type="button" className="cookie-button" disabled={current === null || (settings && current === "declined")} onClick={() => choose(false)}>Decline optional</button>
        <button type="button" className="cookie-button cookie-accept" disabled={current === null || (settings && current === "allowed")} onClick={() => choose(true)}>Accept optional</button>
      </div>
    </section>
  );
}
