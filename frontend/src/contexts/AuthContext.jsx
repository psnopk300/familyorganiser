import React, { createContext, useState, useContext } from 'react'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const tokenSaved = localStorage.getItem('token')
  const initial = tokenSaved ? {
    token: tokenSaved,
    username: localStorage.getItem('username'),
    userrole: localStorage.getItem('userrole'),
    userfamily: localStorage.getItem('userfamily'),
  } : { token: null, username: null, userrole: null, userfamily: null }

  const [auth, setAuth] = useState(initial)

  const login = ({ token, username, userrole, userfamily, expiresIn }) => {
    localStorage.setItem('token', token)
    localStorage.setItem('username', username)
    localStorage.setItem('userrole', userrole)
    localStorage.setItem('userfamily', userfamily)
    setAuth({ token, username, userrole, userfamily })
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    localStorage.removeItem('userrole')
    localStorage.removeItem('userfamily')
    setAuth({ token: null, username: null, userrole: null, userfamily: null })
  }

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
