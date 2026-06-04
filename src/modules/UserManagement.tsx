import React, { useState } from 'react';
import { 
  UserCircle, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  ShieldCheck, 
  Shield, 
  X, 
  Save, 
  Mail, 
  Phone,
  LayoutGrid
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Storage } from '../services/storage';
import { User, Role } from '../types';
import { generateId, cn } from '../utils';
import ConfirmDialog from '../components/ConfirmDialog';

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>(Storage.getUsers());
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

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

  const filtered = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    (u.email && u.email.toLowerCase().includes(search.toLowerCase())) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = (u: Partial<User>) => {
    let updated;
    if (editingUser) {
      updated = users.map(item => item.id === editingUser.id ? { ...item, ...u } as User : item);
    } else {
      updated = [...users, { ...u, id: generateId(), password: u.password || '1234' } as User];
    }
    setUsers(updated);
    Storage.saveUsers(updated);
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const handleDelete = (id: string) => {
    if (id === '1' || users.find(u => u.id === id)?.role === 'Admin') {
       showAlert('Security Violation', 'Primary Admin nodes cannot be deleted from this terminal.', 'danger');
       return;
    }
    const targetUser = users.find(u => u.id === id);
    const userName = targetUser ? targetUser.name : 'this user';
    showConfirm(
      'Decommission Access?',
      `Are you sure you want to decommission access for ${userName}?`,
      () => {
         const updated = users.filter(u => u.id !== id);
         setUsers(updated);
         Storage.saveUsers(updated);
      },
      'danger'
    );
  };

  return (
    <div className="space-y-8">
       <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-6">
             <div className="w-16 h-16 rounded-[1.5rem] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <UserCircle size={32} />
             </div>
             <div>
                <h2 className="text-3xl font-black text-slate-800 tracking-tight leading-none mb-1">Human Resources</h2>
                <p className="text-sm text-slate-500 font-medium">User access control and privilege delegation</p>
             </div>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
             <div className="relative flex-1 md:w-80 font-sans">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by name, role or email..."
                  className="w-full pl-12 pr-6 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-bold text-slate-800"
                />
             </div>
             <button 
                onClick={() => { setEditingUser(null); setIsModalOpen(true); }}
                className="px-6 py-4 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-emerald-500/20 hover:bg-emerald-600 transition-all active:scale-[0.98] flex items-center gap-3 whitespace-nowrap"
             >
                <Plus size={20} className="stroke-[3]" />
                Enlist User
             </button>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {filtered.map(user => (
             <motion.div 
               layout
               key={user.id}
               className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden"
             >
                <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform duration-700 pointer-events-none" />
                
                <div className="flex justify-between items-start mb-8 relative">
                   <div className="w-16 h-16 rounded-[1.5rem] bg-slate-100 flex items-center justify-center text-2xl font-black text-slate-400 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500 shadow-inner">
                      {user.name[0]}
                   </div>
                   <div className={cn(
                     "px-3 py-1.5 rounded-xl font-black text-[9px] uppercase tracking-[0.2em] flex items-center gap-1.5",
                     user.role === 'Admin' ? "bg-indigo-50 text-indigo-600" : "bg-emerald-50 text-emerald-600"
                   )}>
                      {user.role === 'Admin' ? <ShieldCheck size={12} /> : <Shield size={12} />}
                      {user.role}
                   </div>
                </div>

                <div className="space-y-4 mb-8">
                   <h3 className="text-xl font-black text-slate-800 leading-none h-6 truncate">{user.name}</h3>
                   <div className="space-y-2">
                      <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
                         <Mail size={14} className="text-slate-300" />
                         {user.email}
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
                         <Phone size={14} className="text-slate-300" />
                         {user.phone}
                      </div>
                   </div>
                </div>

                <div className="pt-6 border-t border-slate-50 flex items-center justify-between">
                   <div className="flex flex-col">
                      <span className="text-[9px] font-black uppercase text-slate-300 tracking-widest">ID Logic</span>
                      <span className="text-xs font-bold text-slate-400">USR-{user.id.slice(0, 4)}</span>
                   </div>
                   <div className="flex gap-2">
                      <button 
                        onClick={() => { setEditingUser(user); setIsModalOpen(true); }}
                        className="p-3 bg-slate-50 text-slate-400 hover:text-indigo-600 rounded-2xl hover:bg-white hover:border-slate-200 transition-all shadow-sm"
                      >
                         <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(user.id)}
                        className="p-3 bg-slate-50 text-slate-400 hover:text-rose-500 rounded-2xl hover:bg-white hover:border-slate-200 transition-all shadow-sm"
                      >
                         <Trash2 size={16} />
                      </button>
                   </div>
                </div>
             </motion.div>
          ))}
       </div>

       <AnimatePresence>
        {isModalOpen && (
          <UserModal 
            user={editingUser} 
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

function UserModal({ user, onClose, onSave }: any) {
  const [formData, setFormData] = useState<Partial<User>>(user || {
    name: '',
    email: '',
    phone: '',
    role: 'Cashier',
    password: '',
    dob: '',
    gender: 'Male'
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden font-sans"
      >
        <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-emerald-50/20">
           <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-[1.5rem] bg-emerald-500 text-white flex items-center justify-center shadow-xl shadow-emerald-500/20">
                 <Plus size={28} />
              </div>
              <div>
                 <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">{user ? 'Refine Personnel' : 'Enlist Personnel'}</h2>
                 <p className="text-sm text-slate-500 font-medium tracking-wide">Update access privileges and profile nodes</p>
              </div>
           </div>
           <button onClick={onClose} className="p-4 bg-white hover:bg-slate-50 rounded-3xl text-slate-400 transition-all border border-slate-200 shadow-sm"><X size={20} /></button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="p-10 space-y-8">
           <div className="grid grid-cols-2 gap-8">
              <div className="space-y-1.5">
                 <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1">Full Identity</label>
                 <input 
                   required
                   autoFocus
                   type="text" 
                   value={formData.name}
                   onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                   className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800"
                 />
              </div>
              <div className="space-y-1.5">
                 <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1">Primary Email</label>
                 <input 
                   required
                   type="email" 
                   value={formData.email}
                   onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                   className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800"
                 />
              </div>
              <div className="space-y-1.5 font-sans">
                 <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1">Node Password</label>
                 <input 
                   type="password" 
                   value={formData.password}
                   onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                   placeholder="••••••••"
                   className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800"
                 />
              </div>
              <div className="space-y-1.5">
                 <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1">Access Tier</label>
                 <select 
                   value={formData.role}
                   onChange={(e) => setFormData({ ...formData, role: e.target.value as Role })}
                   className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-black text-slate-800 uppercase tracking-widest text-xs outline-none"
                 >
                    <option value="Cashier">Cashier</option>
                    <option value="Admin">Admin</option>
                 </select>
              </div>
              <div className="space-y-1.5">
                 <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1">Contact Phone</label>
                 <input 
                   type="text" 
                   value={formData.phone}
                   onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                   className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl"
                 />
              </div>
              <div className="space-y-1.5">
                 <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1">Gender Node</label>
                 <div className="flex items-center p-1 bg-slate-100 rounded-2xl">
                    {['Male', 'Female', 'Other'].map(g => (
                      <button 
                        key={g} 
                        type="button"
                        onClick={() => setFormData({ ...formData, gender: g as any })}
                        className={cn(
                          "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                          formData.gender === g ? "bg-white text-emerald-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                         {g}
                      </button>
                    ))}
                 </div>
              </div>
           </div>

           <div className="flex gap-4 pt-4 font-sans">
             <button type="button" onClick={onClose} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all">Dismiss</button>
             <button type="submit" className="flex-[2] py-5 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-emerald-500/30 hover:bg-emerald-600 transition-all flex items-center justify-center gap-3 active:scale-[0.98]">
                <Save size={18} />
                Finalize Entry
             </button>
           </div>
        </form>
      </motion.div>
    </div>
  );
}
