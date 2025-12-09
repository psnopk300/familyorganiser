import { Link, Outlet, useNavigate, NavLink } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Navigation(){
  const { auth, logout } = useAuth()
  const nav = useNavigate()

  const handleLogout = () => {
    logout()
    nav('/login')
  }

  return (
    <>
      <nav className="navbar navbar-expand-lg app-navbar px-4">
        <NavLink className="navbar-brand fw-bold" to="/">
          FamilyOrg
        </NavLink>

        <div className="collapse navbar-collapse show">
          <ul className="navbar-nav me-auto gap-2">
            <li className="nav-item">
              <NavLink className="nav-link" to="/">Home</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/events">Events</NavLink>
            </li>
            {auth.userrole === 'administrator' && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/manage-users">
                  Manage Users
                </NavLink>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-3">
            {auth.token ? (
              <>
                <div className="nav-user">
                  {auth.username}
                  <span className="text-muted ms-1">({auth.userfamily})</span>
                </div>
                <button
                  className="btn btn-outline-danger btn-sm"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-outline-primary btn-sm" to="/login">
                  Login
                </Link>
                <Link className="btn btn-primary btn-sm" to="/register">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <Outlet />
    </>
  )
}

