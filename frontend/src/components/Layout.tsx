import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  getPreferences,
  onQueueRunRequested,
  processQueue,
} from "../api/client";
import { AlertIcon, BrandMark } from "./Icons";
import { Nav } from "./Nav";
import { defaults } from "../types";
import { blankDraft } from "../studio";

const IDLE_MS = 10_000;
const MAX_BACKOFF_MS = 120_000;

export function Layout() {
  const [paused, setPaused] = useState<string | null>(null);
  const { pathname } = useLocation();
  const [draft, setDraft] = useState(blankDraft);
  const [pending, setPending] = useState(false);
  const [settings, setSettings] = useState(defaults);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState(false);
  useEffect(() => {
    let active = true;
    getPreferences()
      .then((p) => {
        if (active) setSettings(p);
      })
      .catch(() => {
        if (active) setSettingsError(true);
      })
      .finally(() => {
        if (active) setSettingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    let running = false;
    let requested = false;
    let failures = 0;
    let timer: number | undefined;
    function schedule(ms: number) {
      window.clearTimeout(timer);
      if (active) timer = window.setTimeout(run, ms);
    }
    // The hosted queue only advances while a visible tab calls it; a hidden tab
    // resumes on visibilitychange instead of being throttled mid-upload.
    async function run() {
      if (!active) return;
      if (running) {
        requested = true;
        return;
      }
      if (document.visibilityState === "hidden") return;
      running = true;
      requested = false;
      let delay = IDLE_MS;
      try {
        const result = await processQueue();
        failures = 0;
        if (active) setPaused(null);
        if (result?.more) delay = 1000;
      } catch (error) {
        failures++;
        delay = Math.min(IDLE_MS * 2 ** failures, MAX_BACKOFF_MS);
        if (active)
          setPaused(
            error instanceof Error ? error.message : "Fila indisponível.",
          );
      } finally {
        running = false;
      }
      schedule(requested ? 1000 : delay);
    }
    const resume = () => {
      if (document.visibilityState === "visible") void run();
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    const stopListening = onQueueRunRequested(() => void run());
    schedule(500);
    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      stopListening();
    };
  }, []);

  return (
    <div className="app-shell">
      <header className="masthead">
        <div className="masthead-bar">
          <Link to="/" className="brand-lockup" aria-label="PulsePost — Início">
            <BrandMark size={40} />
            <div className="brand-text">
              <span className="brand">
                Pulse<span>Post</span>
              </span>
            </div>
          </Link>
          <Nav />
          <Link
            to="/perfil"
            className="profile-link"
            aria-label="Perfil e configurações"
          >
            <span className="avatar">
              {settings.displayName ? (
                settings.displayName.slice(0, 1).toUpperCase()
              ) : (
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 8 0 0 1 16 0" />
                </svg>
              )}
            </span>
            <span>{settings.displayName || "Perfil"}</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </Link>
        </div>
      </header>

      {paused && (
        <p className="toast error banner-alert" role="alert">
          <AlertIcon />
          <span>
            Fila pausada; o PulsePost tenta de novo sozinho. Motivo: {paused}
          </span>
        </p>
      )}

      <div className="page-stage" key={pathname}>
        <Outlet
          context={{
            draft,
            setDraft,
            settings,
            setSettings,
            settingsLoading,
            settingsError,
            pending,
            setPending,
          }}
        />
      </div>

      <footer className="app-footer">
        <Link to="/perfil">Perfil</Link>
        <span aria-hidden="true">·</span>
        <Link to="/privacidade">Privacidade</Link>
        <span aria-hidden="true">·</span>
        <Link to="/termos">Termos de Uso</Link>
      </footer>
    </div>
  );
}
