import { useState } from 'react'
import api from '../api'
import { useNavigate, Link } from 'react-router-dom'

export default function Register() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(null)
  const nav = useNavigate()

  const doRegister = async (e) => {
    e.preventDefault()
    setMsg('Creating your family organiser...')

    const resp = await api.apiRegister(username, password)
    console.log('register response:', resp)

    if (resp && resp.success) {
      setMsg(
        '✅ Family organiser created!\nYou are the administrator of this new family group. Redirecting to login...'
      )
      setTimeout(() => nav('/login'), 1500)
    } else {
      setMsg(resp?.msg || '❌ Registration failed. Try again.')
    }
  }

  return (
    <div className="auth-page container-main container-fluid">
      <div className="row justify-content-center align-items-start w-100">
        {/* Left: intro */}
        <div className="col-12 col-lg-6 mb-4 mb-lg-0">
          <h1 className="auth-title mb-3">Create your family organiser</h1>
          <p className="auth-lead mb-3">
            Set up a private space for your household to keep track of activities,
            equipment and responsibilities.
          </p>
          <ul className="auth-list mb-4">
            <li>You&apos;ll become the administrator for this new family group.</li>
            <li>
              Add children, partners or other carers later via{' '}
              <strong>Manage Users</strong>.
            </li>
            <li>Each family has its own separate events and members.</li>
          </ul>
        </div>

        {/* Right: form card */}
        <div className="col-12 col-lg-5">
          <div className="card auth-card border-0">
            <div className="card-body p-4 p-md-5">
              <h4 className="mb-3">Create admin account</h4>
              <p className="auth-subtitle mb-4">
                This account will manage events and invite other family members.
              </p>

              <form onSubmit={doRegister}>
                <div className="mb-3">
                  <label className="form-label">Username</label>
                  <input
                    className="form-control"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                  <div className="form-text">
                    Use at least 8 characters with a mix of letters and numbers.
                  </div>
                </div>

                <button className="btn btn-primary w-100" type="submit">
                  Create family organiser
                </button>

                {msg && (
                  <div className="alert alert-info mt-3 mb-0 auth-alert-preline">
                    {msg}
                  </div>
                )}
              </form>

              <div className="text-center auth-footer-text mt-3">
                Already have a family organiser?{' '}
                <Link to="/login">Login instead</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
