import React, { useState, useEffect } from 'react';
import api from '../services/api';
import FilterBar from '../components/FilterBar';
import Toast from '../components/Toast';
import { ShoppingCart, Plus, Loader2, Package } from 'lucide-react';

const Purchases = () => {
  const [purchases, setPurchases] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [filters, setFilters] = useState({});

  const [form, setForm] = useState({
    baseId: '',
    equipmentTypeId: '',
    quantity: '',
    unitCost: '',
    supplier: '',
    notes: '',
  });

  useEffect(() => {
    fetchPurchases();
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

  const fetchPurchases = async (filterParams = {}, page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (filterParams.baseId) params.baseId = filterParams.baseId;
      if (filterParams.equipmentTypeId) params.equipmentTypeId = filterParams.equipmentTypeId;
      if (filterParams.startDate) params.startDate = filterParams.startDate;
      if (filterParams.endDate) params.endDate = filterParams.endDate;

      const res = await api.get('/purchases', { params });
      setPurchases(res.data.purchases || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      console.error('Fetch error:', err);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/purchases', {
        baseId: parseInt(form.baseId),
        equipmentTypeId: parseInt(form.equipmentTypeId),
        quantity: parseInt(form.quantity),
        unitCost: parseFloat(form.unitCost) || 0,
        supplier: form.supplier,
        notes: form.notes,
      });
      setToast({ message: 'Purchase recorded successfully!', type: 'success' });
      setForm({ baseId: '', equipmentTypeId: '', quantity: '', unitCost: '', supplier: '', notes: '' });
      setShowForm(false);
      fetchPurchases(filters);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Failed to create purchase', type: 'error' });
    }
    setSubmitting(false);
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    fetchPurchases(newFilters);
  };

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-emerald-400" />
            Purchases
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">Record and track incoming asset procurements</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-success flex items-center gap-2" id="new-purchase-btn">
          <Plus className="w-4 h-4" />
          New Purchase
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="glass-card p-6 animate-slide-up">
          <h3 className="text-lg font-bold text-white mb-4">Record New Purchase</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Base *</label>
              <select value={form.baseId} onChange={(e) => setForm({ ...form, baseId: e.target.value })} className="select-field" required id="purchase-base">
                <option value="">Select Base</option>
                {bases.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Equipment Type *</label>
              <select value={form.equipmentTypeId} onChange={(e) => setForm({ ...form, equipmentTypeId: e.target.value })} className="select-field" required id="purchase-equipment">
                <option value="">Select Equipment</option>
                {equipmentTypes.map((et) => <option key={et.id} value={et.id}>[{et.category}] {et.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Quantity *</label>
              <input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="input-field" required id="purchase-quantity" placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Unit Cost ($)</label>
              <input type="number" step="0.01" min="0" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} className="input-field" id="purchase-cost" placeholder="0.00" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Supplier</label>
              <input type="text" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className="input-field" id="purchase-supplier" placeholder="Supplier name" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Notes</label>
              <input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field" id="purchase-notes" placeholder="Optional notes" />
            </div>
            <div className="md:col-span-2 lg:col-span-3 flex gap-3 pt-2">
              <button type="submit" disabled={submitting} className="btn-success flex items-center gap-2" id="purchase-submit">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {submitting ? 'Recording...' : 'Record Purchase'}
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
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Package className="w-4 h-4 text-slate-400" />
            Purchase History
          </h3>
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
                <th>Unit Cost</th>
                <th>Supplier</th>
                <th>Recorded By</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 w-20 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : purchases.length > 0 ? (
                purchases.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-slate-500">#{p.id}</td>
                    <td className="text-slate-300 font-medium">{p.baseName}</td>
                    <td className="text-slate-200">{p.equipmentName}</td>
                    <td><span className={`badge badge-${p.category?.toLowerCase()}`}>{p.category}</span></td>
                    <td className="font-mono font-semibold text-emerald-400">+{p.quantity}</td>
                    <td className="font-mono text-slate-400">${parseFloat(p.unitCost).toLocaleString()}</td>
                    <td className="text-slate-400">{p.supplier || '—'}</td>
                    <td className="text-slate-400">{p.createdByName || 'System'}</td>
                    <td className="text-slate-500 text-xs">{formatDate(p.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="text-center py-8 text-slate-500">No purchases found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => fetchPurchases(filters, pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30"
              >
                Previous
              </button>
              <button
                onClick={() => fetchPurchases(filters, pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default Purchases;
