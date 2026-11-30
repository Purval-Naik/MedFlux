import { useState, useEffect } from 'react'
import { fetchPatients, fetchDoctors, approvePatient } from '../api'

const deptOrder = {
  red: ['Cardiology', 'General Medicine'],
  yellow: ['General Medicine', 'Orthopedics'],
  green: ['ENT', 'General Medicine'],
}

// Staff picks one of these for each patient. This is a human decision —
// the AI brief is informational only and never sets this automatically.
const PRIORITY_LEVELS = {
  Critical: { label: 'Critical', color: 'red', score: 9, estWait: '5-10 min' },
  Serious: { label: 'Serious', color: 'yellow', score: 5, estWait: '20-35 min' },
  Mild: { label: 'Mild', color: 'green', score: 2, estWait: '45-60 min' },
}

function findDoctorChain(patientColor, doctors) {
  const depts = deptOrder[patientColor] || []
  const chain = []

  for (const dept of depts) {
    const doc = doctors.find((d) => d.dept === dept)
    if (doc) chain.push(doc)
  }

  return chain
}

function StaffPage() {
  const [patients, setPatients] = useState([])
  const [doctors, setDoctors] = useState([])
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [chosenPriority, setChosenPriority] = useState(null)
  const [doctorSearch, setDoctorSearch] = useState('')
  const [loadError, setLoadError] = useState(false)

  function openPatient(patient) {
    setSelectedPatient(patient)
    setChosenPriority(null) // always start fresh when opening a patient
  }

  function closeModal() {
    setSelectedPatient(null)
    setChosenPriority(null)
  }

  async function loadData() {
    try {
      const [p, d] = await Promise.all([
        fetchPatients(),
        fetchDoctors(),
      ])

      setPatients(p)
      setDoctors(d)
      setLoadError(false)
    } catch (err) {
      console.error(err)
      setLoadError(true)
    }
  }

  useEffect(() => {
    loadData()

    // Refresh patient and doctor data every 4 seconds.
    const interval = setInterval(loadData, 4000)

    return () => clearInterval(interval)
  }, [])

  async function handleAssign(patient, doctor, priority) {
    try {
      await approvePatient(patient.id, doctor.name, priority)
      await loadData()
      closeModal()
    } catch (err) {
      console.error(err)
      alert('Unable to assign doctor. Please try again.')
    }
  }

  // Sort already-triaged patients by priority score (highest first).
  const sortByPriority = (list) =>
    [...list].sort((a, b) => (b.score ?? 0) - (a.score ?? 0))

  // Pending patients have no score yet (staff hasn't triaged them), so
  // sort by submission time instead -- oldest waiting patient first.
  const sortByOldestFirst = (list) =>
    [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

  // Separate patients according to treatment status.
  // NOTE: your backend uses "submitted" for new, unapproved patients
  // (not "pending") -- these three lines must match that exactly.
  const pendingPatients = sortByOldestFirst(
    patients.filter((p) => p.status === 'submitted')
  )

  const ongoingPatients = sortByPriority(
    patients.filter((p) => p.status === 'approved')
  )

  const completedPatients = sortByPriority(
    patients.filter((p) => p.status === 'completed')
  )

  // Doctor search.
  const filteredDoctors = doctors.filter((d) =>
    d.dept.toLowerCase().includes(doctorSearch.toLowerCase()) ||
    d.name.toLowerCase().includes(doctorSearch.toLowerCase())
  )

  // Dashboard statistics.
  const criticalCount = patients.filter(
    (p) => p.color === 'red'
  ).length

  const freeDoctorCount = doctors.filter(
    (d) => d.status === 'free'
  ).length

  const colorClasses = {
    red: 'border-l-4 border-red-500 bg-red-50 dark:bg-red-950/40',
    yellow: 'border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/30',
    green: 'border-l-4 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30',
  }

  // Reusable patient section.
  function PatientSection({
    title,
    count,
    patients,
    emptyMessage,
    titleColor,
    badgeColor,
    statusLabel,
  }) {
    return (
      <div>
        <div className="flex justify-between items-center mb-3">
          <h2 className={`text-lg font-bold ${titleColor}`}>
            {title}
          </h2>

          <span className={`text-xs font-bold px-3 py-1 rounded-full ${badgeColor}`}>
            {count}
          </span>
        </div>

        <div className="space-y-3">
          {patients.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-700">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {emptyMessage}
              </p>
            </div>
          ) : (
            patients.map((p) => (
              <button
                key={p.id}
                onClick={() => openPatient(p)}
                className={`w-full text-left rounded-lg p-4 shadow-sm hover:shadow-md transition ${
                  colorClasses[p.color] ||
                  'border-l-4 border-slate-400 bg-white dark:bg-slate-800'
                }`}
              >
                <div className="flex justify-between items-center gap-3">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {p.name} ({p.age})
                    </p>

                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {p.id}
                      {p.status === 'submitted' &&
                        (p.aiBrief ? ' · AI brief ready — click to review' : ' · Awaiting approval')}

                      {p.status === 'approved' &&
                        ` · Assigned to ${p.assignedDoctor || 'Doctor'}`}

                      {p.status === 'completed' &&
                        ` · Completed by ${p.assignedDoctor || 'Doctor'}`}
                    </p>
                  </div>

                  <span className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>
                    {statusLabel}
                  </span>
                </div>

                {p.label && (
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">
                    Priority: {p.label}
                  </p>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6">

      {/* DASHBOARD HEADER */}
      <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mb-4">
        Casualty Ward — Staff Dashboard
      </h1>

      {/* BACKEND ERROR */}
      {loadError && (
        <div className="mb-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm rounded-lg p-3">
          Couldn't reach the backend. Check that the API URL in src/api.js is set correctly.
        </div>
      )}

      {/* DASHBOARD STATISTICS */}
      <div className="flex flex-wrap gap-4 mb-6">

        <div className="bg-white dark:bg-slate-800 rounded-lg px-4 py-3 shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Patients Waiting
          </p>
          <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {pendingPatients.length}
          </p>
        </div>

        <div className="bg-red-50 dark:bg-red-950/40 rounded-lg px-4 py-3 shadow-sm border border-red-200 dark:border-red-900">
          <p className="text-xs text-red-500 dark:text-red-400">
            Critical Cases
          </p>
          <p className="text-lg font-bold text-red-700 dark:text-red-400">
            {criticalCount}
          </p>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-lg px-4 py-3 shadow-sm border border-emerald-200 dark:border-emerald-900">
          <p className="text-xs text-emerald-600 dark:text-emerald-400">
            Doctors Free
          </p>
          <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
            {freeDoctorCount}
          </p>
        </div>

      </div>

      {/* MAIN DASHBOARD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* PATIENT MANAGEMENT */}
        <div className="lg:col-span-2 space-y-6">

          {/* PENDING APPROVAL */}
          <PatientSection
            title="Pending Approval"
            count={pendingPatients.length}
            patients={pendingPatients}
            emptyMessage="No patients waiting for approval."
            titleColor="text-red-700 dark:text-red-400"
            badgeColor="bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300"
            statusLabel="Awaiting Approval"
          />

          {/* ONGOING TREATMENT */}
          <PatientSection
            title="Ongoing Treatment"
            count={ongoingPatients.length}
            patients={ongoingPatients}
            emptyMessage="No patients currently undergoing treatment."
            titleColor="text-yellow-700 dark:text-yellow-400"
            badgeColor="bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-300"
            statusLabel="In Treatment"
          />

          {/* COMPLETED TREATMENT */}
          <PatientSection
            title="Completed Treatment"
            count={completedPatients.length}
            patients={completedPatients}
            emptyMessage="No completed treatments yet."
            titleColor="text-emerald-700 dark:text-emerald-400"
            badgeColor="bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
            statusLabel="Completed"
          />

        </div>

        {/* DOCTOR AVAILABILITY */}
        <div>

          <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-3">
            Doctor Availability
          </h2>

          <input
            type="text"
            value={doctorSearch}
            onChange={(e) => setDoctorSearch(e.target.value)}
            placeholder="Search by name or department..."
            className="w-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-lg px-3 py-2 mb-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />

          <div className="space-y-2">

            {filteredDoctors.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 rounded-lg p-4">
                No doctors found.
              </p>
            ) : (
              filteredDoctors.map((d) => (
                <div
                  key={d.name}
                  className="flex justify-between items-center bg-white dark:bg-slate-800 rounded-lg p-3 shadow-sm border border-slate-200 dark:border-slate-700"
                >
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-100">
                      {d.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {d.dept}
                    </p>
                  </div>

                  <span
                    className={`text-xs font-bold px-2 py-1 rounded-full ${
                      d.status === 'free'
                        ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300'
                        : 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {d.status.toUpperCase()}
                  </span>
                </div>
              ))
            )}

          </div>
        </div>

      </div>

      {/* PATIENT DETAILS MODAL */}
      {selectedPatient && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >

            {/* PATIENT INFORMATION */}
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-1">
              {selectedPatient.name} ({selectedPatient.age})
            </h2>

            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              {selectedPatient.id}
            </p>

            {/* PATIENT STATUS */}
            <div className="mb-4">
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                selectedPatient.status === 'submitted'
                  ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                  : selectedPatient.status === 'approved'
                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              }`}>
                {selectedPatient.status === 'submitted'
                  ? 'PENDING APPROVAL'
                  : selectedPatient.status === 'approved'
                  ? 'ONGOING TREATMENT'
                  : 'TREATMENT COMPLETED'}
              </span>
            </div>

            {/* PATIENT'S OWN DESCRIPTION (unstructured input, in their own words) */}
            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 mb-4 border border-slate-200 dark:border-slate-700">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                Patient's Own Description
              </p>

              <p className="text-slate-700 dark:text-slate-200">
                {selectedPatient.symptoms}
              </p>
            </div>

            {/* AI-GENERATED BRIEF -- informational only, not a diagnosis or priority */}
            {selectedPatient.aiBrief && (
              <div className="bg-cyan-50 dark:bg-cyan-950/30 rounded-lg p-4 mb-4 border border-cyan-200 dark:border-cyan-900">
                <p className="text-sm font-semibold text-cyan-700 dark:text-cyan-300 mb-1">
                  AI-Generated Clinical Brief <span className="font-normal">(not a diagnosis — for staff reference only)</span>
                </p>
                <p className="text-sm text-cyan-800 dark:text-cyan-200">
                  {selectedPatient.aiBrief}
                </p>
              </div>
            )}

            {/* ASSIGNED DOCTOR (once approved) */}
            {selectedPatient.assignedDoctor && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-lg p-3 mb-4">
                <p className="text-sm text-emerald-700 dark:text-emerald-300">
                  Assigned Doctor: <strong>{selectedPatient.assignedDoctor}</strong>
                  {selectedPatient.label && <> · Priority: <strong>{selectedPatient.label}</strong></>}
                </p>
              </div>
            )}

            {/* STEP 1 FOR UNTRIAGED PATIENTS: staff picks the priority tag themselves */}
            {selectedPatient.status === 'submitted' && !chosenPriority && (
              <>
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-2">
                  Set Priority Tag
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mb-3">
                  Based on the patient's description and the AI brief above, choose this patient's priority.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {Object.values(PRIORITY_LEVELS).map((p) => {
                    const styles = {
                      red: 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40',
                      yellow: 'border-yellow-300 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950/30 text-yellow-700 dark:text-yellow-300 hover:bg-yellow-100 dark:hover:bg-yellow-900/40',
                      green: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40',
                    }
                    return (
                      <button
                        key={p.label}
                        onClick={() => setChosenPriority(p)}
                        className={`border rounded-lg py-3 text-sm font-bold transition ${styles[p.color]}`}
                      >
                        {p.label}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {/* STEP 2 FOR UNTRIAGED PATIENTS: once a priority is picked, show the doctor chain for it */}
            {selectedPatient.status === 'submitted' && chosenPriority && (
              <>
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    Assignment Chain — Priority: {chosenPriority.label}
                  </p>
                  <button
                    onClick={() => setChosenPriority(null)}
                    className="text-xs text-slate-400 dark:text-slate-500 underline"
                  >
                    Change priority
                  </button>
                </div>

                <div className="space-y-2 mb-4">
                  {findDoctorChain(chosenPriority.color, doctors).length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                      No doctors found for this priority's recommended departments.
                    </p>
                  ) : (
                    findDoctorChain(chosenPriority.color, doctors).map((doc, i) => (
                      <button
                        key={doc.name}
                        disabled={doc.status !== 'free'}
                        onClick={() => handleAssign(selectedPatient, doc, chosenPriority)}
                        className={`w-full flex justify-between items-center p-3 rounded-lg border text-left transition ${
                          doc.status === 'free'
                            ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <span className="text-sm text-slate-700 dark:text-slate-200">
                          {i + 1}. {doc.name} ({doc.dept})
                        </span>

                        <span className={`text-xs font-bold ${
                          doc.status === 'free'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}>
                          {doc.status === 'free'
                            ? 'APPROVE & ASSIGN'
                            : 'BUSY — SKIPPED'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}

            {/* CLOSE MODAL */}
            <button
              onClick={closeModal}
              className="w-full bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-semibold py-2 rounded-lg"
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  )
}

export default StaffPage