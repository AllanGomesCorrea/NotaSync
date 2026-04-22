"use client";

import { useEffect, type ReactNode } from "react";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

export const isGoogleAuthEnabled = !!GOOGLE_CLIENT_ID;

export function GoogleOAuthWrapper({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!isGoogleAuthEnabled) return;
    if (document.getElementById("google-gsi-script")) return;

    const script = document.createElement("script");
    script.id = "google-gsi-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    document.head.appendChild(script);
  }, []);

  return <>{children}</>;
}
