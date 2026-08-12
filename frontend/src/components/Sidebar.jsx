import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  ShoppingCart,
  ArrowRightLeft,
  UserCheck,
  Flame,
  ScrollText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';

const Sidebar = () => {
  const { hasRole } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const navItems = [
    {
      path: '/',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['ADMIN', 'BASE_COMMANDER', 'LOGISTICS_OFFICER'],
    },
    {
      path: '/purchases',
      label: 'Purchases',
      icon: ShoppingCart,
      roles: ['ADMIN', 'LOGISTICS_OFFICER'],
    },
    {
      path: '/transfers',
      label: 'Transfers',
      icon: ArrowRightLeft,
      roles: ['ADMIN', 'LOGISTICS_OFFICER'],
    },
    {
      path: '/assignments',
      label: 'Assignments',
      icon: UserCheck,
      roles: ['ADMIN', 'BASE_COMMANDER'],
    },
    {
      path: '/expenditures',
      label: 'Expenditures',
      icon: Flame,
      roles: ['ADMIN', 'BASE_COMMANDER'],
    },
    {
      path: '/audit',
      label: 'Audit Logs',
      icon: ScrollText,
      roles: ['ADMIN'],
    },
  ];

  const filteredItems = navItems.filter((item) =>
    item.roles.some((role) => hasRole(role))
  );

  return (
    <aside
      className={`fixed left-0 top-16 bottom-0 z-30 flex flex-col transition-all duration-300 border-r border-white/5 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
      style={{ background: 'rgba(10, 14, 26, 0.95)', backdropFilter: 'blur(20px)' }}
    >
      {/* Nav Items */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-indigo-500/15 text-indigo-400'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
              id={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-indigo-500/20 text-indigo-400'
                    : 'text-slate-500 group-hover:text-slate-300'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
              </div>
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
              {isActive && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <div className="p-2 border-t border-white/5">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center py-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all duration-200"
          id="sidebar-toggle"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
