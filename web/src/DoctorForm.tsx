import { useRef, useState } from "react";
import { api } from "./api";
import type { Doctor, EduItem } from "./types";
import { Icon, toast } from "./ui";

const SPECIALTIES = ["General Practice", "Cardiology", "Mental Health", "Dermatology", "Physiotherapy", "Pediatrics", "Nutrition"];
const ACCENTS = ["sage", "sky", "coral", "violet", "amber", "mint"];

const dump = (items: EduItem[]) => (items || []).map((it) => `${it.title} | ${it.org} | ${it.year}`).join("\n");
const parse = (text: string): EduItem[] =>
  text.split("\n").map((l) => l.split("|").map((s) => s.trim())).filter((p) => p[0]).map((p) => ({ title: p[0] || "", org: p[1] || "", year: p[2] || "" }));

function resizeImage(file: File, max = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const side = Math.min(img.width, img.height); // center-crop to square
      const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
      const c = document.createElement("canvas");
      c.width = max; c.height = max;
      const ctx = c.getContext("2d");
      URL.revokeObjectURL(url);
      if (!ctx) { reject(new Error("no canvas")); return; }
      ctx.drawImage(img, sx, sy, side, side, 0, 0, max, max);
      resolve(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

export function DoctorForm({ doctor, onClose, onSaved }: { doctor: Partial<Doctor> | null; onClose: () => void; onSaved: () => void }) {
  const isEdit = !!doctor?.id;
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    name: doctor?.name || "", specialty: doctor?.specialty || "General Practice", email: doctor?.email || "",
    phone: doctor?.phone || "", license_no: doctor?.license_no || "", languages: (doctor?.languages || []).join(", "),
    years_experience: doctor?.years_experience ?? 0, slot_minutes: doctor?.slot_minutes ?? 30, about: doctor?.about || "",
    education: dump(doctor?.education || []), experience: dump(doctor?.experience || []),
    accent: doctor?.accent || ACCENTS[Math.floor((doctor?.name?.length || 0) % ACCENTS.length)], photo: doctor?.photo || "",
  });
  const set = (k: string, v: string | number) => setF((p) => ({ ...p, [k]: v }));
  const initials = f.name.replace(/^Dr\.?\s*/i, "").split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase() || "Dr";

  const onFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast.error("Image too large (max 8 MB)"); return; }
    try { set("photo", await resizeImage(file)); } catch { toast.error("Couldn't read that image"); }
  };

  const save = async () => {
    if (!f.name.trim()) { toast.error("Name is required"); return; }
    setBusy(true);
    const payload = {
      name: f.name, specialty: f.specialty, email: f.email, phone: f.phone, license_no: f.license_no,
      languages: f.languages.split(",").map((s) => s.trim()).filter(Boolean), years_experience: Number(f.years_experience),
      slot_minutes: Number(f.slot_minutes), about: f.about, education: parse(f.education), experience: parse(f.experience),
      photo: f.photo, accent: f.accent,
    };
    try {
      if (isEdit) await api.updateDoctor(doctor!.id!, payload);
      else await api.createDoctor(payload);
      toast.success(isEdit ? "Profile updated" : "Doctor added");
      onSaved();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="modal-scrim" onMouseDown={onClose}>
      <div className="modal modal--wide" onMouseDown={(e) => e.stopPropagation()}>
        <h3 className="modal__title">{isEdit ? "Edit doctor profile" : "Add doctor"}</h3>

        <div className="photo-pick">
          <div className="photo-pick__preview" data-accent={f.accent}>
            {f.photo ? <img src={f.photo} alt="" /> : <span>{initials}</span>}
          </div>
          <div>
            <div className="flabel">Profile photo</div>
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()}><Icon name="users" size={14} />{f.photo ? "Change photo" : "Upload photo"}</button>
              {f.photo && <button type="button" className="btn btn--ghost btn--sm" onClick={() => set("photo", "")}>Remove</button>}
            </div>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 6 }}>Square crop, max 8 MB. Stored with the profile.</div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
        </div>

        <div className="frow">
          <div className="fgroup"><label className="flabel">Name</label><input className="field" value={f.name} placeholder="Dr. …" onChange={(e) => set("name", e.target.value)} /></div>
          <div className="fgroup"><label className="flabel">Specialty</label><select className="field" value={f.specialty} onChange={(e) => set("specialty", e.target.value)}>{SPECIALTIES.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        <div className="frow">
          <div className="fgroup"><label className="flabel">Email</label><input className="field" value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
          <div className="fgroup"><label className="flabel">Phone</label><input className="field" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
        </div>
        <div className="frow">
          <div className="fgroup"><label className="flabel">License no.</label><input className="field" value={f.license_no} onChange={(e) => set("license_no", e.target.value)} /></div>
          <div className="fgroup"><label className="flabel">Languages (comma separated)</label><input className="field" value={f.languages} placeholder="English, German" onChange={(e) => set("languages", e.target.value)} /></div>
        </div>
        <div className="frow">
          <div className="fgroup"><label className="flabel">Years of experience</label><input className="field" type="number" value={f.years_experience} onChange={(e) => set("years_experience", e.target.value)} /></div>
          <div className="fgroup"><label className="flabel">Slot length (min)</label><input className="field" type="number" value={f.slot_minutes} onChange={(e) => set("slot_minutes", e.target.value)} /></div>
        </div>
        <div className="fgroup"><label className="flabel">About</label><textarea className="field" value={f.about} placeholder="Short bio…" onChange={(e) => set("about", e.target.value)} /></div>
        <div className="fgroup"><label className="flabel">Education — one per line: Title | Organisation | Year</label><textarea className="field" value={f.education} placeholder="MD, Medicine | Harvard | 2010" onChange={(e) => set("education", e.target.value)} /></div>
        <div className="fgroup"><label className="flabel">Experience — one per line: Title | Organisation | Year</label><textarea className="field" value={f.experience} placeholder="Consultant | TeleHealth | 2021–present" onChange={(e) => set("experience", e.target.value)} /></div>

        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" disabled={busy} onClick={save}>{busy ? "Saving…" : isEdit ? "Save profile" : "Add doctor"}</button>
        </div>
      </div>
    </div>
  );
}
