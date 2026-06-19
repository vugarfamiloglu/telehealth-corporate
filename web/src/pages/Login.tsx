import { useState } from "react";
import { api } from "../api";
import { Ecg } from "../bits";
import { Icon, PasswordInput, toast } from "../ui";

export function Login({ onAuthed }: { onAuthed: () => void }) {
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!passcode || busy) return;
    setBusy(true);
    try { await api.login(passcode); toast.success("Clinic console opened"); onAuthed(); }
    catch (e) { toast.error((e as Error).message || "Wrong passcode"); }
    finally { setBusy(false); }
  };

  return (
    <div className="login">
      <div className="login__card">
        <div className="login__brand">
          <div className="brand__mark"><Icon name="heart" size={22} /></div>
          <div><div className="login__title">TeleHealth Corporate</div><div className="brand__sub">Telemedicine clinic console</div></div>
        </div>
        <div className="login__ecg"><Ecg width={300} height={30} /></div>
        <p className="login__sub">Enter the operator passcode to open the clinic console.</p>
        <label className="flabel">Passcode</label>
        <PasswordInput value={passcode} onChange={setPasscode} placeholder="Operator passcode" autoFocus onEnter={submit} />
        <button className="btn btn--primary" style={{ width: "100%", justifyContent: "center", marginTop: 16 }} disabled={busy} onClick={submit}>{busy ? "Opening…" : "Open clinic console"}</button>
        <div className="login__hint">Demo passcode · open-the-clinic</div>
      </div>
    </div>
  );
}
