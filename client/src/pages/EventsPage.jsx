import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import EventCard from '../components/EventCard';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function EventsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1, hasNextPage: false, hasPrevPage: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    club: searchParams.get('club') || '',
    category: searchParams.get('category') || '',
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
    sortBy: searchParams.get('sortBy') || 'date',
    order: searchParams.get('order') || 'asc',
    page: Number(searchParams.get('page')) || 1,
  });

  useEffect(() => {
    api
      .get('/clubs')
      .then((res) => setClubs(res.data.data.clubs || []))
      .catch(() => {});
  }, []);

  async function fetchEvents(activeFilters = filters) {
    setLoading(true);
    setError('');
    try {
      if (!user) {
        // Public landing/visitor fallback uses unauthenticated summary endpoint while protected GET /api/events requires JWT
        const res = await api.get('/events/public?limit=12');
        let list = res.data.data.events || [];
        if (activeFilters.search) {
          const q = activeFilters.search.toLowerCase();
          list = list.filter(
            (ev) => ev.title.toLowerCase().includes(q) || ev.description.toLowerCase().includes(q)
          );
        }
        if (activeFilters.category) {
          list = list.filter((ev) => ev.category.toLowerCase() === activeFilters.category.toLowerCase());
        }
        if (activeFilters.club) {
          list = list.filter((ev) => String(ev.clubId) === String(activeFilters.club));
        }
        setEvents(list);
        setPagination({ total: list.length, page: 1, totalPages: 1, hasNextPage: false, hasPrevPage: false });
      } else {
        const params = {
          page: activeFilters.page,
          limit: 6,
          sortBy: activeFilters.sortBy,
          order: activeFilters.order,
        };
        if (activeFilters.search.trim()) params.search = activeFilters.search.trim();
        if (activeFilters.club) params.club = activeFilters.club;
        if (activeFilters.category) params.category = activeFilters.category;
        if (activeFilters.startDate) params.startDate = activeFilters.startDate;
        if (activeFilters.endDate) params.endDate = activeFilters.endDate;

        const res = await api.get('/events', { params });
        setEvents(res.data.data.events || []);
        setPagination(res.data.meta?.pagination || { total: 0, page: 1, totalPages: 1 });
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch events.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchEvents(filters);
  }, [user, filters.page, filters.sortBy, filters.order, filters.club, filters.category]);

  function handleApplySearch(e) {
    e.preventDefault();
    const next = { ...filters, page: 1 };
    setFilters(next);
    const nextParams = {};
    Object.entries(next).forEach(([k, v]) => {
      if (v) nextParams[k] = String(v);
    });
    setSearchParams(nextParams);
    fetchEvents(next);
  }

  function handleReset() {
    const reset = {
      search: '',
      club: '',
      category: '',
      startDate: '',
      endDate: '',
      sortBy: 'date',
      order: 'asc',
      page: 1,
    };
    setFilters(reset);
    setSearchParams({});
    fetchEvents(reset);
  }

  return (
    <PublicLayout>
      <div className="container" style={{ paddingTop: 32, paddingBottom: 40 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.75rem' }}>Browse Campus Events</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
              Search by keyword, filter by club, category, or date range, and sort by seats left.
            </p>
          </div>
          {!user && (
            <div className="badge badge-info">
              <Link to="/login">Sign in</Link>&nbsp;to unlock full paginated server search &amp; registration
            </div>
          )}
        </div>

        <form className="card" style={{ marginBottom: 24 }} onSubmit={handleApplySearch}>
          <div className="grid grid-4" style={{ gap: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="ev-search">Search Title</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="ev-search"
                  className="form-control"
                  value={filters.search}
                  onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                  placeholder="e.g., GenAI, Hackathon..."
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="ev-club">Club</label>
              <select
                id="ev-club"
                className="form-control"
                value={filters.club}
                onChange={(e) => setFilters((p) => ({ ...p, club: e.target.value, page: 1 }))}
              >
                <option value="">All Clubs</option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="ev-cat">Category</label>
              <select
                id="ev-cat"
                className="form-control"
                value={filters.category}
                onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value, page: 1 }))}
              >
                <option value="">All Categories</option>
                <option value="Workshop">Workshop</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Seminar">Seminar</option>
                <option value="Cultural">Cultural</option>
                <option value="Sports">Sports</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="ev-sort">Sort By</label>
              <select
                id="ev-sort"
                className="form-control"
                value={`${filters.sortBy}:${filters.order}`}
                onChange={(e) => {
                  const [sortBy, order] = e.target.value.split(':');
                  setFilters((p) => ({ ...p, sortBy, order, page: 1 }));
                }}
              >
                <option value="date:asc">Event Date (Earliest First)</option>
                <option value="date:desc">Event Date (Latest First)</option>
                <option value="seatsLeft:asc">Seats Left (Fewest First)</option>
                <option value="seatsLeft:desc">Seats Left (Most First)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-3" style={{ gap: 12, marginTop: 12, alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="ev-start">Start Date</label>
              <input
                id="ev-start"
                type="date"
                className="form-control"
                value={filters.startDate}
                onChange={(e) => setFilters((p) => ({ ...p, startDate: e.target.value }))}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="ev-end">End Date</label>
              <input
                id="ev-end"
                type="date"
                className="form-control"
                value={filters.endDate}
                onChange={(e) => setFilters((p) => ({ ...p, endDate: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                <Search size={16} /> Apply Filters
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleReset}>
                <Filter size={16} /> Reset
              </button>
            </div>
          </div>
        </form>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <LoadingSpinner label="Searching events..." />
        ) : events.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
            No events matched your filters. Try clearing some filters.
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 12, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Showing {events.length} of {pagination.total} event(s)
            </div>
            <div className="grid grid-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 28 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  );
}
