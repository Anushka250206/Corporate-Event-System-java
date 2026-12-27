import React, { useCallback, useEffect, useState } from 'react';
import { waitlistAPI } from '../services/api';

const WaitlistPanel = ({
  eventId,
  event,
  availability,
  user,
  onUpdate
}) => {
  const [entry, setEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());

  const refresh = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const response = await waitlistAPI.myPosition(eventId);
      setEntry(response.data);
      setError('');
    } catch (err) {
      if ([400, 404].includes(err.response?.status)) {
        setEntry(null);
      } else {
        setError('Unable to load waitlist status.');
      }
    } finally {
      setLoading(false);
    }
  }, [eventId, user]);

  useEffect(() => {
    refresh();

    const interval = setInterval(refresh, 15000);

    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const perform = async (action) => {
    if (busy) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const response = await waitlistAPI[action](eventId);
      setMessage(response.data.message || 'Action completed');
      await refresh();

      if (onUpdate) {
        await onUpdate();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to complete action.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (!user || loading) return null;

  const status = entry?.status;
  const active = status === 'WAITING' || status === 'OFFERED';

  const canJoin =
    availability &&
    availability.canRegisterDirectly === false &&
    event.status === 'UPCOMING';

  const expiry = entry?.offerExpiresAt
    ? new Date(entry.offerExpiresAt).getTime()
    : null;

  const remaining = expiry
    ? Math.max(0, Math.floor((expiry - now) / 1000))
    : 0;

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  const countdown = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  if (!active && !canJoin && !message && !error) {
    return null;
  }

  return (
    <div className="card sidebar-card" style={{ marginTop: 16 }}>
      <h3>Smart Waitlist</h3>

      {error && (
        <div className="alert alert-error">{error}</div>
      )}

      {message && (
        <div className="alert alert-success">{message}</div>
      )}

      {!active && canJoin && (
        <button
          className="btn btn-primary"
          disabled={busy}
          onClick={() => perform('join')}
        >
          {busy ? 'Please wait...' : 'Join Waitlist'}
        </button>
      )}

      {status === 'WAITING' && (
        <>
          <p style={{ marginBottom: 12 }}>
            Your queue position:
            <strong> #{entry.position}</strong>
          </p>

          <p className="text-muted" style={{ marginBottom: 16 }}>
            You will receive a seat offer when one becomes available.
          </p>

          <button
            className="btn btn-outline"
            disabled={busy}
            onClick={() => perform('leave')}
          >
            Leave Waitlist
          </button>
        </>
      )}

      {status === 'OFFERED' && (
        <>
          <div className="alert alert-success">
            A seat has been reserved for you!
          </div>

          <div style={{
            textAlign: 'center',
            padding: 16,
            background: '#f8f9fc',
            borderRadius: 12,
            marginBottom: 16
          }}>
            <p style={{ fontSize: 12, color: '#64748b' }}>
              Time remaining
            </p>

            <strong style={{
              fontSize: 30,
              color: remaining > 0 ? '#e94560' : '#ef4444'
            }}>
              {countdown}
            </strong>
          </div>

          {remaining > 0 ? (
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn btn-primary"
                disabled={busy}
                onClick={() => perform('accept')}
              >
                Accept Offer
              </button>

              <button
                className="btn btn-outline"
                disabled={busy}
                onClick={() => perform('decline')}
              >
                Decline
              </button>
            </div>
          ) : (
            <p className="text-muted">
              This offer has expired. Your status will update shortly.
            </p>
          )}
        </>
      )}

      {status === 'EXPIRED' && (
        <p className="text-muted">
          Your previous seat offer expired.
        </p>
      )}

      {status === 'CANCELLED' && (
        <p className="text-muted">
          You are no longer on the waitlist.
        </p>
      )}
    </div>
  );
};

export default WaitlistPanel;