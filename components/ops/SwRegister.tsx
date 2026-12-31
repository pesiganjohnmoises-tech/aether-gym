"use client";

import { useEffect } from "react";

export default function SwRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/ops-sw.js", { scope: "/ops/" }).catch((err) => {
      console.error("Ops service worker registration failed:", err);
    });
  }, []);
  return null;
}
