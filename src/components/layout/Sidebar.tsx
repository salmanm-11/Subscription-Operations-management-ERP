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
  X
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onLogout: () => void;
  userRole?: string;
  userName?: string;
  isOpen?: boolean;
  onClose?: () => void;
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
  userName = 'Admin',
  isOpen = false,
  onClose,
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

  // Keep greeting short on one line using logged-in user's name
  const firstWord = (userName || 'Admin').split(/[\s(]/)[0] || 'Admin';
  const shortName = firstWord.length > 14 ? `${firstWord.slice(0, 14)}...` : firstWord;

  const handleSelect = (id: string) => {
    onSelectTab(id);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
        />
      )}

      <aside
        className={`w-64 bg-[#141417] border-r border-zinc-800 flex flex-col h-screen fixed left-0 top-0 select-none z-40 font-sans text-zinc-300 transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* 1. Brand Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-zinc-800">
          <div className="min-w-0 flex flex-col justify-center">
            <span className="text-zinc-100 font-semibold text-[15px] leading-tight tracking-tight">
              Hiro Axis
            </span>
            <span className="text-[9px] font-mono font-medium text-zinc-500 tracking-[0.22em] uppercase mt-0.5">
              TECHNOLOGIES
            </span>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 2. Short One-Line Greeting */}
        <div className="px-5 py-3 border-b border-zinc-800/80">
          <div className="text-sm font-medium text-zinc-100 truncate whitespace-nowrap">
            Hi, <span className="capitalize">{shortName}</span>
          </div>
          <div className="text-[11px] text-zinc-500 truncate mt-0.5">
            {userRole || 'Administrator'}
          </div>
        </div>

        {/* 3. Navigation Search */}
        <div className="px-4 pt-3 pb-1">
          <div className="relative flex items-center gap-2 px-3 py-2 rounded-lg bg-[#111113] border border-zinc-800 focus-within:border-blue-500 transition-colors">
            <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find section..."
              className="w-full bg-transparent text-zinc-100 placeholder-zinc-500 text-xs focus:outline-none"
            />
          </div>
        </div>

        {/* 4. Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 custom-scrollbar">
          {groups.map((group) => {
            const items = filteredNav.filter((i) => i.group === group);
            if (items.length === 0) return null;

            return (
              <div key={group}>
                <div className="text-[11px] font-medium text-zinc-500 px-2.5 pb-1.5">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-zinc-800 text-white font-medium border border-zinc-700'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 border border-transparent'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-zinc-500'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* 5. Minimal User Footer */}
        <div className="p-3.5 border-t border-zinc-800 bg-[#141417]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-200 text-xs font-medium shrink-0">
                {firstWord.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-zinc-100 truncate capitalize">
                  {shortName}
                </div>
                <div className="text-[10px] text-zinc-500 truncate">
                  {userRole || 'Administrator'}
                </div>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Log Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
