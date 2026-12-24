import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { eventsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const CATEGORIES = ['CONFERENCE', 'WORKSHOP', 'SEMINAR', 'TEAM_BUILDING', 'NETWORKING', 'OTHER'];
const STATUSES = ['UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED'];

const emptyForm = { title: '', description: '', eventDate: '', location: '', category: 'CONFERENCE', status: 'UPCOMING', seatLimit: 50 };

const EventForm = ({ initial, onSave, onCancel }) => {
  const [form, setForm] = useState(initial || emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { id } = useParams();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form, seatLimit: parseInt(form.seatLimit) };
      if (id) await eventsAPI.update(id, payload);
      else await eventsAPI.create(payload);
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save event.');
    } finally { setLoading(false); }
  };

  return (
    <div className="card" style={{ padding: 28, maxWidth: 700 }}>
      <h3 style={{ marginBottom: 22, fontSize: 20 }}>{id ? 'Edit Event' : 'Create New Event'}</h3>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Event Title *</label>
          <input className="form-control" name="title" value={form.title} onChange={handleChange} required placeholder="e.g. Annual Tech Summit 2025" />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea className="form-control" name="description" value={form.description} onChange={handleChange} rows={3} placeholder="Describe the event..." />
        </div>
        <div className="form-row-3">
          <div className="form-group">
            <label>Date & Time *</label>
            <input className="form-control" type="datetime-local" name="eventDate" value={form.eventDate} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Location *</label>
            <input className="form-control" name="location" value={form.location} onChange={handleChange} required placeholder="Venue or City" />
          </div>
          <div className="form-group">
            <label>Seat Limit *</label>
            <input className="form-control" type="number" name="seatLimit" value={form.seatLimit} onChange={handleChange} min={1} required />
          </div>
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label>Category</label>
            <select className="form-control" name="category" value={form.category} onChange={handleChange}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Status</label>
            <select className="form-control" name="status" value={form.status} onChange={handleChange}>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Saving...' : id ? 'Update Event' : 'Create Event'}</button>
          <button className="btn btn-outline" type="button" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
};

const ManageEvents = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editEvent, setEditEvent] = useState(null);
  const [msg, setMsg] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { loadEvents(); }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await eventsAPI.getAll();
      setEvents(res.data.filter(e => e.organizerId === user?.userId || user?.role === 'ADMIN'));
    } catch {} finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this event?')) return;
    try {
      await eventsAPI.delete(id);
      setMsg('Event deleted.');
      loadEvents();
    } catch (err) { setMsg(err.response?.data?.error || 'Delete failed.'); }
  };

  const handleSaved = () => {
    setShowForm(false);
    setEditEvent(null);
    setMsg('Event saved successfully!');
    loadEvents();
  };

  const startEdit = (event) => {
    setEditEvent({ ...event, eventDate: event.eventDate?.slice(0, 16) });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="dashboard-page">
      <div className="dash-header">
        <div className="dash-header-inner">
          <h1>Manage Events</h1>
          <p>Create, edit, and manage your corporate events</p>
        </div>
      </div>
      <div className="dash-container">
        {msg && <div className="alert alert-success" style={{ marginBottom: 20 }}>✅ {msg} <button onClick={() => setMsg('')} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button></div>}

        {showForm ? (
          <EventForm
            initial={editEvent}
            onSave={handleSaved}
            onCancel={() => { setShowForm(false); setEditEvent(null); }}
          />
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
              <button className="btn btn-primary" onClick={() => { setEditEvent(null); setShowForm(true); }}>+ Create Event</button>
            </div>
            {loading ? <div className="spinner" /> : events.length === 0 ? (
              <div className="empty-state card" style={{ padding: 60 }}>
                <div className="icon">📋</div>
                <h3>No events yet</h3>
                <p style={{ marginBottom: 20 }}>Create your first event to get started</p>
                <button className="btn btn-primary" onClick={() => setShowForm(true)}>Create Event</button>
              </div>
            ) : (
              <div className="card">
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Title</th><th>Date</th><th>Category</th><th>Status</th><th>Seats</th><th>Actions</th></tr></thead>
                    <tbody>
                      {events.map(ev => (
                        <tr key={ev.id}>
                          <td><strong>{ev.title}</strong></td>
                          <td style={{ fontSize: 13 }}>{ev.eventDate ? new Date(ev.eventDate).toLocaleDateString() : '—'}</td>
                          <td><span className={`badge badge-${ev.category?.toLowerCase()}`}>{ev.category}</span></td>
                          <td><span className={`badge badge-${ev.status?.toLowerCase()}`}>{ev.status}</span></td>
                          <td style={{ fontSize: 13 }}>{ev.registeredCount} / {ev.seatLimit}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button className="btn btn-outline btn-sm" onClick={() => navigate(`/events/${ev.id}`)}>View</button>
                              <button className="btn btn-secondary btn-sm" onClick={() => startEdit(ev)}>Edit</button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(ev.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ManageEvents;
