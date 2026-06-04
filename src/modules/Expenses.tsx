import React, { useState, useMemo } from 'react';
import { 
  Receipt, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Save, 
  X, 
  DollarSign, 
  Calendar,
  Filter,
  PieChart as PieChartIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Storage } from '../services/storage';
import { Expense } from '../types';
import { formatCurrency, generateId, cn } from '../utils';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>(Storage.getExpenses());
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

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

  const filtered = useMemo(() => {
    return expenses.filter(e => 
      e.category.toLowerCase().includes(search.toLowerCase()) || 
      e.description.toLowerCase().includes(search.toLowerCase())
    ).reverse();
  }, [expenses, search]);

  const total = useMemo(() => expenses.reduce((acc, e) => acc + e.amount, 0), [expenses]);

  const handleSave = (e: Partial<Expense>) => {
    let updated;
    if (editingExpense) {
      updated = expenses.map(item => item.id === editingExpense.id ? { ...item, ...e } as Expense : item);
    } else {
      updated = [...expenses, { ...e, id: generateId(), date: new Date().toISOString() } as Expense];
    }
    setExpenses(updated);
    Storage.saveExpenses(updated);
    setIsModalOpen(false);
    setEditingExpense(null);
  };

  const handleDelete = (id: string) => {
    if (!isAdmin) {
      showAlert('Access Denied', 'Only Administrators can delete expense records.', 'danger');
      return;
    }
    const exp = expenses.find(e => e.id === id);
    const amountStr = exp ? formatCurrency(exp.amount) : 'this expense';
    showConfirm(
      'Delete Expense Record?',
      `Are you sure you want to delete the expense of ${amountStr}? This will permanently remove the operational cost record.`,
      () => {
        const updated = expenses.filter(e => e.id !== id);
        setExpenses(updated);
        Storage.saveExpenses(updated);
      },
      'danger'
    );
  };

  return (
    <div className="space-y-6">
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 bg-gradient-to-br from-rose-500 to-rose-600 p-8 rounded-[2rem] text-white shadow-xl shadow-rose-500/20 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
             <div className="relative z-10 flex flex-col justify-between h-full min-h-[140px]">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                   <Receipt size={24} />
                </div>
                <div>
                   <p className="text-white/70 text-xs font-black uppercase tracking-[0.2em] mb-1">Gross Expenditure</p>
                   <p className="text-4xl font-black tracking-tighter">{formatCurrency(total)}</p>
                </div>
             </div>
          </div>

          <div className="md:col-span-2 bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
             <div className="flex-1 space-y-1">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none">Operational Costs</h2>
                <p className="text-sm text-slate-500 font-medium">Record daily outgoing costs and overheads</p>
             </div>
             <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                   <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                   <input 
                     type="text" 
                     value={search}
                     onChange={(e) => setSearch(e.target.value)}
                     placeholder="Search categories..."
                     className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all font-bold"
                   />
                </div>
                <button 
                  onClick={() => { setEditingExpense(null); setIsModalOpen(true); }}
                  className="px-6 py-3.5 bg-rose-500 text-white rounded-2xl font-black uppercase tracking-wider text-xs shadow-xl shadow-rose-500/20 hover:bg-rose-600 transition-all active:scale-[0.98] flex items-center gap-2"
                >
                  <Plus size={20} />
                  New Record
                </button>
             </div>
          </div>
       </div>

       <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left">
             <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 uppercase tracking-[0.2em] text-[10px] font-black text-slate-400">
                   <th className="px-8 py-5">Expense Logic</th>
                   <th className="px-8 py-5">Sub-Details</th>
                   <th className="px-8 py-5 text-right">Batch Value</th>
                   <th className="px-8 py-5 text-center">Timestamp</th>
                   <th className="px-8 py-5 text-right">Actions</th>
                </tr>
             </thead>
             <tbody className="divide-y divide-slate-50">
                {filtered.map(expense => (
                  <tr key={expense.id} className="hover:bg-rose-50/30 transition-all group">
                     <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                              <Receipt size={18} />
                           </div>
                           <div>
                              <p className="font-bold text-slate-800">{expense.category}</p>
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Ledger Index</span>
                           </div>
                        </div>
                     </td>
                     <td className="px-8 py-6">
                        <p className="text-sm font-medium text-slate-500 line-clamp-1 italic max-w-xs">{expense.description || 'No memo attached'}</p>
                     </td>
                     <td className="px-8 py-6 text-right">
                        <span className="font-mono font-black text-rose-600 text-lg">{formatCurrency(expense.amount)}</span>
                     </td>
                     <td className="px-8 py-6 text-center">
                        <div className="flex flex-col items-center leading-none">
                           <span className="text-[10px] font-black uppercase text-slate-400 mb-1">{new Date(expense.date).toLocaleDateString()}</span>
                           <span className="text-[10px] font-bold text-slate-300">{new Date(expense.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                     </td>
                     <td className="px-8 py-6 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button onClick={() => { setEditingExpense(expense); setIsModalOpen(true); }} className="p-2.5 text-slate-400 hover:text-emerald-500 hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-slate-200">
                              <Edit2 size={16} />
                           </button>
                           {isAdmin && (
                              <button onClick={() => handleDelete(expense.id)} className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-slate-200">
                                 <Trash2 size={16} />
                              </button>
                           )}
                        </div>
                     </td>
                  </tr>
                ))}
             </tbody>
          </table>
          {filtered.length === 0 && (
             <div className="p-32 text-center text-slate-200">
                <Receipt size={64} strokeWidth={1} className="mx-auto mb-6 opacity-30" />
                <p className="text-xl font-black uppercase tracking-widest opacity-50 italic">No operational costs recorded</p>
             </div>
          )}
       </div>

       <AnimatePresence>
        {isModalOpen && (
          <ExpenseModal 
            expense={editingExpense} 
            onClose={() => setIsModalOpen(false)} 
            onSave={handleSave} 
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

function ExpenseModal({ expense, onClose, onSave }: any) {
  const [formData, setFormData] = useState<Partial<Expense>>(expense || {
    category: '',
    amount: 0,
    description: '',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden"
      >
        <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-rose-50/20">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center">
                 <Receipt size={24} />
              </div>
              <div>
                 <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">{expense ? 'Adjust Expense' : 'Log Expense'}</h2>
                 <p className="text-sm text-slate-500 font-medium">Record resource depletion</p>
              </div>
           </div>
           <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-colors text-slate-400 border border-transparent hover:border-slate-200 shadow-sm"><X size={20} /></button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="p-10 space-y-8 font-sans">
           <div className="space-y-6">
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 px-1">Cost Category</label>
                <select 
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all font-bold text-slate-800 uppercase tracking-widest text-sm"
                >
                  <option value="" disabled>Select Logic...</option>
                  <option value="Rent">Rent</option>
                  <option value="Electricity">Electricity</option>
                  <option value="Fuel">Fuel</option>
                  <option value="Salaries">Salaries</option>
                  <option value="Packaging">Packaging</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 px-1">Batch Value</label>
                <div className="relative group">
                  <input 
                    type="number" 
                    required
                    value={formData.amount || ''}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all font-mono font-black text-2xl text-rose-600"
                    placeholder="0.00"
                  />
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 text-rose-300">
                     <DollarSign size={24} />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 px-1">Memo / Sub-details</label>
                <textarea 
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl resize-none font-medium text-slate-700"
                  placeholder="Additional context about this expenditure..."
                />
              </div>
           </div>

           <div className="flex gap-4 pt-4">
             <button type="button" onClick={onClose} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all">Dismiss</button>
             <button type="submit" className="flex-[2] py-5 bg-rose-500 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-rose-500/30 hover:bg-rose-600 transition-all flex items-center justify-center gap-3 active:scale-[0.98]">
                <Save size={18} />
                Confirm Record
             </button>
           </div>
        </form>
      </motion.div>
    </div>
  );
}
