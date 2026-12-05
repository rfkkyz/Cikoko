// src/components/Sidebar.jsx
import React from 'react';
import { Home, List, BarChart2, Users, Settings } from 'lucide-react';

const navItems = [
  { label: 'Dashboard', icon: Home, href: '#dashboard' },
  { label: 'Orders', icon: List, href: '#orders' },
  { label: 'Analytics', icon: BarChart2, href: '#analytics' },
  { label: 'Customers', icon: Users, href: '#customers' },
  { label: 'Settings', icon: Settings, href: '#settings' },
];

export default function Sidebar({ onSelect }) {
  return (
    <aside className="w-64 bg-white border-r border-neutral-200 h-full flex flex-col">
      <div className="p-4 flex items-center gap-2">
        <img src="/logo.png" alt="Cikoko" className="w-8 h-8 rounded" />
        <span className="font-bold text-xl text-neutral-900">CIKOKO</span>
      </div>
      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map(item => (
          <a
            key={item.label}
            href={item.href}
            onClick={e => { e.preventDefault(); onSelect?.(item.label); }}
            className="flex items-center gap-3 p-2 rounded hover:bg-neutral-100 text-neutral-700"
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </a>
        ))}
      </nav>
    </aside>
  );
}
