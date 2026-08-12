import React, { useState, useEffect } from 'react';
import api from '../services/api';
import FilterBar from '../components/FilterBar';
import Toast from '../components/Toast';
import { UserCheck, Plus, Loader2, RotateCcw } from 'lucide-react';

const Assignments = () => {
  const [assignments, setAssignments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [filters, setFilters] = useState({});

  const [form, setForm] = useState({
    baseId: '', equipmentTypeId: '', quantity: '', assignedTo: '', purpose: '',
  });

  useEffect(() => {
    fetchAssignments();
    fetchOptions();
  }, []);

  const fetchOptions = async () => {
    try {
      const [basesRes, equipRes] = await Promise.all([api.get('/bases'), api.get('/equipment-types')]);
      setBases(basesRes.data.bases || []);
      setEquipmentTypes(equipRes.data.equipmentTypes || []);
    } catch (err) { console.error('Options fetch error:', err); }
  };

  const fetchAssignments = async (filterParams = {}, page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (filterParams.baseId) params.baseId = filterParams.baseId;
      if (filterParams.equipmentTypeId) params.equipmentTypeId = filterParams.equipmentTypeId;
      const res = await api.get('/assignments', { params });
      setAssignments(res.data.assignments || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) { console.error('Fetch error:', err); }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/assignments', {
        baseId: parseInt(form.baseId),
        equipmentTypeId: parseInt(form.equipmentTypeId),
        quantity: parseInt(form.quantity),
        assignedTo: form.assignedTo,
        purpose: form.purpose,
      });
      setToast({ message: 'Assignment created successfully!', type: 'success' });
      setForm({ baseId: '', equipmentTypeId: '', quantity: '', assignedTo: '', purpose: '' });
      setShowForm(false);
      fetchAssignments(filters);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Failed to create assignment', type: 'error' });
    }
    setSubmitting(false);
  };

  const handleReturn = async (id) => {
    try {
      await api.patch(`/assignments/${id}/return`);
      setToast({ message: 'Assignment returned successfully!', type: 'success' });
      fetchAssignments(filters);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Failed to return assignment', type: 'error' });
    }
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    fetchAssignments(newFilters);
  };

  const formatDate = (dateStr) =>
    dateStr ? new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-amber-400" />
            Assignments
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">Track personnel asset allocations</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2" id="new-assignment-btn">
          <Plus className="w-4 h-4" /> New Assignment
        </button>
      </div>

      {showForm && (
        <div className="glass-card p-6 animate-slide-up">
          <h3 className="text-lg font-bold text-white mb-4">Create Assignment</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Base *</label>
              <select value={form.baseId} onChange={(e) => setForm({ ...form, baseId: e.target.value })} className="select-field" required id="assignment-base">
                <option value="">Select Base</option>
                {bases.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Equipment *</label>
              <select value={form.equipmentTypeId} onChange={(e) => setForm({ ...form, equipmentTypeId: e.target.value })} className="select-field" required id="assignment-equipment">
                <option value="">Select Equipment</option>
                {equipmentTypes.map((et) => <option key={et.id} value={et.id}>[{et.category}] {et.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Quantity *</label>
              <input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="input-field" required id="assignment-quantity" placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Assigned To *</label>
              <input type="text" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="input-field" required id="assignment-to" placeholder="Personnel / Unit name" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Purpose</label>
              <input type="text" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="input-field" id="assignment-purpose" placeholder="Purpose of assignment" />
            </div>
            <div className="flex items-end gap-3">
              <button type="submit" disabled={submitting} className="btn-primary flex items-center gap-2" id="assignment-submit">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {submitting ? 'Creating...' : 'Create'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <FilterBar onFilterChange={handleFilterChange} />

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Assignment Records</h3>
          <span className="text-xs text-slate-500">{pagination.total} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Base</th>
                <th>Equipment</th>
                <th>Qty</th>
                <th>Assigned To</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 9 }).map((_, j) => (<td key={j}><div className="skeleton h-4 w-20 rounded" /></td>))}</tr>
                ))
              ) : assignments.length > 0 ? (
                assignments.map((a) => (
                  <tr key={a.id}>
                    <td className="font-mono text-slate-500">#{a.id}</td>
                    <td className="text-slate-300 font-medium">{a.baseName}</td>
                    <td className="text-slate-200">{a.equipmentName}</td>
                    <td className="font-mono font-semibold text-amber-400">{a.quantity}</td>
                    <td className="text-slate-300">{a.assignedTo}</td>
                    <td className="text-slate-400 text-xs max-w-[200px] truncate">{a.purpose || '—'}</td>
                    <td><span className={`badge ${a.status === 'ACTIVE' ? 'badge-active' : 'badge-returned'}`}>{a.status}</span></td>
                    <td className="text-slate-500 text-xs">{formatDate(a.createdAt)}</td>
                    <td>
                      {a.status === 'ACTIVE' && (
                        <button onClick={() => handleReturn(a.id)} className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors" title="Return assets">
                          <RotateCcw className="w-3.5 h-3.5" /> Return
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="9" className="text-center py-8 text-slate-500">No assignments found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-xs text-slate-500">Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => fetchAssignments(filters, pagination.page - 1)} disabled={pagination.page <= 1} className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30">Previous</button>
              <button onClick={() => fetchAssignments(filters, pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default Assignments;
