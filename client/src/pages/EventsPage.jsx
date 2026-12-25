import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, RotateCcw, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import EventCard from '../components/EventCard';
import AlertBanner from '../components/AlertBanner';
import { EventCardSkeletonGrid } from '../components/LoadingSkeleton';
import { staggerContainerVariants } from '../components/MotionPrimitives';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const QUICK_CATEGORIES = ['', 'Workshop', 'Hackathon', 'Seminar', 'Cultural', 'Sports'];

export default function EventsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);
  const [registeredEventIds, setRegisteredEventIds] = useState(new Set());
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

  useEffect(() => {
    if (user?.role !== 'attendee') {
      setRegisteredEventIds(new Set());
      return;
    }
    api
      .get('/registrations')
      .then((res) => {
        const ids = (res.data.data.registrations || [])
          .filter((r) => r.status === 'confirmed')
          .map((r) => String(r.eventId));
        setRegisteredEventIds(new Set(ids));
      })
      .catch(() => setRegisteredEventIds(new Set()));
  }, [user?.id, user?.role]);

  async function fetchEvents(activeFilters = filters) {
    setLoading(true);
    setError('');
    try {
      if (!user) {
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
        if (activeFilters.startDate) {
          list = list.filter((ev) => new Date(ev.eventDate) >= new Date(activeFilters.startDate));
        }
        if (activeFilters.endDate) {
          const end = new Date(activeFilters.endDate);
          end.setUTCHours(23, 59, 59, 999);
          list = list.filter((ev) => new Date(ev.eventDate) <= end);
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
      <div className="container" style={{ paddingTop: 34, paddingBottom: 48 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: 20,
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '1.85rem' }}>Browse Campus Events</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
              Search events, filter by club, category, or date range, and sort by remaining seats.
            </p>
          </div>
          {!user && (
            <span className="badge badge-info" style={{ textTransform: 'none' }}>
              <Link to="/login" style={{ fontWeight: 700 }}>Sign in</Link>&nbsp;for full paginated search &amp; instant booking
            </span>
          )}
        </div>

        {/* Quick Category Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {QUICK_CATEGORIES.map((cat) => {
            const active = filters.category.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat || 'all'}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilters((p) => ({ ...p, category: cat, page: 1 }))}
              >
                {cat || 'All Categories'}
              </button>
            );
          })}
        </div>

        {/* Search & Filter Panel */}
        <form className="card" style={{ marginBottom: 26 }} onSubmit={handleApplySearch}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontWeight: 600, fontSize: '0.92rem' }}>
            <SlidersHorizontal size={16} color="var(--primary)" /> Filter &amp; Sort Options
          </div>
          <div className="grid grid-4" style={{ gap: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="ev-search">Search Title</label>
              <div className="input-with-icon">
                <span className="input-icon-left"><Search size={15} /></span>
                <input
                  id="ev-search"
                  className="form-control"
                  value={filters.search}
                  onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                  placeholder="Search events..."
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
                <RotateCcw size={15} /> Reset
              </button>
            </div>
          </div>
        </form>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <EventCardSkeletonGrid count={6} />
        ) : events.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-secondary)' }}>
            <h3 style={{ margin: '0 0 8px' }}>No matching events</h3>
            <p style={{ margin: '0 0 16px' }}>Try clearing a filter or searching with another keyword.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 14, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Showing <strong>{events.length}</strong> of <strong>{pagination.total}</strong> event(s)
            </div>
            <motion.div
              className="grid grid-3"
              variants={staggerContainerVariants}
              initial="hidden"
              animate="visible"
            >
              {events.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  isRegistered={registeredEventIds.has(String(event.id))}
                />
              ))}
            </motion.div>

            {pagination.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 32 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>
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
