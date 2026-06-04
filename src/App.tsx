import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  Truck, 
  BarChart3, 
  UserCircle, 
  Receipt, 
  BookOpen, 
  LogOut,
  ChevronLeft,
  ChevronRight,
  Calculator,
  MoreHorizontal,
  X,
  BookText,
  Settings as SettingsIcon
} from 'lucide-react';
import { Storage } from './services/storage';
import { ViewType, User } from './types';
import { cn } from './utils';

// Modules
import Dashboard from './modules/Dashboard';
import Billing from './modules/Billing';
import Inventory from './modules/Inventory';
import Customers from './modules/Customers';
import Purchases from './modules/Purchases';
import Dealers from './modules/Dealers';
import Reports from './modules/Reports';
import UserManagement from './modules/UserManagement';
import Expenses from './modules/Expenses';
import BookBinding from './modules/BookBinding';
import Ledger from './modules/Ledger';
import Settings from './modules/Settings';
import Login from './components/Login';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-900 p-6 text-center">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-2xl">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <AlertCircle size={32} />
            </div>
            <h2 className="text-2xl font-black text-slate-800 mb-2">Something went wrong</h2>
            <p className="text-slate-500 mb-8 font-medium">The application encountered an unexpected error. This might be due to corrupted local data.</p>
            
            <div className="bg-slate-50 rounded-xl p-4 mb-8 text-left overflow-auto max-h-32">
              <p className="text-xs font-mono text-slate-600 break-all">{this.state.error?.message}</p>
            </div>

            <button 
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="w-full flex items-center justify-center gap-2 py-4 bg-emerald-500 text-white rounded-2xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
            >
              <RefreshCw size={20} />
              Reset & Restart App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const NAV_ITEMS = [
  { id: 'Dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'Billing', icon: ShoppingCart, label: 'Billing / POS' },
  { id: 'Items', icon: Package, label: 'Inventory' },
  { id: 'Customers', icon: Users, label: 'Customers' },
  { id: 'Ledger', icon: BookText, label: 'Ledger' },
  { id: 'Purchases', icon: Truck, label: 'Purchases' },
  { id: 'Dealers', icon: Truck, label: 'Dealers' },
  { id: 'Reports', icon: BarChart3, label: 'Reports' },
  { id: 'Settings', icon: SettingsIcon, label: 'Settings' },
  { id: 'Users', icon: UserCircle, label: 'Users' },
  { id: 'Expenses', icon: Receipt, label: 'Expenses' },
  { id: 'BookBinding', icon: BookOpen, label: 'Book Binding' },
] as const;

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>('Dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  const shopConfig = Storage.getShopConfig();

  useEffect(() => {
    // Inject dynamic theme color
    const color = shopConfig.primaryColor || '#10b981';
    document.documentElement.style.setProperty('--primary-accent', color);

    try {
      Storage.init();
    } catch (err) {
      console.error('Storage init failed:', err);
    }
    const savedUser = Storage.getCurrentUser();
    if (savedUser) setUser(savedUser);
    
    // Keyboard shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'b': e.preventDefault(); setCurrentView('Billing'); break;
          case 'd': e.preventDefault(); setCurrentView('Dashboard'); break;
          case 'i': e.preventDefault(); setCurrentView('Items'); break;
          case '1': e.preventDefault(); setCurrentView('Dashboard'); break;
          case '2': e.preventDefault(); setCurrentView('Billing'); break;
          case '3': e.preventDefault(); setCurrentView('Items'); break;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!user) {
    return <Login onLogin={(u) => { setUser(u); Storage.setCurrentUser(u); }} />;
  }

  const RESTRICTED_VIEWS = ['Users', 'Reports', 'Dealers', 'Expenses', 'Settings', 'Purchases'];
  const isViewRestricted = (view: string) => {
    if (user?.role === 'Admin') return false;
    return RESTRICTED_VIEWS.includes(view);
  };

  const renderView = () => {
    if (isViewRestricted(currentView)) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-200 shadow-sm min-h-[400px] text-center font-sans">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <X size={32} />
          </div>
          <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-3">Access Tier Restriction</h3>
          <p className="text-slate-500 font-medium max-w-sm">This module contains secure processes restricted to administrator access. Please sign in with an Administrator account to proceed.</p>
        </div>
      );
    }

    switch (currentView) {
      case 'Dashboard': return <Dashboard onViewChange={setCurrentView} />;
      case 'Billing': return <Billing />;
      case 'Items': return <Inventory />;
      case 'Customers': return <Customers />;
      case 'Purchases': return <Purchases />;
      case 'Dealers': return <Dealers />;
      case 'Reports': return <Reports />;
      case 'Users': return <UserManagement />;
      case 'Expenses': return <Expenses />;
      case 'BookBinding': return <BookBinding />;
      case 'Ledger': return <Ledger />;
      case 'Settings': return <Settings />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden">
      {/* Desktop Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarCollapsed ? 80 : 260 }}
        className="hidden lg:flex bg-[#1E293B] text-slate-300 flex-col shadow-xl z-20 shrink-0 no-print"
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-700/50">
          {!isSidebarCollapsed && (
            <motion.span 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-bold text-white tracking-tight text-lg"
            >
              SABIR <span className="text-emerald-400">POS</span>
            </motion.span>
          )}
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-1.5 rounded-lg hover:bg-slate-700 transition-colors text-slate-400 hover:text-white"
          >
            {isSidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 custom-scrollbar scrollbar-thin">
          {NAV_ITEMS.filter(item => {
            if (user?.role === 'Admin') return true;
            return !RESTRICTED_VIEWS.includes(item.id);
          }).map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id as ViewType)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative",
                  isActive 
                    ? "bg-emerald-500/10 text-emerald-400 font-medium" 
                    : "hover:bg-slate-800 text-slate-400 hover:text-slate-100"
                )}
                title={isSidebarCollapsed ? item.label : undefined}
              >
                <item.icon size={20} className={cn(isActive && "text-emerald-400")} />
                {!isSidebarCollapsed && <span>{item.label}</span>}
                {isActive && (
                  <motion.div 
                    layoutId="active-bar"
                    className="absolute left-0 w-1 h-6 bg-emerald-500 rounded-r-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-700/50">
          <button 
            onClick={() => { setUser(null); Storage.setCurrentUser(null); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-400/10 transition-all font-medium"
          >
            <LogOut size={20} />
            {!isSidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative pb-16 lg:pb-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 z-10 shrink-0 no-print">
          <div className="flex items-center gap-4">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-xs ring-2 ring-emerald-500/20">
              S
            </div>
            <h1 className="text-lg md:text-xl font-black text-slate-800 tracking-tight">{currentView}</h1>
            <div className="hidden sm:block h-4 w-px bg-slate-200" />
            <span className="hidden sm:block text-sm text-slate-400 font-medium">{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-slate-500 border border-slate-200">
              <Calculator size={13} className="text-emerald-500" />
              <span>ALT + Click for Options</span>
            </div>
            <div className="flex items-center gap-3 md:pl-6 md:border-l border-slate-200">
              <div className="text-right hidden sm:block leading-tight">
                <p className="text-sm font-semibold text-slate-800">{user.name}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase">{user.role}</p>
              </div>
              <div className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold shadow-lg shadow-emerald-500/30">
                {user.name[0]}
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-3 md:p-8 custom-scrollbar bg-slate-50/50 print:p-0 print:bg-white">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="min-h-full"
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-200 flex items-center justify-around px-2 z-30 pb-safe shadow-[0_-4px_10px_-1px_rgba(30,41,59,0.05)] no-print">
          {NAV_ITEMS.slice(0, 4).map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentView(item.id as ViewType);
                  setIsMoreMenuOpen(false);
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 w-full h-full transition-all active:scale-95",
                  isActive ? "text-emerald-500" : "text-slate-400"
                )}
              >
                <div className={cn(
                  "p-1.5 rounded-xl transition-all",
                  isActive ? "bg-emerald-50" : "bg-transparent"
                )}>
                  <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-tighter truncate w-full text-center">
                  {item.label.split(' ')[0]}
                </span>
              </button>
            );
          })}
          
          <button
            onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 w-full h-full transition-all active:scale-95",
              isMoreMenuOpen ? "text-emerald-500" : "text-slate-400"
            )}
          >
            <div className={cn(
              "p-1.5 rounded-xl transition-all",
              isMoreMenuOpen ? "bg-emerald-50" : "bg-transparent"
            )}>
              {isMoreMenuOpen ? <X size={22} strokeWidth={2.5} /> : <MoreHorizontal size={22} strokeWidth={2} />}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-tighter truncate w-full text-center">
              More
            </span>
          </button>
        </nav>

        {/* Mobile More Menu Overlay */}
        <AnimatePresence>
          {isMoreMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: "100%" }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="lg:hidden fixed inset-0 z-20 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setIsMoreMenuOpen(false)}
            >
              <div 
                className="absolute bottom-16 left-0 right-0 bg-white rounded-t-[2.5rem] p-8 pb-12 shadow-2xl space-y-6"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                   <h3 className="text-xl font-black text-slate-800 tracking-tight">Main Menu</h3>
                   <div className="w-10 h-1 bg-slate-200 rounded-full" />
                </div>
                
                <div className="grid grid-cols-3 gap-6">
                  {NAV_ITEMS.filter(item => {
                    const isVisible = user?.role === 'Admin' || !RESTRICTED_VIEWS.includes(item.id);
                    return isVisible;
                  }).map((item) => {
                    const isActive = currentView === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setCurrentView(item.id as ViewType);
                          setIsMoreMenuOpen(false);
                        }}
                        className="flex flex-col items-center gap-2 group p-2 rounded-2xl active:bg-slate-50 transition-colors"
                      >
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-sm",
                          isActive ? "bg-emerald-500 text-white" : "bg-slate-50 text-slate-400"
                        )}>
                          <item.icon size={22} />
                        </div>
                        <span className={cn(
                          "text-[10px] font-bold uppercase tracking-widest text-center leading-tight",
                          isActive ? "text-emerald-600" : "text-slate-500"
                        )}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => { setUser(null); Storage.setCurrentUser(null); }}
                    className="flex flex-col items-center gap-2 p-2 rounded-2xl active:bg-rose-50 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center shadow-sm">
                      <LogOut size={22} />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-center leading-tight text-rose-600">
                      Logout
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
