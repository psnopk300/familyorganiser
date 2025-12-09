import { useAuth } from '../contexts/AuthContext'
import api from '../api'
import { useState, useEffect } from 'react'

export default function EventItem({ event, onDeleted = () => {} }) {
  const { auth } = useAuth()

  // local copy so UI updates immediately on edit
  const [localEvent, setLocalEvent] = useState(event)
  const [status, setStatus] = useState(null)
  const [isEditing, setIsEditing] = useState(false)

  const [form, setForm] = useState({
    event: localEvent.event || '',
    date: localEvent.date || '',
    startTime: localEvent.startTime || '',
    endTime: localEvent.endTime || '',
    location: localEvent.location || '',
    requiredItems: localEvent.requiredItems || '',
    // NEW: participants as an array, matching EventForm
    participants:
      Array.isArray(localEvent.participants) && localEvent.participants.length
        ? localEvent.participants
        : auth?.username
        ? [auth.username]
        : [],
  })

  // NEW: family users to render participant checkboxes
  const [familyUsers, setFamilyUsers] = useState([])

  // Load family members once (same idea as EventForm)
  useEffect(() => {
    async function loadUsers() {
      try {
        const all = await api.apiGetAllUsers()
        const family = (all || []).filter((u) => u.familyId === auth.userfamily)
        setFamilyUsers(family)
      } catch (err) {
        console.error('Error loading users for participants (edit):', err)
      }
    }
    if (auth?.userfamily) {
      loadUsers()
    }
  }, [auth?.userfamily])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  // toggle participant checkbox (same behaviour as EventForm)
  const toggleParticipant = (username) => {
    setForm((f) => {
      const exists = f.participants.includes(username)
      return {
        ...f,
        participants: exists
          ? f.participants.filter((p) => p !== username)
          : [...f.participants, username],
      }
    })
  }

  const canModify =
    auth &&
    (auth.username === localEvent.organiser || auth.userrole === 'administrator')

  const eventId = localEvent._id || localEvent.id

  const handleDelete = async () => {
    if (!auth || !auth.username) {
      alert('You must be logged in to delete events.')
      return
    }

    if (!canModify) {
      alert('Only the organiser or an administrator may delete this event.')
      return
    }

    if (!window.confirm('Delete this event?')) return

    if (!eventId) {
      console.error('❌ No event _id or id on event:', localEvent)
      setStatus('No event id – cannot delete')
      return
    }

    setStatus('Deleting...')

    try {
      const resp = await api.apiDeleteEvent(eventId, auth.username, auth.userfamily)
      console.log('🗑 delete response:', resp)

      if (resp && resp.success) {
        setStatus('Deleted')
        // show "Deleted" briefly before removing from the list
        setTimeout(() => {
          onDeleted(eventId)
        }, 1500)
      } else {
        setStatus(resp?.message || 'Delete failed')
      }
    } catch (err) {
      console.error('❌ delete error:', err)
      setStatus('Error deleting')
    }
  }

  const handleEditToggle = () => {
    setIsEditing((v) => !v)
    setStatus(null)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!auth || !auth.username) {
      alert('You must be logged in to update events.')
      return
    }

    if (!canModify) {
      alert('Only the organiser or an administrator may update this event.')
      return
    }

    if (!eventId) {
      console.error('❌ No event _id or id on event:', localEvent)
      setStatus('No event id – cannot update')
      return
    }

    setStatus('Saving...')

    try {
      const payload = {
        ...form,
        username: auth.username,
        userfamily: auth.userfamily,
        // form.participants is already an array of usernames
      }

      const resp = await api.apiUpdateEvent(eventId, payload)
      console.log('✏️ update response:', resp)

      if (resp && resp.success && resp.event) {
        setLocalEvent(resp.event)
        setStatus('Updated')
        setIsEditing(false)
      } else {
        setStatus(resp?.message || 'Update failed')
      }
    } catch (err) {
      console.error('❌ update error:', err)
      setStatus('Error updating')
    }
  }

  return (
    <div className="card mb-3 shadow-sm">
      <div className="card-body">
        {isEditing ? (
          <>
            <h5 className="card-title mb-3">Edit event</h5>
            <form onSubmit={handleSave}>
              <div className="mb-2">
                <label className="form-label">Event name</label>
                <input
                  name="event"
                  className="form-control"
                  value={form.event}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-2">
                <label className="form-label">Date</label>
                <input
                  name="date"
                  type="date"
                  className="form-control"
                  value={form.date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-2 d-flex gap-2">
                <div className="flex-fill">
                  <label className="form-label">Start time</label>
                  <input
                    name="startTime"
                    type="time"
                    className="form-control"
                    value={form.startTime}
                    onChange={handleChange}
                  />
                </div>
                <div className="flex-fill">
                  <label className="form-label">End time</label>
                  <input
                    name="endTime"
                    type="time"
                    className="form-control"
                    value={form.endTime}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="mb-2">
                <label className="form-label">Location</label>
                <input
                  name="location"
                  className="form-control"
                  value={form.location}
                  onChange={handleChange}
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Required items</label>
                <input
                  name="requiredItems"
                  className="form-control"
                  value={form.requiredItems}
                  onChange={handleChange}
                />
              </div>

              {/* NEW: Participants picker, same style as EventForm */}
              <div className="mb-3">
                <label className="form-label">Participants</label>
                {familyUsers.length === 0 ? (
                  <p className="text-muted mb-0">No family members found yet.</p>
                ) : (
                  <div
                    className="border rounded p-2"
                    style={{ maxHeight: '180px', overflowY: 'auto' }}
                  >
                    {familyUsers.map((u) => (
                      <div className="form-check" key={u._id || u.username}>
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id={`p-edit-${u._id || u.username}`}
                          checked={form.participants.includes(u.username)}
                          onChange={() => toggleParticipant(u.username)}
                        />
                        <label
                          className="form-check-label"
                          htmlFor={`p-edit-${u._id || u.username}`}
                        >
                          {u.username}{' '}
                          {u.username === localEvent.organiser && (
                            <span className="text-muted">(organiser)</span>
                          )}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="d-flex gap-2 align-items-center">
                <button type="submit" className="btn btn-primary">
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleEditToggle}
                >
                  Cancel
                </button>
                <span className="ms-auto text-muted" style={{ fontSize: '0.85rem' }}>
                  {status}
                </span>
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="d-flex justify-content-between align-items-start mb-2">
              <div>
                <h5 className="card-title mb-1">{localEvent.event}</h5>
                <small className="text-muted">
                  {localEvent.date}{' '}
                  {localEvent.startTime
                    ? `${localEvent.startTime}–${localEvent.endTime}`
                    : ''}
                </small>
              </div>
              {localEvent.organiser && (
                <span className="badge text-bg-secondary">
                  {localEvent.organiser}
                </span>
              )}
            </div>

            <p className="mb-1">
              <strong>Location:</strong> {localEvent.location || '-'}
            </p>
            <p className="mb-1">
              <strong>Equipment:</strong> {localEvent.requiredItems || '-'}
            </p>
            <p className="mb-1">
              <strong>Participants:</strong>{' '}
              {(localEvent.participants || []).length
                ? (localEvent.participants || []).join(', ')
                : 'None'}
            </p>

            <div className="d-flex gap-2 align-items-center mt-2">
              {canModify && (
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={handleEditToggle}
                >
                  Edit
                </button>
              )}
              {canModify && (
                <button className="btn btn-danger btn-sm" onClick={handleDelete}>
                  Delete
                </button>
              )}
              <span className="ms-auto text-muted" style={{ fontSize: '0.85rem' }}>
                {status}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
