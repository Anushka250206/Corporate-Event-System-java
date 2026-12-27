import WaitlistManagement from './WaitlistManagement';
import WaitlistPanel from './WaitlistPanel';
import QRCheckIn from './QRCheckIn';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { eventsAPI, registrationsAPI, feedbackAPI, waitlistAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './EventDetail.css';

const formatDate = (dt) => dt ? new Date(dt).toLocaleString('en-IN', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
}) : '';

const Stars = ({ value }) => (
  <span>{[1,2,3,4,5].map(i => <span key={i} className={`star ${i <= value ? '' : 'empty'}`}>★</span>)}</span>
);

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isOrganizer, isAdmin } = useAuth();

  const [event, setEvent] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [feedbackData, setFeedbackData] = useState({ feedbacks: [], averageRating: 0, totalFeedback: 0 });
  const [isRegistered, setIsRegistered] = useState(false);
  const [myRegistrationStatus, setMyRegistrationStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [fbForm, setFbForm] = useState({ rating: 5, comment: '' });
  const [tab, setTab] = useState('details');
  const [attendanceLoadingId, setAttendanceLoadingId] = useState(null);

  useEffect(() => { loadAll(); }, [id]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [evRes, fbRes] = await Promise.all([
        eventsAPI.getById(id),
        feedbackAPI.getEventFeedback(id)
      ]);
      setEvent(evRes.data);
      try {
        const availabilityResponse = await waitlistAPI.availability(id);
        setAvailability(availabilityResponse.data);
      } catch {
        setAvailability(null);
      }
      setFeedbackData({
        ...fbRes.data,
        feedbacks: fbRes.data.feedbacks ?? fbRes.data.feedback ?? []
      });

      if (user) {
        const myRegs = await registrationsAPI.myRegistrations();
        const myRegistration = myRegs.data.find(r => r.eventId === +id);
        setMyRegistrationStatus(myRegistration?.status || null);
        setIsRegistered(myRegistration?.status === 'REGISTERED');

        if (isOrganizer()) {
          const regsRes = await registrationsAPI.eventRegistrations(id);
          setRegistrations(regsRes.data);
        }
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const handleMarkAttendance = async (registrationId) => {
    if (!window.confirm('Mark this attendee as attended?')) return;

    setAttendanceLoadingId(registrationId);
    setMsg({ type: '', text: '' });

    try {
      const response = await registrationsAPI.markAttendance(id, registrationId);

      setRegistrations(prev =>
        prev.map(r => r.id === registrationId ? response.data : r)
      );

      setMsg({
        type: 'success',
        text: 'Attendance marked successfully.'
      });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.error ||
              err.response?.data?.message ||
              'Unable to mark attendance.'
      });
    } finally {
      setAttendanceLoadingId(null);
    }
  };
  const handleRegister = async () => {
    if (!user) return navigate('/login');
    setActionLoading(true);
    try {
      await registrationsAPI.register(id);
      setIsRegistered(true);
      setMsg({ type: 'success', text: '✅ Successfully registered for this event!' });
      loadAll();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Registration failed.' });
    } finally { setActionLoading(false); }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel your registration for this event?')) return;
    setActionLoading(true);
    try {
      await registrationsAPI.cancel(id);
      setIsRegistered(false);
      setMsg({ type: 'success', text: 'Registration cancelled.' });
      loadAll();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Could not cancel.' });
    } finally { setActionLoading(false); }
  };

  const handleDeleteEvent = async () => {
    if (!window.confirm('Permanently delete this event?')) return;
    try {
      await eventsAPI.delete(id);
      navigate('/events');
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Delete failed.' });
    }
  };

  const handleFeedback = async (e) => {
    e.preventDefault();
    try {
      await feedbackAPI.submit({ eventId: +id, ...fbForm });
      setShowFeedbackForm(false);
      setMsg({ type: 'success', text: 'Feedback submitted! Thank you.' });
      loadAll();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Feedback failed.' });
    }
  };

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;
  if (!event) return <div className="container" style={{ padding: 40 }}><div className="alert alert-error">Event not found.</div></div>;

  const pct = event.seatLimit ? Math.round((event.registeredCount / event.seatLimit) * 100) : 0;
  const isFull = availability
    ? availability.availableSeats <= 0
    : event.availableSeats <= 0;

  const canRegisterDirectly = availability?.canRegisterDirectly === true;
  const canEdit = isOrganizer() && (isAdmin() || event.organizerId === user?.userId);
  const hasReviewed = feedbackData.feedbacks?.some(
    fb => Number(fb.userId) === Number(user?.userId)
  ) ?? false;

  return (
    <div className="event-detail-page">
      <div className="detail-hero" style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #0f3460 100%)' }}>
        <div className="detail-hero-inner">
          <button className="btn btn-outline btn-sm back-btn" onClick={() => navigate('/events')}>← Back</button>
          <div className="detail-badges">
            <span className={`badge badge-${event.category?.toLowerCase()}`}>{event.category}</span>
            <span className={`badge badge-${event.status?.toLowerCase()}`}>{event.status}</span>
          </div>
          <h1 className="detail-title">{event.title}</h1>
          <p className="detail-organizer">Organized by {event.organizerName}</p>
        </div>
      </div>

      <div className="detail-container">
        <div className="detail-main">
          {msg.text && (
            <div className={`alert alert-${msg.type}`}>
              {msg.text}
              <button onClick={() => setMsg({ type: '', text: '' })} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>✕</button>
            </div>
          )}

          <div className="detail-tabs">
            {['details', 'feedback', ...(isOrganizer() && canEdit ? ['attendees'] : [])].map(t => (
              <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
                {t === 'feedback' && ` (${feedbackData.totalFeedback})`}
                {t === 'attendees' && ` (${registrations.length})`}
              </button>
            ))}
          </div>

          {tab === 'details' && (
            <div className="card detail-section">
              <h3>About this Event</h3>
              <p className="detail-desc">{event.description || 'No description provided.'}</p>
              <div className="detail-info-grid">
                <div className="info-item"><span className="info-icon">📅</span><div><strong>Date & Time</strong><p>{formatDate(event.eventDate)}</p></div></div>
                <div className="info-item"><span className="info-icon">📍</span><div><strong>Location</strong><p>{event.location}</p></div></div>
                <div className="info-item"><span className="info-icon">🏷️</span><div><strong>Category</strong><p>{event.category?.replace('_', ' ')}</p></div></div>
                <div className="info-item"><span className="info-icon">📊</span><div><strong>Status</strong><p>{event.status}</p></div></div>
              </div>
            </div>
          )}

          {tab === 'feedback' && (
            <div className="card detail-section">
              <div className="feedback-header">
                <div>
                  <h3>Event Feedback</h3>
                  <div className="avg-rating">
                    <Stars value={Math.round(feedbackData.averageRating)} />
                    <span className="avg-num">{feedbackData.averageRating?.toFixed(1)} / 5</span>
                    <span className="total-fb">({feedbackData.totalFeedback} reviews)</span>
                  </div>
                </div>
                {user && myRegistrationStatus === 'ATTENDED' && event.status === 'COMPLETED' && !hasReviewed && (
                  <button className="btn btn-primary btn-sm" onClick={() => setShowFeedbackForm(!showFeedbackForm)}>
                    {showFeedbackForm ? 'Cancel' : '+ Write Review'}
                  </button>
                )}
              </div>

              {showFeedbackForm && (
                <form onSubmit={handleFeedback} className="feedback-form card">
                  <div className="form-group">
                    <label>Rating</label>
                    <div className="star-select">
                      {[1,2,3,4,5].map(n => (
                        <button key={n} type="button" className={`star-btn ${fbForm.rating >= n ? 'active' : ''}`}
                          onClick={() => setFbForm({ ...fbForm, rating: n })}>★</button>
                      ))}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Comment</label>
                    <textarea className="form-control" rows={3} value={fbForm.comment}
                      onChange={e => setFbForm({ ...fbForm, comment: e.target.value })}
                      placeholder="Share your experience..." />
                  </div>
                  <button className="btn btn-primary btn-sm" type="submit">Submit Feedback</button>
                </form>
              )}

              {feedbackData.feedbacks?.length === 0 ? (
                <div className="empty-state" style={{ padding: 30 }}>
                  <div className="icon">⭐</div>
                  <p>No feedback yet for this event.</p>
                </div>
              ) : (
                <div className="feedback-list">
                  {feedbackData.feedbacks.map(fb => (
                    <div key={fb.id} className="feedback-item">
                      <div className="fb-header">
                        <div className="fb-avatar">{fb.userFullName?.charAt(0)}</div>
                        <div>
                          <strong>{fb.userFullName}</strong>
                          <Stars value={fb.rating} />
                        </div>
                      </div>
                      {fb.comment && <p className="fb-comment">{fb.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'attendees' && canEdit && (
            <div className="card detail-section">
              <h3>Registered Attendees ({registrations.length})</h3>
              {registrations.length === 0 ? (
                <p className="text-muted" style={{ padding: '20px 0' }}>No registrations yet.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>#</th><th>Name</th><th>Status</th><th>Registered At</th><th>Actions</th></tr></thead>
                    <tbody>
                      {registrations.map((r, i) => (
                        <tr key={r.id}>
                          <td>{i + 1}</td>
                          <td>{r.userFullName}</td>
                          <td><span className={`badge badge-${r.status?.toLowerCase()}`}>{r.status}</span></td>
                          <td>{new Date(r.registeredAt).toLocaleDateString()}</td>
                           <td>
                             {r.status === 'REGISTERED' ? (
                               <button
                                 className="btn btn-primary btn-sm"
                                 disabled={attendanceLoadingId !== null || new Date(event.eventDate) > new Date() || event.status === 'CANCELLED'}
                                 onClick={() => handleMarkAttendance(r.id)}
                               >
                                 {attendanceLoadingId === r.id
                                   ? 'Updating...'
                                   : new Date(event.eventDate) > new Date() ? 'Attendance Not Open' : 'Mark Attended'}
                               </button>
                             ) : r.status === 'ATTENDED' ? (
                               <span className="badge badge-completed">
                                 Attended
                               </span>
                             ) : (
                               <span className="text-muted">—</span>
                             )}
                           </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          {tab === 'attendees' && canEdit && (
            <QRCheckIn
              eventId={Number(id)}
              onSuccess={loadAll}
              disabled={
                new Date(event.eventDate) > new Date() ||
                event.status === 'CANCELLED'
              }
            />
          )}
          {canEdit && (
            <WaitlistManagement eventId={Number(id)} />
          )}
        </div>
        <div className="detail-sidebar">
          {user && !isAdmin() && !canEdit &&
            !isRegistered && event.status === 'UPCOMING' && (
            <WaitlistPanel
              eventId={Number(id)}
              event={event}
              availability={availability}
              user={user}
              onUpdate={loadAll}
            />
          )}
          <div className="card sidebar-card">
            <div className="sidebar-seats">
              <div className="seats-nums">
                <span className="seats-big">{event.availableSeats}</span>
                <span className="seats-label">seats available</span>
              </div>
              <div className="seats-bar" style={{ height: 8, marginTop: 8 }}>
                <div className="seats-fill" style={{ width: `${pct}%`, background: pct >= 90 ? '#ef4444' : pct >= 60 ? '#f59e0b' : '#10b981' }} />
              </div>
              <p className="seats-sub">{event.registeredCount} / {event.seatLimit} registered</p>
            </div>

            {user ? (
              isRegistered ? (
                <button className="btn btn-danger" style={{ width: '100%', justifyContent: 'center' }}
                  onClick={handleCancel} disabled={actionLoading}>
                  {actionLoading ? 'Cancelling...' : '✕ Cancel Registration'}
                </button>
              ) : (
                <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
                  onClick={handleRegister} disabled={actionLoading || !canRegisterDirectly}>
                  {actionLoading ? 'Registering...' : canRegisterDirectly ? 'Register Now' : isFull ? 'Event Full' : 'Registration Unavailable'}
                </button>
              )
            ) : (
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => navigate('/login')}>
                Login to Register
              </button>
            )}

            {isRegistered && <p className="registered-note">✅ You are registered for this event</p>}
          </div>

          {canEdit && (
            <div className="card sidebar-card" style={{ padding: 16 }}>
              <p style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 10 }}>Organizer Actions</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}
                  onClick={() => navigate(`/manage-events/edit/${id}`)}>✏ Edit Event</button>
                <button className="btn btn-danger btn-sm" style={{ justifyContent: 'center' }} onClick={handleDeleteEvent}>🗑 Delete Event</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventDetail;
