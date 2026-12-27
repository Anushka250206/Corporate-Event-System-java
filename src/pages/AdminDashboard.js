import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const StatCard = ({ icon, label, value, color }) => (
  <div className="card stat-card">
    <div className="stat-icon" style={{ background: color + '18', color }}>
      {icon}
    </div>
    <div className="stat-info">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value ?? 0}</p>
    </div>
  </div>
);

const AdminDashboard = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [tab, setTab] = useState('overview');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadDashboard = async () => {
    try {
      const [statsResponse, usersResponse] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers()
      ]);

      setStats(statsResponse.data);
      setUsers(usersResponse.data);

      setSelectedRoles(
        Object.fromEntries(
          usersResponse.data.map(u => [u.id, u.role])
        )
      );
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.error ||
              err.response?.data?.message ||
              'Failed to load dashboard.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleRoleUpdate = async (targetUser) => {
    const newRole = selectedRoles[targetUser.id];

    if (!newRole || newRole === targetUser.role) return;

    if (!window.confirm(
      `Change ${targetUser.fullName}'s role to ${newRole}?`
    )) return;

    setSavingId(targetUser.id);

    try {
      await adminAPI.updateRole(targetUser.id, newRole);
      await loadDashboard();

      setMsg({
        type: 'success',
        text: `${targetUser.fullName}'s role updated to ${newRole}.`
      });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.error ||
              err.response?.data?.message ||
              'Unable to update role.'
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleToggle = async (targetUser) => {
    if (targetUser.id === user?.userId) {
      setMsg({
        type: 'error',
        text: 'You cannot deactivate your own account.'
      });
      return;
    }

    const action = targetUser.active ? 'deactivate' : 'activate';

    if (!window.confirm(
      `Are you sure you want to ${action} ${targetUser.fullName}?`
    )) return;

    setSavingId(targetUser.id);

    try {
      await adminAPI.toggleUser(targetUser.id);
      await loadDashboard();

      setMsg({
        type: 'success',
        text: `User ${action === 'activate' ? 'activated' : 'deactivated'} successfully.`
      });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.error ||
              err.response?.data?.message ||
              'Unable to update account status.'
      });
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <div className="spinner" style={{ marginTop: 80 }} />;
  }

  return (
    <div className="dashboard-page">
      <div className="dash-header">
        <div className="dash-header-inner">
          <h1>Admin Dashboard</h1>
          <p>System overview, user management and role administration</p>
        </div>
      </div>

      <div className="dash-container">
        {msg.text && (
          <div
            className={`alert alert-${msg.type}`}
            style={{ marginBottom: 20 }}
          >
            {msg.text}
            <button
              onClick={() => setMsg({ type: '', text: '' })}
              style={{
                marginLeft: 16,
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              ×
            </button>
          </div>
        )}

        <div className="stats-grid">
          <StatCard icon="👥" label="Total Users"
            value={stats?.totalUsers} color="#3b82f6" />
          <StatCard icon="📅" label="Total Events"
            value={stats?.totalEvents} color="#8b5cf6" />
          <StatCard icon="🎟️" label="Registrations"
            value={stats?.totalRegistrations} color="#10b981" />
          <StatCard icon="📌" label="Upcoming Events"
            value={stats?.upcomingEvents} color="#f59e0b" />
          <StatCard icon="✓" label="Completed Events"
            value={stats?.completedEvents} color="#6b7280" />
          <StatCard icon="🎯" label="Organizers"
            value={stats?.organizerCount} color="#e94560" />
        </div>

        <div className="detail-tabs" style={{ marginTop: 32, marginBottom: 20 }}>
          <button
            className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            User Breakdown
          </button>
          <button
            className={`tab-btn ${tab === 'users' ? 'active' : ''}`}
            onClick={() => setTab('users')}
          >
            Manage Users ({users.length})
          </button>
        </div>

        {tab === 'overview' && (
          <div className="grid-3">
            {[
              ['Admins', stats?.adminCount, '#fee2e2', '#991b1b'],
              ['Organizers', stats?.organizerCount, '#ede9fe', '#5b21b6'],
              ['Attendees', stats?.attendeeCount, '#d1fae5', '#065f46']
            ].map(([label, count, bg, color]) => (
              <div className="card role-card" key={label}>
                <div className="role-icon" style={{ background: bg, color }}>
                  👤
                </div>
                <p className="role-title">{label}</p>
                <p className="role-count">{count ?? 0}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'users' && (
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Current Role</th>
                    <th>Change Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((u, index) => (
                    <tr key={u.id}>
                      <td>{index + 1}</td>
                      <td><strong>{u.fullName}</strong></td>
                      <td style={{ fontSize: 13 }}>{u.email}</td>

                      <td>
                        <span className={`badge role-${u.role?.toLowerCase()}`}>
                          {u.role}
                        </span>
                      </td>

                      <td>
                        {u.role === 'ADMIN' ? (
                          <span className="text-muted">Protected</span>
                        ) : (
                          <div style={{ display: 'flex', gap: 8 }}>
                            <select
                              className="form-control"
                              style={{ minWidth: 130 }}
                              value={selectedRoles[u.id] || u.role}
                              disabled={savingId !== null}
                              onChange={e => setSelectedRoles(prev => ({
                                ...prev,
                                [u.id]: e.target.value
                              }))}
                            >
                              <option value="ATTENDEE">ATTENDEE</option>
                              <option value="ORGANIZER">ORGANIZER</option>
                            </select>

                            <button
                              className="btn btn-primary btn-sm"
                              disabled={
                                savingId !== null ||
                                selectedRoles[u.id] === u.role
                              }
                              onClick={() => handleRoleUpdate(u)}
                            >
                              {savingId === u.id ? 'Saving...' : 'Update'}
                            </button>
                          </div>
                        )}
                      </td>

                      <td>
                        <span style={{
                          color: u.active ? '#10b981' : '#ef4444',
                          fontWeight: 700,
                          fontSize: 12
                        }}>
                          {u.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td>
                        <button
                          className={`btn btn-sm ${u.active ? 'btn-danger' : 'btn-secondary'}`}
                          disabled={savingId !== null || u.id === user?.userId}
                          onClick={() => handleToggle(u)}
                        >
                          {u.id === user?.userId
                            ? 'Your Account'
                            : u.active ? 'Deactivate' : 'Activate'}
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