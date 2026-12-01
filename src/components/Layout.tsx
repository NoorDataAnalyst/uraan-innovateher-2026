import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Menu,
  MessageSquareHeart,
  ShieldAlert,
  X,
} from 'lucide-react';
import { getDashboardHomeForRole, useAuth } from '../context/AuthContext';

export function QuickExitButton({ compact = false }: { compact?: boolean }) {
  const { quickExit } = useAuth();
  return (
    <button
      type="button"
      onClick={quickExit}
      title="Immediately leave Uraan (or press Esc twice). Note: Does not erase browser history or device monitoring."
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#45243D]/25 bg-white text-[#45243D] hover:bg-[#45243D] hover:text-white transition-colors font-medium text-xs shadow-sm ${
        compact ? 'px-3 py-2' : 'px-4 py-2.5'
      }`}
    >
      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
      <span>Quick Exit</span>
    </button>
  );
}

export function PublicLayout({
  children,
  onOpenAssistant,
}: {
  children: React.ReactNode;
  onOpenAssistant?: () => void;
}) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryActionPath = user ? getDashboardHomeForRole(user.role) : '/login';
  const primaryActionLabel = user ? 'My Workspace' : 'Sign In';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#34313A]">
      {/* Strictly 3-zone Top Bar Contract separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur border-b border-[#E5DCE7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean text wordmark */}
          <Link
            to="/"
            className="font-display text-2xl font-semibold tracking-tight text-[#45243D] whitespace-nowrap shrink-0"
          >
            Uraan
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#34313A]">
            <NavLink
              to="/learn-to-earn"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-[#45243D] transition-colors ${
                  isActive ? 'text-[#45243D] underline underline-offset-4' : ''
                }`
              }
            >
              Learn to Earn
            </NavLink>
            <NavLink
              to="/opportunities"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-[#45243D] transition-colors ${
                  isActive ? 'text-[#45243D] underline underline-offset-4' : ''
                }`
              }
            >
              Opportunities
            </NavLink>
            <NavLink
              to="/assistance"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-[#45243D] transition-colors ${
                  isActive ? 'text-[#45243D] underline underline-offset-4' : ''
                }`
              }
            >
              Assistance
            </NavLink>
            <NavLink
              to="/support-resources"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-[#45243D] transition-colors ${
                  isActive ? 'text-[#45243D] underline underline-offset-4' : ''
                }`
              }
            >
              Support
            </NavLink>
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 hover:text-[#45243D] transition-colors ${
                  isActive ? 'text-[#45243D] underline underline-offset-4' : ''
                }`
              }
            >
              About
            </NavLink>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={primaryActionPath}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#45243D] text-white text-sm font-medium hover:bg-[#5B3151] transition-colors whitespace-nowrap shrink-0"
            >
              {primaryActionLabel}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg border border-[#E5DCE7] bg-white text-[#45243D]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#E5DCE7] bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5 text-sm font-medium">
              <Link to="/learn-to-earn" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#34313A]">
                Learn to Earn
              </Link>
              <Link to="/opportunities" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#34313A]">
                Opportunities
              </Link>
              <Link to="/assistance" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#34313A]">
                Assistance
              </Link>
              <Link to="/support-resources" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#34313A]">
                Support Resources
              </Link>
              <Link to="/support-resources/emergency" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#45243D] font-semibold">
                Emergency Helplines
              </Link>
              <Link to="/partners" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#34313A]">
                Partner Organizations
              </Link>
              <Link to="/about" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#34313A]">
                About Uraan
              </Link>
              <Link to="/how-it-works" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#34313A]">
                How It Works
              </Link>
            </div>
            <div className="pt-3 border-t border-[#E5DCE7] flex items-center justify-between gap-3">
              <Link
                to={primaryActionPath}
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 rounded-lg bg-[#45243D] text-white text-sm font-medium"
              >
                {primaryActionLabel}
              </Link>
              <QuickExitButton compact />
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Discreet Floating Quick Exit & Assistant Dock (respects <15% mobile sticky cap) */}
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2">
        {onOpenAssistant && (
          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#45243D] text-white text-xs font-medium shadow-md hover:bg-[#5B3151] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquareHeart className="w-4 h-4 shrink-0" />
            <span>Uraan Assistant</span>
          </button>
        )}
        <QuickExitButton compact />
      </div>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white border-t border-[#E5DCE7] mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[#E5DCE7]">
            <div className="md:col-span-1 space-y-3">
              <div className="font-display text-xl font-semibold text-[#45243D]">Uraan</div>
              <p className="text-sm text-[#34313A]/80 leading-relaxed">
                From Survival to Self-Reliance. Confidential skills training, personalized guidance,
                and verified support pathways for women across Pakistan.
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="font-semibold text-[#45243D]">Platform</div>
              <ul className="space-y-1.5 text-[#34313A]/80">
                <li><Link to="/how-it-works" className="hover:text-[#45243D]">How It Works</Link></li>
                <li><Link to="/learn-to-earn" className="hover:text-[#45243D]">Learn to Earn</Link></li>
                <li><Link to="/opportunities" className="hover:text-[#45243D]">Opportunities</Link></li>
                <li><Link to="/assistance" className="hover:text-[#45243D]">Financial Assistance</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="font-semibold text-[#45243D]">Support & Partners</div>
              <ul className="space-y-1.5 text-[#34313A]/80">
                <li><Link to="/support-resources" className="hover:text-[#45243D]">Support Directory</Link></li>
                <li><Link to="/support-resources/emergency" className="hover:text-[#45243D] font-medium">Emergency Helplines</Link></li>
                <li><Link to="/partners" className="hover:text-[#45243D]">Verified NGO Partners</Link></li>
                <li><Link to="/contact" className="hover:text-[#45243D]">Contact</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="font-semibold text-[#45243D]">Privacy & Safety</div>
              <ul className="space-y-1.5 text-[#34313A]/80">
                <li><Link to="/privacy-safety" className="hover:text-[#45243D]">Privacy & Safety Limits</Link></li>
                <li><Link to="/terms" className="hover:text-[#45243D]">Terms & Conditions</Link></li>
                <li><Link to="/register" className="hover:text-[#45243D]">Create Safe Account</Link></li>
              </ul>
              <p className="text-xs text-[#34313A]/70 pt-2">
                Safety note: Quick Exit navigates away immediately, or press Esc twice. It cannot erase
                browser history, downloads, or device monitoring software.
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#34313A]/70">
            <div>Uraan Social Empowerment Platform — Evaluation MVP with clearly marked Demo Mode data.</div>
            <div>Official Pakistan Helplines: Punjab Women 1043 · Human Rights 1099 · Police 15</div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export interface SidebarItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

export function DashboardShell({
  roleTitle,
  items,
  children,
  onOpenAssistant,
}: {
  roleTitle: string;
  items: SidebarItem[];
  children: React.ReactNode;
  onOpenAssistant?: () => void;
}) {
  const { user, logout, quickExit } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentItem =
    items.find((i) => location.pathname === i.to) ||
    items.find((i) => location.pathname.startsWith(`${i.to}/`)) ||
    items[0];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] text-[#34313A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-[#E5DCE7]">
        <div className="h-16 px-5 border-b border-[#E5DCE7] flex items-center justify-between">
          <Link to="/" className="font-display text-xl font-semibold text-[#45243D]">
            Uraan
          </Link>
          <span className="text-xs text-[#79577F] font-medium">{roleTitle}</span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to.split('/').length <= 3}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#F1EAF3] text-[#45243D]'
                    : 'text-[#34313A]/85 hover:bg-[#FAF7F2] hover:text-[#45243D]'
                }`
              }
            >
              <span className="shrink-0 w-4 h-4 flex items-center justify-center">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#E5DCE7] space-y-2.5">
          {user && (
            <div className="text-xs text-[#34313A]/75 truncate">
              Signed in as <span className="font-medium text-[#34313A]">{user.displayName}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs font-medium text-[#34313A] hover:bg-[#FAF7F2] whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={quickExit}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#45243D] text-white text-xs font-medium hover:bg-[#5B3151] whitespace-nowrap"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-[#E5DCE7] z-10">
            <div className="h-16 px-5 border-b border-[#E5DCE7] flex items-center justify-between">
              <Link to="/" className="font-display text-xl font-semibold text-[#45243D]">
                Uraan
              </Link>
              <button type="button" onClick={() => setSidebarOpen(false)} className="p-1.5 text-[#34313A]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to.split('/').length <= 3}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-[#F1EAF3] text-[#45243D]' : 'text-[#34313A]/85'
                    }`
                  }
                >
                  <span className="shrink-0 w-4 h-4 flex items-center justify-center">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="p-4 border-t border-[#E5DCE7] flex items-center gap-2">
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 px-3 py-2 rounded-lg border border-[#E5DCE7] text-xs font-medium"
              >
                Sign Out
              </button>
              <QuickExitButton compact />
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E5DCE7] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg border border-[#E5DCE7] text-[#45243D]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#34313A]/75 truncate">
              <span>{roleTitle}</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#45243D]">{currentItem?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenAssistant && (
              <button
                type="button"
                onClick={onOpenAssistant}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F1EAF3] text-[#45243D] hover:bg-[#E7DAEC] text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                <MessageSquareHeart className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Uraan Assistant</span>
              </button>
            )}
            <QuickExitButton compact />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
