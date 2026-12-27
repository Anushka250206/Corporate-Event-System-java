import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { registrationsAPI, ticketsAPI } from '../services/api';
import { QRCodeSVG } from 'qrcode.react';
import './Dashboard.css';

const MyRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ticket, setTicket] = useState(null);
  const [ticketLoadingId, setTicketLoadingId] = useState(null);
  const [ticketError, setTicketError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    registrationsAPI.myRegistrations()
      .then(r => setRegistrations(r.data))
      .catch(() => setTicketError('Unable to load registrations.'))
      .finally(() => setLoading(false));
  }, []);

  const handleGenerateTicket = async (registration) => {
    if (ticket && !window.confirm(
      'Generating a new QR ticket may invalidate your previous ticket. Continue?'
    )) return;

    setTicketLoadingId(registration.id);
    setTicketError('');
    setTicket(null);

    try {
      const response = await ticketsAPI.issue(registration.id);

      setTicket({
        token: response.data.token,
        eventTitle: registration.eventTitle,
        registrationId: registration.id
      });
    } catch (err) {
      setTicketError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Unable to generate QR ticket.'
      );
    } finally {
      setTicketLoadingId(null);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dash-header">
        <div className="dash-header-inner">
          <h1>My Registrations</h1>
          <p>Track events and access your QR tickets</p>
        </div>
      </div>

      <div className="dash-container">
        {ticketError && (
          <div className="alert alert-error" style={{ marginBottom: 20 }}>
            {ticketError}
          </div>
        )}

        {loading ? (
          <div className="spinner" />
        ) : registrations.length === 0 ? (
          <div className="empty-state card" style={{ padding: 60 }}>
            <h3>No registrations yet</h3>
            <p>Browse events and register to get started.</p>
            <button
              className="btn btn-primary"
              onClick={() => navigate('/events')}
            >
              Browse Events
            </button>
          </div>
        ) : (
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Status</th>
                    <th>Registered On</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {registrations.map(r => (
                    <tr key={r.id}>
                      <td><strong>{r.eventTitle}</strong></td>

                      <td>
                        <span className={`badge badge-${r.status?.toLowerCase()}`}>
                          {r.status}
                        </span>
                      </td>

                      <td>
                        {new Date(r.registeredAt).toLocaleDateString()}
                      </td>

                      <td>
                        <div style={{
                          display: 'flex',
                          gap: 8,
                          flexWrap: 'wrap'
                        }}>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => navigate(`/events/${r.eventId}`)}
                          >
                            View
                          </button>

                          {r.status === 'REGISTERED' && (
                            <button
                              className="btn btn-primary btn-sm"
                              disabled={ticketLoadingId !== null}
                              onClick={() => handleGenerateTicket(r)}
                            >
                              {ticketLoadingId === r.id
                                ? 'Generating...'
                                : 'Generate QR'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {ticket && (
          <div className="card" style={{
            marginTop: 24,
            padding: 30,
            maxWidth: 440,
            textAlign: 'center'
          }}>
            <h2>Your QR Ticket</h2>
            <p style={{ marginTop: 8 }}>{ticket.eventTitle}</p>

            <div style={{
              background: '#fff',
              display: 'inline-block',
              padding: 20,
              margin: '24px auto',
              borderRadius: 12
            }}>
              <QRCodeSVG
                value={ticket.token}
                size={220}
                level="H"
              />
            </div>

            <p className="text-muted" style={{ fontSize: 13 }}>
              Present this QR code during event check-in.
              Keep your ticket private.
            </p>

            <button
              className="btn btn-outline btn-sm"
              style={{ marginTop: 16 }}
              onClick={() => setTicket(null)}
            >
              Close Ticket
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRegistrations;