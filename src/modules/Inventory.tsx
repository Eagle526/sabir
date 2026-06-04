import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit2, 
  Trash2, 
  X, 
  Save, 
  Package, 
  AlertCircle,
  MoreVertical,
  ChevronRight
} from 'lucide-react';
import { Storage } from '../services/storage';
import { Item } from '../types';
import { formatCurrency, generateId, cn } from '../utils';
import { fuzzyMatch, getSearchTokens, HighlightMatches } from '../utils/search';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Inventory() {
  const [items, setItems] = useState<Item[]>(Storage.getItems());
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);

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

  const filteredItems = useMemo(() => {
    const tokens = getSearchTokens(search);
    return items.filter(item => 
      fuzzyMatch(item.name, tokens) || 
      fuzzyMatch(item.code, tokens) ||
      fuzzyMatch(item.category, tokens)
    );
  }, [items, search]);

  const handleDelete = (id: string) => {
    if (!isAdmin) {
      showAlert('Access Denied', 'Only Administrators can delete inventory items.', 'danger');
      return;
    }
    const item = items.find(i => i.id === id);
    const itemName = item ? item.name : 'this item';
    showConfirm(
      'Delete Inventory Item?',
      `Are you sure you want to delete ${itemName}? This will permanently remove the item from stock registry.`,
      () => {
        const updated = items.filter(i => i.id !== id);
        setItems(updated);
        Storage.saveItems(updated);
      },
      'danger'
    );
  };

  const handleSave = (item: Partial<Item>) => {
    let updated;
    if (editingItem) {
      updated = items.map(i => i.id === editingItem.id ? { ...i, ...item } as Item : i);
    } else {
      const newItem: Item = {
        id: generateId(),
        code: item.code || `KB-${Math.floor(1000 + Math.random() * 9000)}`,
        name: item.name || '',
        category: item.category || 'General',
        retailPrice: item.retailPrice || 0,
        wholesalePrice: item.wholesalePrice || 0,
        buyingPrice: item.buyingPrice || 0,
        stock: item.stock || 0,
        minStock: item.minStock || 5,
      };
      updated = [...items, newItem];
    }
    setItems(updated);
    Storage.saveItems(updated);
    setIsModalOpen(false);
    setEditingItem(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-emerald-500 transition-colors">
            <Search size={18} />
          </div>
          <input 
            type="text" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items, categories, codes..."
            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium shadow-sm"
          />
        </div>
        
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-600 font-bold text-sm shadow-sm hover:bg-slate-50 transition-all">
            <Filter size={18} />
            Filter
          </button>
          <button 
            onClick={() => { setEditingItem(null); setIsModalOpen(true); }}
            className="flex items-center gap-2 px-5 py-3 bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 active:scale-[0.98] transition-all"
          >
            <Plus size={18} />
            New Item
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200 uppercase tracking-widest text-[11px] font-black text-slate-400">
                <th className="px-6 py-4">Item Details</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Pricing</th>
                <th className="px-6 py-4 text-center">Stock Level</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                        <Package size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">
                          <HighlightMatches text={item.name} query={search} />
                        </p>
                        <p className="text-xs font-mono font-bold text-slate-400 uppercase">
                          <HighlightMatches text={item.code} query={search} />
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider bg-blue-50 text-blue-600 border border-blue-100">
                      <HighlightMatches text={item.category} query={search} />
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex justify-between items-center w-32">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Retail:</span>
                        <span className="text-sm font-black text-emerald-600">{formatCurrency(item.retailPrice)}</span>
                      </div>
                      <div className="flex justify-between items-center w-32">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Whole:</span>
                        <span className="text-sm font-black text-blue-600">{formatCurrency(item.wholesalePrice)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-center">
                       <div className="flex items-center gap-2 mb-1.5">
                          <span className={cn(
                            "text-lg font-black tracking-tight",
                            item.stock <= item.minStock ? "text-rose-600 underline decoration-rose-500/30 underline-offset-4" : "text-slate-800"
                          )}>
                            {item.stock}
                          </span>
                          <span className="text-slate-300">/</span>
                          <span className="text-xs font-bold text-slate-400">{item.minStock}</span>
                       </div>
                       <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={cn(
                              "h-full rounded-full transition-all duration-1000",
                              item.stock <= item.minStock ? "bg-rose-500" : "bg-emerald-500"
                            )}
                            style={{ width: `${Math.min(100, (item.stock / (item.minStock * 4)) * 100)}%` }}
                          />
                       </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => { setEditingItem(item); setIsModalOpen(true); }}
                        className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                      >
                        <Edit2 size={16} />
                      </button>
                      {isAdmin && (
                        <button 
                          onClick={() => handleDelete(item.id)}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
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
          {filteredItems.length === 0 && (
            <div className="p-20 text-center text-slate-300">
               <Package size={48} className="mx-auto mb-4 opacity-20" />
               <p className="text-lg font-medium">No items found matching your search</p>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <ItemModal 
            item={editingItem} 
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

function ItemModal({ item, onClose, onSave }: any) {
  const [formData, setFormData] = useState<Partial<Item>>(item || {
    name: '',
    category: '',
    code: '',
    retailPrice: 0,
    wholesalePrice: 0,
    buyingPrice: 0,
    stock: 0,
    minStock: 5,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden shadow-emerald-900/10"
      >
        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">{item ? 'Update Item Entry' : 'New Inventory Item'}</h2>
            <p className="text-sm text-slate-500 font-medium">Register a new product to your system</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="p-8 space-y-8">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Item Name</label>
                <input 
                  autoFocus
                  type="text" 
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-emerald-500/20 font-bold text-slate-800"
                  placeholder="e.g. A4 Paper Pack"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Category</label>
                <input 
                  type="text" 
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-emerald-500/20 font-bold text-slate-800"
                  placeholder="Stationery"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">KB Code</label>
                <input 
                  type="text" 
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-emerald-500/20 font-mono font-bold text-slate-800 uppercase"
                  placeholder="AUTO-GEN"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Min. Stock Level</label>
                <input 
                  type="number" 
                  value={formData.minStock}
                  onChange={(e) => setFormData({ ...formData, minStock: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-emerald-500/20 font-bold text-slate-800"
                />
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Retail Price</label>
                <input 
                  type="number" 
                  required
                  value={formData.retailPrice}
                  onChange={(e) => setFormData({ ...formData, retailPrice: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-emerald-50 border border-emerald-100 rounded-xl focus:ring-emerald-500/20 font-mono font-black text-emerald-700"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Wholesale Price</label>
                <input 
                  type="number" 
                  required
                  value={formData.wholesalePrice}
                  onChange={(e) => setFormData({ ...formData, wholesalePrice: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl focus:ring-blue-500/20 font-mono font-black text-blue-700"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Buying Price</label>
                <input 
                  type="number" 
                  required
                  value={formData.buyingPrice}
                  onChange={(e) => setFormData({ ...formData, buyingPrice: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-emerald-500/20 font-mono font-black text-slate-700"
                />
              </div>
           </div>

           <div className="flex justify-end gap-3 pt-4">
             <button 
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all uppercase tracking-wider text-xs"
             >
               Cancel
             </button>
             <button 
                type="submit"
                className="px-8 py-3 bg-emerald-500 text-white rounded-xl font-black shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 active:scale-[0.98] transition-all uppercase tracking-wider text-xs flex items-center gap-2"
             >
               <Save size={16} />
               {item ? 'Update Ledger' : 'Create Item'}
             </button>
           </div>
        </form>
      </motion.div>
    </div>
  );
}
