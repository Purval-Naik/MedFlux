# Res-Q Flow — Backend Setup

## What changed in the frontend
- `frontend/src/api.js` — new file, talks to your AWS backend
- `frontend/src/pages/PatientPage.jsx` — submits to the real API, shows the real tracking ID/score back
- `frontend/src/pages/StaffPage.jsx` — fetches real patients/doctors (polls every 4s), "Approve & Assign" actually updates the record
- `frontend/src/pages/DoctorPage.jsx` — fetches only patients assigned to "Dr. Mehta" (the one demo doctor), free/busy toggle updates the real record

No new npm packages are needed — everything uses the browser's built-in `fetch`. Just run your frontend as normal (`npm install` if you haven't already, then `npm run dev`) once the API URL is filled in.

## What you still need to do in the AWS Console
See the steps I gave in chat. Short version:
1. Create 2 DynamoDB tables: `ResQFlowPatients` (key: `id`), `ResQFlowDoctors` (key: `name`)
2. Create 2 Lambda functions (Node.js 20.x), paste in `lambda/patients-handler.mjs` and `lambda/doctors-handler.mjs`
3. Give both functions' execution roles DynamoDB access
4. Create one HTTP API in API Gateway, wire up the routes, enable CORS
5. Manually add the 4 doctor rows into `ResQFlowDoctors` via the DynamoDB console "Create item" screen:
   - Dr. Mehta / Cardiology / free
   - Dr. Iyer / General Medicine / busy
   - Dr. Fernandes / Orthopedics / free
   - Dr. Rao / ENT / busy
6. Copy your API's Invoke URL into `frontend/src/api.js` (replace `PASTE_YOUR_API_GATEWAY_URL_HERE`)
7. Deploy the frontend via Amplify as before
