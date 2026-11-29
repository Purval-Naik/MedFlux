import { Link } from 'react-router-dom'

function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-cyan-50 to-white dark:from-slate-900 dark:to-slate-950 flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-5xl font-bold text-emerald-700 dark:text-emerald-400 mb-3">Res-Q Flow</h1>
      <p className="text-slate-500 dark:text-slate-400 max-w-md mb-10">
        AI-assisted emergency routing that gets every patient to the right care, right away.
      </p>

      <div className="grid gap-4 w-full max-w-sm">
        <Link
          to="/patient"
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg transition"
        >
          I'm a Patient
        </Link>
        <Link
          to="/staff"
          className="bg-white dark:bg-slate-800 border border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-700 font-semibold py-3 rounded-lg transition"
        >
          Clinic Staff
        </Link>
        <Link
          to="/doctor"
          className="bg-white dark:bg-slate-800 border border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-700 font-semibold py-3 rounded-lg transition"
        >
          Doctor Login
        </Link>
      </div>
    </div>
  )
}

export default LandingPage