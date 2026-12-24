import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { registrationsAPI } from '../services/api';
import './Dashboard.css';

const MyRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    registrationsAPI.myRegistrations()
      .then(r => setRegistrations(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="dashboard-page">
      <div className="dash-header">
        <div className="dash-header-inner">
          <h1>My Registrations</h1>
          <p>Track all the events you've registered for</p>
        </div>
      </div>

      <div className="dash-container">
        {loading ? <div className="spinner" /> : registrations.length === 0 ? (
          <div className="empty-state card" style={{ padding: 60 }}>
            <div className="icon">🎟️</div>
            <h3>No registrations yet</h3>
            <p style={{ marginBottom: 20 }}>Browse events and register for ones you're interested in</p>
            <button className="btn btn-primary" onClick={() => navigate('/events')}>Browse Events</button>
          </div>
        ) : (
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Event</th><th>Date</th><th>Location</th><th>Status</th><th>Registered On</th><th></th></tr>
                </thead>
                <tbody>
                  {registrations.map(r => (
                    <tr key={r.id}>
                      <td><strong>{r.eventTitle}</strong></td>
                      <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>—</td>
                      <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>—</td>
                      <td><span className={`badge badge-${r.status?.toLowerCase()}`}>{r.status}</span></td>
                      <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{new Date(r.registeredAt).toLocaleDateString()}</td>
                      <td><button className="btn btn-outline btn-sm" onClick={() => navigate(`/events/${r.eventId}`)}>View</button></td>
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

export default MyRegistrations;
