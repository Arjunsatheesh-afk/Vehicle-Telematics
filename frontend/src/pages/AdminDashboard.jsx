import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import axios from 'axios'

const BACKEND_URL = 'http://localhost:8000'

function AdminDashboard() {
  const [dashboard, setDashboard]     = useState(null)
  const [drivers, setDrivers]         = useState([])
  const [loading, setLoading]         = useState(true)
  const [lastUpdated, setLastUpdated] = useState('')
  const [activeTab, setActiveTab]     = useState('dashboard')
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData]       = useState({
    driver_id: '', name: '', bus_id: '', password: '', role: 'driver'
  })
  const [formError, setFormError]   = useState('')
  const [formSuccess, setFormSuccess] = useState('')

  const { user, logout } = useAuth()
  const navigate         = useNavigate()

  const fetchDashboard = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/dashboard`)
      setDashboard(res.data)
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (err) {
      console.log('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchDrivers = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/drivers`)
      setDrivers(res.data.drivers)
    } catch (err) {
      console.log('Error:', err)
    }
  }

  useEffect(() => {
    fetchDashboard()
    fetchDrivers()
    const interval = setInterval(() => {
      fetchDashboard()
      fetchDrivers()
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleAddDriver = async () => {
    if (!formData.driver_id || !formData.name ||
        !formData.password ||
        (formData.role === 'driver' && !formData.bus_id)) {
      setFormError('Please fill all required fields')
      return
    }
    try {
      await axios.post(`${BACKEND_URL}/add-driver`, formData)
      setFormSuccess(`${formData.role === 'driver'
        ? 'Driver' : 'Assistant'} added successfully!`)
      setFormError('')
      setFormData({
        driver_id: '', name: '', bus_id: '', password: '', role: 'driver'
      })
      fetchDrivers()
      setTimeout(() => {
        setFormSuccess('')
        setShowAddForm(false)
      }, 2000)
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to add driver')
    }
  }

  const handleDeleteDriver = async (driver_id) => {
    if (!window.confirm('Are you sure you want to remove this driver?')) return
    try {
      await axios.delete(`${BACKEND_URL}/drivers/${driver_id}`)
      fetchDrivers()
    } catch (err) {
      console.log('Error:', err)
    }
  }

  const getPredictionColor = (prediction) => {
    if (prediction === 'AGGRESSIVE') return '#ff4444'
    if (prediction === 'SLOW')       return '#ffaa00'
    if (prediction === 'NORMAL')     return '#00cc66'
    return '#888'
  }

  const getPredictionBg = (prediction) => {
    if (prediction === 'AGGRESSIVE') return '#fff0f0'
    if (prediction === 'SLOW')       return '#fff8e6'
    if (prediction === 'NORMAL')     return '#f0fff6'
    return '#f5f5f5'
  }

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <p style={styles.loadingText}>Loading dashboard...</p>
      </div>
    )
  }

  const summary = dashboard?.summary || {}
  const buses   = dashboard?.active_buses || []
  const recent  = dashboard?.recent_predictions || []

  return (
    <div style={styles.container}>

      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>🚌 Vehicle Telematics</h1>
          <p style={styles.subtitle}>Admin Control Panel — {user?.name}</p>
        </div>
        <div style={styles.headerRight}>
          <p style={styles.lastUpdated}>Last updated: {lastUpdated}</p>
          <div style={styles.headerActions}>
            <div style={styles.liveBadge}>● LIVE</div>
            <button style={styles.logoutBtn} onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        <button
          style={{...styles.tab,
            ...(activeTab === 'dashboard' ? styles.tabActive : {})}}
          onClick={() => setActiveTab('dashboard')}
        >
          📊 Dashboard
        </button>
        <button
          style={{...styles.tab,
            ...(activeTab === 'drivers' ? styles.tabActive : {})}}
          onClick={() => setActiveTab('drivers')}
        >
          👤 Manage Drivers
        </button>
        <button
          style={{...styles.tab,
            ...(activeTab === 'alerts' ? styles.tabActive : {})}}
          onClick={() => setActiveTab('alerts')}
        >
          🔴 Alerts ({summary.total_alerts || 0})
        </button>
      </div>

      {/* ── DASHBOARD TAB ── */}
      {activeTab === 'dashboard' && (
        <>
          {/* Summary Cards */}
          <div style={styles.summaryGrid}>
            <div style={styles.summaryCard}>
              <p style={styles.summaryLabel}>Total Predictions</p>
              <p style={styles.summaryValue}>{summary.total_predictions || 0}</p>
            </div>
            <div style={{...styles.summaryCard,
              borderTop: '4px solid #ff4444'}}>
              <p style={styles.summaryLabel}>Aggressive</p>
              <p style={{...styles.summaryValue, color: '#ff4444'}}>
                {summary.aggressive || 0}
              </p>
            </div>
            <div style={{...styles.summaryCard,
              borderTop: '4px solid #00cc66'}}>
              <p style={styles.summaryLabel}>Normal</p>
              <p style={{...styles.summaryValue, color: '#00cc66'}}>
                {summary.normal || 0}
              </p>
            </div>
            <div style={{...styles.summaryCard,
              borderTop: '4px solid #ffaa00'}}>
              <p style={styles.summaryLabel}>Slow</p>
              <p style={{...styles.summaryValue, color: '#ffaa00'}}>
                {summary.slow || 0}
              </p>
            </div>
            <div style={{...styles.summaryCard,
              borderTop: '4px solid #ff4444'}}>
              <p style={styles.summaryLabel}>Total Alerts</p>
              <p style={{...styles.summaryValue, color: '#ff4444'}}>
                {summary.total_alerts || 0}
              </p>
            </div>
          </div>

          {/* Active Buses */}
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>🚌 Active Buses</h2>
            {buses.length === 0 ? (
              <div style={styles.emptyCard}>
                <p style={styles.emptyText}>
                  No active buses. Start monitoring on the mobile app.
                </p>
              </div>
            ) : (
              <div style={styles.busGrid}>
                {buses.map(bus => (
                  <div key={bus.bus_id} style={{
                    ...styles.busCard,
                    borderLeft: `6px solid ${getPredictionColor(bus.prediction)}`
                  }}>
                    <div style={styles.busHeader}>
                      <div>
                        <p style={styles.busId}>🚌 {bus.bus_id}</p>
                        <p style={styles.driverId}>👤 {bus.driver_id}</p>
                      </div>
                      <div style={{
                        ...styles.predictionBadge,
                        backgroundColor: getPredictionBg(bus.prediction),
                        color: getPredictionColor(bus.prediction),
                      }}>
                        {bus.prediction}
                      </div>
                    </div>
                    <div style={styles.busFooter}>
                      <p style={styles.confidence}>
                        Confidence: {bus.confidence}%
                      </p>
                      <p style={styles.lastSeen}>
                        Last seen: {bus.last_updated}
                      </p>
                    </div>
                    {bus.alert && (
                      <div style={styles.alertBanner}>
                        ⚠️ {bus.alert_message}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Predictions */}
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>📋 Recent Predictions</h2>
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeader}>
                    <th style={styles.th}>ID</th>
                    <th style={styles.th}>Bus</th>
                    <th style={styles.th}>Driver</th>
                    <th style={styles.th}>Prediction</th>
                    <th style={styles.th}>Confidence</th>
                    <th style={styles.th}>Alert</th>
                    <th style={styles.th}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{
                        ...styles.td, textAlign: 'center', color: '#888'
                      }}>
                        No predictions yet
                      </td>
                    </tr>
                  ) : (
                    recent.map(p => (
                      <tr key={p.id} style={{
                        ...styles.tableRow,
                        backgroundColor: p.alert ? '#fff5f5' : '#fff'
                      }}>
                        <td style={styles.td}>{p.id}</td>
                        <td style={styles.td}>{p.bus_id}</td>
                        <td style={styles.td}>{p.driver_id}</td>
                        <td style={styles.td}>
                          <span style={{
                            color: getPredictionColor(p.prediction),
                            fontWeight: 'bold'
                          }}>
                            {p.prediction}
                          </span>
                        </td>
                        <td style={styles.td}>{p.confidence}%</td>
                        <td style={styles.td}>
                          {p.alert ? '🔴 Yes' : '🟢 No'}
                        </td>
                        <td style={styles.td}>{p.timestamp}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── DRIVERS TAB ── */}
      {activeTab === 'drivers' && (
        <div style={styles.section}>
          <div style={styles.driversHeader}>
            <h2 style={styles.sectionTitle}>👤 Manage Drivers & Staff</h2>
            <button
              style={styles.addBtn}
              onClick={() => setShowAddForm(!showAddForm)}
            >
              {showAddForm ? 'Cancel' : '+ Add Driver / Staff'}
            </button>
          </div>

          {/* Add Driver Form */}
          {showAddForm && (
            <div style={styles.formCard}>
              <h3 style={styles.formTitle}>Add New Driver / Staff</h3>

              {/* Role Selector */}
              <div style={styles.roleRow}>
                <button
                  style={{...styles.roleBtn,
                    ...(formData.role === 'driver'
                      ? styles.roleBtnActive : {})}}
                  onClick={() => setFormData({...formData, role: 'driver'})}
                >
                  🚗 Driver
                </button>
                <button
                  style={{...styles.roleBtn,
                    ...(formData.role === 'assistant'
                      ? styles.roleBtnActive : {})}}
                  onClick={() => setFormData({...formData, role: 'assistant'})}
                >
                  👤 Assistant
                </button>
              </div>

              <div style={styles.formGrid}>
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>
                    {formData.role === 'driver' ? 'Driver ID' : 'Staff ID'}
                  </label>
                  <input
                    style={styles.formInput}
                    placeholder={formData.role === 'driver'
                      ? 'e.g. driver_002' : 'e.g. staff_001'}
                    value={formData.driver_id}
                    onChange={e => setFormData({
                      ...formData, driver_id: e.target.value
                    })}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Full Name</label>
                  <input
                    style={styles.formInput}
                    placeholder="e.g. John Smith"
                    value={formData.name}
                    onChange={e => setFormData({
                      ...formData, name: e.target.value
                    })}
                  />
                </div>
                {formData.role === 'driver' && (
                  <div style={styles.formGroup}>
                    <label style={styles.formLabel}>Bus ID</label>
                    <input
                      style={styles.formInput}
                      placeholder="e.g. bus_002"
                      value={formData.bus_id}
                      onChange={e => setFormData({
                        ...formData, bus_id: e.target.value
                      })}
                    />
                  </div>
                )}
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>Password</label>
                  <input
                    style={styles.formInput}
                    type="password"
                    placeholder="Set password"
                    value={formData.password}
                    onChange={e => setFormData({
                      ...formData, password: e.target.value
                    })}
                  />
                </div>
              </div>

              {formError   && <p style={styles.formError}>{formError}</p>}
              {formSuccess && <p style={styles.formSuccess}>{formSuccess}</p>}

              <button style={styles.submitBtn} onClick={handleAddDriver}>
                Add {formData.role === 'driver' ? 'Driver' : 'Assistant'}
              </button>
            </div>
          )}

          {/* Drivers List */}
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.tableHeader}>
                  <th style={styles.th}>ID</th>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Role</th>
                  <th style={styles.th}>Bus ID</th>
                  <th style={styles.th}>Added At</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {drivers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{
                      ...styles.td, textAlign: 'center', color: '#888'
                    }}>
                      No drivers added yet
                    </td>
                  </tr>
                ) : (
                  drivers.map(d => (
                    <tr key={d.driver_id} style={styles.tableRow}>
                      <td style={styles.td}>{d.driver_id}</td>
                      <td style={styles.td}>{d.name}</td>
                      <td style={styles.td}>
                        <span style={{
                          backgroundColor:
                            d.role === 'driver' ? '#eef2ff' : '#f0fff6',
                          color:
                            d.role === 'driver' ? '#4361ee' : '#00cc66',
                          padding: '4px 10px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                        }}>
                          {d.role}
                        </span>
                      </td>
                      <td style={styles.td}>{d.bus_id || '--'}</td>
                      <td style={styles.td}>{d.added_at}</td>
                      <td style={styles.td}>
                        <button
                          style={styles.deleteBtn}
                          onClick={() => handleDeleteDriver(d.driver_id)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── ALERTS TAB ── */}
      {activeTab === 'alerts' && (
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>🔴 Alert History</h2>
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.tableHeader}>
                  <th style={styles.th}>ID</th>
                  <th style={styles.th}>Bus</th>
                  <th style={styles.th}>Driver</th>
                  <th style={styles.th}>Prediction</th>
                  <th style={styles.th}>Confidence</th>
                  <th style={styles.th}>Message</th>
                  <th style={styles.th}>Time</th>
                </tr>
              </thead>
              <tbody>
                {recent.filter(p => p.alert).length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{
                      ...styles.td, textAlign: 'center', color: '#888'
                    }}>
                      No alerts yet
                    </td>
                  </tr>
                ) : (
                  recent.filter(p => p.alert).map(p => (
                    <tr key={p.id} style={{
                      ...styles.tableRow,
                      backgroundColor: '#fff5f5'
                    }}>
                      <td style={styles.td}>{p.id}</td>
                      <td style={styles.td}>{p.bus_id}</td>
                      <td style={styles.td}>{p.driver_id}</td>
                      <td style={styles.td}>
                        <span style={{
                          color: '#ff4444',
                          fontWeight: 'bold'
                        }}>
                          {p.prediction}
                        </span>
                      </td>
                      <td style={styles.td}>{p.confidence}%</td>
                      <td style={styles.td}>{p.alert_message}</td>
                      <td style={styles.td}>{p.timestamp}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f0f2f5',
    padding: '24px',
    fontFamily: 'sans-serif',
  },
  loadingContainer: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: '18px',
    color: '#666',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: '20px 24px',
    borderRadius: '12px',
    marginBottom: '24px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  title: {
    margin: 0,
    fontSize: '24px',
    color: '#1a1a2e',
  },
  subtitle: {
    margin: '4px 0 0',
    color: '#888',
    fontSize: '13px',
  },
  headerRight: {
    textAlign: 'right',
  },
  lastUpdated: {
    color: '#888',
    fontSize: '12px',
    margin: '0 0 6px',
  },
  headerActions: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  liveBadge: {
    backgroundColor: '#e8f5e9',
    color: '#00cc66',
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  logoutBtn: {
    backgroundColor: '#fff0f0',
    color: '#ff4444',
    border: 'none',
    padding: '6px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
  },
  tabs: {
    display: 'flex',
    gap: '8px',
    marginBottom: '24px',
  },
  tab: {
    padding: '10px 20px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#fff',
    color: '#888',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  tabActive: {
    backgroundColor: '#4361ee',
    color: '#fff',
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: '16px',
    marginBottom: '24px',
  },
  summaryCard: {
    backgroundColor: '#fff',
    padding: '20px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    borderTop: '4px solid #4361ee',
    textAlign: 'center',
  },
  summaryLabel: {
    margin: '0 0 8px',
    color: '#888',
    fontSize: '12px',
    textTransform: 'uppercase',
    letterSpacing: '1px',
  },
  summaryValue: {
    margin: 0,
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#1a1a2e',
  },
  section: {
    marginBottom: '24px',
  },
  sectionTitle: {
    fontSize: '18px',
    color: '#1a1a2e',
    marginBottom: '16px',
  },
  emptyCard: {
    backgroundColor: '#fff',
    padding: '40px',
    borderRadius: '12px',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  emptyText: {
    color: '#888',
    fontSize: '14px',
  },
  busGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '16px',
  },
  busCard: {
    backgroundColor: '#fff',
    padding: '20px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  busHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  busId: {
    margin: '0 0 4px',
    fontWeight: 'bold',
    fontSize: '16px',
    color: '#1a1a2e',
  },
  driverId: {
    margin: 0,
    color: '#888',
    fontSize: '13px',
  },
  predictionBadge: {
    padding: '6px 14px',
    borderRadius: '20px',
    fontWeight: 'bold',
    fontSize: '13px',
  },
  busFooter: {
    display: 'flex',
    justifyContent: 'space-between',
  },
  confidence: {
    margin: 0,
    color: '#888',
    fontSize: '12px',
  },
  lastSeen: {
    margin: 0,
    color: '#888',
    fontSize: '12px',
  },
  alertBanner: {
    marginTop: '12px',
    backgroundColor: '#fff0f0',
    color: '#ff4444',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
  },
  tableWrapper: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    overflow: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  tableHeader: {
    backgroundColor: '#f8f9fa',
  },
  th: {
    padding: '14px 16px',
    textAlign: 'left',
    fontSize: '12px',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    borderBottom: '1px solid #eee',
  },
  tableRow: {
    borderBottom: '1px solid #eee',
  },
  td: {
    padding: '14px 16px',
    fontSize: '14px',
    color: '#333',
  },
  driversHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
  },
  addBtn: {
    backgroundColor: '#4361ee',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
  },
  formCard: {
    backgroundColor: '#fff',
    padding: '24px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    marginBottom: '24px',
  },
  formTitle: {
    margin: '0 0 20px',
    color: '#1a1a2e',
    fontSize: '16px',
  },
  roleRow: {
    display: 'flex',
    gap: '8px',
    marginBottom: '20px',
  },
  roleBtn: {
    flex: 1,
    padding: '10px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    backgroundColor: '#f8f9fa',
    color: '#888',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
  },
  roleBtnActive: {
    backgroundColor: '#4361ee',
    color: '#fff',
    border: '1px solid #4361ee',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '16px',
    marginBottom: '16px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  formLabel: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#333',
  },
  formInput: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    fontSize: '14px',
    outline: 'none',
  },
  formError: {
    color: '#ff4444',
    fontSize: '13px',
    margin: '0 0 12px',
  },
  formSuccess: {
    color: '#00cc66',
    fontSize: '13px',
    margin: '0 0 12px',
  },
  submitBtn: {
    backgroundColor: '#4361ee',
    color: '#fff',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
  },
  deleteBtn: {
    backgroundColor: '#fff0f0',
    color: '#ff4444',
    border: 'none',
    padding: '6px 14px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '12px',
  },
}

export default AdminDashboard