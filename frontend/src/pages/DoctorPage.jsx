import { useState, useEffect } from 'react'
import { fetchPatients, fetchDoctors, updateDoctorStatus, completePatient } from '../api'

function DoctorPage() {
  const [doctors, setDoctors] = useState([])
  const [selectedDoctorName, setSelectedDoctorName] = useState('Dr. Mehta')
  const [status, setStatus] = useState('free')
  const [myPatients, setMyPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState(null)

  async function loadData() {
    try {
      const [patients, fetchedDoctors] = await Promise.all([fetchPatients(), fetchDoctors()])
      setDoctors(fetchedDoctors)
      setMyPatients(patients.filter((p) => p.assignedDoctor === selectedDoctorName && p.status !== 'completed'))
      const me = fetchedDoctors.find((d) => d.name === selectedDoctorName)
      if (me) setStatus(me.status)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 4000)
    return () => clearInterval(interval)
  }, [selectedDoctorName])

  async function toggleStatus() {
    const next = status === 'free' ? 'busy' : 'free'
    setStatus(next) // update immediately so the toggle feels responsive
    try {
      await updateDoctorStatus(selectedDoctorName, next)
    } catch (err) {
      console.error(err)
      setStatus(status) // revert on failure
    }
  }

  async function handleComplete(patient) {
    try {
      await completePatient(patient.id)
      await loadData()
      setSelectedPatient(null)
    } catch (err) {
      console.error(err)
    }
  }

  const currentDoctor = doctors.find((d) => d.name === selectedDoctorName)
  const deptLabel = currentDoctor ? currentDoctor.dept : ''

  const colorClasses = {
    red: 'border-l-4 border-red-500 bg-red-50 dark:bg-red-950/40',
    yellow: 'border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/30',
    green: 'border-l-4 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30',
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6 relative overflow-hidden">
      {/* Animated EKG background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.07] dark:opacity-[0.12]">
        <svg
          className="absolute top-1/3 left-0 w-[200%] h-32 animate-ekg-scroll"
          viewBox="0 0 1200 100"
          preserveAspectRatio="none"
        >
          <polyline
            points="0,50 100,50 130,50 150,10 170,90 190,50 220,50 400,50 430,50 450,10 470,90 490,50 520,50 700,50 730,50 750,10 770,90 790,50 820,50 1000,50 1030,50 1050,10 1070,90 1090,50 1120,50 1200,50"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="text-emerald-600 dark:text-emerald-400"
          />
        </svg>
      </div>

      <div className="relative z-10">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {selectedDoctorName}{deptLabel ? ` — ${deptLabel}` : ''}
              </h1>
              <select
                value={selectedDoctorName}
                onChange={(e) => {
                  setSelectedPatient(null)
                  setSelectedDoctorName(e.target.value)
                }}
                className="text-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                {doctors.map((d) => (
                  <option key={d.name} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Your assigned patients today</p>
          </div>

          <button
            onClick={toggleStatus}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm ${
              status === 'free'
                ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300'
                : 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
            }`}
          >
            <span className="relative flex h-2.5 w-2.5">
              {status === 'free' && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${status === 'free' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
            </span>
            {status === 'free' ? 'FREE — Tap to go Busy' : 'BUSY — Tap to go Free'}
          </button>
        </div>

        <div className="space-y-3 max-w-2xl">
          {myPatients.map((p, i) => (
            <button
              key={p.id}
              onClick={() => setSelectedPatient(p)}
              style={{ animationDelay: `${i * 80}ms` }}
              className={`w-full text-left rounded-lg p-4 shadow-sm hover:shadow-md transition flex items-center gap-4 animate-fade-in opacity-0 ${colorClasses[p.color]}`}
            >
              <span className="text-2xl font-bold text-slate-400 dark:text-slate-500">{i + 1}</span>
              <div className="flex-1">
                <p className="font-semibold text-slate-800 dark:text-slate-100">{p.name} ({p.age})</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{p.id}</p>
              </div>
              <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">{p.label}</span>
            </button>
          ))}
          {myPatients.length === 0 && (
            <p className="text-sm text-slate-400 dark:text-slate-500 italic">No patients assigned right now.</p>
          )}
        </div>
      </div>

      {selectedPatient && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-20" onClick={() => setSelectedPatient(null)}>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 w-full max-w-lg animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-1">{selectedPatient.name} ({selectedPatient.age})</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{selectedPatient.id}</p>

            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 mb-4 border border-slate-200 dark:border-slate-700">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Patient Report</p>
              <p className="text-slate-700 dark:text-slate-200">{selectedPatient.symptoms}</p>
            </div>

            <button
              onClick={() => handleComplete(selectedPatient)}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 rounded-lg mb-2"
            >
              Mark Treatment Complete
            </button>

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

export default DoctorPage
