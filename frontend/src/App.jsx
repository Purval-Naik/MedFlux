import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import PatientPage from './pages/PatientPage'
import StaffPage from './pages/StaffPage'
import DoctorPage from './pages/DoctorPage'
import LandingPage from './pages/LandingPage'
import { useState, useEffect } from 'react'

function NavBar({ darkMode, setDarkMode }) {
  const location = useLocation()

  const links = [
    { to: '/patient', label: 'Patient' },
    { to: '/staff', label: 'Staff' },
    { to: '/doctor', label: 'Doctor' },
  ]

  return (
    <nav className="sticky top-0 z-30 px-6 py-4 flex gap-8 items-center backdrop-blur-xl bg-emerald-700/70 dark:bg-emerald-900/60 border-b border-white/10 shadow-lg">
      <span className="font-bold text-lg tracking-tight mr-2 flex items-center gap-2 text-white">
        <span className="inline-block h-2 w-2 rounded-full bg-cyan-300"></span>
        Res-Q Flow
      </span>

      {links.map((link) => {
        const isActive = location.pathname === link.to
        return (
          <Link
            key={link.to}
            to={link.to}
            className={`pb-1 border-b-2 text-sm font-medium tracking-wide transition ${
              isActive
                ? 'border-cyan-300 text-white'
                : 'border-transparent text-emerald-100 hover:text-white hover:border-emerald-300'
            }`}
          >
            {link.label}
          </Link>
        )
      })}

      <button
        onClick={() => setDarkMode(!darkMode)}
        className="ml-auto bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-1.5 rounded-full text-xs font-medium tracking-wide text-white transition"
      >
        {darkMode ? 'Light Mode' : 'Dark Mode'}
      </button>
    </nav>
  )
}

function App() {
    const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])
  return (
    <BrowserRouter>
      <NavBar darkMode={darkMode} setDarkMode={setDarkMode} />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/patient" element={<PatientPage />} />
        <Route path="/staff" element={<StaffPage />} />
        <Route path="/doctor" element={<DoctorPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App