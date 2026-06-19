import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { api } from "./api";
import { AppShell } from "./AppShell";
import { lobby } from "./live";
import { Icon, UIHost } from "./ui";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Appointments } from "./pages/Appointments";
import { CallRoom } from "./pages/CallRoom";
import { Doctors } from "./pages/Doctors";
import { DoctorProfile } from "./pages/DoctorProfile";
import { Employees } from "./pages/Employees";
import { Prescriptions } from "./pages/Prescriptions";
import { History } from "./pages/History";
import { Logs } from "./pages/Logs";
import { Settings } from "./pages/Settings";

export default function App() {
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => { api.session().then((s) => setAuthed(s.authed)).catch(() => setAuthed(false)); }, []);
  useEffect(() => { if (authed) lobby.connect(); else lobby.disconnect(); }, [authed]);

  if (authed === null) {
    return (
      <div className="login"><div className="login__card" style={{ display: "grid", placeItems: "center", gap: 12 }}>
        <div className="brand__mark"><Icon name="heart" size={20} /></div>
        <div className="mono" style={{ color: "var(--ink-faint)", fontSize: 12 }}>Opening clinic…</div>
      </div></div>
    );
  }
  if (!authed) return (<><Login onAuthed={() => setAuthed(true)} /><UIHost /></>);

  return (
    <BrowserRouter>
      <AppShell onLogout={() => setAuthed(false)}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/call/:id" element={<CallRoom />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/doctors/:id" element={<DoctorProfile />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/prescriptions" element={<Prescriptions />} />
          <Route path="/history" element={<History />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </AppShell>
      <UIHost />
    </BrowserRouter>
  );
}
