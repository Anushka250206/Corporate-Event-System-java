import React from 'react';
import { useNavigate } from 'react-router-dom';
import './EventCard.css';

const formatDate = (dt) => {
  if (!dt) return '';
  return new Date(dt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
};

const EventCard = ({ event }) => {
  const navigate = useNavigate();
  const pct = event.seatLimit ? Math.round((event.registeredCount / event.seatLimit) * 100) : 0;
  const isFull = event.availableSeats <= 0;

  const fillColor = pct >= 90 ? '#ef4444' : pct >= 60 ? '#f59e0b' : '#10b981';

  return (
    <div className="event-card card" onClick={() => navigate(`/events/${event.id}`)}>
      <div className="event-card-top">
        <div className="event-badges">
          <span className={`badge badge-${event.category?.toLowerCase()}`}>{event.category}</span>
          <span className={`badge badge-${event.status?.toLowerCase()}`}>{event.status}</span>
        </div>
        {isFull && <span className="full-tag">FULL</span>}
      </div>

      <h3 className="event-card-title">{event.title}</h3>
      <p className="event-card-desc">{event.description?.substring(0, 90)}...</p>

      <div className="event-card-meta">
        <span>📅 {formatDate(event.eventDate)}</span>
        <span>📍 {event.location}</span>
        <span>👤 {event.organizerName}</span>
      </div>

      <div className="event-card-seats">
        <div className="seats-info">
          <span>{event.registeredCount} / {event.seatLimit} seats</span>
          <span className={`seats-left ${isFull ? 'zero' : ''}`}>
            {isFull ? 'No seats left' : `${event.availableSeats} available`}
          </span>
        </div>
        <div className="seats-bar">
          <div className="seats-fill" style={{ width: `${pct}%`, background: fillColor }} />
        </div>
      </div>
    </div>
  );
};

export default EventCard;
