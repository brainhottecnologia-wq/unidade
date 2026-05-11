import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const APP_VERSION = "2026-05-07-html-cache-guard-2";

const clearLegacyCaches = async () => {
  let hadLegacyCache = false;

  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    hadLegacyCache = hadLegacyCache || registrations.length > 0 || !!navigator.serviceWorker.controller;
    await Promise.all(registrations.map((r) => r.unregister()));
  }

  if ("caches" in window) {
    const names = await caches.keys();
    hadLegacyCache = hadLegacyCache || names.length > 0;
    await Promise.all(names.map((n) => caches.delete(n)));
  }

  return hadLegacyCache;
};

const reconcilePublishedVersion = async (hadLegacyCache: boolean) => {
  const storedVersion = localStorage.getItem("unidade-app-version");
  const reloadKey = `unidade-version-reload-${APP_VERSION}`;
  const alreadyReloaded = sessionStorage.getItem(reloadKey) === "true";

  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
    const remote = await res.json();
    const remoteVersion = String(remote?.version || APP_VERSION);

    if (!alreadyReloaded && (hadLegacyCache || remoteVersion !== APP_VERSION || storedVersion !== APP_VERSION)) {
      sessionStorage.setItem(reloadKey, "true");
      localStorage.setItem("unidade-app-version", APP_VERSION);
      window.location.replace(window.location.href);
      return true;
    }

    localStorage.setItem("unidade-app-version", APP_VERSION);
  } catch {
    if (!alreadyReloaded && (hadLegacyCache || storedVersion !== APP_VERSION)) {
      sessionStorage.setItem(reloadKey, "true");
      localStorage.setItem("unidade-app-version", APP_VERSION);
      window.location.replace(window.location.href);
      return true;
    }
  }

  localStorage.setItem("unidade-app-version", APP_VERSION);
  return false;
};

// Aguarda a limpeza de caches/service workers antes de montar o React,
// evitando que a interface antiga apareça enquanto a atualização é reconciliada.
const bootstrap = async () => {
  const hadLegacyCache = await clearLegacyCaches();
  const isReloading = await reconcilePublishedVersion(hadLegacyCache);

  if (!isReloading) {
    createRoot(document.getElementById("root")!).render(<App />);
  }
};

void bootstrap();
