import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI, companiesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './AuthPages.css';

const Register = () => {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'ATTENDEE', companyId: '', departmentId: '' });
  const [companies, setCompanies] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    companiesAPI.getAll().then(r => setCompanies(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (form.companyId) {
      companiesAPI.getDepartments(form.companyId).then(r => setDepartments(r.data)).catch(() => setDepartments([]));
    } else {
      setDepartments([]);
    }
  }, [form.companyId]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form, companyId: form.companyId || null, departmentId: form.departmentId || null };
      const res = await authAPI.register(payload);
      login(res.data);
      navigate('/events');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <span className="brand-icon-lg">⚡</span>
          <h1>CorpEvents</h1>
          <p>Join your organization's event management platform and never miss an important corporate event.</p>
        </div>
        <div className="auth-features">
          <div className="feature-item"><span>🎟️</span><span>Register for upcoming events instantly</span></div>
          <div className="feature-item"><span>🔔</span><span>Stay informed about event updates</span></div>
          <div className="feature-item"><span>⭐</span><span>Rate and review events you attend</span></div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card card">
          <h2 className="auth-title">Create Account</h2>
          <p className="auth-subtitle">Fill in your details to get started</p>

          {error && <div className="alert alert-error">⚠ {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Full Name</label>
              <input className="form-control" name="fullName" value={form.fullName}
                onChange={handleChange} placeholder="Your full name" required />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input className="form-control" type="email" name="email" value={form.email}
                onChange={handleChange} placeholder="you@company.com" required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input className="form-control" type="password" name="password" value={form.password}
                onChange={handleChange} placeholder="Min. 6 characters" required minLength={6} />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select className="form-control" name="role" value={form.role} onChange={handleChange}>
                <option value="ATTENDEE">Attendee</option>
                <option value="ORGANIZER">Organizer</option>
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Company (optional)</label>
                <select className="form-control" name="companyId" value={form.companyId} onChange={handleChange}>
                  <option value="">Select company</option>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Department (optional)</label>
                <select className="form-control" name="departmentId" value={form.departmentId}
                  onChange={handleChange} disabled={!form.companyId}>
                  <option value="">Select dept</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}
              style={{ width: '100%', justifyContent: 'center', padding: '13px' }}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;
