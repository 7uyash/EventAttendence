import { Routes, Route } from 'react-router-dom'
import { EventList } from './pages/EventList'
import { EventDetails } from './pages/EventDetails'
import { AdminLogin } from './pages/AdminLogin'
import { AdminDashboard } from './pages/AdminDashboard'
import { AdminEvents } from './pages/AdminEvents'
import { AdminScanner } from './pages/AdminScanner'

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<EventList />} />
        <Route path="/events/:slug" element={<EventDetails />} />
        
        {/* Admin routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route path="/admin/events/:id/scanner" element={<AdminScanner />} />
      </Routes>
    </div>
  )
}

export default App
