import React, { useState, useMemo } from 'react';
import { 
  BookText, 
  Search, 
  Filter, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Calendar,
  User,
  Truck,
  PlusCircle,
  TrendingDown,
  TrendingUp,
  Receipt,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Storage } from '../services/storage';
import { Transaction, Customer, Dealer } from '../types';
import { formatCurrency, cn } from '../utils';
import PaymentModal from '../components/PaymentModal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Ledger() {
  const [transactions, setTransactions] = useState<Transaction[]>(Storage.getTransactions());
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'All' | 'Customer' | 'Dealer'>('All');
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<{ type: 'Customer' | 'Dealer', data: any } | null>(null);

  const [dialog, setDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type?: 'danger' | 'warning' | 'info';
    isAlert?: boolean;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const showAlert = (title: string, message: string, type: 'danger' | 'warning' | 'info' = 'warning') => {
    setDialog({
      isOpen: true,
      title,
      message,
      type,
      isAlert: true,
      onConfirm: () => setDialog(prev => ({ ...prev, isOpen: false }))
    });
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'warning' | 'info' = 'danger') => {
    setDialog({
      isOpen: true,
      title,
      message,
      type,
      isAlert: false,
      onConfirm: () => {
        onConfirm();
        setDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const currentUser = Storage.getCurrentUser();
  const isAdmin = currentUser?.role === 'Admin';

  const customers = Storage.getCustomers();
  const dealers = Storage.getDealers();

  const handleDeleteTransaction = (id: string) => {
    if (!isAdmin) {
      showAlert('Access Denied', 'Only Administrators can delete ledger entries.', 'danger');
      return;
    }
    const t = transactions.find(item => item.id === id);
    if (!t) return;

    showConfirm(
      'Delete Ledger Entry?',
      `Are you sure you want to delete this ledger entry? This will reverse the financial impact of ${formatCurrency(t.amount)} and remove the transaction record.`,
      () => {
        // 1. Remove transaction
        const updatedTransactions = transactions.filter(item => item.id !== id);
        setTransactions(updatedTransactions);
        Storage.saveTransactions(updatedTransactions);

        // 2. Adjust Balance
        if (t.partyType === 'Customer') {
          const customersList = Storage.getCustomers();
          const updatedCustomers = customersList.map(c => {
            if (c.id === t.partyId) {
              let adjustedBalance = c.balance;
              if (t.type === 'Payment Received') {
                adjustedBalance += t.amount;
              } else if (t.type === 'Payment Paid') {
                adjustedBalance -= t.amount;
              } else if (t.type === 'Sale') {
                adjustedBalance -= t.amount;
              }
              return { ...c, balance: adjustedBalance };
            }
            return c;
          });
          Storage.saveCustomers(updatedCustomers);
        } else if (t.partyType === 'Dealer') {
          const dealersList = Storage.getDealers();
          const updatedDealers = dealersList.map(d => {
            if (d.id === t.partyId) {
              let adjustedOwed = d.amountOwed;
              if (t.type === 'Payment Paid') {
                adjustedOwed += t.amount;
              } else if (t.type === 'Payment Received') {
                adjustedOwed -= t.amount;
              } else if (t.type === 'Purchase') {
                adjustedOwed -= t.amount;
              }
              return { ...d, amountOwed: adjustedOwed };
            }
            return d;
          });
          Storage.saveDealers(updatedDealers);
        }
      },
      'danger'
    );
  };

  const stats = useMemo(() => {
    const received = transactions.filter(t => t.type === 'Payment Received' || t.type === 'Sale').reduce((acc, t) => acc + t.amount, 0);
    const paid = transactions.filter(t => t.type === 'Payment Paid' || t.type === 'Purchase').reduce((acc, t) => acc + t.amount, 0);
    return { received, paid, net: received - paid };
  }, [transactions]);

  const filtered = useMemo(() => {
    return transactions.filter(t => {
      const party = t.partyType === 'Customer' ? customers.find(c => c.id === t.partyId) : dealers.find(d => d.id === t.partyId);
      const partyName = party?.name || 'Unknown';
      const matchesSearch = partyName.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
      const matchesType = filterType === 'All' || t.partyType === filterType;
      return matchesSearch && matchesType;
    });
  }, [transactions, search, filterType, customers, dealers]);

  const refreshData = () => {
    setTransactions(Storage.getTransactions());
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shadow-inner">
            <BookText size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Main Ledger</h2>
            <p className="text-sm text-slate-500 font-medium italic">Cash Flow & Party Balance Registry</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search history / party..."
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium"
            />
          </div>
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl">
            {(['All', 'Customer', 'Dealer'] as const).map(type => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                  filterType === type ? "bg-white text-emerald-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                )}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Cash In" value={stats.received} icon={TrendingUp} color="emerald" sub="Sales & Receipts" />
        <StatCard title="Total Cash Out" value={stats.paid} icon={TrendingDown} color="rose" sub="Purchases & Payments" />
        <StatCard title="Net Daily Flow" value={stats.net} icon={BookText} color="indigo" sub="Closing Balance Factor" />
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex items-center justify-between">
          <h3 className="text-lg font-black text-slate-800 tracking-tight">Transaction History</h3>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
            <Calendar size={14} />
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <th className="px-8 py-5">Date & Time</th>
                <th className="px-8 py-5">Party Details</th>
                <th className="px-8 py-5">Transaction Type</th>
                <th className="px-8 py-5 text-right">Debit / Credit</th>
                <th className="px-8 py-5 text-right">Balance</th>
                {isAdmin && <th className="px-8 py-5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(t => {
                const party = t.partyType === 'Customer' ? customers.find(c => c.id === t.partyId) : dealers.find(d => d.id === t.partyId);
                const isOut = t.type === 'Payment Paid' || t.type === 'Purchase';
                
                return (
                  <tr key={t.id} className="hover:bg-slate-50/50 transition-all group">
                    <td className="px-8 py-5 text-sm font-bold text-slate-400">
                      {new Date(t.date).toLocaleDateString()}
                      <span className="block text-[10px] font-medium opacity-50">{new Date(t.date).toLocaleTimeString()}</span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black",
                          t.partyType === 'Customer' ? "bg-amber-50 text-amber-600" : "bg-indigo-50 text-indigo-600"
                        )}>
                          {t.partyType === 'Customer' ? <User size={14} /> : <Truck size={14} />}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 leading-none">{party?.name || 'Unknown Party'}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">{t.partyType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                       <span className={cn(
                         "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center w-fit gap-1",
                         isOut ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"
                       )}>
                         {isOut ? <ArrowUpRight size={10} /> : <ArrowDownLeft size={10} />}
                         {t.type}
                       </span>
                       <p className="text-[10px] text-slate-400 font-bold mt-1.5 ml-1 line-clamp-1">{t.description}</p>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <span className={cn(
                        "font-mono font-black text-base",
                        isOut ? "text-rose-600" : "text-emerald-600"
                      )}>
                        {isOut ? '-' : '+'}{formatCurrency(t.amount)}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right font-mono font-black text-slate-400">
                      {formatCurrency(t.balanceAfter)}
                    </td>
                    {isAdmin && (
                      <td className="px-8 py-5 text-right">
                        <button 
                          onClick={() => handleDeleteTransaction(t.id)}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Delete Entry"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="py-24 text-center">
                    <BookText size={48} className="mx-auto text-slate-100 mb-4" />
                    <p className="text-slate-300 font-black uppercase tracking-widest italic">Inventory ledger is empty</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {isPaymentOpen && selectedParty && (
          <PaymentModal 
            partyType={selectedParty.type}
            party={selectedParty.data}
            onClose={() => { setIsPaymentOpen(false); setSelectedParty(null); }}
            onSuccess={refreshData}
          />
        )}
        {dialog.isOpen && (
          <ConfirmDialog
            isOpen={dialog.isOpen}
            title={dialog.title}
            message={dialog.message}
            type={dialog.type}
            isAlert={dialog.isAlert}
            onConfirm={dialog.onConfirm}
            onCancel={() => setDialog(prev => ({ ...prev, isOpen: false }))}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, sub }: any) {
  const colors: any = {
    emerald: "bg-emerald-500 text-emerald-500",
    rose: "bg-rose-500 text-rose-500",
    indigo: "bg-indigo-500 text-indigo-500"
  };

  return (
    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex items-start gap-5">
      <div className={cn("p-4 rounded-2xl bg-opacity-10", colors[color])}>
        <Icon size={24} />
      </div>
      <div>
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</h4>
        <p className="text-3xl font-black text-slate-800 tracking-tighter">{formatCurrency(value)}</p>
        <p className="text-xs text-slate-400 font-medium italic mt-1">{sub}</p>
      </div>
    </div>
  );
}
