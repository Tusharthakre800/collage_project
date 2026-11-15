import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
  Send,
  XCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { adminAPI } from '../services/api';

const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

const STATUS_STYLES = {
  open: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-amber-100 text-amber-700',
  resolved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-rose-100 text-rose-700',
};

const STATUS_CARDS = [
  { key: 'open', label: 'Open', icon: AlertCircle, color: 'bg-blue-500', iconColor: 'text-blue-600', iconBg: 'bg-blue-50' },
  { key: 'in_progress', label: 'In Progress', icon: Clock3, color: 'bg-amber-500', iconColor: 'text-amber-600', iconBg: 'bg-amber-50' },
  { key: 'resolved', label: 'Resolved', icon: CheckCircle2, color: 'bg-emerald-500', iconColor: 'text-emerald-600', iconBg: 'bg-emerald-50' },
  { key: 'rejected', label: 'Rejected', icon: XCircle, color: 'bg-rose-500', iconColor: 'text-rose-600', iconBg: 'bg-rose-50' },
];

const SupportRequests = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [replies, setReplies] = useState({});
  const [workingTicketId, setWorkingTicketId] = useState(null);

  const loadTickets = useCallback(async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getSupportTickets();
      setTickets(response.data.data.tickets || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load support requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const updateStatus = async (ticketId, status) => {
    setWorkingTicketId(ticketId);
    try {
      await adminAPI.updateSupportTicketStatus(ticketId, { status });
      toast.success('Ticket status updated');
      await loadTickets();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update ticket status');
    } finally {
      setWorkingTicketId(null);
    }
  };

  const sendReply = async (ticketId) => {
    const adminReply = (replies[ticketId] || '').trim();
    if (!adminReply) {
      toast.error('Enter a reply before sending');
      return;
    }

    setWorkingTicketId(ticketId);
    try {
      await adminAPI.replyToSupportTicket(ticketId, { adminReply });
      setReplies((current) => ({ ...current, [ticketId]: '' }));
      toast.success('Reply sent to user');
      await loadTickets();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send reply');
    } finally {
      setWorkingTicketId(null);
    }
  };

  const decideStorage = async (ticketId, action) => {
    const adminReply = window.prompt(
      action === 'approve'
        ? 'Optional note to include with the approval:'
        : 'Optional reason to include with the rejection:'
    );
    if (adminReply === null) return;

    setWorkingTicketId(ticketId);
    try {
      await adminAPI.handleSupportStorageDecision(ticketId, {
        action,
        adminReply: adminReply.trim(),
      });
      toast.success(action === 'approve' ? 'Storage request approved' : 'Storage request rejected');
      await loadTickets();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to process storage request');
    } finally {
      setWorkingTicketId(null);
    }
  };

  const statusCounts = tickets.reduce((counts, ticket) => {
    counts[ticket.status] = (counts[ticket.status] || 0) + 1;
    return counts;
  }, {});

  const visibleTickets = tickets.filter((ticket) => {
    const matchesStatus = filter === 'all' || ticket.status === filter;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [
      ticket.subject,
      ticket.message,
      ticket.category,
      ticket.userId?.name,
      ticket.userId?.email,
    ].some((value) => value?.toLowerCase().includes(query));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
            <MessageSquareText className="h-3.5 w-3.5" />
            CUSTOMER CARE
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Support Requests</h1>
          <p className="mt-1 text-slate-500">Review user issues, respond, and manage storage requests.</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={loadTickets} disabled={loading} className="btn-secondary">
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATUS_CARDS.map(({ key, label, icon: Icon, color, iconColor, iconBg }) => (
          <button
            type="button"
            key={key}
            onClick={() => setFilter(filter === key ? 'all' : key)}
            className={`card p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md ${filter === key ? 'ring-2 ring-violet-300' : ''}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="mb-1 text-sm font-medium text-slate-500">{label} Tickets</p>
                <p className="text-2xl font-bold text-slate-900">{statusCounts[key] || 0}</p>
              </div>
              <div className={`rounded-xl p-3 ${iconBg}`}>
                <Icon className={`h-5 w-5 ${iconColor}`} />
              </div>
            </div>
            <div className={`mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100`}>
              <div
                className={`h-full rounded-full ${color}`}
                style={{ width: `${tickets.length ? ((statusCounts[key] || 0) / tickets.length) * 100 : 0}%` }}
              />
            </div>
          </button>
        ))}
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Ticket Inbox</h2>
            <p className="mt-1 text-sm text-slate-500">{visibleTickets.length} of {tickets.length} requests</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tickets or users..."
                className="input w-full pl-9 sm:w-64"
                aria-label="Search support tickets"
              />
            </div>
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="input w-full sm:w-44"
              aria-label="Filter support requests by status"
            >
              <option value="all">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 p-12 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading support requests...
        </div>
      ) : visibleTickets.length === 0 ? (
        <div className="p-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
            <MessageSquareText className="h-7 w-7" />
          </div>
          <h2 className="font-semibold text-slate-800">No support requests found</h2>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try another search term.' : filter === 'all' ? 'User-submitted tickets will appear here.' : 'There are no tickets with this status.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {visibleTickets.map((ticket) => {
            const busy = workingTicketId === ticket._id;
            return (
              <article key={ticket._id} className="min-w-0 space-y-4 p-5 transition-colors hover:bg-slate-50/70 sm:p-6">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900">{ticket.subject}</h2>
                      <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-medium text-violet-700">
                        {ticket.category}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[ticket.status] || STATUS_STYLES.open}`}>
                        {STATUS_LABELS[ticket.status] || STATUS_LABELS.open}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
                      <span className="font-medium text-slate-700">{ticket.userId?.name || 'Unknown user'}</span>
                      <span>{ticket.userId?.email || 'No email'}</span>
                      <span className="text-slate-300">•</span>
                      <span>{new Date(ticket.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="h-32 w-full max-w-full overflow-y-auto overflow-x-hidden rounded-xl border border-slate-100 bg-white p-4">
                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700 [overflow-wrap:anywhere]">{ticket.message}</p>
                    </div>
                    {ticket.requestedStorage > 0 && (
                      <div className="inline-flex items-center gap-2 rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700">
                        <MessageSquareText className="h-4 w-4" />
                        Requested storage: {ticket.requestedStorage} MB
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 lg:w-52">
                    <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor={`status-${ticket._id}`}>Ticket status</label>
                    <div id={`status-${ticket._id}`} className="flex flex-col gap-2" role="group" aria-label="Ticket status">
                      {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          disabled={busy || ticket.status === value}
                          aria-pressed={ticket.status === value}
                          onClick={() => updateStatus(ticket._id, value)}
                          className={`w-full rounded-lg border px-3 py-2 text-left text-sm font-medium transition ${
                            ticket.status === value
                              ? 'border-violet-200 bg-violet-50 text-violet-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700'
                          } disabled:cursor-not-allowed`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {ticket.category === 'Storage Increase' && ticket.status !== 'resolved' && ticket.status !== 'rejected' && (
                      <div className="flex gap-2">
                        <button type="button" disabled={busy} onClick={() => decideStorage(ticket._id, 'approve')} className="btn-primary flex-1">
                          Approve
                        </button>
                        <button type="button" disabled={busy} onClick={() => decideStorage(ticket._id, 'reject')} className="btn-secondary flex-1">
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {ticket.adminReply && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">Previous reply</p>
                    <p className="whitespace-pre-wrap text-sm text-emerald-900">{ticket.adminReply}</p>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-4">
                  <label htmlFor={`reply-${ticket._id}`} className="mb-2 block text-sm font-medium text-slate-700">
                    Reply to user
                  </label>
                  <textarea
                    id={`reply-${ticket._id}`}
                    value={replies[ticket._id] || ''}
                    onChange={(event) => setReplies((current) => ({ ...current, [ticket._id]: event.target.value }))}
                    rows={3}
                    maxLength={5000}
                    placeholder="Write a response..."
                    className="input resize-y bg-white"
                  />
                  <div className="mt-3 flex justify-end">
                    <button type="button" disabled={busy} onClick={() => sendReply(ticket._id)} className="btn-primary">
                      <Send className="mr-2 h-4 w-4" />
                      Send Reply
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </section>
    </div>
  );
};

export default SupportRequests;
