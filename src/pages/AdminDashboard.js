import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import './Dashboard.css';

const StatCard = ({ icon, label, value, color }) => (
  <div className="card stat-card">
    <div className="stat-icon" style={{ background: color + '18', color }}>{icon}</div>
    <div className="stat-info">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
    </div>
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    Promise.all([adminAPI.getStats(), adminAPI.getUsers()])
      .then(([s, u]) => { setStats(s.data); setUsers(u.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = async (id) => {
    try {
      await adminAPI.toggleUser(id);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, active: !u.active } : u));
      setMsg('User status updated.');
    } catch { setMsg('Failed to update user.'); }
  };

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;

  return (
    <div className="dashboard-page">
      <div className="dash-header">
        <div className="dash-header-inner">
          <h1>Admin Dashboard</h1>
          <p>System overview and user management</p>
        </div>
      </div>
      <div className="dash-container">
        {msg && <div className="alert alert-success" style={{ marginBottom: 20 }}>✅ {msg} <button onClick={() => setMsg('')} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button></div>}

        <div className="stats-grid">
          <StatCard icon="👥" label="Total Users" value={stats?.totalUsers} color="#3b82f6" />
          <StatCard icon="📅" label="Total Events" value={stats?.totalEvents} color="#8b5cf6" />
          <StatCard icon="🎟️" label="Registrations" value={stats?.totalRegistrations} color="#10b981" />
          <StatCard icon="🔜" label="Upcoming Events" value={stats?.upcomingEvents} color="#f59e0b" />
          <StatCard icon="✅" label="Completed Events" value={stats?.completedEvents} color="#6b7280" />
          <StatCard icon="🎯" label="Organizers" value={stats?.organizerCount} color="#e94560" />
        </div>

        <div className="detail-tabs" style={{ marginTop: 32, marginBottom: 20 }}>
          <button className={`tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>User Breakdown</button>
          <button className={`tab-btn ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>All Users ({users.length})</button>
        </div>

        {tab === 'overview' && (
          <div className="grid-3">
            <div className="card role-card">
              <div className="role-icon" style={{ background: '#fee2e2', color: '#991b1b' }}>🔑</div>
              <p className="role-title">Admins</p>
              <p className="role-count">{stats?.adminCount}</p>
            </div>
            <div className="card role-card">
              <div className="role-icon" style={{ background: '#ede9fe', color: '#5b21b6' }}>🎭</div>
              <p className="role-title">Organizers</p>
              <p className="role-count">{stats?.organizerCount}</p>
            </div>
            <div className="card role-card">
              <div className="role-icon" style={{ background: '#d1fae5', color: '#065f46' }}>👤</div>
              <p className="role-title">Attendees</p>
              <p className="role-count">{stats?.attendeeCount}</p>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Role</th><th>Company</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {users.map((u, i) => (
                    <tr key={u.id}>
                      <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{i + 1}</td>
                      <td><strong>{u.fullName}</strong></td>
                      <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{u.email}</td>
                      <td><span className={`badge role-${u.role?.toLowerCase()}`}>{u.role}</span></td>
                      <td style={{ fontSize: 13 }}>{u.companyName || '—'}</td>
                      <td>
                        <span style={{ fontSize: 12, fontWeight: 700, color: u.active ? '#10b981' : '#ef4444' }}>
                          {u.active ? '● Active' : '● Inactive'}
                        </span>
                      </td>
                      <td>
                        <button className={`btn btn-sm ${u.active ? 'btn-danger' : 'btn-secondary'}`}
                          onClick={() => handleToggle(u.id)}>
                          {u.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
