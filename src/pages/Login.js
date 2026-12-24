import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './AuthPages.css';

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.login(form);
      login(res.data);
      navigate('/events');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    const creds = {
      admin: { email: 'admin@corp.com', password: 'password123' },
      organizer: { email: 'organizer@corp.com', password: 'password123' },
      attendee: { email: 'priya@corp.com', password: 'password123' },
    };
    setForm(creds[role]);
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <span className="brand-icon-lg">⚡</span>
          <h1>CorpEvents</h1>
          <p>Seamless corporate event management for modern organizations.</p>
        </div>
        <div className="auth-features">
          <div className="feature-item"><span>🎯</span><span>Plan & manage corporate events</span></div>
          <div className="feature-item"><span>👥</span><span>Register teams & track attendance</span></div>
          <div className="feature-item"><span>📊</span><span>Analytics & feedback dashboard</span></div>
          <div className="feature-item"><span>🔒</span><span>Role-based access control</span></div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card card">
          <h2 className="auth-title">Welcome back</h2>
          <p className="auth-subtitle">Sign in to your account</p>

          <div className="demo-section">
            <p className="demo-label">Quick demo login:</p>
            <div className="demo-buttons">
              <button className="btn btn-sm btn-outline" onClick={() => fillDemo('admin')}>Admin</button>
              <button className="btn btn-sm btn-outline" onClick={() => fillDemo('organizer')}>Organizer</button>
              <button className="btn btn-sm btn-outline" onClick={() => fillDemo('attendee')}>Attendee</button>
            </div>
          </div>

          {error && <div className="alert alert-error">⚠ {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <input className="form-control" type="email" name="email"
                value={form.email} onChange={handleChange} placeholder="you@company.com" required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input className="form-control" type="password" name="password"
                value={form.password} onChange={handleChange} placeholder="••••••••" required />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '13px' }}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account? <Link to="/register">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
