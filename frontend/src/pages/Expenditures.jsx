import React, { useState, useEffect } from 'react';
import api from '../services/api';
import FilterBar from '../components/FilterBar';
import Toast from '../components/Toast';
import { Flame, Plus, Loader2 } from 'lucide-react';

const Expenditures = () => {
  const [expenditures, setExpenditures] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [filters, setFilters] = useState({});

  const [form, setForm] = useState({
    baseId: '', equipmentTypeId: '', quantity: '', reason: '',
  });

  useEffect(() => {
    fetchExpenditures();
    fetchOptions();
  }, []);

  const fetchOptions = async () => {
    try {
      const [basesRes, equipRes] = await Promise.all([api.get('/bases'), api.get('/equipment-types')]);
      setBases(basesRes.data.bases || []);
      setEquipmentTypes(equipRes.data.equipmentTypes || []);
    } catch (err) { console.error('Options fetch error:', err); }
  };

  const fetchExpenditures = async (filterParams = {}, page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (filterParams.baseId) params.baseId = filterParams.baseId;
      if (filterParams.equipmentTypeId) params.equipmentTypeId = filterParams.equipmentTypeId;
      if (filterParams.startDate) params.startDate = filterParams.startDate;
      if (filterParams.endDate) params.endDate = filterParams.endDate;

      const res = await api.get('/expenditures', { params });
      setExpenditures(res.data.expenditures || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) { console.error('Fetch error:', err); }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/expenditures', {
        baseId: parseInt(form.baseId),
        equipmentTypeId: parseInt(form.equipmentTypeId),
        quantity: parseInt(form.quantity),
        reason: form.reason,
      });
      setToast({ message: 'Expenditure recorded successfully!', type: 'success' });
      setForm({ baseId: '', equipmentTypeId: '', quantity: '', reason: '' });
      setShowForm(false);
      fetchExpenditures(filters);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Failed to record expenditure', type: 'error' });
    }
    setSubmitting(false);
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    fetchExpenditures(newFilters);
  };

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Flame className="w-6 h-6 text-red-400" />
            Expenditures
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">Record consumed and expended assets</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-danger flex items-center gap-2" id="new-expenditure-btn">
          <Plus className="w-4 h-4" /> Record Expenditure
        </button>
      </div>

      {showForm && (
        <div className="glass-card p-6 animate-slide-up">
          <h3 className="text-lg font-bold text-white mb-4">Record Expenditure</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Base *</label>
              <select value={form.baseId} onChange={(e) => setForm({ ...form, baseId: e.target.value })} className="select-field" required id="expenditure-base">
                <option value="">Select Base</option>
                {bases.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Equipment *</label>
              <select value={form.equipmentTypeId} onChange={(e) => setForm({ ...form, equipmentTypeId: e.target.value })} className="select-field" required id="expenditure-equipment">
                <option value="">Select Equipment</option>
                {equipmentTypes.map((et) => <option key={et.id} value={et.id}>[{et.category}] {et.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Quantity *</label>
              <input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="input-field" required id="expenditure-quantity" placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Reason *</label>
              <input type="text" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="input-field" required id="expenditure-reason" placeholder="e.g., Training exercise" />
            </div>
            <div className="md:col-span-2 flex gap-3 pt-2">
              <button type="submit" disabled={submitting} className="btn-danger flex items-center gap-2" id="expenditure-submit">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
                {submitting ? 'Recording...' : 'Record Expenditure'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <FilterBar onFilterChange={handleFilterChange} />

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Expenditure History</h3>
          <span className="text-xs text-slate-500">{pagination.total} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Base</th>
                <th>Equipment</th>
                <th>Category</th>
                <th>Qty</th>
                <th>Reason</th>
                <th>Expended By</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 8 }).map((_, j) => (<td key={j}><div className="skeleton h-4 w-20 rounded" /></td>))}</tr>
                ))
              ) : expenditures.length > 0 ? (
                expenditures.map((e) => (
                  <tr key={e.id}>
                    <td className="font-mono text-slate-500">#{e.id}</td>
                    <td className="text-slate-300 font-medium">{e.baseName}</td>
                    <td className="text-slate-200">{e.equipmentName}</td>
                    <td><span className={`badge badge-${e.category?.toLowerCase()}`}>{e.category}</span></td>
                    <td className="font-mono font-semibold text-red-400">-{e.quantity}</td>
                    <td className="text-slate-400 text-xs max-w-[250px] truncate">{e.reason}</td>
                    <td className="text-slate-400">{e.expendedByName || 'System'}</td>
                    <td className="text-slate-500 text-xs">{formatDate(e.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="8" className="text-center py-8 text-slate-500">No expenditures found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-xs text-slate-500">Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => fetchExpenditures(filters, pagination.page - 1)} disabled={pagination.page <= 1} className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30">Previous</button>
              <button onClick={() => fetchExpenditures(filters, pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default Expenditures;
