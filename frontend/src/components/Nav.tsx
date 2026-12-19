import { NavLink } from "react-router-dom";
import {
  AccountsNavIcon,
  HistoryNavIcon,
  PublishNavIcon,
  QueueNavIcon,
} from "./Icons";

const links = [
  { to: "/", label: "Publicar", icon: PublishNavIcon },
  { to: "/fila", label: "Fila", icon: QueueNavIcon },
  { to: "/historico", label: "Histórico", icon: HistoryNavIcon },
  { to: "/credenciais", label: "Contas", icon: AccountsNavIcon },
];

export function Nav() {
  return (
    <nav className="nav" aria-label="Principal">
      {links.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          className={({ isActive }) => (isActive ? "active" : undefined)}
        >
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
