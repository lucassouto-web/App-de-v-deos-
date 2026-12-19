import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { onQueueRunRequested, processQueue } from "../api/client";
import { AlertIcon, ArrowRightIcon, BrandMark } from "./Icons";
import { Nav } from "./Nav";
import { NetworkIcon } from "./NetworkIcon";

const IDLE_MS = 10_000;
const MAX_BACKOFF_MS = 120_000;

export function Layout() {
  const [paused, setPaused] = useState<string | null>(null);
  const { pathname } = useLocation();
  const isHome = pathname === "/";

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
      <header className={`masthead${isHome ? " masthead-home" : ""}`}>
        <div className="masthead-bar">
          <Link to="/" className="brand-lockup" aria-label="PulsePost — Início">
            <BrandMark size={isHome ? 44 : 36} />
            <div className="brand-text">
              <span className="brand">
                Pulse<span>Post</span>
              </span>
              {!isHome && (
                <span className="brand-sub">Estúdio de publicação</span>
              )}
            </div>
          </Link>

          <div className="masthead-actions">
            <Link to="/perfil" className="btn btn-secondary header-cta">
              Perfil
            </Link>
            {isHome ? (
              <Link to="/credenciais" className="btn btn-secondary header-cta">
                Minhas contas
              </Link>
            ) : (
              <Link to="/" className="btn btn-secondary header-cta">
                Novo vídeo
                <ArrowRightIcon />
              </Link>
            )}
          </div>
        </div>

        {isHome && (
          <div className="hero-stage">
            <div className="hero-copy">
              <h1 className="hero-title">
                Um vídeo, <span>três redes.</span>
              </h1>
              <p className="hero-line">
                Envie uma vez e publique direto no YouTube, Instagram e TikTok
                com login oficial.
              </p>
            </div>
            <div className="hero-platforms" aria-label="Plataformas suportadas">
              <div className="platform-chip">
                <NetworkIcon network="youtube" size="xs" />
                <span>YouTube</span>
              </div>
              <div className="platform-chip">
                <NetworkIcon network="instagram" size="xs" />
                <span>Instagram</span>
              </div>
              <div className="platform-chip">
                <NetworkIcon network="tiktok" size="xs" />
                <span>TikTok</span>
              </div>
            </div>
          </div>
        )}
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
        <Outlet />
      </div>

      <footer className="app-footer">
        <Link to="/perfil">Perfil</Link>
        <span aria-hidden="true">·</span>
        <Link to="/privacidade">Privacidade</Link>
        <span aria-hidden="true">·</span>
        <Link to="/termos">Termos de Uso</Link>
      </footer>

      <Nav />
    </div>
  );
}
