import { useEffect, useState } from 'react'
import AdminPage from '../features/admin/AdminPage'
import HomePage from '../features/site/HomePage'
import '../shared/styles/app.css'

function App() {
  const [path, setPath] = useState(() => window.location.pathname)

  useEffect(() => {
    const handleNavigation = () => setPath(window.location.pathname)
    window.addEventListener('popstate', handleNavigation)
    return () => window.removeEventListener('popstate', handleNavigation)
  }, [])

  if (path === '/adminlol') return <AdminPage />

  return <HomePage />
}

export default App
