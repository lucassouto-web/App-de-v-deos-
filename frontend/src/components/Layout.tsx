import { Outlet } from "react-router-dom";
import { Nav } from "./Nav";

export function Layout() {
  return (
    <div className="app-shell">
      <header>
        <div className="brand">
          Pulse<span>Post</span>
        </div>
        <p className="hero-line">
          Um upload. Todas as redes. Rápido e direto.
        </p>
      </header>
      <Outlet />
      <Nav />
    </div>
  );
}
