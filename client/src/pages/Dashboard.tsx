import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShieldCheck, Ticket as TicketIcon, Clock, CheckCircle,
  FolderOpen, Plus, Search, LogOut, X
} from 'lucide-react';
import axios from 'axios';
import api from '../api';
import { useAuth } from '../AuthContext';

interface Ticket {
  _id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  dueAt: string;
  createdAt: string;
  originalDueAt?: string;
}

interface Stats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  overdue: number;
}

interface Activity {
  _id: string;
  action: string;
  fieldChanged?: string;
  createdAt: string;
  user?: { name: string };
}

const priorities = ['Critical', 'High', 'Medium', 'Low'];
const categories = ['Network', 'Software', 'Hardware', 'Security', 'Other'];
const statuses = ['Open', 'In Progress', 'Resolved', 'Closed'];

function errorMessage(error: unknown) {
  return axios.isAxiosError(error)
    ? error.response?.data?.error?.message || 'Request failed'
    : 'Something went wrong';
}

function dateLabel(value: string) {
  return new Date(value).toLocaleString();
}

function isOverdue(ticket: Ticket, now: number) {
  return !['Resolved', 'Closed'].includes(ticket.status)
    && new Date(ticket.dueAt).getTime() < now;
}

function TicketForm({ ticket, admin, onClose }: {
  ticket: Ticket | null;
  admin: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(ticket?.title || '');
  const [description, setDescription] = useState(ticket?.description || '');
  const [category, setCategory] = useState(ticket?.category || 'Network');
  const [priority, setPriority] = useState(ticket?.priority || 'Medium');
  const [status, setStatus] = useState(ticket?.status || 'Open');

  const save = useMutation({
    mutationFn: async () => {
      const fields = { title, description, category };

      if (ticket) {
        await api.patch(`/tickets/${ticket._id}`,
          admin ? { ...fields, priority, status } : fields);
      } else {
        await api.post('/tickets', { ...fields, priority });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      onClose();
    }
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <div className="modal-backdrop">
      <section className="modal">
        <div className="section-header">
          <h2>{ticket ? 'Edit incident' : 'Report an incident'}</h2>
          <button className="icon-btn" onClick={onClose}><X /></button>
        </div>

        <form onSubmit={submit}>
          <label>Title
            <input value={title} minLength={2} maxLength={100}
              onChange={e => setTitle(e.target.value)} required />
          </label>

          <label>Description
            <textarea value={description} minLength={5} maxLength={1000}
              onChange={e => setDescription(e.target.value)}
              required rows={4} />
          </label>

          <label>Category
            <select value={category} onChange={e => setCategory(e.target.value)}>
              {categories.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>

          <label>Priority
            <select value={priority}
              disabled={!!ticket && !admin}
              onChange={e => setPriority(e.target.value)}>
              {priorities.map(p => <option key={p}>{p}</option>)}
            </select>
          </label>

          {ticket && admin && (
            <label>Status
              <select value={status} onChange={e => setStatus(e.target.value)}>
                {statuses.map(s => <option key={s}>{s}</option>)}
              </select>
            </label>
          )}

          {save.isError && <div className="error">{errorMessage(save.error)}</div>}

          <button className="primary" disabled={save.isPending}>
            {save.isPending ? 'Saving...' : 'Save incident'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const admin = user?.role === 'admin';

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<Ticket | 'new' | null>(null);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const statsQuery = useQuery({
    queryKey: ['stats', user?.id],
    queryFn: async (): Promise<Stats> =>
      (await api.get('/tickets/stats')).data.data.stats,
    refetchInterval: 30000
  });

  const ticketQuery = useQuery({
    queryKey: ['tickets', user?.id, search, status, priority, category, page],
    queryFn: async () => {
      const params = {
        page,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
        priority: priority || undefined,
        category: category || undefined
      };

      const res = await api.get('/tickets', { params });
      return res.data.data as {
        tickets: Ticket[];
        pagination: { total: number; totalPages: number };
      };
    }
  });

  const activities = useQuery({
    queryKey: ['activities', selected?._id],
    enabled: !!selected,
    queryFn: async (): Promise<Activity[]> =>
      (await api.get(`/tickets/${selected!._id}/activities`)).data.data.activities
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/tickets/${id}`),
    onSuccess: () => {
      setSelected(null);
      queryClient.invalidateQueries();
    }
  });

  const stats = statsQuery.data;
  const tickets = ticketQuery.data?.tickets || [];

  const cards = [
    { title: 'Total tickets', value: stats?.total, icon: TicketIcon, color: 'blue' },
    { title: 'Open incidents', value: stats?.open, icon: FolderOpen, color: 'amber' },
    { title: 'Resolved', value: stats ? stats.resolved + stats.closed : undefined, icon: CheckCircle, color: 'green' },
    { title: 'Overdue SLA', value: stats?.overdue, icon: Clock, color: 'red' }
  ];

  return (
    <>
      <header className="topbar">
        <div className="brand"><ShieldCheck size={28} /><h2>IssueFlow</h2></div>
        <div className="account">
          <span>{user?.name}</span>
          <span className="pill">{user?.role}</span>
          <button className="secondary" onClick={() => {
            queryClient.clear();
            logout();
          }}><LogOut size={16} /> Sign out</button>
        </div>
      </header>

      <main className="workspace">
        <div className="section-header">
          <div>
            <h1>Incident overview</h1>
            <p className="muted">Monitor and manage IT support requests.</p>
          </div>
          <button className="primary" onClick={() => setEditor('new')}>
            <Plus size={18} /> New ticket
          </button>
        </div>

        {statsQuery.isError && <div className="error">{errorMessage(statsQuery.error)}</div>}

        <div className="stats-grid">
          {cards.map(card => (
            <div className="stat-card" key={card.title}>
              <div className="section-header">
                <span className="muted">{card.title}</span>
                <card.icon className={card.color} size={23} />
              </div>
              <strong className={card.color}>{card.value ?? '—'}</strong>
            </div>
          ))}
        </div>

        <section className="panel">
          <h2>Support tickets</h2>

          <div className="filters">
            <div className="search-box">
              <Search size={18} />
              <input placeholder="Search tickets..." value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>

            <select value={status}
              onChange={e => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {statuses.map(s => <option key={s}>{s}</option>)}
            </select>

            <select value={priority}
              onChange={e => { setPriority(e.target.value); setPage(1); }}>
              <option value="">All priorities</option>
              {priorities.map(p => <option key={p}>{p}</option>)}
            </select>

            <select value={category}
              onChange={e => { setCategory(e.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {categories.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>

          {ticketQuery.isLoading && <p>Loading tickets...</p>}
          {ticketQuery.isError && <div className="error">{errorMessage(ticketQuery.error)}</div>}

          {!ticketQuery.isLoading && !ticketQuery.isError && (
            tickets.length === 0
              ? <div className="empty">No matching tickets. Report an incident to get started.</div>
              : <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Incident</th><th>Category</th><th>Priority</th>
                        <th>Status</th><th>SLA deadline</th><th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {tickets.map(t => (
                        <tr key={t._id}>
                          <td><strong>{t.title}</strong></td>
                          <td>{t.category}</td>
                          <td><span className={`pill ${t.priority.toLowerCase()}`}>{t.priority}</span></td>
                          <td>{t.status}</td>
                          <td className={isOverdue(t, now) ? 'red' : ''}>
                            {isOverdue(t, now) && <strong>Overdue · </strong>}
                            {dateLabel(t.dueAt)}
                          </td>
                          <td><button className="secondary" onClick={() => setSelected(t)}>View</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
          )}

          <div className="pagination">
            <span>{ticketQuery.data?.pagination.total ?? 0} tickets</span>
            <button className="secondary" disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page}</span>
            <button className="secondary"
              disabled={page >= (ticketQuery.data?.pagination.totalPages || 1)}
              onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </section>
      </main>

      {editor && (
        <TicketForm ticket={editor === 'new' ? null : editor}
          admin={admin} onClose={() => setEditor(null)} />
      )}

      {selected && (
        <div className="modal-backdrop">
          <section className="modal">
            <div className="section-header">
              <h2>{selected.title}</h2>
              <button className="icon-btn" onClick={() => setSelected(null)}><X /></button>
            </div>

            <p>{selected.description}</p>
            <p>Category: {selected.category}</p>
            <p>Priority: {selected.priority}</p>
            <p>Status: {selected.status}</p>
            <p className={isOverdue(selected, now) ? 'red' : ''}>
              SLA deadline: {dateLabel(selected.dueAt)}
            </p>

            {selected.originalDueAt && (
              <p className="muted">Original deadline: {dateLabel(selected.originalDueAt)}</p>
            )}

            <h3>Activity timeline</h3>
            {activities.isLoading && <p>Loading history...</p>}
            {activities.isError && <div className="error">{errorMessage(activities.error)}</div>}

            {(activities.data || []).map(a => (
              <div className="activity" key={a._id}>
                <strong>{a.action.replaceAll('_', ' ')}</strong>
                <small>{a.user?.name || 'System'} · {dateLabel(a.createdAt)}</small>
              </div>
            ))}

            <div className="action-row">
              <button className="primary" onClick={() => {
                setEditor(selected);
                setSelected(null);
              }}>Edit ticket</button>

              {admin && (
                <button className="danger" disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm('Delete this ticket permanently?')) {
                      remove.mutate(selected._id);
                    }
                  }}>Delete ticket</button>
              )}
            </div>

            {remove.isError && <div className="error">{errorMessage(remove.error)}</div>}
          </section>
        </div>
      )}
    </>
  );
}
