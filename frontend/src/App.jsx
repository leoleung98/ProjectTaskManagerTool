import React, { useCallback, useEffect, useState } from 'react'
import { Outlet, Route, Routes, useNavigate, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './components/Login'
import SignUp from './components/SignUp'
import Dashboard from './pages/Dashboard'
import PendingPage from './pages/PendingPage'
import CompletePage from './pages/CompletePage'
import Profile from './components/Profile'

const ProtectedLayout = ({ currentUser, onLogout }) => (
  <Layout user={currentUser} onLogout={onLogout}>
    <Outlet />
  </Layout>
)

const App = () => {
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(() => {
    const stored = localStorage.getItem('currentUser')
    return stored ? JSON.parse(stored) : null
  })

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser))
    } else {
      localStorage.removeItem('currentUser')
    }
  }, [currentUser])

  const handleAuthSubmit = useCallback((data) => {
    if (data.token) localStorage.setItem("token", data.token);

    const user = {
      email: data.email,
      name: data.name || "User",
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name || "User")}&background=random`,
    };

    setCurrentUser(user);
    navigate('/', { replace: true });
  }, [navigate]);


  const handleLogout = () => {
    localStorage.removeItem('token')
    setCurrentUser(null)
    navigate('/login', { replace: true })
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <Login onSubmit={handleAuthSubmit} onSwitchMode={() => navigate('/signup')} />
          </div>
        }
      />

      <Route
        path="/signup"
        element={
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <SignUp onSubmit={handleAuthSubmit} onSwitchMode={() => navigate('/login')} />
          </div>
        }
      />

      <Route element={ currentUser ? ( <ProtectedLayout currentUser={currentUser} onLogout={handleLogout} />) : 
        ( <Navigate to="/login" replace />)}>
        <Route path='/' element={<Dashboard/>} />
        <Route path='/pending' element={<PendingPage/>}></Route>
        <Route path='/complete' element={<CompletePage/>}></Route>
        <Route path='/profile' element={<Profile user={currentUser} setCurrentUser={setCurrentUser} onLogout={handleLogout}/>}></Route>
      </Route>

      <Route path="*" element={<Navigate to={currentUser ? '/' : '/login'} replace />} />
    </Routes>
  )
}

export default App
