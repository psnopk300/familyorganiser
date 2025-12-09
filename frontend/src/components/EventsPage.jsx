import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import api from '../api'
import EventTable from './EventTable'
import EventForm from './EventForm'

export default function EventsPage() {
  const { auth } = useAuth()
  const [events, setEvents] = useState([])
  const [filterText, setFilterText] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    async function fetchFamilyEvents() {
      try {
        const data = await api.apiGetFamilyEvents(auth.userfamily)
        setEvents(data || [])
      } catch (err) {
        console.error(err)
      }
    }
    if (auth.userfamily) fetchFamilyEvents()
  }, [auth.userfamily, refresh])

  const onEventAdded = () => setRefresh(r => r + 1)
  const onEventDeleted = () => setRefresh(r => r + 1)

  return (
    <div className="container-main container-fluid events-page">
      {/* Page header */}
      <div className="row mb-3">
        <div className="col-lg-8">
          <h2 className="page-title mb-1">Family events</h2>
          <p className="page-subtitle text-muted mb-0">
            See what’s coming up for{' '}
            <strong>{auth.userfamily}</strong> and keep everyone in sync.
          </p>
        </div>
      </div>

      <div className="row g-3">
        {/* Left: event list */}
        <div className="col-lg-7">
          <div className="card events-card h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="card-title mb-0">Your family events</h5>
                <span className="badge bg-light text-muted">
                  {events.length} total
                </span>
              </div>

              {/* Filter bar */}
              <div className="events-filter-bar d-flex flex-column flex-md-row mb-3">
                <input
                  className="form-control me-md-2 mb-2 mb-md-0"
                  placeholder="Search by name, equipment or location..."
                  value={filterText}
                  onChange={e => setFilterText(e.target.value)}
                />
                <div className="form-check ms-md-2">
                  <input
                    type="checkbox"
                    className="form-check-input me-1"
                    id="showAllEvents"
                    checked={showAll}
                    onChange={e => setShowAll(e.target.checked)}
                  />
                  <label className="form-check-label small" htmlFor="showAllEvents">
                    Show all
                  </label>
                </div>
              </div>

              {/* Cards grid */}
              <EventTable
                events={events}
                filterText={filterText}
                showAll={showAll}
                onDeleted={onEventDeleted}
              />
            </div>
          </div>
        </div>

        {/* Right: add event */}
        <div className="col-lg-5">
          <div className="card events-card h-100">
            <div className="card-body">
              <h5 className="card-title mb-1">Add a new event</h5>
              <p className="text-muted small mb-3">
                Only administrators can create events. Choose who’s attending so
                everyone knows where they need to be.
              </p>

              <EventForm
                currentUser={auth.username}
                currentFamily={auth.userfamily}
                currentRole={auth.userrole}
                onAdded={onEventAdded}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
