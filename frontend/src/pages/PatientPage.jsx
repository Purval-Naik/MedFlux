import { useState, useEffect } from 'react'
import { submitPatient } from '../api'

const analysisSteps = [
  'Analyzing symptoms...',
  'Cross-referencing medical patterns...',
  'Preparing clinical brief for staff...',
]

function AnalyzingScreen() {
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    if (stepIndex < analysisSteps.length - 1) {
      const timer = setTimeout(() => setStepIndex(stepIndex + 1), 650)
      return () => clearTimeout(timer)
    }
  }, [stepIndex])

  return (
    <div className="min-h-screen bg-gradient-to-b from-cyan-50 to-white dark:from-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-10 w-full max-w-md border border-cyan-100 dark:border-slate-700 text-center animate-fade-in">
        <div className="relative mx-auto mb-6 h-16 w-16">
          <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-30 animate-ping"></span>
          <span className="absolute inset-0 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center">
            <svg className="h-8 w-8 text-emerald-600 dark:text-emerald-400 animate-spin-slow" viewBox="0 0 24 24" fill="none">
              <path
                d="M2 12h4l2-7 4 14 2-7h8"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>

        <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">
          {analysisSteps[stepIndex]}
        </p>

        <div className="flex justify-center gap-1.5 mt-5">
          {analysisSteps.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                i <= stepIndex ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function PatientPage() {
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [symptoms, setSymptoms] = useState('')
  const [phase, setPhase] = useState('form') // 'form' | 'analyzing' | 'result' | 'error'
  const [saved, setSaved] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setPhase('analyzing')
    try {
      const record = await submitPatient({ name, age, symptoms })
      setSaved(record)
      setPhase('result')
    } catch (err) {
      console.error(err)
      setPhase('error')
    }
  }

  if (phase === 'analyzing') {
    return <AnalyzingScreen />
  }

  if (phase === 'error') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-cyan-50 to-white dark:from-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 w-full max-w-md border border-red-200 dark:border-red-900 text-center">
          <p className="text-lg font-semibold text-red-600 dark:text-red-400 mb-2">Could not submit</p>
          <p className="text-slate-500 dark:text-slate-400 mb-4">Please check your connection and try again.</p>
          <button
            onClick={() => setPhase('form')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-6 rounded-lg"
          >
            Back to form
          </button>
        </div>
      </div>
    )
  }

  if (phase === 'result' && saved) {
    const trackingId = saved.id

    return (
      <div className="min-h-screen bg-gradient-to-b from-cyan-50 to-white dark:from-slate-900 dark:to-slate-950 flex items-start sm:items-center justify-center p-4 pt-10 sm:pt-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 w-full max-w-lg border border-cyan-100 dark:border-slate-700 animate-fade-in">
          <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mb-1">Submitted</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-6">Our medical staff have received your case and are reviewing it now.</p>

          <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 mb-4 border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500 dark:text-slate-400">Tracking ID</p>
            <p className="text-xl font-mono font-bold text-slate-800 dark:text-slate-100">{trackingId}</p>
          </div>

          <div className="rounded-lg p-4 mb-4 border bg-cyan-50 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-900 text-cyan-700 dark:text-cyan-300">
            <p className="font-semibold">Under review by staff</p>
            <p className="text-sm mt-1">A priority will be assigned once a staff member reviews your case.</p>
          </div>

          <p className="text-sm text-slate-400 dark:text-slate-500 mt-6 text-center">
            Please proceed to the casualty desk and mention your tracking ID.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-cyan-50 to-white dark:from-slate-900 dark:to-slate-950 flex items-start sm:items-center justify-center p-4 pt-10 sm:pt-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 w-full max-w-lg border border-cyan-100 dark:border-slate-700 animate-fade-in"
      >
        <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mb-1">Res-Q Flow</h1>
        <p className="text-slate-500 dark:text-slate-400 mb-6">Tell us what's wrong. No account needed.</p>

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-lg px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          placeholder="e.g. Ramesh Kumar"
        />

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Age</label>
        <input
          required
          type="number"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-lg px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          placeholder="e.g. 34"
        />

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Describe your symptoms</label>
        <textarea
          required
          value={symptoms}
          onChange={(e) => setSymptoms(e.target.value)}
          rows={4}
          className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-lg px-3 py-2 mb-6 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          placeholder="e.g. Sharp chest pain since this morning, mild dizziness"
        />

        <button
          type="submit"
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg transition"
        >
          Submit to Res-Q Flow
        </button>
      </form>
    </div>
  )
}

export default PatientPage