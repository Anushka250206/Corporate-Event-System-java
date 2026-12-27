import React, { useEffect, useState } from 'react';
import { waitlistAPI } from '../services/api';

const WaitlistManagement = ({ eventId }) => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWaitlist = async () => {
    try {
      const response = await waitlistAPI.manage(eventId);
      setEntries(response.data);
      setError('');
    } catch (err) {
      setError('Unable to load waitlist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWaitlist();

    const interval = setInterval(loadWaitlist, 15000);

    return () => clearInterval(interval);
  }, [eventId]);

  const waitingCount = entries.filter(
    entry => entry.status === 'WAITING'
  ).length;

  const offeredCount = entries.filter(
    entry => entry.status === 'OFFERED'
  ).length;

  return (
    <div className="card detail-section waitlist-management">
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20
      }}>
        <h3>Waitlist Management</h3>
        <button
          className="btn btn-outline btn-sm"
          onClick={loadWaitlist}
        >
          Refresh
        </button>
      </div>

      {loading && <div className="spinner" />}

      {error && (
        <div className="alert alert-error">{error}</div>
      )}

      {!loading && !error && (
        <>
          <div style={{
            display: 'flex',
            gap: 12,
            marginBottom: 20,
            flexWrap: 'wrap'
          }}>
            <span className="badge badge-upcoming">
              Waiting: {waitingCount}
            </span>
            <span className="badge badge-completed">
              Offered: {offeredCount}
            </span>
          </div>

          {entries.length === 0 ? (
            <p className="text-muted">
              No attendees on the waitlist.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Position</th>
                    <th>Attendee</th>
                    <th>Status</th>
                    <th>Joined At</th>
                    <th>Offer Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map(entry => (
                    <tr key={entry.id}>
                      <td>
                        {entry.status === 'WAITING'
                          ? `#${entry.position}`
                          : '—'}
                      </td>
                      <td>{entry.userName}</td>
                      <td>
                        <span className="badge">
                          {entry.status}
                        </span>
                      </td>
                      <td>
                        {new Date(entry.joinedAt).toLocaleString()}
                      </td>
                      <td>
                        {entry.offerExpiresAt
                          ? new Date(entry.offerExpiresAt).toLocaleString()
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default WaitlistManagement;