import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { ticketsAPI } from '../services/api';

const QRCheckIn = ({ eventId, onSuccess, disabled = false }) => {
  const scannerRef = useRef(null);
  const busyRef = useRef(false);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const scannerId = `qr-reader-${eventId}`;

  const stopScanner = async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;

    scannerRef.current = null;

    try {
      if (scanner.isScanning) await scanner.stop();
      scanner.clear();
    } catch (err) {
      console.error('Scanner cleanup failed', err);
    }

    setScanning(false);
  };

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;
      scannerRef.current = null;

      if (scanner) {
        if (scanner.isScanning) {
          scanner.stop()
            .then(() => scanner.clear())
            .catch(console.error);
        } else {
          scanner.clear();
        }
      }
    };
  }, []);

  const handleScan = async (decodedText) => {
    if (busyRef.current) return;

    busyRef.current = true;

    await stopScanner();

    try {
      const response = await ticketsAPI.checkIn(decodedText, eventId);

      setMessage(response.data.message || 'Check-in successful!');
      setError('');

      if (onSuccess) onSuccess();
    } catch (err) {
      const status = err.response?.status;
      const backendMessage =
        err.response?.data?.error ||
        err.response?.data?.message;

      setError(
        backendMessage ||
        (status === 403
          ? 'You are not authorized to check in attendees for this event.'
          : status === 400
            ? 'This QR ticket is invalid or check-in is not permitted.'
            : 'Unable to check in attendee. Please try again.')
      );
    } finally {
      busyRef.current = false;
    }
  };

  const startScanner = async () => {
    setMessage('');
    setError('');

    try {
      const scanner = new Html5Qrcode(scannerId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        handleScan,
        () => {}
      );

      setScanning(true);
    } catch (err) {
      setError('Unable to access camera. Check browser permissions.');
      await stopScanner();
    }
  };

  return (
    <div className="card" style={{ padding: 24, marginTop: 20 }}>
      <h3>QR Ticket Check-In</h3>

      <p className="text-muted">
        Scan an attendee's QR ticket to record attendance.
      </p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {disabled && (
        <p className="text-muted">
          QR check-in becomes available when the event starts.
        </p>
      )}
      <div id={scannerId} style={{ maxWidth: 420, margin: '20px auto' }} />

      <button
        className="btn btn-primary"
        disabled={disabled || scanning}
        onClick={startScanner}
      >
        {disabled ? 'Check-In Not Open' : scanning ? 'Scanning...' : 'Start QR Scanner'}
      </button>

      {scanning && (
        <button
          className="btn btn-outline"
          style={{ marginLeft: 10 }}
          onClick={stopScanner}
        >
          Stop Scanner
        </button>
      )}
    </div>
  );
};

export default QRCheckIn;