"use client";

import Giscus from "@giscus/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CONSENT_EVENT, CONSENT_KEY, type PrivacyConsent } from "./CookieConsent";

type Props = {
  locale: "sk" | "en";
  translationKey: string;
};

const THEME_CHANGE_EVENT = "adhd-theme-change";

function subscribeToTheme(callback: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export default function Comments({
  locale,
  translationKey,
}: Props) {
  const [allowed, setAllowed] = useState(false);
  const siteTheme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, () => "light" as const);
  useEffect(() => {
    const read = () => {
      try {
        const consent = JSON.parse(localStorage.getItem(CONSENT_KEY) || "{}") as Partial<PrivacyConsent>;
        setAllowed(consent.external === true);
      } catch { setAllowed(false); }
    };
    read();
    window.addEventListener(CONSENT_EVENT, read);
    return () => window.removeEventListener(CONSENT_EVENT, read);
  }, []);

  return (
    <div className="mt-14 pt-10 border-t border-[var(--border-color)]">
      {!allowed && (
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5 text-sm text-[var(--text-secondary)]">
          <p>{locale === "sk" ? "Komentáre poskytuje externá služba Giscus/GitHub, ktorá sa načíta až po vašom súhlase." : "Comments are provided by the external Giscus/GitHub service and load only after your consent."}</p>
          <button type="button" onClick={() => window.dispatchEvent(new Event("open-privacy-settings"))} className="mt-3 text-green-500 underline underline-offset-2">
            {locale === "sk" ? "Povoliť externé komentáre v nastaveniach" : "Allow external comments in settings"}
          </button>
        </div>
      )}
      {allowed && (
      <Giscus
        id={`comments-${translationKey}`}
        repo="KriskoAdam/adhdslovakia"
        repoId="R_kgDOSxLs9g"
        category="Comments"
        categoryId="DIC_kwDOSxLs9s4DGcgO"
        mapping="specific"
        term={translationKey}
        strict="0"
        reactionsEnabled="1"
        emitMetadata="0"
        inputPosition="bottom"
        theme={siteTheme}
        lang="en"
      />
      )}
    </div>
  );
}
