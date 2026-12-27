"use client";

export default function PrivacySettingsButton({ locale }: { locale: "sk" | "en" }) {
  return (
    <button
      type="button"
      className="underline underline-offset-2 hover:text-green-500"
      onClick={() => window.dispatchEvent(new Event("open-privacy-settings"))}
    >
      {locale === "en" ? "Privacy settings" : "Nastavenia súkromia"}
    </button>
  );
}
