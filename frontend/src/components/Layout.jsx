import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const Layout = () => {
  return (
    <div className="min-h-screen bg-navy-900 bg-grid-pattern">
      <Navbar />
      <Sidebar />
      <main className="ml-60 pt-16 min-h-screen transition-all duration-300">
        <div className="p-6 max-w-[1600px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
