import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import api from '../api'

export default function Home() {
  const { auth } = useAuth()
  const [upcoming, setUpcoming] = useState([])
  const [loading, setLoading] = useState(false)

  const isLoggedIn = !!auth?.token

  // ===== Logged-in dashboard logic =====
  useEffect(() => {
    if (!isLoggedIn || !auth.userfamily) return

    async function loadEvents() {
      try {
        setLoading(true)
        const data = await api.apiGetFamilyEvents(auth.userfamily)

        const today = new Date().toISOString().split('T')[0]

        const sorted = (data || [])
          .filter(ev => ev.date && ev.date >= today)
          .sort((a, b) => {
            const dA = a.date || ''
            const dB = b.date || ''
            if (dA === dB) {
              const tA = a.startTime || ''
              const tB = b.startTime || ''
              return tA.localeCompare(tB)
            }
            return dA.localeCompare(dB)
          })

        setUpcoming(sorted.slice(0, 3))
      } catch (err) {
        console.error('Error loading upcoming events for home:', err)
      } finally {
        setLoading(false)
      }
    }

    loadEvents()
  }, [isLoggedIn, auth.userfamily])

  // Helper to format date nicely
  const formatDate = (isoDate) => {
    if (!isoDate) return '-'
    const d = new Date(isoDate)
    if (Number.isNaN(d.getTime())) return isoDate
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
  }

  // ===== Public (not logged in) home =====
  if (!isLoggedIn) {
    return (
      <div className="container-main container-fluid py-4">
        <div className="row g-4 align-items-stretch">
          {/* Hero / intro */}
          <div className="col-lg-7">
            <div
              className="card h-100 border-0"
              style={{
                background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)',
                color: '#fff',
                borderRadius: '18px',
                boxShadow: '0 18px 40px rgba(15,23,42,0.35)',
              }}
            >
              <div className="card-body p-4 p-md-5 d-flex flex-column justify-content-between">
                <div>
                  <span
                    className="badge bg-light text-primary mb-3"
                    style={{ color: '#1d4ed8' }}
                  >
                    Family Planner · {new Date().getFullYear()}
                  </span>
                  <h1 className="fw-bold mb-3">Keep your family on the same page.</h1>
                  <p className="lead mb-4" style={{ maxWidth: '34rem' }}>
                    Create and manage shared events, see who needs to be where, and never forget
                    swimming kits, PE bags or dentist appointments again.
                  </p>

                  <div className="d-flex flex-wrap gap-2">
                    <Link to="/events" className="btn btn-light btn-lg">
                      View family events
                    </Link>
                    <Link to="/register" className="btn btn-outline-light btn-lg">
                      Get started
                    </Link>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-top border-light border-opacity-25">
                  <small className="d-block mb-1" style={{ opacity: 0.9 }}>
                    What you can do:
                  </small>
                  <div className="d-flex flex-wrap gap-3 small">
                    <div>✅ Add, edit & delete events</div>
                    <div>✅ See equipment needed at a glance</div>
                    <div>✅ Keep events private to your family</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Side panel: how it works / notes */}
          <div className="col-lg-5 d-flex flex-column gap-3">
            <div className="card h-100">
              <div className="card-body">
                <h5 className="card-title mb-3">How the organiser works</h5>
                <ol className="ps-3 mb-3 small">
                  <li className="mb-2">
                    <strong>Register or log in</strong> to create a private family group.
                  </li>
                  <li className="mb-2">
                    <strong>Add events</strong> like swimming, clubs, appointments and play dates
                    with times, locations and required items.
                  </li>
                  <li className="mb-2">
                    <strong>Browse & search</strong> your schedule by event name, location or
                    equipment so you can find things quickly.
                  </li>
                  <li>
                    <strong>Manage family members</strong> (administrators only) and control who can
                    help look after the schedule.
                  </li>
                </ol>

                <div className="alert alert-info mb-0 small">
                  <strong>Heads up:</strong> you’ll need to{' '}
                  <Link to="/login" className="alert-link">
                    log in
                  </Link>{' '}
                  to work with events. Only <strong>administrators</strong> can add new events (this
                  is enforced by the back-end).
                </div>
              </div>
            </div>

            <div className="card border-0" style={{ background: '#eef2ff' }}>
              <div className="card-body small">
                <h6
                  className="mb-2 text-muted text-uppercase"
                  style={{ letterSpacing: '0.08em' }}
                >
                  Today’s quick checklist
                </h6>
                <ul className="mb-0 ps-3">
                  <li>Check what events are coming up this week.</li>
                  <li>Make sure each event has the right equipment listed.</li>
                  <li>Invite other parents/carers by adding them as family members.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ===== Logged-in dashboard home =====
  return (
    <div className="container-main container-fluid py-4">
      <div className="row g-4">
        {/* Left: welcome + shortcuts */}
        <div className="col-lg-7">
          <div className="card border-0 events-card">
            <div className="card-body p-4">
              <small className="text-muted d-block mb-1">
                {auth.userfamily} · Family Organiser
              </small>
              <h1 className="fw-bold mb-2">Welcome back, {auth.username}</h1>
              <p className="lead text-muted mb-4">
                Here’s a quick snapshot of what&apos;s coming up for your family.
              </p>

              <div className="row g-3 mb-4">
                <div className="col-sm-4">
                  <div className="card border-0 h-100" style={{ background: '#eef2ff' }}>
                    <div className="card-body py-3 px-3">
                      <div className="small text-muted mb-1">Upcoming events</div>
                      <div className="h4 mb-0">{upcoming.length}</div>
                    </div>
                  </div>
                </div>
                <div className="col-sm-4">
                  <div className="card border-0 h-100" style={{ background: '#ecfdf5' }}>
                    <div className="card-body py-3 px-3">
                      <div className="small text-muted mb-1">Today&apos;s date</div>
                      <div className="h6 mb-0">
                        {new Date().toLocaleDateString(undefined, {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-sm-4">
                  <div className="card border-0 h-100" style={{ background: '#fef3c7' }}>
                    <div className="card-body py-3 px-3">
                      <div className="small text-muted mb-1">Your role</div>
                      <div className="h6 mb-0 text-capitalize">{auth.userrole}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <Link to="/events" className="btn btn-primary">
                  Open family events
                </Link>
                {auth.userrole === 'administrator' && (
                  <Link to="/manage-users" className="btn btn-outline-primary">
                    Manage family members
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: upcoming events list */}
        <div className="col-lg-5">
          <div className="card events-card h-100">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h5 className="card-title mb-0">Next events</h5>
                  <small className="text-muted">
                    {loading
                      ? 'Loading…'
                      : upcoming.length
                      ? 'Your next few events'
                      : 'No upcoming events yet'}
                  </small>
                </div>
                <Link to="/events" className="small">
                  View all
                </Link>
              </div>

              {loading ? (
                <p className="text-muted mb-0">Loading events…</p>
              ) : upcoming.length === 0 ? (
                <p className="text-muted mb-0">
                  Nothing scheduled yet. Create your first event from the Events page.
                </p>
              ) : (
                <ul className="list-group list-group-flush">
                  {upcoming.map((ev) => (
                    <li
                      key={ev._id || ev.id || ev.event}
                      className="list-group-item px-0 d-flex flex-column"
                    >
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <div className="fw-semibold">{ev.event}</div>
                          <small className="text-muted">
                            {formatDate(ev.date)}{' '}
                            {ev.startTime
                              ? `${ev.startTime}${ev.endTime ? `–${ev.endTime}` : ''}`
                              : ''}
                            {ev.location ? ` · ${ev.location}` : ''}
                          </small>
                        </div>
                        {ev.organiser && (
                          <span className="badge text-bg-secondary ms-2">
                            {ev.organiser}
                          </span>
                        )}
                      </div>
                      {ev.requiredItems && (
                        <small className="mt-1 text-muted">
                          Equipment: {ev.requiredItems}
                        </small>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
