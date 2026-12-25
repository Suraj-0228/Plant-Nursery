import React, { useState, useEffect, useCallback } from 'react';
import { Mail, Users, Trash2, CheckCircle2, RotateCcw, Sparkles, Search, Download } from 'lucide-react';
import { useModal } from '../../context/contexts';
import { apiFetch } from '../../utils/api';

const ManageSupport = () => {
  const [activeTab, setActiveTab] = useState('messages');
  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const { showPopup, showToast } = useModal();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [msgs, subs] = await Promise.all([
        apiFetch('/api/support/messages'),
        apiFetch('/api/support/subscribers'),
      ]);
      setMessages(Array.isArray(msgs) ? msgs : []);
      setSubscribers(Array.isArray(subs) ? subs : []);
    } catch (err) {
      showPopup({
        title: 'Load Error',
        message: err.message || 'Failed to load inquiries and subscribers.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [showPopup]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleMessageStatus = async (msg) => {
    const nextStatus = msg.status === 'Resolved' ? 'New' : 'Resolved';
    try {
      const updated = await apiFetch(`/api/support/messages/${msg._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? updated : m)));
      showToast({
        title: 'Status Updated',
        message: `Inquiry marked as ${nextStatus}.`,
        type: 'success',
      });
    } catch (err) {
      showPopup({
        title: 'Update Failed',
        message: err.message || 'Could not update inquiry status.',
        type: 'error',
      });
    }
  };

  const handleDeleteMessage = (id) => {
    showPopup({
      title: 'Delete Inquiry',
      message: 'Are you sure you want to delete this customer message?',
      type: 'confirm',
      onConfirm: async () => {
        try {
          await apiFetch(`/api/support/messages/${id}`, { method: 'DELETE' });
          setMessages((prev) => prev.filter((m) => m._id !== id));
          showToast({ title: 'Deleted', message: 'Inquiry removed.', type: 'info' });
        } catch (err) {
          showPopup({ title: 'Error', message: err.message, type: 'error' });
        }
      },
    });
  };

  const handleDeleteSubscriber = (id) => {
    showPopup({
      title: 'Remove Subscriber',
      message: 'Are you sure you want to unsubscribe this email?',
      type: 'confirm',
      onConfirm: async () => {
        try {
          await apiFetch(`/api/support/subscribers/${id}`, { method: 'DELETE' });
          setSubscribers((prev) => prev.filter((s) => s._id !== id));
          showToast({ title: 'Removed', message: 'Subscriber removed.', type: 'info' });
        } catch (err) {
          showPopup({ title: 'Error', message: err.message, type: 'error' });
        }
      },
    });
  };

  const handleExportSubscribersCsv = () => {
    if (subscribers.length === 0) return;
    const csv = ['Email,Subscribed At']
      .concat(subscribers.map((s) => `"${s.email}","${new Date(s.createdAt).toISOString()}"`))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'greenthumb-subscribers.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const filteredMessages = messages.filter((m) => {
    if (statusFilter !== 'All' && (m.status || 'New') !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        m.fullName?.toLowerCase().includes(q) ||
        m.email?.toLowerCase().includes(q) ||
        m.category?.toLowerCase().includes(q) ||
        m.message?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredSubscribers = subscribers.filter((s) =>
    !searchTerm.trim() ? true : s.email?.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  const openCount = messages.filter((m) => (m.status || 'New') === 'New').length;

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-base-200/50 p-6 rounded-3xl border border-base-300/40 glass-card">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-heading text-base-content flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" /> Support Inbox &amp; Subscribers
          </h1>
          <p className="text-base-content/70 text-sm">
            Review customer contact inquiries and manage newsletter subscribers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge bg-amber-500/15 text-amber-400 border-none font-bold px-3 py-3 text-xs">
            {openCount} Open Inquiries
          </span>
          <span className="badge bg-primary/15 text-primary border-none font-bold px-3 py-3 text-xs">
            {subscribers.length} Subscribers
          </span>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 bg-base-200/40 p-2 rounded-2xl border border-base-300/30 w-fit">
          <button
            onClick={() => setActiveTab('messages')}
            className={`btn btn-sm rounded-xl h-9 px-4 font-semibold flex items-center gap-2 ${
              activeTab === 'messages' ? 'btn-primary' : 'btn-ghost text-base-content/75'
            }`}
          >
            <Mail className="h-4 w-4" /> Inquiries ({messages.length})
          </button>
          <button
            onClick={() => setActiveTab('subscribers')}
            className={`btn btn-sm rounded-xl h-9 px-4 font-semibold flex items-center gap-2 ${
              activeTab === 'subscribers' ? 'btn-primary' : 'btn-ghost text-base-content/75'
            }`}
          >
            <Users className="h-4 w-4" /> Subscribers ({subscribers.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {activeTab === 'messages' && (
            <div className="flex gap-1.5">
              {['All', 'New', 'Resolved'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`btn btn-xs h-8 rounded-xl px-3 font-semibold ${
                    statusFilter === st ? 'btn-primary' : 'btn-ghost text-base-content/75'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}

          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/40" />
            <input
              type="text"
              placeholder={activeTab === 'messages' ? 'Search inquiries...' : 'Search email...'}
              className="input input-bordered w-full pl-10 h-10 rounded-xl glass-input text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {activeTab === 'subscribers' && subscribers.length > 0 && (
            <button
              onClick={handleExportSubscribersCsv}
              className="btn btn-outline border-base-300 btn-sm h-10 rounded-xl px-4 text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="rounded-[28px] border border-base-300/40 bg-base-200/50 p-6 glass-card">
        {loading ? (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        ) : activeTab === 'messages' ? (
          filteredMessages.length === 0 ? (
            <p className="text-center py-10 text-base-content/60 text-sm">No contact inquiries found.</p>
          ) : (
            <div className="space-y-4">
              {filteredMessages.map((msg) => {
                const isResolved = msg.status === 'Resolved';
                return (
                  <div
                    key={msg._id}
                    className="p-5 rounded-2xl bg-base-100/70 border border-base-300/40 space-y-3"
                  >
                    <div className="flex flex-wrap justify-between items-start gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-base text-base-content font-heading">{msg.fullName}</h3>
                          <span className="text-xs text-base-content/60">{msg.email}</span>
                          <span className="badge bg-primary/15 text-primary border-none text-xs font-semibold">
                            {msg.category}
                          </span>
                          <span
                            className={`badge border-none text-xs font-bold ${
                              isResolved ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'
                            }`}
                          >
                            {msg.status || 'New'}
                          </span>
                        </div>
                        <p className="text-[11px] text-base-content/50 mt-0.5">
                          Submitted {new Date(msg.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleMessageStatus(msg)}
                          className={`btn btn-xs h-8 rounded-xl px-3 font-semibold flex items-center gap-1 ${
                            isResolved
                              ? 'btn-ghost text-amber-400 hover:bg-amber-500/10'
                              : 'btn-primary'
                          }`}
                        >
                          {isResolved ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" /> Reopen
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleDeleteMessage(msg._id)}
                          className="btn btn-ghost btn-circle btn-sm text-error hover:bg-error/10"
                          aria-label="Delete inquiry"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-base-content/85 leading-relaxed bg-base-200/60 p-3.5 rounded-xl">
                      {msg.message}
                    </p>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredSubscribers.length === 0 ? (
          <p className="text-center py-10 text-base-content/60 text-sm">No newsletter subscribers yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table w-full text-base-content">
              <thead>
                <tr className="border-b border-base-300/60 text-sm font-bold text-base-content/70">
                  <th>No.</th>
                  <th>Email Address</th>
                  <th>Subscribed Date</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-300/30 text-sm">
                {filteredSubscribers.map((sub, idx) => (
                  <tr key={sub._id} className="hover:bg-primary/5">
                    <td className="font-bold text-base-content/50">{idx + 1}</td>
                    <td className="font-semibold text-base-content">{sub.email}</td>
                    <td className="text-base-content/70">{new Date(sub.createdAt).toLocaleDateString()}</td>
                    <td className="text-right">
                      <button
                        onClick={() => handleDeleteSubscriber(sub._id)}
                        className="btn btn-ghost btn-circle btn-sm text-error hover:bg-error/10"
                        aria-label={`Remove ${sub.email}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageSupport;
