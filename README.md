# Res-Q-Flow

**Reducing casualty ward registration time through AI-assisted triage and a shared digital workflow.**

Built for the **Campus to Cloud Hackathon**, sponsored by AWS (Techfest, IIT Bombay).

---

## The Problem

Casualty wards in Indian hospitals often rely on manual, paper-based registration queues. Patients wait without any structured way to flag urgency, receptionists have no tool to see doctor availability at a glance, and doctors have no visibility into who's coming next or how serious each case is. This slows down exactly the cases where speed matters most.

## Our Solution

MedFlux is a web app with three connected workspaces — **Patient**, **Staff**, and **Doctor** — all reading from and writing to the same live backend, so information flows in real time instead of being re-entered or shouted across a room.

1. **Patient** fills a short form (name, age, and a free-text description of what they're feeling) — no account needed.
2. An AI service reads that description and prepares a **clinical brief**: possible conditions it recognizes, for staff to use as a reference — **not a diagnosis, and not an automatic priority**.
3. **Staff** reviews the patient's own words alongside the AI brief, then makes the actual call: they assign a priority tag (**Critical / Serious / Mild**) themselves. This keeps the real triage judgment with a human, where it belongs.
4. Based on the priority chosen, Staff sees a ranked list of relevant doctors (by department and current availability) and assigns one.
5. **Doctor** sees their assigned patients, ranked by priority, with the patient's report and the AI brief for context. They can mark a case "Treatment Complete" when done, and toggle their own Free/Busy status.

## Scope note

This is a single-hospital prototype built in a short hackathon window. Multi-hospital routing, real authentication/login for doctors, and SMS/push notifications are intentionally out of scope for this build — see "What we'd do next" below.

---

## Tech Stack

**Frontend:** React (Vite), Tailwind CSS, React Router — deployed via **AWS Amplify Hosting**, connected to this GitHub repo for automatic build-and-deploy on every push.

**Backend (fully serverless):**
- **AWS Lambda** — two functions (`resq-patients-handler`, `resq-doctors-handler`) contain all backend logic; nothing to provision or patch
- **Amazon API Gateway (HTTP API)** — exposes the Lambda functions as a REST-style API the frontend calls
- **Amazon DynamoDB** — two tables (`MedFluxPatients`, `MedFluxDoctors`) act as the single shared source of truth across all three workspaces
- **Amazon Comprehend Medical** — a pre-trained AWS AI service; we use its `InferICD10CM` operation to recognize medical conditions in the patient's unstructured text and match them to real ICD-10-CM codes with confidence scores, which forms the AI clinical brief shown to staff
- **AWS IAM** — scopes each Lambda function to only the permissions it needs (DynamoDB access for both functions; Comprehend Medical access for the patients function)
- **Amazon CloudWatch Logs** — used during development to debug and verify correctness

See `BUILD_SUMMARY.md` for a more detailed breakdown of why each service was chosen.

---

## Project Structure

```
frontend/
  src/
    api.js              # All calls to our backend API
    pages/
      PatientPage.jsx    # Patient submission form + confirmation screen
      StaffPage.jsx       # Staff triage dashboard (approval / ongoing / completed)
      DoctorPage.jsx      # Doctor's assigned-patient view with doctor switcher
    App.jsx
    main.jsx
lambda/
  patients-handler.mjs   # Handles GET/POST/PATCH /patients, calls Comprehend Medical
  doctors-handler.mjs    # Handles GET/PATCH /doctors
```

## Running Locally

```bash
cd frontend
npm install
npm run dev
```

The frontend talks to a live AWS backend (API Gateway + Lambda + DynamoDB) — there's no local backend to run. Make sure `API_BASE` in `frontend/src/api.js` points at the deployed API Gateway URL.

## Backend Setup (AWS Console)

1. Create two DynamoDB tables: `MedFluxPatients` (partition key `id`), `MedFluxDoctors` (partition key `name`)
2. Create two Lambda functions (Node.js 20.x+), pasting in the code from `lambda/patients-handler.mjs` and `lambda/doctors-handler.mjs`
3. Grant each function's execution role DynamoDB access; grant the patients function Comprehend Medical access
4. Create an HTTP API in API Gateway with routes: `GET/POST /patients`, `PATCH /patients/{id}`, `GET /doctors`, `PATCH /doctors/{name}`, with CORS enabled (Allow-Origin `*`, Allow-Headers `content-type`, Allow-Methods `GET,POST,PATCH,OPTIONS`)
5. Seed the `MedFluxDoctors` table with your doctor roster
6. Point `frontend/src/api.js`'s `API_BASE` at the API's Invoke URL

## What We'd Do Next

- Multi-hospital support (patient selects their nearby casualty ward)
- Real authentication for staff and doctors, replacing the current doctor-switcher dropdown
- SMS/push notification to the assigned doctor (via Amazon SNS) instead of relying on the live dashboard alone
- A clinically-reviewed severity mapping, replacing our current simplified rule-based mapping from ICD-10 code ranges to priority tags

## Team

*(add your team members' names here)*
