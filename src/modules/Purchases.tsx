import React, { useState, useMemo } from 'react';
import { 
  Truck, 
  Search, 
  Plus, 
  Save, 
  Package, 
  Calendar,
  DollarSign,
  Briefcase,
  X,
  History,
  TrendingDown,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Storage } from '../services/storage';
import { Purchase, Dealer, Item, Transaction } from '../types';
import { formatCurrency, generateId, cn } from '../utils';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Purchases() {
  const dealers = Storage.getDealers();
  const items = Storage.getItems();
  const [purchases, setPurchases] = useState<Purchase[]>(Storage.getPurchases());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');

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

  const handleDeletePurchase = (id: string) => {
    if (!isAdmin) {
      showAlert('Access Denied', 'Only Administrators can remove purchase records.', 'danger');
      return;
    }
    const purchase = purchases.find(p => p.id === id);
    if (!purchase) return;

    showConfirm(
      'Delete Purchase Record?',
      `Are you sure you want to delete this purchase record? This will reverse the stock increase (-${purchase.quantity}) and reduce the supplier's outstanding balance (-${formatCurrency(purchase.totalCost)}).`,
      () => {
        // 1. Remove purchase record
        const updatedPurchases = purchases.filter(p => p.id !== id);
        setPurchases(updatedPurchases);
        Storage.savePurchases(updatedPurchases);

        // 2. Revert item stock
        const updatedItems = items.map(item => {
          if (item.id === purchase.itemId) {
            return {
              ...item,
              stock: Math.max(0, item.stock - purchase.quantity)
            };
          }
          return item;
        });
        Storage.saveItems(updatedItems);

        // 3. Revert dealer amountOwed
        const updatedDealers = dealers.map(dealer => {
          if (dealer.id === purchase.dealerId) {
            return {
              ...dealer,
              amountOwed: Math.max(0, (dealer.amountOwed || 0) - purchase.totalCost)
            };
          }
          return dealer;
        });
        Storage.saveDealers(updatedDealers);

        // 4. Clean up corresponding transaction
        const transactions = Storage.getTransactions().filter(t => 
          !(t.partyType === 'Dealer' && t.partyId === purchase.dealerId && t.type === 'Purchase' && t.amount === purchase.totalCost)
        );
        Storage.saveTransactions(transactions);
      },
      'danger'
    );
  };

  const filtered = useMemo(() => {
    return purchases.filter(p => {
      const dealer = dealers.find(d => d.id === p.dealerId);
      const item = items.find(i => i.id === p.itemId);
      const searchStr = search.toLowerCase();
      return (
        dealer?.name.toLowerCase().includes(searchStr) ||
        item?.name.toLowerCase().includes(searchStr) ||
        item?.code.toLowerCase().includes(searchStr)
      );
    }).reverse();
  }, [purchases, dealers, items, search]);

  const handleSavePurchase = (p: Partial<Purchase>) => {
    const newPurchase: Purchase = {
      id: generateId(),
      dealerId: p.dealerId!,
      itemId: p.itemId!,
      date: new Date().toISOString(),
      quantity: p.quantity!,
      unitPrice: p.unitPrice!,
      totalCost: p.quantity! * p.unitPrice!
    };

    // Update Purchase History
    const updatedPurchases = [...purchases, newPurchase];
    setPurchases(updatedPurchases);
    Storage.savePurchases(updatedPurchases);

    // Update Item Stock & Buying Price
    const updatedItems = items.map(item => {
      if (item.id === p.itemId) {
        return { 
          ...item, 
          stock: item.stock + p.quantity!,
          buyingPrice: p.unitPrice! // Update buying price to latest
        };
      }
      return item;
    });
    Storage.saveItems(updatedItems);

    // Update Dealer Amount Owed
    const updatedDealers = dealers.map(dealer => {
      if (dealer.id === p.dealerId) {
        const newBalance = (dealer.amountOwed || 0) + newPurchase.totalCost;
        
        // Record Transaction
        const transactions = Storage.getTransactions();
        const newTransaction: Transaction = {
          id: generateId(),
          date: newPurchase.date,
          partyType: 'Dealer',
          partyId: dealer.id,
          type: 'Purchase',
          description: `Sourced ${p.quantity}x ${items.find(i => i.id === p.itemId)?.name}`,
          amount: newPurchase.totalCost,
          balanceAfter: newBalance
        };
        Storage.saveTransactions([newTransaction, ...transactions]); // Latest first
        
        return { ...dealer, amountOwed: newBalance };
      }
      return dealer;
    });
    Storage.saveDealers(updatedDealers);

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="header-card bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16" />
        <div className="flex items-center gap-6 relative">
          <div className="w-16 h-16 rounded-[1.25rem] bg-indigo-600 text-white flex items-center justify-center shadow-2xl shadow-indigo-600/30">
            <Briefcase size={32} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Stock Replenishment</h2>
            <p className="text-sm text-slate-500 font-medium">Record and track inventory procurement cycles</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto relative">
          <div className="relative flex-1 md:w-80">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold" />
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by dealer or product..."
              className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-800 placeholder:text-slate-400"
            />
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-wider text-xs shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 active:scale-[0.98] transition-all flex items-center gap-3 whitespace-nowrap"
          >
            <Plus size={20} />
            Record Purchase
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex items-center justify-between">
           <div className="flex items-center gap-3">
              <History size={18} className="text-slate-400" />
              <h3 className="text-lg font-black text-slate-800 tracking-tight">Procurement History</h3>
           </div>
           <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Chronological Logs</span>
           </div>
        </div>
        
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 uppercase tracking-[0.2em] text-[10px] font-black text-slate-400">
                <th className="px-8 py-5">Product Logic</th>
                <th className="px-8 py-5">Dealer Base</th>
                <th className="px-8 py-5 text-center">Batch Vol</th>
                <th className="px-8 py-5 text-right">Unit Rate</th>
                <th className="px-8 py-5 text-right">Gross Cycle</th>
                <th className="px-8 py-5 text-center">Timestamp</th>
                {isAdmin && <th className="px-8 py-5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(p => {
                const item = items.find(i => i.id === p.itemId);
                const dealer = dealers.find(d => d.id === p.dealerId);
                return (
                  <tr key={p.id} className="hover:bg-indigo-50/30 transition-all group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center">
                          <Package size={18} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{item?.name || 'Unknown'}</p>
                          <p className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest">{item?.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-bold text-slate-600">{dealer?.name || 'Unknown'}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{dealer?.address}</p>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className="px-3 py-1 bg-slate-100 rounded-lg font-black text-slate-700">{p.quantity}</span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <span className="font-mono font-bold text-slate-500">{formatCurrency(p.unitPrice)}</span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <span className="font-mono font-black text-slate-800 text-lg">{formatCurrency(p.totalCost)}</span>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <div className="inline-flex flex-col items-center leading-none">
                         <span className="text-[10px] font-black uppercase text-slate-400 mb-1">{new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                         <span className="text-[10px] font-bold text-slate-300">{new Date(p.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </td>
                    {isAdmin && (
                      <td className="px-8 py-6 text-right">
                        <button 
                          onClick={() => handleDeletePurchase(p.id)}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Delete Purchase"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
             <div className="p-32 text-center text-slate-200">
                <Truck size={64} strokeWidth={1} className="mx-auto mb-6 opacity-30" />
                <p className="text-xl font-black uppercase tracking-widest opacity-50 italic">No replenishment logs found</p>
             </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <PurchaseModal 
            onClose={() => setIsModalOpen(false)} 
            onSave={handleSavePurchase} 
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

function PurchaseModal({ onClose, onSave }: any) {
  const dealers = Storage.getDealers();
  const items = Storage.getItems();
  const [itemSearch, setItemSearch] = useState('');
  const [showItemResults, setShowItemResults] = useState(false);
  
  const [formData, setFormData] = useState({
    dealerId: dealers[0]?.id || '',
    itemId: '',
    quantity: 1,
    unitPrice: 0,
  });

  const selectedItem = useMemo(() => items.find(i => i.id === formData.itemId), [items, formData.itemId]);

  const filteredItems = useMemo(() => {
    if (!itemSearch.trim()) return [];
    return items.filter(i => 
      i.name.toLowerCase().includes(itemSearch.toLowerCase()) || 
      i.code.toLowerCase().includes(itemSearch.toLowerCase())
    ).slice(0, 5);
  }, [items, itemSearch]);

  const handleSelectItem = (item: Item) => {
    setFormData({ ...formData, itemId: item.id, unitPrice: item.buyingPrice || 0 });
    setItemSearch(item.name);
    setShowItemResults(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden"
      >
        <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-indigo-50/30">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center">
              <Plus size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">Log Purchase</h2>
              <p className="text-sm text-slate-500 font-medium">Record incoming batch from supplier</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white rounded-2xl text-slate-400 shadow-sm border border-transparent hover:border-slate-200 transition-all"><X size={20} /></button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); if (formData.itemId) onSave(formData); }} className="p-10 space-y-8">
           <div className="space-y-6">
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 px-1">Source Dealer</label>
                <select 
                  required
                  value={formData.dealerId}
                  onChange={(e) => setFormData({ ...formData, dealerId: e.target.value })}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-800"
                >
                  <option value="" disabled>Select Dealer...</option>
                  {dealers.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 relative">
                <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 px-1">Product Logic</label>
                <div className="relative">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text"
                    required={!formData.itemId}
                    placeholder="Search Product by Name or Code..."
                    value={itemSearch}
                    onChange={(e) => {
                      setItemSearch(e.target.value);
                      setShowItemResults(true);
                      if (formData.itemId) setFormData({ ...formData, itemId: '' });
                    }}
                    onFocus={() => setShowItemResults(true)}
                    className={cn(
                      "w-full pl-14 pr-5 py-4 bg-slate-50 border transition-all font-bold text-slate-800 rounded-2xl",
                      formData.itemId ? "border-emerald-200 bg-emerald-50/30" : "border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                    )}
                  />
                  {formData.itemId && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                       <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500 text-white px-2 py-0.5 rounded-md">Selected</span>
                       <button 
                        type="button" 
                        onClick={() => { setFormData({ ...formData, itemId: '' }); setItemSearch(''); }}
                        className="p-1 hover:bg-emerald-100 rounded-full text-emerald-500"
                       >
                         <X size={14} />
                       </button>
                    </div>
                  )}
                </div>

                <AnimatePresence>
                  {showItemResults && filteredItems.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl z-20 overflow-hidden"
                    >
                      {filteredItems.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectItem(item)}
                          className="w-full px-6 py-3 text-left hover:bg-slate-50 flex items-center justify-between group"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{item.name}</p>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.code}</p>
                          </div>
                          <div className="text-right">
                             <p className="text-xs font-black text-emerald-600 italic">Stock: {item.stock}</p>
                          </div>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-50">
                 <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 px-1">Quantity</label>
                    <input 
                      type="number" 
                      required
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-black text-lg text-slate-800 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none"
                    />
                 </div>
                 <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 px-1">Rate (Unit)</label>
                    <input 
                      type="number" 
                      required
                      value={formData.unitPrice}
                      onChange={(e) => setFormData({ ...formData, unitPrice: Number(e.target.value) })}
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-mono font-black text-lg text-indigo-700 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none"
                    />
                 </div>
              </div>

              <div className="bg-indigo-50/50 p-6 rounded-3xl border border-indigo-100/50 flex items-center justify-between">
                 <p className="text-xs font-black uppercase tracking-widest text-indigo-400">Gross Cycle Cost</p>
                 <p className="text-2xl font-black text-indigo-700 tracking-tighter">{formatCurrency(formData.quantity * formData.unitPrice)}</p>
              </div>
           </div>

           <div className="flex gap-4 pt-4">
             <button type="button" onClick={onClose} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all">Abort Log</button>
             <button 
              type="submit" 
              disabled={!formData.itemId}
              className={cn(
                "flex-[2] py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-3",
                formData.itemId 
                ? "bg-indigo-600 text-white shadow-indigo-600/30 hover:bg-indigo-700" 
                : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
              )}
             >
                <Save size={18} />
                Finalize Entry
             </button>
           </div>
        </form>
      </motion.div>
    </div>
  );
}
