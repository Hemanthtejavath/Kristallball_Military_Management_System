import React, { useState, useEffect } from 'react';
import api from '../services/api';
import FilterBar from '../components/FilterBar';
import Toast from '../components/Toast';
import { ArrowRightLeft, Plus, Loader2, ArrowRight } from 'lucide-react';

const Transfers = () => {
  const [transfers, setTransfers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [filters, setFilters] = useState({});

  const [form, setForm] = useState({
    sourceBaseId: '',
    destinationBaseId: '',
    equipmentTypeId: '',
    quantity: '',
    notes: '',
  });

  useEffect(() => {
    fetchTransfers();
    fetchOptions();
  }, []);

  const fetchOptions = async () => {
    try {
      const [basesRes, equipRes] = await Promise.all([
        api.get('/bases'),
        api.get('/equipment-types'),
      ]);
      setBases(basesRes.data.bases || []);
      setEquipmentTypes(equipRes.data.equipmentTypes || []);
    } catch (err) {
      console.error('Options fetch error:', err);
    }
  };

  const fetchTransfers = async (filterParams = {}, page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (filterParams.baseId) params.baseId = filterParams.baseId;
      if (filterParams.equipmentTypeId) params.equipmentTypeId = filterParams.equipmentTypeId;
      if (filterParams.startDate) params.startDate = filterParams.startDate;
      if (filterParams.endDate) params.endDate = filterParams.endDate;

      const res = await api.get('/transfers', { params });
      setTransfers(res.data.transfers || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      console.error('Fetch error:', err);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.sourceBaseId === form.destinationBaseId) {
      setToast({ message: 'Source and destination bases must be different', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/transfers', {
        sourceBaseId: parseInt(form.sourceBaseId),
        destinationBaseId: parseInt(form.destinationBaseId),
        equipmentTypeId: parseInt(form.equipmentTypeId),
        quantity: parseInt(form.quantity),
        notes: form.notes,
      });
      setToast({ message: 'Transfer completed successfully!', type: 'success' });
      setForm({ sourceBaseId: '', destinationBaseId: '', equipmentTypeId: '', quantity: '', notes: '' });
      setShowForm(false);
      fetchTransfers(filters);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Transfer failed', type: 'error' });
    }
    setSubmitting(false);
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    fetchTransfers(newFilters);
  };

  const statusBadge = (status) => {
    const map = {
      COMPLETED: 'badge-completed',
      PENDING: 'badge-pending',
      IN_TRANSIT: 'badge-in-transit',
      CANCELLED: 'badge-cancelled',
    };
    return map[status] || 'badge-active';
  };

  const formatDate = (dateStr) =>
    dateStr ? new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    }) : '—';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ArrowRightLeft className="w-6 h-6 text-cyan-400" />
            Transfers
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">Manage cross-base asset movements</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2" id="new-transfer-btn">
          <Plus className="w-4 h-4" />
          New Transfer
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="glass-card p-6 animate-slide-up">
          <h3 className="text-lg font-bold text-white mb-4">Initiate Transfer</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Source Base *</label>
                <select value={form.sourceBaseId} onChange={(e) => setForm({ ...form, sourceBaseId: e.target.value })} className="select-field" required id="transfer-source">
                  <option value="">Select Source</option>
                  {bases.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                  <ArrowRight className="w-5 h-5 text-indigo-400" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Destination Base *</label>
                <select value={form.destinationBaseId} onChange={(e) => setForm({ ...form, destinationBaseId: e.target.value })} className="select-field" required id="transfer-destination">
                  <option value="">Select Destination</option>
                  {bases.filter(b => b.id.toString() !== form.sourceBaseId).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Equipment Type *</label>
                <select value={form.equipmentTypeId} onChange={(e) => setForm({ ...form, equipmentTypeId: e.target.value })} className="select-field" required id="transfer-equipment">
                  <option value="">Select Equipment</option>
                  {equipmentTypes.map((et) => <option key={et.id} value={et.id}>[{et.category}] {et.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Quantity *</label>
                <input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="input-field" required id="transfer-quantity" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Notes</label>
                <input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field" id="transfer-notes" placeholder="Optional notes" />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={submitting} className="btn-primary flex items-center gap-2" id="transfer-submit">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRightLeft className="w-4 h-4" />}
                {submitting ? 'Processing...' : 'Execute Transfer'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <FilterBar onFilterChange={handleFilterChange} />

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Transfer History</h3>
          <span className="text-xs text-slate-500">{pagination.total} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Route</th>
                <th>Equipment</th>
                <th>Qty</th>
                <th>Status</th>
                <th>Initiated By</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 w-20 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : transfers.length > 0 ? (
                transfers.map((t) => (
                  <tr key={t.id}>
                    <td className="font-mono text-slate-500">#{t.id}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-300 font-medium">{t.sourceBaseName}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="text-slate-300 font-medium">{t.destinationBaseName}</span>
                      </div>
                    </td>
                    <td className="text-slate-200">{t.equipmentName}</td>
                    <td className="font-mono font-semibold text-cyan-400">{t.quantity}</td>
                    <td><span className={`badge ${statusBadge(t.status)}`}>{t.status}</span></td>
                    <td className="text-slate-400">{t.initiatedByName || 'System'}</td>
                    <td className="text-slate-500 text-xs">{formatDate(t.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-500">No transfers found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-xs text-slate-500">Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => fetchTransfers(filters, pagination.page - 1)} disabled={pagination.page <= 1} className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30">Previous</button>
              <button onClick={() => fetchTransfers(filters, pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default Transfers;
