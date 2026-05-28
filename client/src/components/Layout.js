import {
  Activity,
  CalendarDays,
  ClipboardList,
  DoorOpen,
  LogOut,
  MapPinned,
  MoreHorizontal,
  Siren,
  Users,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../state/AuthContext.js";

const navItems = [
  { to: "/", label: "Панель", icon: Activity },
  { to: "/events", label: "Мероприятия", icon: CalendarDays },
  { to: "/incidents", label: "Инциденты", icon: Siren },
  { to: "/zones", label: "Зоны", icon: MapPinned },
  { to: "/personnel", label: "Персонал", icon: Users },
  { to: "/audit", label: "Аудит", icon: ClipboardList },
];

const titles = {
  "/": "Оперативная панель",
  "/events": "Мероприятия",
  "/incidents": "Инциденты",
  "/zones": "Зоны безопасности",
  "/personnel": "Персонал",
  "/audit": "Журнал аудита",
};

export default function Layout() {
  const auth = useAuth();
  const location = useLocation();
  const title = titles[location.pathname] || "Система безопасности";

  return (
    <div className="app-shell">
      <div className="sidebar-shell">
        <button
          className="sidebar-peek"
          type="button"
          title="Показать меню"
          aria-label="Показать меню"
        >
          <MoreHorizontal size={24} />
        </button>

        <aside className="sidebar">
          <div className="brand">
            <span>
              <strong>EventSecure</strong>
            </span>
          </div>

          <nav className="nav-list" aria-label="Основная навигация">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `nav-link${isActive ? " active" : ""}`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="user-panel">
            <div className="avatar">
              {auth.user?.username?.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <strong>{auth.user?.username}</strong>
              <small>{auth.user?.role}</small>
            </div>
            <button className="icon-button" title="Выйти" onClick={auth.logout}>
              <LogOut size={18} />
            </button>
          </div>
        </aside>
      </div>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Контроль внутренних и внешних событий</p>
            <h1>{title}</h1>
          </div>
          <div className="status-pill">
            <DoorOpen size={16} />
            <span>API подключен</span>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
