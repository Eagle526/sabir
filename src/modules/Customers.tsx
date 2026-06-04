import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  X, 
  Save, 
  Phone, 
  MapPin, 
  Wallet,
  ArrowUpRight,
  Receipt
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Storage } from '../services/storage';
import { Customer, Transaction } from '../types';
import { formatCurrency, generateId, cn } from '../utils';
import { fuzzyMatch, getSearchTokens, HighlightMatches } from '../utils/search';
import PaymentModal from '../components/PaymentModal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>(Storage.getCustomers());
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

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
    setCustomers(Storage.getCustomers());
  };

  const filtered = useMemo(() => {
    const tokens = getSearchTokens(search);
    return customers.filter(c => 
      fuzzyMatch(c.name, tokens) || 
      fuzzyMatch(c.phone, tokens) ||
      fuzzyMatch(c.address, tokens)
    );
  }, [customers, search]);

  const handleSave = (c: Partial<Customer>) => {
    let updated;
    if (editingCustomer) {
      updated = customers.map(item => item.id === editingCustomer.id ? { ...item, ...c } as Customer : item);
    } else {
      updated = [...customers, { ...c, id: generateId(), balance: c.balance || 0 } as Customer];
    }
    setCustomers(updated);
    Storage.saveCustomers(updated);
    setIsModalOpen(false);
    setEditingCustomer(null);
  };

  const handleDelete = (id: string) => {
    if (!isAdmin) {
      showAlert('Access Denied', 'Only Administrators can delete customers.', 'danger');
      return;
    }
    if (id === '1') {
      showAlert('Cannot Delete', 'Cannot delete walk-in customer.', 'warning');
      return;
    }
    const customer = customers.find(c => c.id === id);
    const customerName = customer ? customer.name : 'this customer';
    showConfirm(
      'Delete Customer?',
      `Are you sure you want to delete ${customerName}? This will permanently remove the record.`,
      () => {
        const updated = customers.filter(c => c.id !== id);
        setCustomers(updated);
        Storage.saveCustomers(updated);
      },
      'danger'
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Users size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">Customer Network</h2>
            <p className="text-sm text-slate-500 font-medium">Manage your retail and institutional clients</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 font-medium text-sm"
            />
          </div>
          <button 
            onClick={() => { setEditingCustomer(null); setIsModalOpen(true); }}
            className="px-4 py-2.5 bg-amber-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-amber-500/20 hover:bg-amber-600 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Plus size={18} />
            Add Customer
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(customer => (
          <motion.div 
            layout
            key={customer.id}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center font-black text-slate-400 text-lg group-hover:bg-amber-500 group-hover:text-white transition-all duration-500 shadow-inner">
                {customer.name[0]}
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button onClick={() => { setEditingCustomer(customer); setIsModalOpen(true); }} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-emerald-500">
                    <Edit2 size={14} />
                 </button>
                 {isAdmin && (
                    <button onClick={() => handleDelete(customer.id)} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-rose-500">
                       <Trash2 size={14} />
                    </button>
                 )}
              </div>
            </div>
            
            <h3 className="text-lg font-black text-slate-800 tracking-tight mb-4">
              <HighlightMatches text={customer.name} query={search} />
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm text-slate-500 font-medium">
                <Phone size={14} className="text-slate-300" />
                <HighlightMatches text={customer.phone} query={search} />
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-500 font-medium line-clamp-1">
                <MapPin size={14} className="text-slate-300" />
                <HighlightMatches text={customer.address} query={search} />
              </div>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between mt-2">
                 <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
                   <Wallet size={14} />
                   Balance
                 </div>
                 <span className={cn(
                   "font-black text-lg tracking-tight",
                   customer.balance > 0 ? "text-amber-600" : "text-emerald-600"
                 )}>
                   {formatCurrency(customer.balance)}
                 </span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mt-6">
              <button 
                onClick={() => { setEditingCustomer(customer); setIsPaymentOpen(true); }}
                className="py-2 bg-emerald-50 hover:bg-emerald-500 font-bold uppercase tracking-widest text-[10px] text-emerald-600 hover:text-white rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Receipt size={12} />
                Receive
              </button>
              <button 
                onClick={() => { setEditingCustomer(customer); setIsHistoryOpen(true); }}
                className="py-2 bg-slate-50 hover:bg-amber-50 font-bold uppercase tracking-widest text-[10px] text-slate-400 hover:text-amber-600 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                Ledger
                <ArrowUpRight size={12} />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <CustomerModal 
            customer={editingCustomer} 
            onClose={() => setIsModalOpen(false)} 
            onSave={handleSave} 
          />
        )}
        {isPaymentOpen && editingCustomer && (
          <PaymentModal
            partyType="Customer"
            party={editingCustomer}
            onClose={() => { setIsPaymentOpen(false); setEditingCustomer(null); }}
            onSuccess={refreshData}
          />
        )}
        {isHistoryOpen && editingCustomer && (
          <HistoryModal 
            customer={editingCustomer} 
            onClose={() => setIsHistoryOpen(false)} 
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

function HistoryModal({ customer, onClose }: { customer: Customer, onClose: () => void }) {
  const transactions: Transaction[] = Storage.getTransactions().filter(t => t.partyType === 'Customer' && t.partyId === customer.id);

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
                 <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none">Customer Ledger</h2>
                 <span className="text-xs bg-amber-50 text-amber-600 px-2 py-1 rounded-lg font-black uppercase tracking-wider">{customer.name}</span>
              </div>
              <p className="text-sm text-slate-500 font-medium">History of sales and cash receipts</p>
           </div>
           <button onClick={onClose} className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl text-slate-400 transition-all border border-slate-200 shadow-sm"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-10 pt-0 custom-scrollbar">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 sticky top-0 bg-white py-10 z-10">
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Current Balance</p>
                 <p className={cn(
                   "text-2xl font-black tracking-tighter",
                   customer.balance > 0 ? "text-rose-600" : "text-emerald-600"
                 )}>{formatCurrency(customer.balance)}</p>
              </div>
              <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100">
                 <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600/70 mb-2">Total Received</p>
                 <p className="text-2xl font-black text-emerald-600 tracking-tighter">{formatCurrency(transactions.filter(t => t.type === 'Payment Received').reduce((acc, t) => acc + t.amount, 0))}</p>
              </div>
              <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100">
                 <p className="text-[10px] font-black uppercase tracking-widest text-amber-600/70 mb-2">Total Sales</p>
                 <p className="text-2xl font-black text-amber-600 tracking-tighter">{formatCurrency(transactions.filter(t => t.type === 'Sale').reduce((acc, t) => acc + t.amount, 0))}</p>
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
                             t.type === 'Sale' ? "bg-amber-500" : "bg-emerald-500"
                           )} />
                           <span className="font-black text-slate-700 text-xs uppercase tracking-wider">{t.type}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-bold ml-4 mt-0.5">{t.description}</p>
                      </td>
                      <td className="px-4 py-4 text-center">
                         <span className={cn(
                           "font-mono font-black",
                           t.type === 'Sale' ? "text-slate-800" : "text-emerald-600"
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
           <button onClick={onClose} className="px-10 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-sm hover:bg-slate-50 transition-all">Close Ledger</button>
        </div>
      </motion.div>
    </div>
  );
}

function CustomerModal({ customer, onClose, onSave }: any) {
  const [formData, setFormData] = useState<Partial<Customer>>(customer || {
    name: '',
    phone: '',
    address: '',
    balance: 0,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
      >
        <div className="p-8 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">{customer ? 'Update Client' : 'New Client Registry'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400"><X size={20} /></button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="p-8 space-y-6">
           <div className="space-y-1.5 font-sans">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">FullName / Institution</label>
              <input 
                autoFocus
                required
                type="text" 
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl"
              />
           </div>
           <div className="grid grid-cols-2 gap-4 font-sans">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Phone Number</label>
                <input 
                  type="text" 
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1.5 font-sans">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Opening Balance</label>
                <input 
                  type="number" 
                  value={formData.balance}
                  onChange={(e) => setFormData({ ...formData, balance: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>
           </div>
           <div className="space-y-1.5 font-sans">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Shipping / Billing Address</label>
              <textarea 
                rows={3}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl resize-none"
              />
           </div>

           <div className="flex gap-3 pt-4">
             <button type="button" onClick={onClose} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold uppercase tracking-widest text-xs">Cancel</button>
             <button type="submit" className="flex-[2] py-3 bg-amber-500 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-amber-500/20 active:scale-[0.98] flex items-center justify-center gap-2">
                <Save size={16} />
                Save Client
             </button>
           </div>
        </form>
      </motion.div>
    </div>
  );
}
