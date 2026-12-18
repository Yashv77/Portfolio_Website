import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useStore } from './store/useStore'
import { checkAdminSession } from './utils/api'
import Portfolio from './pages/Portfolio'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import DetailPage from './pages/DetailPage'

function App() {
  const mode = useStore((state) => state.mode);
  const setAdmin = useStore((state) => state.setAdmin);

  useEffect(() => {
    checkAdminSession().then((isAuthed) => {
      setAdmin(isAuthed);
    });
  }, [setAdmin]);

  useEffect(() => {
    if (mode === 'creative') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [mode]);

  return (
    <div className="relative antialiased text-slate-900 dark:text-slate-200">
      <main>
        <Routes>
          <Route path="/" element={<Portfolio />} />
          <Route path="/signin" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/detail/:type/:id" element={<DetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
