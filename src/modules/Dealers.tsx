import React, { useState, useMemo } from 'react';
import { 
  Truck, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  X, 
  Save, 
  Phone, 
  History,
  ArrowUpRight,
  ChevronRight,
  TrendingUp,
  Receipt
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Storage } from '../services/storage';
import { Dealer, Transaction } from '../types';
import { formatCurrency, generateId, cn } from '../utils';
import { fuzzyMatch, getSearchTokens, HighlightMatches } from '../utils/search';
import PaymentModal from '../components/PaymentModal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Dealers() {
  const [dealers, setDealers] = useState<Dealer[]>(Storage.getDealers());
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [selectedDealer, setSelectedDealer] = useState<Dealer | null>(null);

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

  const refreshData = () => {
    setDealers(Storage.getDealers());
  };

  const handleDelete = (id: string) => {
    if (!isAdmin) {
      showAlert('Access Denied', 'Only Administrators can remove dealer records.', 'danger');
      return;
    }
    const dealerName = dealers.find(d => d.id === id)?.name || 'this dealer';
    showConfirm(
      'Delete Dealer Record',
      `Are you sure you want to delete ${dealerName}? The dealer record will be permanently deleted.`,
      () => {
        const updated = dealers.filter(d => d.id !== id);
        setDealers(updated);
        Storage.saveDealers(updated);
      },
      'danger'
    );
  };

  const filtered = useMemo(() => {
    const tokens = getSearchTokens(search);
    return dealers.filter(d => 
      fuzzyMatch(d.name, tokens) || 
      fuzzyMatch(d.phone, tokens) ||
      fuzzyMatch(d.address || '', tokens)
    );
  }, [dealers, search]);

  const handleSave = (d: Partial<Dealer>) => {
    let updated;
    if (selectedDealer && isModalOpen) {
      updated = dealers.map(item => item.id === selectedDealer.id ? { ...item, ...d } as Dealer : item);
    } else {
      updated = [...dealers, { ...d, id: generateId(), amountOwed: d.amountOwed || 0 } as Dealer];
    }
    setDealers(updated);
    Storage.saveDealers(updated);
    setIsModalOpen(false);
    setSelectedDealer(null);
  };

  const openHistory = (dealer: Dealer) => {
    setSelectedDealer(dealer);
    setIsHistoryOpen(true);
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
            <Truck size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">Suppliers & Dealers</h2>
            <p className="text-sm text-slate-500 font-medium">Manage procurement sources and payables</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dealers..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 font-medium text-sm"
            />
          </div>
          <button 
            onClick={() => { setSelectedDealer(null); setIsModalOpen(true); }}
            className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Plus size={18} />
            Register Dealer
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 uppercase tracking-widest text-[10px] font-black text-slate-400">
              <th className="px-8 py-4">Dealer Identity</th>
              <th className="px-8 py-4">Contact Logic</th>
              <th className="px-8 py-4">Financial Status</th>
              <th className="px-8 py-4 text-right">Commands</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(dealer => (
              <tr key={dealer.id} className="hover:bg-slate-50/50 transition-all group">
                <td className="px-8 py-5">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-400 flex items-center justify-center font-bold uppercase">
                      {dealer.name[0]}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">
                        <HighlightMatches text={dealer.name} query={search} />
                      </p>
                      <p className="text-xs text-slate-400 font-medium">
                        <HighlightMatches text={dealer.address || ''} query={search} />
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-5">
                  <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                    <Phone size={14} className="text-slate-300" />
                    <HighlightMatches text={dealer.phone} query={search} />
                  </div>
                </td>
                <td className="px-8 py-5">
                   <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Amount Owed</p>
                      <p className="text-lg font-black text-rose-600 tracking-tight">{formatCurrency(dealer.amountOwed)}</p>
                   </div>
                </td>
                <td className="px-8 py-5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button 
                      onClick={() => { setSelectedDealer(dealer); setIsPaymentOpen(true); }}
                      className="p-2.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded-xl transition-all shadow-sm flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"
                      title="Record Payment"
                    >
                      <Receipt size={16} />
                      Pay
                    </button>
                    <button 
                      onClick={() => openHistory(dealer)}
                      className="p-2.5 bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl transition-all shadow-sm flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"
                      title="View Ledger"
                    >
                      <History size={16} />
                      Ledger
                    </button>
                    <button 
                      onClick={() => { setSelectedDealer(dealer); setIsModalOpen(true); }}
                      className="p-2.5 text-slate-400 hover:text-emerald-500 rounded-xl hover:bg-white hover:border-slate-200 border border-transparent transition-all"
                    >
                      <Edit2 size={16} />
                    </button>
                    {isAdmin && (
                      <button 
                        onClick={() => handleDelete(dealer.id)}
                        className="p-2.5 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-white hover:border-slate-200 border border-transparent transition-all"
                        title="Delete Supplier"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <DealerModal 
            dealer={selectedDealer} 
            onClose={() => setIsModalOpen(false)} 
            onSave={handleSave} 
          />
        )}
        {isHistoryOpen && selectedDealer && (
          <HistoryModal 
            dealer={selectedDealer} 
            onClose={() => setIsHistoryOpen(false)} 
          />
        )}
        {isPaymentOpen && selectedDealer && (
          <PaymentModal
            partyType="Dealer"
            party={selectedDealer}
            onClose={() => { setIsPaymentOpen(false); setSelectedDealer(null); }}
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

function DealerModal({ dealer, onClose, onSave }: any) {
  const [formData, setFormData] = useState<Partial<Dealer>>(dealer || {
    name: '',
    phone: '',
    address: '',
    amountOwed: 0,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden"
      >
        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-indigo-50/50">
          <div>
             <h2 className="text-2xl font-black text-slate-800 tracking-tight">{dealer ? 'Adjust Supplier' : 'Register Supplier'}</h2>
             <p className="text-sm text-slate-500 font-medium">Capture details for procurement management</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-colors text-slate-400 border border-transparent hover:border-slate-200 shadow-sm"><X size={20} /></button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="p-8 space-y-6">
           <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">Supplier / Dealer Name</label>
              <input 
                autoFocus
                required
                type="text" 
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-800"
              />
           </div>
           <div className="grid grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">Phone</label>
                <input 
                  type="text" 
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">Initial Payable</label>
                <input 
                  type="number" 
                  value={formData.amountOwed}
                  onChange={(e) => setFormData({ ...formData, amountOwed: Number(e.target.value) })}
                  className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-mono font-black text-rose-600"
                />
              </div>
           </div>
           <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">Office Address</label>
              <textarea 
                rows={2}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl resize-none font-medium text-slate-700"
              />
           </div>

           <div className="flex gap-4 pt-4">
             <button type="button" onClick={onClose} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-[0.1em] text-[10px] hover:bg-slate-200 transition-all">Discard</button>
             <button type="submit" className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-[0.1em] text-[10px] shadow-xl shadow-indigo-600/20 active:scale-[0.98] flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all">
                <Save size={16} />
                Confirm Registration
             </button>
           </div>
        </form>
      </motion.div>
    </div>
  );
}

function HistoryModal({ dealer, onClose }: { dealer: Dealer, onClose: () => void }) {
  const transactions: Transaction[] = Storage.getTransactions().filter(t => t.partyType === 'Dealer' && t.partyId === dealer.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        className="bg-white w-full max-w-4xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col h-[650px] border border-slate-200"
      >
        <div className="p-10 border-b border-slate-100 flex items-center justify-between">
           <div>
              <div className="flex items-center gap-3 mb-1">
                 <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none">Ledger Overview</h2>
                 <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded-lg font-black uppercase tracking-wider">{dealer.name}</span>
              </div>
              <p className="text-sm text-slate-500 font-medium">Transaction logs for verified payments and procurement</p>
           </div>
           <button onClick={onClose} className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl text-slate-400 transition-all border border-slate-200 shadow-sm"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-10 pt-0 custom-scrollbar">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 sticky top-0 bg-white py-10 z-10">
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Current Debt</p>
                 <p className="text-2xl font-black text-rose-600 tracking-tighter">{formatCurrency(dealer.amountOwed)}</p>
              </div>
              <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100">
                 <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600/70 mb-2">Total Paid</p>
                 <p className="text-2xl font-black text-emerald-600 tracking-tighter">{formatCurrency(transactions.filter(t => t.type === 'Payment Paid').reduce((acc, t) => acc + t.amount, 0))}</p>
              </div>
              <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100">
                 <p className="text-[10px] font-black uppercase tracking-widest text-blue-600/70 mb-2">Total Sourced</p>
                 <p className="text-2xl font-black text-blue-600 tracking-tighter">{formatCurrency(transactions.filter(t => t.type === 'Purchase').reduce((acc, t) => acc + t.amount, 0))}</p>
              </div>
           </div>

           <table className="w-full text-left">
              <thead>
                <tr className="uppercase tracking-[0.2em] text-[10px] font-black text-slate-300 pb-4">
                  <th className="px-4 py-4">Timestamp</th>
                  <th className="px-4 py-4">Action</th>
                  <th className="px-4 py-4 text-center">Value</th>
                  <th className="px-4 py-4 text-right">Running Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-20 text-center text-slate-300 italic font-medium">No transaction records found in database</td>
                  </tr>
                ) : (
                  transactions.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-4 text-sm font-bold text-slate-500 whitespace-nowrap">{new Date(t.date).toLocaleString()}</td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                           <div className={cn(
                             "w-2 h-2 rounded-full",
                             t.type === 'Purchase' ? "bg-blue-500" : "bg-emerald-500"
                           )} />
                           <span className="font-black text-slate-700 text-xs uppercase tracking-wider">{t.type}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-bold ml-4 mt-0.5">{t.description}</p>
                      </td>
                      <td className="px-4 py-4 text-center">
                         <span className={cn(
                           "font-mono font-black",
                           t.type === 'Purchase' ? "text-slate-800" : "text-emerald-600"
                         )}>
                           {formatCurrency(t.amount)}
                         </span>
                      </td>
                      <td className="px-4 py-4 text-right font-mono font-black text-slate-500">
                        {formatCurrency(t.balanceAfter)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
           </table>
        </div>
        
        <div className="p-10 border-t border-slate-100 flex justify-end gap-4 bg-slate-50/30">
           <button onClick={onClose} className="px-10 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-sm hover:bg-slate-50 transition-all">Close Dossier</button>
        </div>
      </motion.div>
    </div>
  );
}
