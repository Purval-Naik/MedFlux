import { useState, useEffect } from 'react'
import { fetchPatients, fetchDoctors, approvePatient } from '../api'

const deptOrder = {
  red: ['Cardiology', 'General Medicine'],
  yellow: ['General Medicine', 'Orthopedics'],
  green: ['ENT', 'General Medicine'],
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
  const [doctorSearch, setDoctorSearch] = useState('')
  const [loadError, setLoadError] = useState(false)

  async function loadData() {
    try {
      const [p, d] = await Promise.all([fetchPatients(), fetchDoctors()])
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
    // Simple polling every 4s so this screen picks up new patient
    // submissions and doctor status changes without a page refresh.
    const interval = setInterval(loadData, 4000)
    return () => clearInterval(interval)
  }, [])

  async function handleAssign(patient, doctor) {
    try {
      await approvePatient(patient.id, doctor.name)
      await loadData()
      setSelectedPatient(null)
    } catch (err) {
      console.error(err)
    }
  }

  const sortedPatients = [...patients].sort((a, b) => b.score - a.score)

  const filteredDoctors = doctors.filter((d) =>
    d.dept.toLowerCase().includes(doctorSearch.toLowerCase()) ||
    d.name.toLowerCase().includes(doctorSearch.toLowerCase())
  )
  const criticalCount = patients.filter((p) => p.color === 'red').length
  const freeDoctorCount = doctors.filter((d) => d.status === 'free').length

  const colorClasses = {
    red: 'border-l-4 border-red-500 bg-red-50 dark:bg-red-950/40',
    yellow: 'border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/30',
    green: 'border-l-4 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30',
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6">
      <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mb-4">Casualty Ward — Staff Dashboard</h1>

      {loadError && (
        <div className="mb-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm rounded-lg p-3">
          Couldn't reach the backend. Check that the API URL in src/api.js is set correctly.
        </div>
      )}

      <div className="flex flex-wrap gap-4 mb-6">
        <div className="bg-white dark:bg-slate-800 rounded-lg px-4 py-2 shadow-sm border border-slate-200 dark:border-slate-700">
          <p className="text-xs text-slate-500 dark:text-slate-400">Patients Waiting</p>
          <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{patients.length}</p>
        </div>
        <div className="bg-red-50 dark:bg-red-950/40 rounded-lg px-4 py-2 shadow-sm border border-red-200 dark:border-red-900">
          <p className="text-xs text-red-500 dark:text-red-400">Critical Cases</p>
          <p className="text-lg font-bold text-red-700 dark:text-red-400">{criticalCount}</p>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-lg px-4 py-2 shadow-sm border border-emerald-200 dark:border-emerald-900">
          <p className="text-xs text-emerald-600 dark:text-emerald-400">Doctors Free</p>
          <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{freeDoctorCount}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-3">Incoming Patients</h2>
          <div className="space-y-3">
            {sortedPatients.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPatient(p)}
                className={`w-full text-left rounded-lg p-4 shadow-sm hover:shadow-md transition ${colorClasses[p.color]}`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">{p.name} ({p.age})</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {p.id} · {p.status === 'completed' ? `Completed by ${p.assignedDoctor}` : p.status === 'approved' ? `Assigned to ${p.assignedDoctor}` : 'Awaiting approval'}
                    </p>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">{p.label}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>

          <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-3">Doctor Availability</h2>
          <input
            type="text"
            value={doctorSearch}
            onChange={(e) => setDoctorSearch(e.target.value)}
            placeholder="Search by name or department..."
            className="w-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-lg px-3 py-2 mb-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />
          <div className="space-y-2">
            {filteredDoctors.map((d) => (
              <div key={d.name} className="flex justify-between items-center bg-white dark:bg-slate-800 rounded-lg p-3 shadow-sm border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{d.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{d.dept}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${d.status === 'free' ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300' : 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'}`}>
                  {d.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
          </div>

      {selectedPatient && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4" onClick={() => setSelectedPatient(null)}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 w-full max-w-lg animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-1">{selectedPatient.name} ({selectedPatient.age})</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{selectedPatient.id}</p>

            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 mb-4 border border-slate-200 dark:border-slate-700">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Patient Report</p>
              <p className="text-slate-700 dark:text-slate-200">{selectedPatient.symptoms}</p>
            </div>

            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-2">Assignment Chain</p>
            <div className="space-y-2 mb-4">
              {findDoctorChain(selectedPatient.color, doctors).map((doc, i) => (
                <button
                  key={doc.name}
                  disabled={doc.status !== 'free'}
                  onClick={() => handleAssign(selectedPatient, doc)}
                  className={`w-full flex justify-between items-center p-3 rounded-lg border text-left transition ${
                    doc.status === 'free'
                      ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <span className="text-sm text-slate-700 dark:text-slate-200">
                    {i + 1}. {doc.name} ({doc.dept})
                  </span>
                  <span className={`text-xs font-bold ${doc.status === 'free' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {doc.status === 'free' ? 'APPROVE & ASSIGN' : 'BUSY — SKIPPED'}
                  </span>
                </button>
              ))}
            </div>

            <button
              onClick={() => setSelectedPatient(null)}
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