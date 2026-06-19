# TeleHealth Corporate

**Online doctor consultations for company employees.** Book a slot, run a real
peer-to-peer video consultation in the browser, issue a prescription as a PDF, and keep
the full consultation history — all from one clinic console.

TeleHealth Corporate is a **single self-contained Node app** that serves the React
console and runs the **WebRTC signalling server** in-process. No external services.

```
  employee ──book slot──▶ appointment ──video (WebRTC)──▶ consultation ──▶ prescription (PDF)
                                │                                              │
                                └──────────────── history / records ──────────┘
```

---

## Company value

- **Care 3× faster** — no clinic trips or waiting rooms; book and consult the same day.
- **−30% downtime** — fewer lost work hours from sickness and appointments.
- **Higher retention** — accessible healthcare is a benefit employees value and stay for.

---

## Highlights

- **Slot booking** — pick a doctor, a date, and an open time slot; double-booking is
  prevented server-side.
- **Real WebRTC video calls** — peer-to-peer video between doctor and patient, signalled
  over WebSocket. When no camera is present it falls back to an **animated placeholder
  stream**, so the call is demonstrable on any machine (open the room in a second tab as
  the patient to connect two peers).
- **In-call tools** — mic/camera toggles, consultation notes, and a **prescription
  writer** (medication, dosage, frequency, duration).
- **Prescription PDFs** — branded, signed prescriptions generated with PDFKit.
- **Consultation history** — completed consultations and their prescriptions, per employee.
- **Admin** — manage doctors (specialties, availability, on-call status) and employees.
- **Clinic dashboard** — today's schedule, 7-day consultation trend, by-specialty mix,
  and live KPIs.
- **AES-256-GCM vault** for the alert webhook, passcode auth, and an in-app activity log.
- **Polished UX** — light + dark themes, a signature **ECG heartbeat line**, a **capsule**
  sidebar collapse, resizable tables, and confirm modals.

---

## Tech stack

| Layer        | Choice                                                       |
|--------------|--------------------------------------------------------------|
| Backend      | **Node.js · Express**                                        |
| Video        | **WebRTC** (peer-to-peer) + a WebSocket signalling server (`ws`) |
| Storage      | **better-sqlite3** (WAL)                                      |
| PDF          | **PDFKit** (prescriptions)                                   |
| Auth         | Passcode (HMAC-SHA256) + HMAC-signed session cookie          |
| Crypto       | AES-256-GCM vault (Node `crypto`)                           |
| Frontend     | **React 18 · TypeScript · Vite 6**, served by Express       |
| Charts       | Chart.js 4                                                   |
| Fonts        | Hanken Grotesk · Inter · JetBrains Mono                      |

### Design — "Vitals"

A calm, trustworthy corporate-health look: porcelain-mint surfaces, a **sage-green**
primary, and a **coral pulse** accent. The signatures are an **animated ECG heartbeat
line**, status dots that pulse during a live call, and a **capsule** (medical-pill)
sidebar collapse. Dark mode is a deep green-charcoal.

---

## Getting started

### Prerequisites

- **Node 18+** (Node 20+/24 recommended for better-sqlite3 prebuilds)

### Run

```bash
# 1. install server deps
npm install

# 2. (optional) rebuild the embedded SPA
cd web && npm install && npm run build && cd ..

# 3. run
npm start
```

Open **http://localhost:8800** and sign in with the demo passcode:

```
open-the-clinic
```

On first boot the clinic is provisioned with 6 doctors, 14 employees, ~24 appointments
across past/today/upcoming, and prescriptions.

> **Try a call:** open an appointment, click **Start call** (as doctor), then open the
> same appointment in a second browser tab and join **as patient** — the two peers
> connect over WebRTC. No webcam? You'll send an animated placeholder so it still works.

### Development

```bash
# terminal 1 — server + signalling on :8800
npm start
# terminal 2 — Vite dev server (proxies /api and /ws → :8800)
cd web && npm run dev
```

---

## Configuration

| Variable           | Default            | Purpose                              |
|--------------------|--------------------|--------------------------------------|
| `PORT`             | `8800`             | HTTP + WebSocket port                |
| `ADMIN_PASSCODE`   | `open-the-clinic`  | Clinic console passcode              |
| `APP_SECRET`       | *(dev default)*    | Signs the session cookie             |
| `VAULT_KEY`        | *(auto-generated)* | base64 32-byte AES key               |

`data/` and `.env` are gitignored and never committed.

---

## How the video call works

1. Each appointment has a unique **room id**.
2. Both participants connect to `/ws` and **join that room**.
3. The server relays the WebRTC handshake (SDP offer/answer + ICE candidates) between
   the two peers — it never sees the media, which flows **peer-to-peer**.
4. A public STUN server is used for NAT traversal; the media stream is `getUserMedia`
   (camera/mic) or an animated canvas fallback.

---

## API reference

| Method & path                          | Description                          |
|----------------------------------------|--------------------------------------|
| `POST /api/login` · `/logout`          | Session auth                         |
| `GET  /api/dashboard`                  | Metrics, today's schedule, recent    |
| `GET/POST/PUT/DELETE /api/doctors`     | Doctor management                    |
| `GET/POST /api/employees`              | Employees                            |
| `GET  /api/slots?doctor=&date=`        | Available time slots                 |
| `GET/POST /api/appointments` · `/:id`  | Book & view appointments             |
| `POST /api/appointments/:id/status`    | Update status (in_call/completed)    |
| `GET/POST /api/prescriptions`          | Prescriptions                        |
| `GET  /api/prescriptions/:id/pdf`      | Prescription PDF                     |
| `GET  /api/history`                    | Completed consultations              |
| `WS   /ws`                             | WebRTC signalling + live updates     |

---

## Project structure

```
telehealth-corporate/
├── src/
│   ├── index.js        # wire vault/db/seed/server
│   ├── config.js · db.js · auth.js · vault.js · logbus.js
│   ├── signaling.js    # WebRTC signalling (ws rooms) + lobby broadcast
│   ├── pdf.js          # PDFKit prescription
│   ├── metrics.js · seed.js
│   └── server.js       # Express REST + slots + SPA + ws
└── web/                # React + TypeScript + Vite "Vitals" console
    ├── src/webrtc.ts   # RTCPeerConnection + canvas-fallback stream
    ├── src/pages/      # Login, Dashboard, Appointments, CallRoom, Doctors,
    │                   #   Employees, Prescriptions, History, Logs, Settings
    └── dist/           # built SPA (served by Express)
```

---

## License

Apache License 2.0 — see [LICENSE](LICENSE).
