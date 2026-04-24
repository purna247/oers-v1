import { useState } from 'react';
import { Route, Routes, NavLink, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, CalendarPlus, FileText, Menu, X } from 'lucide-react';
import clsx from 'clsx';
import Dashboard from '../pages/student/Dashboard';
import RegisterExam from '../pages/student/RegisterExam';
import MockPayment from '../pages/student/MockPayment';
import PaymentConfirmation from '../pages/student/PaymentConfirmation';
import Schedule from '../pages/student/Schedule';
import AdmitCardHub from '../pages/student/AdmitCardHub';

function Topbar({ onToggleMenu }) {
  const { user, logout } = useAuth();
  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-4">
        <button onClick={onToggleMenu} className="md:hidden p-2 rounded-lg hover:bg-slate-100" aria-label="Toggle menu">
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
          Student Portal
        </h1>
      </div>
      <div className="flex items-center gap-4 md:gap-6">
        <div className="hidden sm:flex flex-col items-end">
          <span className="text-sm font-bold text-slate-900">{user?.name || 'Student'}</span>
          <span className="text-xs text-slate-500 font-medium">{user?.reg_no || 'Student session'}</span>
        </div>
        <button onClick={logout} className="text-sm font-semibold text-slate-500 hover:text-red-600 transition-colors">
          Sign Out
        </button>
      </div>
    </header>
  );
}

function Sidebar({ isOpen, onClose }) {
  const navLinks = [
    { to: '/student/dashboard', icon: Home, label: 'Dashboard' },
    { to: '/student/events', icon: CalendarPlus, label: 'Register for Exam' },
    { to: '/student/schedule', icon: FileText, label: 'My Schedule' },
    { to: '/student/admit-cards', icon: FileText, label: 'Admit Cards' },
  ];

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/40 z-20 md:hidden" onClick={onClose} />}
      <aside className={clsx('w-64 bg-slate-50 border-r border-slate-200 h-[calc(100vh-4rem)] flex flex-col p-4 fixed left-0 top-16 z-30 transition-transform', isOpen ? 'translate-x-0' : '-translate-x-full', 'md:translate-x-0')}>
        <div className="flex items-center justify-between md:hidden mb-4">
          <span className="text-sm font-bold text-slate-600">Navigation</span>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100" aria-label="Close menu">
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="space-y-1.5 flex-1 mt-2 md:mt-4">
          <div className="text-xs font-bold text-slate-400 tracking-wider mb-3 px-3 uppercase">Academia</div>
          {navLinks.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all',
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 shadow-sm ring-1 ring-emerald-500/20'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-sm'
                )
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}

export default function StudentLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <Topbar onToggleMenu={() => setMenuOpen((open) => !open)} />
      <div className="flex flex-1">
        <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
        <main className="md:ml-64 flex-1 p-4 md:p-8">
          <Routes>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="events" element={<RegisterExam />} />
            <Route path="payment" element={<MockPayment />} />
            <Route path="payment/confirmation" element={<PaymentConfirmation />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="admit-cards" element={<AdmitCardHub />} />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
