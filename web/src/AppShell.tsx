import { ReactNode, useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { api } from "./api";
import { lobby } from "./live";
import { Ecg } from "./bits";
import { confirmDialog, Icon } from "./ui";

const NAV = [
  { to: "/", icon: "dashboard", label: "Dashboard", end: true },
  { to: "/appointments", icon: "calendar", label: "Appointments" },
  { to: "/doctors", icon: "stethoscope", label: "Doctors" },
  { to: "/employees", icon: "users", label: "Employees" },
  { to: "/prescriptions", icon: "rx", label: "Prescriptions" },
  { to: "/history", icon: "history", label: "History" },
  { to: "/logs", icon: "logs", label: "Activity" },
  { to: "/settings", icon: "settings", label: "Settings" },
];

function deriveHeader(path: string): { crumb: string; title: string } {
  if (path.startsWith("/appointments")) return { crumb: "Care", title: "Appointments" };
  if (path.startsWith("/call")) return { crumb: "Care", title: "Video consultation" };
  if (path.startsWith("/doctors")) return { crumb: "Admin", title: "Doctors" };
  if (path.startsWith("/employees")) return { crumb: "Admin", title: "Employees" };
  if (path.startsWith("/prescriptions")) return { crumb: "Care", title: "Prescriptions" };
  if (path.startsWith("/history")) return { crumb: "Records", title: "Consultation history" };
  if (path.startsWith("/logs")) return { crumb: "System", title: "Activity log" };
  if (path.startsWith("/settings")) return { crumb: "Config", title: "Settings" };
  return { crumb: "Clinic", title: "Overview" };
}

export function AppShell({ children, onLogout }: { children: ReactNode; onLogout: () => void }) {
  const loc = useLocation();
  const nav = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("th-collapsed") === "1");
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute("data-theme") || "light");
  const [scrolled, setScrolled] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = mainRef.current; if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 8);
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const toggleCollapse = () => setCollapsed((c) => { localStorage.setItem("th-collapsed", c ? "0" : "1"); return !c; });
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("th-theme", next);
    setTheme(next);
  };
  const doLogout = async () => {
    const ok = await confirmDialog({ title: "Sign out of the clinic console?", message: "Your session will end and you'll return to the passcode screen.", confirmText: "Sign out", danger: true });
    if (!ok) return;
    await api.logout().catch(() => {});
    lobby.disconnect();
    onLogout();
    nav("/");
  };

  const head = deriveHeader(loc.pathname);

  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand__mark"><Icon name="heart" size={19} /></div>
          <div className="brand__text"><div className="brand__name">TeleHealth</div><div className="brand__sub">Corporate</div></div>
        </div>
        <nav className="nav">
          <div className="nav__label">Clinic</div>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav__item ${isActive ? "active" : ""}`} title={n.label}>
              <Icon name={n.icon} size={18} /><span className="nav__text">{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="capsule" onClick={toggleCollapse} title="Collapse">
          <span className="capsule__pill"><span className="a" /><span className="b" /></span>
          <span className="capsule__label">{collapsed ? "Expand" : "Collapse"}</span>
        </button>
      </aside>

      <header className={`topbar ${scrolled ? "is-scrolled" : ""}`}>
        <div className="topbar__head"><span className="topbar__crumb">{head.crumb}</span><span className="topbar__title">{head.title}</span></div>
        <Ecg />
        <div className="top-right">
          <button className="iconbtn" onClick={toggleTheme} title="Toggle theme"><Icon name={theme === "dark" ? "sun" : "moon"} size={17} /></button>
          <button className="iconbtn" onClick={doLogout} title="Sign out"><Icon name="logout" size={17} /></button>
        </div>
      </header>

      <main className="workbench" ref={mainRef}>{children}</main>
    </div>
  );
}
