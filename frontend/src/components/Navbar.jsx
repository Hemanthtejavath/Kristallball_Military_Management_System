import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, LogOut, User, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

const roleLabels = {
  ADMIN: 'System Admin',
  BASE_COMMANDER: 'Base Commander',
  LOGISTICS_OFFICER: 'Logistics Officer',
};

const roleColors = {
  ADMIN: 'text-violet-400 bg-violet-500/10',
  BASE_COMMANDER: 'text-amber-400 bg-amber-500/10',
  LOGISTICS_OFFICER: 'text-cyan-400 bg-cyan-500/10',
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 h-16 flex items-center justify-between px-6 border-b border-white/5"
         style={{ background: 'rgba(10, 14, 26, 0.85)', backdropFilter: 'blur(20px)' }}>
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center"
             style={{ background: 'linear-gradient(135deg, #4f46e5, #10b981)' }}>
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-white">Kristallball</h1>
          <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest -mt-0.5">Military Asset Mgmt</p>
        </div>
      </div>

      {/* User Section */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-all duration-200"
          id="user-menu-button"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-sm font-semibold text-slate-200">{user?.fullName || user?.username}</p>
            <p className={`text-[10px] font-semibold uppercase tracking-wide ${roleColors[user?.role]?.split(' ')[0]}`}>
              {roleLabels[user?.role]}
            </p>
          </div>
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`} />
        </button>

        {/* Dropdown */}
        {showDropdown && (
          <div className="absolute right-0 top-full mt-2 w-56 rounded-xl overflow-hidden animate-slide-up"
               style={{ background: '#151335', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
            <div className="p-3 border-b border-white/5">
              <p className="text-sm font-semibold text-white">{user?.fullName}</p>
              <p className="text-xs text-slate-400">@{user?.username}</p>
              <span className={`inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${roleColors[user?.role]}`}>
                {roleLabels[user?.role]}
              </span>
            </div>
            <button
              onClick={logout}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
              id="logout-button"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
