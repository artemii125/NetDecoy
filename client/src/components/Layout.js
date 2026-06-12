import {
  Activity,
  ClipboardList,
  LogOut,
  MoreHorizontal,
  Radar,
  ServerCog,
  ShieldAlert,
  Users,
  Workflow,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../state/AuthContext.js";

const navItems = [
  { to: "/", label: "Панель", icon: Activity },
  { to: "/services", label: "Приманки", icon: ServerCog },
  { to: "/attempts", label: "Попытки", icon: Radar },
  { to: "/alerts", label: "Алерты", icon: ShieldAlert },
  { to: "/rules", label: "Правила", icon: Workflow, show: (auth) => auth.canManage },
  { to: "/users", label: "Пользователи", icon: Users, show: (auth) => auth.canAdmin },
  { to: "/audit", label: "Аудит", icon: ClipboardList, show: (auth) => auth.canViewAudit },
];

const titles = {
  "/": "Панель",
  "/services": "Приманки",
  "/attempts": "Попытки соединений",
  "/alerts": "Алерты сканирования",
  "/rules": "Правила обнаружения",
  "/users": "Пользователи",
  "/audit": "Журнал аудита",
};

function resolveTitle(pathname) {
  const exact = titles[pathname];
  if (exact) {
    return exact;
  }

  if (pathname.startsWith("/services/")) {
    return "Приманка";
  }

  if (pathname.startsWith("/attempts/")) {
    return "Попытка соединения";
  }

  if (pathname.startsWith("/alerts/")) {
    return "Алерт";
  }

  return "NetDecoy";
}

export default function Layout() {
  const auth = useAuth();
  const location = useLocation();
  const title = resolveTitle(location.pathname);

  return (
    <div className="app-shell">
      <div className="sidebar-shell">
        <button
          className="sidebar-peek"
          type="button"
          title="Меню"
          aria-label="Меню"
        >
          <MoreHorizontal size={24} />
        </button>

        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">
              <Radar size={18} />
            </div>
            <div>
              <strong>NetDecoy</strong>
              <small>Сетевая приманка</small>
            </div>
          </div>

          <nav className="nav-list" aria-label="Основная навигация">
            {navItems
              .filter((item) => !item.show || item.show(auth))
              .map((item) => {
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
              {auth.user?.username?.slice(0, 1).toUpperCase() || "N"}
            </div>
            <div>
              <strong>{auth.user?.username}</strong>
              <small>{auth.user?.role}</small>
            </div>
            <button
              className="icon-button"
              title="Выйти"
              aria-label="Выйти"
              onClick={auth.logout}
            >
              <LogOut size={18} />
            </button>
          </div>
        </aside>
      </div>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Многопоточный анализ сети</p>
            <h1>{title}</h1>
          </div>
          <div className="status-pill">
            <ClipboardList size={16} />
            <span>API подключен</span>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
