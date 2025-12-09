import { useState, useEffect } from 'react'
import api from '../api'

export default function EventForm({ currentUser, currentFamily, currentRole, onAdded = () => {} }) {
  const [form, setForm] = useState({
    event: '',
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    requiredItems: '',
    username: currentUser || '',
    userfamily: currentFamily || '',
    userrole: currentRole || '',
    participants: currentUser ? [currentUser] : []   // 🔹 NEW: selected participants
  })
  const [status, setStatus] = useState(null)
  const [familyUsers, setFamilyUsers] = useState([]) // 🔹 NEW: list of users in this family

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }))

  // 🔹 Load family members so organiser can choose participants
  useEffect(() => {
    async function loadUsers() {
      try {
        const all = await api.apiGetAllUsers()
        const family = (all || []).filter(u => u.familyId === currentFamily)
        setFamilyUsers(family)
      } catch (err) {
        console.error('Error loading users for participants:', err)
      }
    }
    if (currentFamily) {
      loadUsers()
    }
  }, [currentFamily])

  // 🔹 Toggle participant selection
  const toggleParticipant = (username) => {
    setForm(f => {
      const exists = f.participants.includes(username)
      return {
        ...f,
        participants: exists
          ? f.participants.filter(p => p !== username)
          : [...f.participants, username]
      }
    })
  }

  const submit = async (e) => {
    e.preventDefault()
    if (currentRole !== 'administrator') {
      alert('Only administrators may add events (server requires organiser to be administrator).')
      return
    }
    setStatus('submitting')
    try {
      // controller.post_new_event expects certain fields as used in controller
      const payload = {
        event: form.event,
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        location: form.location,
        requiredItems: form.requiredItems,
        username: currentUser,
        userfamily: currentFamily,
        userrole: currentRole,
        participants: form.participants || []   // 🔹 NEW: send participants to backend
      }
      const resp = await api.apiPostNewEvent(payload)
      console.log('add event resp:', resp)
      setStatus('done')
      onAdded()
      setForm({
        event: '',
        date: '',
        startTime: '',
        endTime: '',
        location: '',
        requiredItems: '',
        username: currentUser || '',
        userfamily: currentFamily || '',
        userrole: currentRole || '',
        participants: currentUser ? [currentUser] : []   // reset with organiser selected
      })
    } catch (err) {
      console.error(err)
      setStatus('error')
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="mb-2">
        <label>Event name</label>
        <input
          className="form-control"
          value={form.event}
          onChange={e => update('event', e.target.value)}
          required
        />
      </div>
      <div className="mb-2">
        <label>Date</label>
        <input
          type="date"
          className="form-control"
          value={form.date}
          onChange={e => update('date', e.target.value)}
          required
        />
      </div>
      <div className="mb-2 d-flex gap-2">
        <div className="flex-fill">
          <label>Start</label>
          <input
            type="time"
            className="form-control"
            value={form.startTime}
            onChange={e => update('startTime', e.target.value)}
          />
        </div>
        <div className="flex-fill">
          <label>End</label>
          <input
            type="time"
            className="form-control"
            value={form.endTime}
            onChange={e => update('endTime', e.target.value)}
          />
        </div>
      </div>
      <div className="mb-2">
        <label>Location</label>
        <input
          className="form-control"
          value={form.location}
          onChange={e => update('location', e.target.value)}
        />
      </div>
      <div className="mb-2">
        <label>Required items (comma separated)</label>
        <input
          className="form-control"
          value={form.requiredItems}
          onChange={e => update('requiredItems', e.target.value)}
        />
      </div>

      {/* 🔹 NEW: participants picker */}
      <div className="mb-3">
        <label className="form-label">Participants</label>
        {familyUsers.length === 0 ? (
          <p className="text-muted mb-0">No family members found yet.</p>
        ) : (
          <div className="border rounded p-2" style={{ maxHeight: '180px', overflowY: 'auto' }}>
            {familyUsers.map(u => (
              <div className="form-check" key={u._id || u.username}>
                <input
                  className="form-check-input"
                  type="checkbox"
                  id={`p-${u._id || u.username}`}
                  checked={form.participants.includes(u.username)}
                  onChange={() => toggleParticipant(u.username)}
                />
                <label className="form-check-label" htmlFor={`p-${u._id || u.username}`}>
                  {u.username} {u.username === currentUser && <span className="text-muted">(organiser)</span>}
                </label>
              </div>
            ))}
          </div>
        )}
      </div>

      <button className="btn btn-primary" type="submit">Add event</button>
      {status === 'done' && <div className="alert alert-success mt-2">Event added</div>}
      {status === 'error' && <div className="alert alert-danger mt-2">Error adding event</div>}
    </form>
  )
}
