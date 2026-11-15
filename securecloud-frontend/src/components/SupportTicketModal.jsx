import { useEffect, useState } from 'react';
import { MessageSquareText, X, Send, ShieldAlert, CheckCircle2, Clock3, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { supportAPI } from '../services/api';

const STORAGE_OPTIONS = [50, 100, 150, 200];
const SUPPORT_CATEGORIES = ['Storage Increase', 'Upload Problem', 'Account Problem', 'Login Problem', 'Other'];

const formatStatus = (status) => {
  const labels = {
    open: 'Open',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    rejected: 'Rejected',
  };
  return labels[status] || 'Open';
};

const getStatusClasses = (status) => {
  const map = {
    open: 'bg-blue-100 text-blue-700',
    in_progress: 'bg-amber-100 text-amber-700',
    resolved: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-rose-100 text-rose-700',
  };
  return map[status] || 'bg-slate-100 text-slate-700';
};

const SupportTicketModal = ({ open, onClose }) => {
  const [formData, setFormData] = useState({
    category: 'Storage Increase',
    subject: '',
    message: '',
    requestedStorage: 50,
  });
  const [tickets, setTickets] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const loadTickets = async () => {
    try {
      setLoadingTickets(true);
      const response = await supportAPI.getMyTickets();
      setTickets(response.data.data.tickets || []);
    } catch (error) {
      console.error('Failed to load support tickets:', error);
    } finally {
      setLoadingTickets(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadTickets();
    }
  }, [open]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.message.trim()) {
      toast.error('Please describe your issue before submitting.');
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        category: formData.category,
        subject: formData.subject || formData.category,
        message: formData.message,
        requestedStorage: formData.category === 'Storage Increase' ? Number(formData.requestedStorage) : 0,
      };

      await supportAPI.createTicket(payload);
      toast.success('Support request submitted successfully.');
      setFormData({
        category: 'Storage Increase',
        subject: '',
        message: '',
        requestedStorage: 50,
      });
      await loadTickets();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to submit support request.';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Help & Support</h2>
              <p className="text-sm text-slate-500">Request help or additional storage support</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close help and support"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 p-6 lg:grid-cols-[1.15fr_0.85fr]">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="input"
              >
                {SUPPORT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Subject</label>
              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder={formData.category === 'Storage Increase' ? 'Storage Increase Request' : 'Brief issue summary'}
                className="input"
              />
            </div>

            {formData.category === 'Storage Increase' && (
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Requested Storage</label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {STORAGE_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, requestedStorage: option }))}
                      className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                        formData.requestedStorage === option
                          ? 'border-violet-600 bg-violet-50 text-violet-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-violet-200 hover:bg-violet-50'
                      }`}
                    >
                      {option} MB
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Problem / Message</label>
              <textarea
                name="message"
                value={formData.message}
                onChange={handleChange}
                rows={6}
                placeholder="Tell us what happened, what you need help with, or the exact issue you are facing..."
                className="input resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                Support requests are reviewed by SecureCloud administrators.
              </div>
              <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-70">
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">My Support Requests</h3>
              <span className="text-xs font-medium text-slate-500">{tickets.length} total</span>
            </div>

            {loadingTickets ? (
              <div className="flex items-center justify-center py-8 text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading tickets...
              </div>
            ) : tickets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No support requests yet.
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.slice(0, 4).map((ticket) => (
                  <div key={ticket._id} className="rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800">{ticket.category}</span>
                      <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${getStatusClasses(ticket.status)}`}>
                        {formatStatus(ticket.status)}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-sm text-slate-600">{ticket.subject}</p>
                    {ticket.adminReply && (
                      <div className="mt-2 rounded-xl bg-emerald-50 p-2 text-xs text-emerald-700">
                        <div className="mb-1 flex items-center gap-1 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Admin reply
                        </div>
                        <p>{ticket.adminReply}</p>
                      </div>
                    )}
                    {ticket.requestedStorage > 0 && (
                      <div className="mt-2 flex items-center gap-1 text-xs text-violet-700">
                        <Clock3 className="h-3.5 w-3.5" />
                        Requested storage: {ticket.requestedStorage} MB
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupportTicketModal;
