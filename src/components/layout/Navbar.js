import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAdmin, isOrganizer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">⚡</span>
          <span className="brand-text">CorpEvents</span>
        </Link>

        <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <Link to="/events" className={`nav-link ${isActive('/events') ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}>Events</Link>
          {user && (
            <Link to="/my-registrations" className={`nav-link ${isActive('/my-registrations') ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}>My Registrations</Link>
          )}
          {isOrganizer() && (
            <Link to="/manage-events" className={`nav-link ${isActive('/manage-events') ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}>Manage Events</Link>
          )}
          {isAdmin() && (
            <Link to="/admin" className={`nav-link ${isActive('/admin') ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}>Admin</Link>
          )}
        </div>

        <div className="navbar-actions">
          {user ? (
            <div className="user-menu">
              <div className="user-chip">
                <div className="avatar">{user.fullName?.charAt(0).toUpperCase()}</div>
                <span className="user-name">{user.fullName?.split(' ')[0]}</span>
                <span className={`role-tag role-${user.role?.toLowerCase()}`}>{user.role}</span>
              </div>
              <button onClick={handleLogout} className="btn btn-outline btn-sm">Logout</button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
            </div>
          )}
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
