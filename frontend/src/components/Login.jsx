import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState(null)
  const { login } = useAuth()
  const nav = useNavigate()

  const doLogin = async (e) => {
    e.preventDefault()
    setErr(null)
    try {
      const resp = await api.apiLogin(username, password)
      if (resp && resp.success && resp.token) {
        login({
          token: resp.token,
          username: resp.username,
          userrole: resp.userrole,
          userfamily: resp.userfamily,
        })
        nav('/')
      } else {
        setErr('Login failed. Please check your username and password.')
      }
    } catch (error) {
      console.error(error)
      setErr('Login error. Please try again.')
    }
  }

  return (
    <div className="auth-page container-main container-fluid">
      <div className="row justify-content-center w-100">
        <div className="col-12 col-md-8 col-lg-6 col-xl-5">
          <div className="card auth-card border-0">
            <div className="card-body p-4 p-md-5">
              <h2 className="auth-title mb-2">Welcome back</h2>
              <p className="auth-subtitle mb-4">
                Sign in to manage your family&apos;s events and members.
              </p>

              <form onSubmit={doLogin}>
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
                    autoComplete="current-password"
                    required
                  />
                </div>

                <button className="btn btn-primary w-100 mb-3" type="submit">
                  Login
                </button>

                {err && (
                  <div className="alert alert-danger py-2 mb-3">
                    {err}
                  </div>
                )}

                <div className="text-center auth-footer-text">
                  Don&apos;t have a family organiser yet?{' '}
                  <Link to="/register">Create one</Link>
                </div>
              </form>
            </div>
          </div>

          <p className="text-center auth-footer-text mt-3 mb-0">
            Your family data stays private to your family group.
          </p>
        </div>
      </div>
    </div>
  )
}
