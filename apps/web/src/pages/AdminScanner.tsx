import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeftIcon, QrCodeIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline'

interface Event {
  _id: string
  title: string
  date: string
  venue: string
}

interface Registration {
  _id: string
  rollNumber: string
  name: string
  branch: string
  section: string
  semester: number
  attendance: {
    status: 'Absent' | 'Present'
    markedAt?: string
  }
}

export function AdminScanner() {
  const { id } = useParams<{ id: string }>()
  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [manualRollNumber, setManualRollNumber] = useState('')
  const [scanResult, setScanResult] = useState<{
    type: 'success' | 'error' | 'info'
    message: string
    registration?: Registration
  } | null>(null)
  const [recentScans, setRecentScans] = useState<Registration[]>([])

  useEffect(() => {
    if (id) {
      fetchEvent()
    }
  }, [id])

  const fetchEvent = async () => {
    try {
      const response = await fetch(`/api/admin/events/${id}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = '/admin/login'
          return
        }
        throw new Error('Failed to fetch event')
      }
      
      const data = await response.json()
      setEvent(data.event)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleScan = async (rollNumber: string) => {
    if (!rollNumber.trim()) return

    try {
      const response = await fetch(`/api/admin/events/${id}/attendance/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ rollNumber: rollNumber.trim() })
      })

      const data = await response.json()

      if (response.ok) {
        setScanResult({
          type: 'success',
          message: `Marked ${data.registration.name} (${data.registration.rollNumber}) as present`,
          registration: data.registration
        })
        // Add to recent scans
        setRecentScans(prev => [data.registration, ...prev.slice(0, 9)])
      } else {
        setScanResult({
          type: 'error',
          message: data.error?.message || 'Scan failed'
        })
      }
    } catch (err) {
      setScanResult({
        type: 'error',
        message: 'Network error occurred'
      })
    }

    // Clear result after 3 seconds
    setTimeout(() => setScanResult(null), 3000)
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleScan(manualRollNumber)
    setManualRollNumber('')
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-600 mb-4">{error || 'Event not found'}</p>
          <Link to="/admin/events" className="text-blue-600 hover:text-blue-700">
            ← Back to Events
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-6">
            <Link to="/admin/events" className="flex items-center text-gray-600 hover:text-gray-900 mr-4">
              <ArrowLeftIcon className="h-5 w-5 mr-1" />
              Back to Events
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Attendance Scanner</h1>
              <p className="text-gray-600">{event.title}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Scanner Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Scan Student ID</h2>
              
              {/* QR Code Scanner Placeholder */}
              <div className="bg-gray-100 rounded-lg p-8 text-center mb-6">
                <QrCodeIcon className="mx-auto h-24 w-24 text-gray-400 mb-4" />
                <p className="text-gray-600 mb-4">
                  Position the student's ID card QR code in front of the camera
                </p>
                <p className="text-sm text-gray-500">
                  Camera access will be implemented in the next phase
                </p>
              </div>

              {/* Manual Entry */}
              <div className="border-t pt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Manual Entry</h3>
                <form onSubmit={handleManualSubmit} className="flex space-x-4">
                  <input
                    type="text"
                    placeholder="Enter roll number manually"
                    value={manualRollNumber}
                    onChange={(e) => setManualRollNumber(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                  >
                    Scan
                  </button>
                </form>
              </div>

              {/* Scan Result */}
              {scanResult && (
                <div className={`mt-4 p-4 rounded-md ${
                  scanResult.type === 'success' 
                    ? 'bg-green-50 border border-green-200' 
                    : scanResult.type === 'error'
                    ? 'bg-red-50 border border-red-200'
                    : 'bg-blue-50 border border-blue-200'
                }`}>
                  <div className="flex items-center">
                    {scanResult.type === 'success' ? (
                      <CheckCircleIcon className="h-5 w-5 text-green-600 mr-2" />
                    ) : (
                      <XCircleIcon className="h-5 w-5 text-red-600 mr-2" />
                    )}
                    <p className={`text-sm ${
                      scanResult.type === 'success' 
                        ? 'text-green-700' 
                        : scanResult.type === 'error'
                        ? 'text-red-700'
                        : 'text-blue-700'
                    }`}>
                      {scanResult.message}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Recent Scans */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Scans</h3>
              
              {recentScans.length === 0 ? (
                <p className="text-gray-500 text-sm">No recent scans</p>
              ) : (
                <div className="space-y-3">
                  {recentScans.map((registration) => (
                    <div key={registration._id} className="flex items-center space-x-3 p-3 bg-green-50 rounded-md">
                      <CheckCircleIcon className="h-5 w-5 text-green-600" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {registration.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {registration.rollNumber} • {registration.branch} {registration.section}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Event Info */}
            <div className="bg-white rounded-lg shadow-md p-6 mt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Event Details</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Date:</span> {formatDate(event.date)}</p>
                <p><span className="font-medium">Venue:</span> {event.venue}</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
