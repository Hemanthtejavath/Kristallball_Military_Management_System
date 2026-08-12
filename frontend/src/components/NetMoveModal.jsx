import React from 'react';
import { X, ShoppingCart, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

const NetMoveModal = ({ isOpen, onClose, metrics }) => {
  if (!isOpen) return null;

  const items = [
    {
      label: 'Purchases',
      value: metrics?.purchases || 0,
      icon: ShoppingCart,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      sign: '+',
    },
    {
      label: 'Transfers In',
      value: metrics?.transfersIn || 0,
      icon: ArrowDownLeft,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10',
      sign: '+',
    },
    {
      label: 'Transfers Out',
      value: metrics?.transfersOut || 0,
      icon: ArrowUpRight,
      color: 'text-red-400',
      bg: 'bg-red-500/10',
      sign: '−',
    },
  ];

  const netMovement = (metrics?.purchases || 0) + (metrics?.transfersIn || 0) - (metrics?.transfersOut || 0);

  return (
    <div className="modal-overlay" onClick={onClose} id="net-movement-modal">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-white">Net Movement Breakdown</h2>
            <p className="text-xs text-slate-400 mt-0.5">Detailed view of asset movements</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
            id="close-net-movement-modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Breakdown Items */}
        <div className="space-y-3 mb-6">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.bg}`}>
                    <Icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <span className="text-sm font-medium text-slate-300">{item.label}</span>
                </div>
                <span className={`text-lg font-bold ${item.color}`}>
                  {item.sign}{item.value.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>

        {/* Divider */}
        <div className="border-t border-white/10 my-4" />

        {/* Total */}
        <div className="flex items-center justify-between p-4 rounded-lg"
             style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(16,185,129,0.1))' }}>
          <span className="text-sm font-bold text-white uppercase tracking-wide">Total Net Movement</span>
          <span className={`text-2xl font-bold ${netMovement >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {netMovement >= 0 ? '+' : ''}{netMovement.toLocaleString()}
          </span>
        </div>

        {/* Formula */}
        <p className="text-[10px] text-slate-500 text-center mt-4 font-mono">
          Net = Purchases + Transfers In − Transfers Out
        </p>

        {/* Close Button */}
        <button onClick={onClose} className="btn-ghost w-full mt-4">
          Close
        </button>
      </div>
    </div>
  );
};

export default NetMoveModal;
