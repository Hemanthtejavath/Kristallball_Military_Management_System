import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatCard from '../components/StatCard';
import FilterBar from '../components/FilterBar';
import NetMoveModal from '../components/NetMoveModal';
import {
  Package, ArrowRightLeft, UserCheck, Flame, TrendingUp, BarChart3,
  ShoppingCart, Clock
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, Legend
} from 'recharts';

const CATEGORY_COLORS = {
  WEAPON: '#f87171',
  VEHICLE: '#22d3ee',
  AMMUNITION: '#fbbf24',
};

const Dashboard = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [summary, setSummary] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNetModal, setShowNetModal] = useState(false);
  const [filters, setFilters] = useState({});

  const fetchData = async (filterParams = {}) => {
    setLoading(true);
    try {
      const params = {};
      if (filterParams.baseId) params.baseId = filterParams.baseId;
      if (filterParams.equipmentTypeId) params.equipmentTypeId = filterParams.equipmentTypeId;
      if (filterParams.startDate) params.startDate = filterParams.startDate;
      if (filterParams.endDate) params.endDate = filterParams.endDate;

      const [metricsRes, summaryRes, activityRes] = await Promise.all([
        api.get('/assets/dashboard', { params }),
        api.get('/assets/summary', { params: { baseId: params.baseId } }),
        api.get('/assets/recent-activity', { params: { baseId: params.baseId, limit: 8 } }),
      ]);

      setMetrics(metricsRes.data);
      setSummary(summaryRes.data.summary || []);
      setRecentActivity(activityRes.data.activities || []);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    fetchData(newFilters);
  };

  // Prepare chart data from summary
  const categoryData = summary.reduce((acc, item) => {
    const existing = acc.find((c) => c.name === item.category);
    if (existing) {
      existing.stock += item.currentStock;
      existing.purchased += item.totalPurchased;
    } else {
      acc.push({
        name: item.category,
        stock: item.currentStock,
        purchased: item.totalPurchased,
      });
    }
    return acc;
  }, []);

  const pieData = categoryData.map((c) => ({
    name: c.name,
    value: Math.max(c.stock, 0),
    color: CATEGORY_COLORS[c.name] || '#6366f1',
  }));

  const barData = summary.map((item) => ({
    name: item.equipmentName.length > 12 ? item.equipmentName.substring(0, 12) + '...' : item.equipmentName,
    stock: Math.max(item.currentStock, 0),
    purchased: item.totalPurchased,
    category: item.category,
  }));

  const activityTypeColors = {
    PURCHASE: 'badge-completed',
    TRANSFER: 'badge-in-transit',
    EXPENDITURE: 'badge-cancelled',
    ASSIGNMENT: 'badge-pending',
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;
    return (
      <div className="glass-card p-3 text-xs border border-white/10">
        <p className="text-slate-300 font-semibold mb-1">{label}</p>
        {payload.map((item, i) => (
          <p key={i} style={{ color: item.color }} className="font-mono">
            {item.name}: {item.value.toLocaleString()}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {user?.role === 'ADMIN' ? 'Global overview' : `Base: ${user?.baseName || 'N/A'}`}
            {' · '}Real-time inventory metrics
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-semibold text-emerald-400">Live</span>
        </div>
      </div>

      {/* Filters */}
      <FilterBar onFilterChange={handleFilterChange} />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Opening Balance"
          value={metrics?.openingBalance ?? 0}
          icon={Package}
          color="indigo"
          loading={loading}
        />
        <StatCard
          label="Net Movement"
          value={metrics?.netMovement ?? 0}
          icon={ArrowRightLeft}
          color="emerald"
          onClick={() => setShowNetModal(true)}
          subtitle="Click for breakdown"
          loading={loading}
        />
        <StatCard
          label="Closing Balance"
          value={metrics?.closingBalance ?? 0}
          icon={TrendingUp}
          color="cyan"
          loading={loading}
        />
        <StatCard
          label="Total Expended"
          value={metrics?.expended ?? 0}
          icon={Flame}
          color="crimson"
          loading={loading}
        />
      </div>

      {/* Secondary Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Purchases"
          value={metrics?.purchases ?? 0}
          icon={ShoppingCart}
          color="emerald"
          loading={loading}
        />
        <StatCard
          label="Assigned"
          value={metrics?.assigned ?? 0}
          icon={UserCheck}
          color="amber"
          loading={loading}
        />
        <StatCard
          label="Transfers In / Out"
          value={`+${metrics?.transfersIn ?? 0} / -${metrics?.transfersOut ?? 0}`}
          icon={ArrowRightLeft}
          color="violet"
          loading={loading}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart — Stock by Equipment */}
        <div className="lg:col-span-2 glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">Stock by Equipment Type</h3>
          </div>
          {summary.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} margin={{ top: 5, right: 5, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="stock" name="Current Stock" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="purchased" name="Total Purchased" fill="#10b981" radius={[4, 4, 0, 0]} opacity={0.5} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-slate-500 text-sm">
              {loading ? 'Loading...' : 'No data available'}
            </div>
          )}
        </div>

        {/* Pie Chart — Stock by Category */}
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Stock by Category</h3>
          </div>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => <span className="text-xs text-slate-300">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-slate-500 text-sm">
              {loading ? 'Loading...' : 'No data available'}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold text-white">Recent Activity</h3>
        </div>
        {recentActivity.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Equipment</th>
                  <th>Quantity</th>
                  <th>Base</th>
                  <th>Performed By</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.map((activity, idx) => (
                  <tr key={`${activity.type}-${activity.id}-${idx}`} className="animate-fade-in" style={{ animationDelay: `${idx * 50}ms` }}>
                    <td>
                      <span className={`badge ${activityTypeColors[activity.type] || 'badge-active'}`}>
                        {activity.type}
                      </span>
                    </td>
                    <td className="text-slate-300 font-medium">{activity.equipment_name}</td>
                    <td className="font-mono text-slate-200">{activity.quantity}</td>
                    <td className="text-slate-400">
                      {activity.base_name}
                      {activity.dest_base_name && (
                        <span className="text-slate-500"> → {activity.dest_base_name}</span>
                      )}
                    </td>
                    <td className="text-slate-400">{activity.performed_by || 'System'}</td>
                    <td className="text-slate-500 text-xs">{formatDate(activity.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500 text-sm">
            {loading ? 'Loading activity...' : 'No recent activity'}
          </div>
        )}
      </div>

      {/* Net Movement Modal */}
      <NetMoveModal
        isOpen={showNetModal}
        onClose={() => setShowNetModal(false)}
        metrics={metrics}
      />
    </div>
  );
};

export default Dashboard;
