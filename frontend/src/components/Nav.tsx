import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Publicar" },
  { to: "/fila", label: "Fila" },
  { to: "/historico", label: "Histórico" },
  { to: "/credenciais", label: "Contas" },
];

export function Nav() {
  return (
    <nav className="nav" aria-label="Principal">
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.to === "/"}
          className={({ isActive }) => (isActive ? "active" : undefined)}
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}
