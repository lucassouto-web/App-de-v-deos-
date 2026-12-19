import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { onQueueRunRequested, processQueue } from "../api/client";
import { Nav } from "./Nav";

const IDLE_MS = 10_000;
const MAX_BACKOFF_MS = 120_000;

export function Layout() {
  const [paused, setPaused] = useState<string | null>(null);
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
          Fila pausada; o PulsePost tenta de novo sozinho. Motivo: {paused}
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
