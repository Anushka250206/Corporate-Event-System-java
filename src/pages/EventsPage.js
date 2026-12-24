import React, { useState, useEffect } from 'react';
import { eventsAPI } from '../services/api';
import EventCard from '../components/common/EventCard';
import './EventsPage.css';

const CATEGORIES = ['CONFERENCE', 'WORKSHOP', 'SEMINAR', 'TEAM_BUILDING', 'NETWORKING', 'OTHER'];
const STATUSES = ['UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED'];

const EventsPage = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ title: '', category: '', status: '' });
  const [searching, setSearching] = useState(false);

  useEffect(() => { fetchEvents(); }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await eventsAPI.getAll();
      setEvents(res.data);
    } catch {
      setError('Failed to load events.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearching(true);
    try {
      const params = {};
      if (filters.title) params.title = filters.title;
      if (filters.category) params.category = filters.category;
      if (filters.status) params.status = filters.status;
      const res = await eventsAPI.search(params);
      setEvents(res.data);
    } catch {
      setError('Search failed.');
    } finally {
      setSearching(false);
    }
  };

  const handleReset = () => {
    setFilters({ title: '', category: '', status: '' });
    fetchEvents();
  };

  return (
    <div className="events-page">
      <div className="events-hero">
        <div className="events-hero-inner">
          <h1>Corporate Events</h1>
          <p>Discover, register, and participate in your organization's events</p>
        </div>
      </div>

      <div className="events-container">
        <div className="search-box card">
          <form onSubmit={handleSearch} className="search-form">
            <input className="form-control search-input" placeholder="🔍  Search events by title..."
              value={filters.title} onChange={e => setFilters({ ...filters, title: e.target.value })} />
            <select className="form-control" value={filters.category}
              onChange={e => setFilters({ ...filters, category: e.target.value })}>
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
            </select>
            <select className="form-control" value={filters.status}
              onChange={e => setFilters({ ...filters, status: e.target.value })}>
              <option value="">All Statuses</option>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button className="btn btn-primary" type="submit" disabled={searching}>
              {searching ? 'Searching...' : 'Search'}
            </button>
            <button className="btn btn-outline" type="button" onClick={handleReset}>Reset</button>
          </form>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="spinner" />
        ) : events.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📅</div>
            <h3>No events found</h3>
            <p>Try adjusting your search filters</p>
          </div>
        ) : (
          <>
            <p className="results-count">{events.length} event{events.length !== 1 ? 's' : ''} found</p>
            <div className="events-grid">
              {events.map(event => <EventCard key={event.id} event={event} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EventsPage;
