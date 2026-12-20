# Namaste Clinic: frontend

An AI voice receptionist for a multi-doctor clinic, plus a dashboard for clinic staff.

**Demo video:** https://drive.google.com/file/d/1caD5fhoc_DalF9dnuG0sf9zcIWd24b7p/view?usp=sharing

Patients talk to the receptionist in English, Hindi or Hinglish to check doctor availability, book, cancel or reschedule appointments, and arrange follow-ups. Staff manage doctors, schedules, leave, patients and appointments on the dashboard. Both use the same database.

Backend (API and voice agent): https://github.com/Titli007/namaste-clinic-backend

## Pages

| Route | What it is |
|---|---|
| `/` | Voice call with the receptionist, with a live transcript |
| `/dashboard` | Today's overview |
| `/dashboard/appointments` | Book, cancel, reschedule, mark as done or no-show, book a follow-up |
| `/dashboard/doctors` | Doctor details, weekly schedule, leave days, availability |
| `/dashboard/patients` | Patients and their appointment history |

## Tech

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, and `livekit-client` for real-time audio over WebRTC.

## Run locally

Start the backend first (see its README), then:

```bash
npm install
npm run dev
```

Open http://localhost:3000. The app expects the backend at `http://localhost:8000`. To use another address, set `NEXT_PUBLIC_BACKEND_URL`.
