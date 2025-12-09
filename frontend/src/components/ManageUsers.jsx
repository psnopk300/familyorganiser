import { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../contexts/AuthContext'
import FamilyMemberForm from './FamilyMemberForm'

export default function ManageUsers() {
  const { auth } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState(null)

  // editing existing user
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ username: '', role: 'member', password: '' })

  // only admins can manage users
  if (!auth || auth.userrole !== 'administrator') {
    return (
      <div className="container-main container py-4">
        <h3>Manage Family Members</h3>
        <p className="text-muted">Only administrators can manage users.</p>
      </div>
    )
  }

  // load family users
  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        setStatus('Loading family members...')
        const all = await api.apiGetAllUsers()
        const familyUsers = (all || []).filter((u) => u.familyId === auth.userfamily)
        setUsers(familyUsers)
        setStatus(null)
      } catch (err) {
        console.error(err)
        setStatus('Error loading users')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [auth.userfamily])

  const startEdit = (u) => {
    setEditingId(u._id)
    setEditForm({
      username: u.username || '',
      role: u.role || 'member',
      password: '', // never prefill password
    })
    setStatus(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditForm({ username: '', role: 'member', password: '' })
    setStatus(null)
  }

  const handleEditChange = (e) => {
    const { name, value } = e.target
    setEditForm((f) => ({ ...f, [name]: value }))
  }

  const saveEdit = async (e) => {
    e.preventDefault()
    if (!editingId) return

    try {
      setStatus('Saving changes...')

      const payload = {
        username: editForm.username,
        role: editForm.role,
        familyId: auth.userfamily,
      }

      // only send password if something was typed
      if (editForm.password && editForm.password.trim().length > 0) {
        payload.password = editForm.password.trim()
      }

      const resp = await api.apiUpdateUser(editingId, payload)
      console.log('👤 update user resp:', resp)

      if (resp && resp.success) {
        const updatedUser = resp.user || { ...payload, _id: editingId }
        // strip password from local state
        delete updatedUser.password
        setUsers((prev) =>
          prev.map((u) => (u._id === editingId ? { ...u, ...updatedUser } : u)),
        )
        setStatus('User updated')
        setEditingId(null)
      } else {
        setStatus(resp?.message || 'Update failed')
      }
    } catch (err) {
      console.error(err)
      setStatus('Error updating user')
    }
  }

  const deleteUser = async (userId) => {
    if (!window.confirm('Delete this user?')) return

    try {
      setStatus('Deleting user...')
      const resp = await api.apiDeleteUser(userId)
      console.log('🗑 delete user resp:', resp)

      if (resp && resp.success) {
        setUsers((prev) => prev.filter((u) => u._id !== userId))
        setStatus('User deleted')
      } else {
        setStatus(resp?.message || 'Delete failed')
      }
    } catch (err) {
      console.error(err)
      setStatus('Error deleting user')
    }
  }

  // called by FamilyMemberForm when a new user is added successfully
  const handleUserCreated = (user) => {
    setUsers((prev) => [...prev, user])
  }

  return (
    <div className="container-main container-fluid">
      {/* Header / hero-ish section */}
      <div className="row mb-3">
        <div className="col-lg-8">
          <h1 className="display-6 mb-2">Manage your family members</h1>
          <p className="lead text-muted mb-0">
            Add parents, children and carers to <strong>{auth.userfamily}</strong> and control
            who can manage events.
          </p>
        </div>
        <div className="col-lg-4 d-flex align-items-center justify-content-lg-end mt-3 mt-lg-0">
          <div className="small text-muted text-lg-end">
            You&apos;re logged in as{' '}
            <strong>
              {auth.username} ({auth.userrole})
            </strong>
          </div>
        </div>
      </div>

      {/* Status line */}
      {status && <div className="alert alert-info py-2">{status}</div>}

      {/* Two-column layout: form + list */}
      <div className="row g-4 mt-1">
        {/* Left: add new member */}
        <div className="col-lg-5">
          <FamilyMemberForm
            familyId={auth.userfamily}
            onCreated={handleUserCreated}
            onStatus={setStatus}
          />
        </div>

        {/* Right: existing users */}
        <div className="col-lg-7">
          <div className="card">
            <div className="card-body">
              <h5 className="card-title">Existing family members</h5>
              {loading ? (
                <p className="text-muted">Loading...</p>
              ) : users.length === 0 ? (
                <p className="text-muted">No users found for this family.</p>
              ) : (
                <ul className="list-group">
                  {users.map((u) => {
                    const isEditing = editingId === u._id
                    return (
                      <li
                        key={u._id || u.username}
                        className="list-group-item d-flex flex-column flex-md-row align-items-md-center gap-2"
                      >
                        {isEditing ? (
                          <form
                            className="d-flex flex-column flex-md-row flex-grow-1 gap-2"
                            onSubmit={saveEdit}
                          >
                            <div className="flex-grow-1">
                              <label className="form-label mb-0 small">Username</label>
                              <input
                                name="username"
                                className="form-control form-control-sm"
                                value={editForm.username}
                                onChange={handleEditChange}
                                required
                              />
                            </div>
                            <div className="flex-grow-1">
                              <label className="form-label mb-0 small">New password</label>
                              <input
                                name="password"
                                type="password"
                                className="form-control form-control-sm"
                                value={editForm.password}
                                onChange={handleEditChange}
                                placeholder="Leave blank to keep current"
                              />
                            </div>
                            <div style={{ minWidth: '170px' }}>
                              <label className="form-label mb-0 small">Role</label>
                              <select
                                name="role"
                                className="form-select form-select-sm"
                                value={editForm.role}
                                onChange={handleEditChange}
                              >
                                <option value="member">Member</option>
                                <option value="administrator">Administrator</option>
                              </select>
                            </div>
                            <div className="d-flex gap-1 ms-md-auto">
                              <button type="submit" className="btn btn-primary btn-sm">
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={cancelEdit}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="flex-grow-1">
                              <strong>{u.username}</strong>
                              <span className="text-muted"> — {u.role}</span>
                            </div>
                            <div className="d-flex gap-1 ms-md-auto">
                              <button
                                className="btn btn-outline-primary btn-sm"
                                onClick={() => startEdit(u)}
                              >
                                Edit
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => deleteUser(u._id)}
                              >
                                Delete
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
