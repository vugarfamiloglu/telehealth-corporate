import { useEffect, useState } from "react";
import { api } from "../api";
import type { SettingsView } from "../types";
import { Icon, PasswordInput, toast } from "../ui";

export function Settings() {
  const [view, setView] = useState<SettingsView | null>(null);
  const [clinic, setClinic] = useState("");
  const [webhook, setWebhook] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api.settings().then((s) => { setView(s); setClinic(s.clinic); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const save = async () => {
    setBusy(true);
    try {
      const payload: { clinic?: string; webhook?: string } = { clinic };
      if (webhook.trim()) payload.webhook = webhook.trim();
      const next = await api.saveSettings(payload);
      setView(next); setWebhook("");
      toast.success("Settings saved");
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div style={{ maxWidth: 760 }}>
      <div className="page-head"><div><h1>Settings</h1><p>Clinic identity and alert routing</p></div></div>

      <div className="grid-cards">
        <div className="panel">
          <div className="panel__head"><h3>Clinic</h3><span className="sub"><Icon name="heart" size={13} /></span></div>
          <div className="panel__body">
            <div className="fgroup"><label className="flabel">Clinic name</label><input className="field" value={clinic} onChange={(e) => setClinic(e.target.value)} /><p className="muted" style={{ fontSize: 12.5, margin: "8px 0 0" }}>Shown on prescription PDFs and the console.</p></div>
          </div>
        </div>
        <div className="panel">
          <div className="panel__head"><h3>Alert webhook</h3><span className="sub"><Icon name="link" size={13} /> AES-256-GCM vault</span></div>
          <div className="panel__body">
            <div className="fgroup">
              <label className="flabel">Webhook URL (Slack-compatible)</label>
              <PasswordInput value={webhook} onChange={setWebhook} placeholder={view?.webhook_configured ? view.webhook_masked : "https://hooks.slack.com/services/…"} />
              <p className="muted" style={{ fontSize: 12.5, margin: "8px 0 0" }}>{view?.webhook_configured ? "A webhook is stored (encrypted at rest). Leave blank to keep it." : "Stored encrypted with the AES-256-GCM vault — never written in plaintext."}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="row" style={{ marginTop: 18 }}><div className="spacer" /><button className="btn btn--primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save settings"}</button></div>
    </div>
  );
}
