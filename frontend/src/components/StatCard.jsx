import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const colorMap = {
  indigo: {
    bg: 'from-indigo-500/20 to-indigo-600/5',
    border: 'border-indigo-500/30',
    icon: 'bg-indigo-500/20 text-indigo-400',
    text: 'text-indigo-400',
    glow: 'hover:shadow-[0_0_20px_rgba(99,102,241,0.15)]',
  },
  emerald: {
    bg: 'from-emerald-500/20 to-emerald-600/5',
    border: 'border-emerald-500/30',
    icon: 'bg-emerald-500/20 text-emerald-400',
    text: 'text-emerald-400',
    glow: 'hover:shadow-[0_0_20px_rgba(16,185,129,0.15)]',
  },
  amber: {
    bg: 'from-amber-500/20 to-amber-600/5',
    border: 'border-amber-500/30',
    icon: 'bg-amber-500/20 text-amber-400',
    text: 'text-amber-400',
    glow: 'hover:shadow-[0_0_20px_rgba(245,158,11,0.15)]',
  },
  crimson: {
    bg: 'from-red-500/20 to-red-600/5',
    border: 'border-red-500/30',
    icon: 'bg-red-500/20 text-red-400',
    text: 'text-red-400',
    glow: 'hover:shadow-[0_0_20px_rgba(239,68,68,0.15)]',
  },
  cyan: {
    bg: 'from-cyan-500/20 to-cyan-600/5',
    border: 'border-cyan-500/30',
    icon: 'bg-cyan-500/20 text-cyan-400',
    text: 'text-cyan-400',
    glow: 'hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]',
  },
  violet: {
    bg: 'from-violet-500/20 to-violet-600/5',
    border: 'border-violet-500/30',
    icon: 'bg-violet-500/20 text-violet-400',
    text: 'text-violet-400',
    glow: 'hover:shadow-[0_0_20px_rgba(139,92,246,0.15)]',
  },
};

const StatCard = ({ label, value, icon: Icon, color = 'indigo', trend, subtitle, onClick, loading }) => {
  const scheme = colorMap[color] || colorMap.indigo;

  if (loading) {
    return (
      <div className="glass-card p-5 animate-pulse">
        <div className="h-4 w-24 skeleton rounded mb-3" />
        <div className="h-8 w-16 skeleton rounded mb-2" />
        <div className="h-3 w-20 skeleton rounded" />
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`glass-card p-5 bg-gradient-to-br ${scheme.bg} border ${scheme.border} ${scheme.glow} transition-all duration-300 animate-slide-up ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        {Icon && (
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${scheme.icon}`}>
            <Icon className="w-[18px] h-[18px]" />
          </div>
        )}
      </div>

      <p className={`text-3xl font-bold tracking-tight ${scheme.text}`}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>

      {(trend !== undefined || subtitle) && (
        <div className="flex items-center gap-1.5 mt-2">
          {trend !== undefined && (
            <>
              {trend > 0 && <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />}
              {trend < 0 && <TrendingDown className="w-3.5 h-3.5 text-red-400" />}
              {trend === 0 && <Minus className="w-3.5 h-3.5 text-slate-500" />}
              <span className={`text-xs font-semibold ${trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                {trend > 0 ? '+' : ''}{trend}%
              </span>
            </>
          )}
          {subtitle && (
            <span className="text-xs text-slate-500">{subtitle}</span>
          )}
        </div>
      )}

      {onClick && (
        <p className="text-[10px] text-slate-500 mt-2 font-medium uppercase tracking-wide">Click for details →</p>
      )}
    </div>
  );
};

export default StatCard;
