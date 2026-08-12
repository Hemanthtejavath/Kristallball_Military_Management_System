import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { ScrollText, Filter, RefreshCw } from 'lucide-react';

const actionColors = {
  PURCHASE: 'badge-completed',
  TRANSFER: 'badge-in-transit',
  ASSIGNMENT: 'badge-pending',
  EXPENDITURE: 'badge-cancelled',
  LOGIN: 'bg-indigo-500/15 text-indigo-400',
  USER_CREATED: 'bg-violet-500/15 text-violet-400',
  STATUS_CHANGE: 'bg-slate-500/15 text-slate-400',
};

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async (page = 1, action = actionFilter) => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (action) params.action = action;
      const res = await api.get('/audit', { params });
      setLogs(res.data.logs || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      console.error('Audit logs fetch error:', err);
    }
    setLoading(false);
  };

  const handleActionFilter = (action) => {
    setActionFilter(action);
    fetchLogs(1, action);
  };

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });

  const actions = ['', 'PURCHASE', 'TRANSFER', 'ASSIGNMENT', 'EXPENDITURE', 'LOGIN', 'USER_CREATED', 'STATUS_CHANGE'];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-violet-400" />
            Audit Logs
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">Complete system activity trail — Admin only</p>
        </div>
        <button onClick={() => fetchLogs(1)} className="btn-ghost flex items-center gap-2" id="refresh-audit">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Action Filters */}
      <div className="glass-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Filter by Action</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <button
              key={action || 'all'}
              onClick={() => handleActionFilter(action)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                actionFilter === action
                  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                  : 'bg-white/5 text-slate-400 border border-white/5 hover:bg-white/10'
              }`}
            >
              {action || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Activity Log</h3>
          <span className="text-xs text-slate-500">{pagination.total} entries</span>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Action</th>
                <th>User</th>
                <th>Entity</th>
                <th>Details</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (<td key={j}><div className="skeleton h-4 w-24 rounded" /></td>))}</tr>
                ))
              ) : logs.length > 0 ? (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="font-mono text-slate-600 text-xs">#{log.id}</td>
                    <td><span className={`badge ${actionColors[log.action] || 'badge-active'}`}>{log.action}</span></td>
                    <td className="text-slate-300">
                      <div>
                        <p className="font-medium text-sm">{log.fullName || 'System'}</p>
                        <p className="text-[10px] text-slate-500 font-mono">@{log.username}</p>
                      </div>
                    </td>
                    <td className="text-slate-400 text-xs font-mono">
                      {log.entityType && `${log.entityType}#${log.entityId}`}
                    </td>
                    <td className="text-slate-400 text-xs max-w-[350px]">
                      <p className="truncate" title={log.details}>{log.details}</p>
                    </td>
                    <td className="text-slate-500 text-xs whitespace-nowrap">{formatDate(log.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">No audit logs found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-xs text-slate-500">Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => fetchLogs(pagination.page - 1)} disabled={pagination.page <= 1} className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30">Previous</button>
              <button onClick={() => fetchLogs(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
