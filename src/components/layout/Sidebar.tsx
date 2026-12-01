import React, { useState } from 'react';
import { 
  LayoutGrid, 
  Users, 
  Building2, 
  CreditCard, 
  CalendarDays, 
  CalendarClock,
  BarChart3, 
  Settings, 
  UtensilsCrossed, 
  FileText, 
  AlertCircle, 
  ShieldCheck, 
  HelpCircle, 
  LogOut,
  Truck,
  Search,
  ChevronLeft
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onLogout: () => void;
  userRole?: string;
  userName?: string;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Overview' | 'Operations' | 'Finance' | 'Others';
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  currentTab, 
  onSelectTab, 
  onLogout, 
  userRole,
  userName = 'Admin' 
}) => {
  const isViewer = userRole === 'viewer';
  const [searchQuery, setSearchQuery] = useState('');

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid, group: 'Overview' },
    { id: 'customers', label: 'Customers', icon: Users, group: 'Operations' },
    { id: 'buildings', label: 'Buildings', icon: Building2, group: 'Operations' },
    { id: 'attendance', label: 'Meal Attendance', icon: UtensilsCrossed, group: 'Operations' },
    { id: 'meal-plans', label: 'Meal Plans', icon: CalendarDays, group: 'Operations' },
    { id: 'billing', label: 'Billing & Invoices', icon: FileText, group: 'Finance' },
    { id: 'payments', label: 'Payments', icon: CreditCard, group: 'Finance' },
    { id: 'due-dates-leaving', label: 'Due Dates & Leaving', icon: CalendarClock, group: 'Finance' },
    { id: 'vendor-accounts', label: 'Vendor Accounts', icon: Truck, group: 'Finance' },
    { id: 'overdue', label: 'Overdue Accounts', icon: AlertCircle, group: 'Finance' },
    { id: 'reports', label: 'Reports', icon: BarChart3, group: 'Others' },
    ...(!isViewer ? [
      { id: 'admin', label: 'Admin & Users', icon: ShieldCheck, group: 'Others' as const },
      { id: 'settings', label: 'Settings', icon: Settings, group: 'Others' as const },
    ] : []),
    { id: 'help', label: 'Help & Support', icon: HelpCircle, group: 'Others' },
  ];

  const filteredNav = searchQuery.trim()
    ? navItems.filter((i) => i.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : navItems;

  const groups: Array<NavItem['group']> = ['Overview', 'Operations', 'Finance', 'Others'];
  const todayLabel = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <aside className="w-64 bg-[#08090d] bg-[radial-gradient(ellipse_115%_55%_at_15%_0%,rgba(116,128,224,0.22)_0%,rgba(16,18,28,0.92)_48%,#08090d_100%)] border-r border-white/[0.07] flex flex-col h-screen fixed left-0 top-0 select-none z-30 font-sans text-slate-300">
      
      {/* 1. Brand Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <div className="min-w-0 flex flex-col justify-center">
          <span className="text-white font-semibold text-[16px] leading-tight tracking-tight font-sans">
            Hiro Axis
          </span>
          <span className="text-[9px] font-mono font-medium text-[#7e879c] tracking-[0.22em] uppercase mt-0.5">
            TECHNOLOGIES
          </span>
        </div>

        {/* Circular Sidebar Toggle Button */}
        <button
          type="button"
          className="w-7 h-7 rounded-full bg-white/[0.06] border border-white/[0.09] text-[#98a1b5] hover:text-white hover:bg-white/[0.11] transition-colors flex items-center justify-center shrink-0"
          title="Toggle Sidebar Layout"
        >
          <ChevronLeft className="w-3.5 h-3.5 stroke-[2]" />
        </button>
      </div>

      {/* 2. Quantix-style Welcome Greeting */}
      <div className="px-5 pt-2 pb-4 border-b border-white/[0.06]">
        <h2 className="text-[19px] leading-[1.2] font-medium text-white tracking-tight">
          Welcome<br />
          Back, <span className="capitalize text-white/95">{userName}</span>
        </h2>
        <p className="text-[11px] text-[#788095] mt-1.5 font-normal">
          Active session: {todayLabel}
        </p>
      </div>

      {/* 3. Global Search with ⌘ K */}
      <div className="px-4 pt-3.5 pb-1">
        <div className="relative flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs text-slate-400 group focus-within:border-indigo-400/40 focus-within:bg-white/[0.05] transition-all">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#757e93] group-focus-within:text-white transition-colors shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full bg-transparent text-white placeholder-[#687185] text-xs font-medium focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 font-mono text-[10px] text-[#7e879c] px-1.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] shrink-0 select-none">
            <span>⌘</span>
            <span>K</span>
          </div>
        </div>
      </div>

      {/* 4. Scrollable Navigation Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-4 custom-scrollbar">
        {groups.map((group) => {
          const items = filteredNav.filter((i) => i.group === group);
          if (items.length === 0) return null;

          return (
            <div key={group}>
              <div className="text-[11px] font-medium text-[#656d80] px-2.5 pb-1.5 tracking-wide">
                {group}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onSelectTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] transition-all duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-white/[0.12] via-white/[0.06] to-white/[0.02] text-white font-medium border border-white/[0.13] shadow-[0_8px_22px_rgba(0,0,0,0.45)]'
                          : 'text-[#8c94a7] hover:text-white hover:bg-white/[0.04] font-normal border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className={`w-[17px] h-[17px] shrink-0 stroke-[1.7] ${isActive ? 'text-white' : 'text-[#6c7488]'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>

                      {isActive && (
                        <span className="w-[2px] h-3.5 rounded-full bg-white/90 shadow-[0_0_8px_rgba(255,255,255,0.85)] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* 5. Minimal User Footer */}
      <div className="p-3.5 border-t border-white/[0.06] bg-[#08090d]/80">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500/80 to-slate-600 flex items-center justify-center text-white text-xs font-semibold border border-white/20 shadow-sm shrink-0">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-white truncate font-sans capitalize">
                {userName}
              </div>
              <div className="text-[10px] text-[#6d7588] truncate">
                {userRole || 'Administrator'}
              </div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="p-1.5 rounded-lg text-[#7c8497] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
