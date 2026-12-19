import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { processQueue } from "../api/client";
import { AlertIcon, ArrowRightIcon, BrandMark } from "./Icons";
import { Nav } from "./Nav";
import { NetworkIcon } from "./NetworkIcon";

export function Layout() {
  const [paused, setPaused] = useState(false);
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  useEffect(() => {
    let active = true;
    let timer: number;
    async function run() {
      try {
        await processQueue();
        setPaused(false);
      } catch {
        setPaused(true);
      }
      if (active) timer = window.setTimeout(run, 10000);
    }
    timer = window.setTimeout(run, 500);
    return () => {
      active = false;
      window.clearTimeout(timer);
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
          <span>Fila indisponível no momento. Tentando reconectar…</span>
        </p>
      )}

      <div className="page-stage" key={pathname}>
        <Outlet />
      </div>

      <Nav />
    </div>
  );
}
