// src/components/FamilyMemberForm.jsx
import { useState } from 'react'
import api from '../api'

export default function FamilyMemberForm({ familyId, onCreated = () => {}, onStatus = () => {} }) {
  const [newForm, setNewForm] = useState({
    username: '',
    password: '',
    role: 'member',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleNewChange = (e) => {
    const { name, value } = e.target
    setNewForm((f) => ({ ...f, [name]: value }))
  }

  const addUser = async (e) => {
    e.preventDefault()
    if (!newForm.username || !newForm.password) {
      onStatus('Username and password are required')
      return
    }

    try {
      setSubmitting(true)
      onStatus('Creating user...')
      const payload = {
        username: newForm.username,
        password: newForm.password,
        role: newForm.role,
        familyId,
      }
      const resp = await api.apiAddFamilyMember(payload)
      console.log('➕ add user resp:', resp)

      if (resp && resp.success) {
        const created = resp.user
        onCreated(created)
        setNewForm({ username: '', password: '', role: 'member' })
        onStatus('User created')
      } else {
        onStatus(resp?.message || 'Create failed')
      }
    } catch (err) {
      console.error(err)
      onStatus('Error creating user')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="card mb-4">
      <div className="card-body">
        <h5 className="card-title">Add new family member</h5>
        <form className="row g-2 align-items-end" onSubmit={addUser}>
          <div className="col-md-3">
            <label className="form-label">Username</label>
            <input
              name="username"
              className="form-control"
              value={newForm.username}
              onChange={handleNewChange}
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Password</label>
            <input
              name="password"
              type="password"
              className="form-control"
              value={newForm.password}
              onChange={handleNewChange}
              required
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Role</label>
            <select
              name="role"
              className="form-select"
              value={newForm.role}
              onChange={handleNewChange}
            >
              <option value="member">Member</option>
              <option value="administrator">Administrator</option>
            </select>
          </div>
          <div className="col-md-2 d-grid">
            <button type="submit" className="btn btn-success" disabled={submitting}>
              {submitting ? 'Adding…' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
