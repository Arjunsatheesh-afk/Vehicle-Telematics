import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole]         = useState('admin')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const navigate = useNavigate()
  const { login } = useAuth()

  useEffect(() => {
    const checkDevice = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    checkDevice()
    window.addEventListener('resize', checkDevice)
    return () => window.removeEventListener('resize', checkDevice)
  }, [])

  useEffect(() => {
    if (isMobile) {
      setRole('driver')
    } else {
      setRole('admin')
    }
  }, [isMobile])

  const handleLogin = async () => {
    if (!username || !password) {
      setError('Please enter username and password')
      return
    }
    setLoading(true)
    setError('')

    const result = await login(username, password, role)

    if (result.success) {
      if (result.data.role === 'admin') {
        navigate('/admin')
      } else if (result.data.role === 'driver') {
        navigate('/driver')
      } else if (result.data.role === 'assistant') {
        navigate('/assistant')
      }
    } else {
      setError(result.message)
    }
    setLoading(false)
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconWrapper}>🚌</div>
        <h1 style={styles.title}>Vehicle Telematics</h1>
        <p style={styles.subtitle}>
          {isMobile ? 'Driver & Staff Portal' : 'Admin Control Panel'}
        </p>

        <div style={styles.inputGroup}>
          <label style={styles.label}>Username</label>
          <input
            style={styles.input}
            type="text"
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div style={styles.inputGroup}>
          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {!isMobile && (
          <div style={styles.badge}>
            Logging in as Admin
          </div>
        )}

        {error && <p style={styles.error}>{error}</p>}

        <button
          style={{
            ...styles.button,
            opacity: loading ? 0.7 : 1
          }}
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f2f5',
    padding: '20px',
  },
  card: {
    backgroundColor: 'white',
    padding: '40px',
    borderRadius: '16px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.1)',
    width: '100%',
    maxWidth: '400px',
  },
  iconWrapper: {
    textAlign: 'center',
    fontSize: '48px',
    marginBottom: '12px',
  },
  title: {
    textAlign: 'center',
    color: '#1a1a2e',
    marginBottom: '8px',
    fontSize: '22px',
    fontWeight: '700',
  },
  subtitle: {
    textAlign: 'center',
    color: '#666',
    marginBottom: '28px',
    fontSize: '13px',
  },
  inputGroup: {
    marginBottom: '18px',
  },
  label: {
    display: 'block',
    marginBottom: '6px',
    color: '#333',
    fontWeight: '600',
    fontSize: '13px',
  },
  input: {
    width: '100%',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    fontSize: '14px',
    boxSizing: 'border-box',
    outline: 'none',
  },
  badge: {
    backgroundColor: '#eef2ff',
    color: '#4361ee',
    padding: '10px',
    borderRadius: '8px',
    textAlign: 'center',
    fontSize: '13px',
    fontWeight: '600',
    marginBottom: '18px',
  },
  button: {
    width: '100%',
    padding: '14px',
    backgroundColor: '#4361ee',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '8px',
  },
  error: {
    color: 'red',
    fontSize: '13px',
    marginBottom: '10px',
  }
}

export default Login