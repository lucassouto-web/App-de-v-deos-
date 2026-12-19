import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { processQueue } from "../api/client";
import { Nav } from "./Nav";

export function Layout() {
  const [paused, setPaused] = useState(false);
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
      <header className="item-head">
        <div>
          <div className="brand">
            Pulse<span>Post</span>
          </div>
          <p className="hero-line">Um vídeo, três redes.</p>
        </div>
        <Link to="/perfil" className="btn btn-secondary">
          Perfil
        </Link>
      </header>
      {paused && (
        <p className="toast error" role="alert">
          Fila indisponível. Tentando reconectar…
        </p>
      )}
      <Outlet />
      <footer className="app-footer">
        <Link to="/privacidade">Privacidade</Link>
        <span aria-hidden="true">·</span>
        <Link to="/termos">Termos de Uso</Link>
      </footer>
      <Nav />
    </div>
  );
}
