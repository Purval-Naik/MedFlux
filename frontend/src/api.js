// After you create your API Gateway (see the setup steps), paste its
// "Invoke URL" here. It looks like:
// https://abc123xyz.execute-api.ap-south-1.amazonaws.com
const API_BASE = "https://rtba1e5nhe.execute-api.eu-north-1.amazonaws.com";


export async function submitPatient({ name, age, symptoms }) {
  const res = await fetch(`${API_BASE}/patients`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, age, symptoms }),
  });
  if (!res.ok) throw new Error("Failed to submit patient");
  return res.json();
}

export async function fetchPatients() {
  const res = await fetch(`${API_BASE}/patients`);
  if (!res.ok) throw new Error("Failed to fetch patients");
  return res.json();
}

export async function approvePatient(id, assignedDoctor, priority) {
  const res = await fetch(`${API_BASE}/patients/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status: "approved",
      assignedDoctor,
      label: priority.label,
      color: priority.color,
      score: priority.score,
      estWait: priority.estWait,
    }),
  });
  if (!res.ok) throw new Error("Failed to approve patient");
  return res.json();
}

export async function completePatient(id) {
  const res = await fetch(`${API_BASE}/patients/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "completed" }),
  });
  if (!res.ok) throw new Error("Failed to complete patient");
  return res.json();
}

export async function fetchDoctors() {
  const res = await fetch(`${API_BASE}/doctors`);
  if (!res.ok) throw new Error("Failed to fetch doctors");
  return res.json();
}

export async function updateDoctorStatus(name, status) {
  const res = await fetch(`${API_BASE}/doctors/${encodeURIComponent(name)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update doctor status");
  return res.json();
}
