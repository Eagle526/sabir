import React, { useState, useMemo } from 'react';
import { 
  BookOpen, 
  Search, 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Printer, 
  History,
  CheckCircle2,
  Clock,
  Package,
  ChevronRight,
  RefreshCcw,
  BookMarked
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Storage } from '../services/storage';
import { BookBindingJob } from '../types';
import { formatCurrency, generateId, cn } from '../utils';
import ConfirmDialog from '../components/ConfirmDialog';

export default function BookBinding() {
  const [jobs, setJobs] = useState<BookBindingJob[]>(Storage.getBookBindingJobs());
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

  const filtered = useMemo(() => {
    return jobs.filter(j => 
      j.customerName.toLowerCase().includes(search.toLowerCase()) || 
      j.schoolName?.toLowerCase().includes(search.toLowerCase()) ||
      j.jobId.toLowerCase().includes(search.toLowerCase())
    ).reverse();
  }, [jobs, search]);

  const handleUpdateStatus = (jobId: string, status: BookBindingJob['status']) => {
    const updated = jobs.map(j => j.id === jobId ? { ...j, status } : j);
    setJobs(updated);
    Storage.saveBookBindingJobs(updated);
  };

  const handleDelete = (id: string) => {
    if (!isAdmin) {
      showAlert('Access Denied', 'Only Administrators can delete job records.', 'danger');
      return;
    }
    const job = jobs.find(j => j.id === id);
    const jId = job ? job.jobId : 'this job';
    showConfirm(
      'Delete Job Record?',
      `Are you sure you want to delete job record ${jId}? This action cannot be reversed.`,
      () => {
         const updated = jobs.filter(j => j.id !== id);
         setJobs(updated);
         Storage.saveBookBindingJobs(updated);
      },
      'danger'
    );
  };

  const saveJob = (job: Partial<BookBindingJob>) => {
    const newJob: BookBindingJob = {
      id: generateId(),
      jobId: `BJ-${Math.floor(5000 + Math.random() * 5000)}`,
      customerName: job.customerName!,
      schoolName: job.schoolName,
      details: job.details || [],
      totalAmount: job.totalAmount || 0,
      status: 'Received',
      orderDate: new Date().toISOString()
    };
    const updated = [...jobs, newJob];
    setJobs(updated);
    Storage.saveBookBindingJobs(updated);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-8">
       <div className="bg-[#1E293B] p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full -mr-32 -mt-32 blur-3xl" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
             <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-[2rem] bg-emerald-500 text-white flex items-center justify-center shadow-2xl shadow-emerald-500/40 rotate-6">
                   <BookOpen size={40} className="-rotate-6" />
                </div>
                <div>
                   <h2 className="text-4xl font-black tracking-tight mb-1">Binding Department</h2>
                   <p className="text-slate-400 font-medium">Production workflow & institutional order intake</p>
                </div>
             </div>
             <button 
                onClick={() => setIsModalOpen(true)}
                className="px-8 py-5 bg-emerald-500 text-slate-900 rounded-[1.5rem] font-black uppercase tracking-widest text-xs shadow-xl shadow-emerald-500/40 hover:bg-emerald-400 transition-all active:scale-[0.98] flex items-center gap-3"
             >
                <Plus size={20} className="stroke-[3]" />
                Initiate New Job
             </button>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatusCard label="Active Queue" count={jobs.filter(j => j.status === 'Processing').length} color="bg-blue-500" icon={Clock} />
          <StatusCard label="Awaiting Pickup" count={jobs.filter(j => j.status === 'Ready').length} color="bg-amber-500" icon={History} />
          <StatusCard label="Operational Intake" count={jobs.filter(j => j.status === 'Received').length} color="bg-slate-500" icon={RefreshCcw} />
          <StatusCard label="Completed" count={jobs.filter(j => j.status === 'Delivered').length} color="bg-emerald-500" icon={CheckCircle2} />
       </div>

       <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50/50">
             <div className="flex items-center gap-4">
                <div className="relative">
                   <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                   <input 
                     type="text" 
                     value={search}
                     onChange={(e) => setSearch(e.target.value)}
                     placeholder="Search jobs, schools..."
                     className="pl-12 pr-6 py-3.5 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-bold text-slate-800 placeholder:text-slate-300 w-full md:w-80"
                   />
                </div>
             </div>
             <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Registry Logs</span>
                <div className="h-1 w-8 bg-emerald-500 rounded-full" />
             </div>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
             <table className="w-full text-left">
                <thead>
                   <tr className="uppercase tracking-[0.3em] text-[10px] font-black text-slate-400">
                      <th className="px-10 py-6">Job Lifecycle</th>
                      <th className="px-10 py-6">Customer / School</th>
                      <th className="px-10 py-6 text-center">Batch Vol</th>
                      <th className="px-10 py-6">Terminal Status</th>
                      <th className="px-10 py-6 text-right">Value</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-sans">
                   {filtered.map(job => (
                      <tr key={job.id} className="hover:bg-slate-50/80 transition-all group">
                         <td className="px-10 py-8">
                            <div className="flex items-center gap-5">
                               <div className="w-12 h-12 rounded-[1.25rem] bg-slate-100 flex items-center justify-center text-slate-400 group-hover:scale-110 transition-transform duration-500">
                                  <BookMarked size={24} />
                               </div>
                               <div>
                                  <p className="font-black text-slate-800 tracking-tight text-lg">{job.jobId}</p>
                                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{new Date(job.orderDate).toLocaleDateString()}</p>
                               </div>
                            </div>
                         </td>
                         <td className="px-10 py-8">
                            <p className="font-bold text-slate-700">{job.customerName}</p>
                            <p className="text-xs text-slate-400 font-medium">{job.schoolName || 'General Order'}</p>
                         </td>
                         <td className="px-10 py-8 text-center">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-xl font-black text-slate-800 shadow-inner">
                               <Package size={14} className="text-slate-400" />
                               {job.details.reduce((acc, d) => acc + d.bindings, 0)}
                            </div>
                         </td>
                         <td className="px-10 py-8">
                            <select 
                               value={job.status}
                               onChange={(e) => handleUpdateStatus(job.id, e.target.value as any)}
                               className={cn(
                                 "px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest border-2 transition-all cursor-pointer outline-none",
                                 job.status === 'Delivered' ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                                 job.status === 'Ready' ? "bg-amber-50 text-amber-600 border-amber-100" :
                                 job.status === 'Processing' ? "bg-blue-50 text-blue-600 border-blue-100" :
                                 "bg-slate-50 text-slate-600 border-slate-100"
                               )}
                            >
                               <option value="Received">Received</option>
                               <option value="Processing">Processing</option>
                               <option value="Ready">Ready</option>
                               <option value="Delivered">Delivered</option>
                            </select>
                         </td>
                         <td className="px-10 py-8 text-right">
                            <div className="flex items-center justify-end gap-6">
                               <span className="font-mono font-black text-slate-900 text-xl">{formatCurrency(job.totalAmount)}</span>
                               {isAdmin && (
                                 <button 
                                   onClick={() => handleDelete(job.id)}
                                   className="p-3 bg-slate-50 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all border border-transparent hover:border-rose-100 opacity-0 group-hover:opacity-100"
                                 >
                                    <Trash2 size={18} />
                                 </button>
                               )}
                            </div>
                         </td>
                      </tr>
                   ))}
                </tbody>
             </table>
             {filtered.length === 0 && (
                <div className="p-40 text-center text-slate-200">
                   <BookOpen size={80} strokeWidth={1} className="mx-auto mb-8 opacity-20" />
                   <p className="text-2xl font-black uppercase tracking-[0.2em] opacity-40 italic underline decoration-emerald-500/20 underline-offset-8">Production stream is silent</p>
                </div>
             )}
          </div>
       </div>

       <AnimatePresence>
        {isModalOpen && (
          <JobModal 
            onClose={() => setIsModalOpen(false)} 
            onSave={saveJob} 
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

function StatusCard({ label, count, color, icon: Icon }: any) {
  return (
    <div className={cn("p-8 rounded-[2rem] border border-slate-200 bg-white relative group overflow-hidden shadow-sm hover:shadow-lg transition-all")}>
       <div className={cn("absolute bottom-0 right-0 w-24 h-24 translate-x-8 translate-y-8 rounded-full opacity-[0.03] transition-transform duration-700 group-hover:scale-150", color)} />
       <div className="flex items-center justify-between mb-4">
          <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg", color)}>
             <Icon size={24} />
          </div>
          <span className="text-3xl font-black tracking-tighter text-slate-800">{count}</span>
       </div>
       <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{label}</p>
    </div>
  );
}

function JobModal({ onClose, onSave }: any) {
  const [customerName, setCustomerName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [details, setDetails] = useState([{ className: '', booksIn: 0, bindings: 0, price: 50, total: 0 }]);

  const addSet = () => setDetails([...details, { className: '', booksIn: 0, bindings: 0, price: 50, total: 0 }]);
  const updateDetail = (idx: number, field: string, val: any) => {
    const next = [...details];
    (next[idx] as any)[field] = val;
    next[idx].total = next[idx].bindings * next[idx].price;
    setDetails(next);
  };

  const totalAmount = details.reduce((acc, d) => acc + d.total, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/80 backdrop-blur-md">
       <motion.div 
         initial={{ opacity: 0, y: 100, scale: 0.95 }}
         animate={{ opacity: 1, y: 0, scale: 1 }}
         exit={{ opacity: 0, y: 100, scale: 0.95 }}
         className="bg-white w-full max-w-4xl rounded-[3rem] shadow-[0_0_100px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col max-h-[90vh]"
       >
          <div className="p-12 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
             <div>
                <h2 className="text-3xl font-black text-slate-800 tracking-tight leading-none mb-1">Dossier Intake</h2>
                <p className="text-sm text-slate-500 font-medium tracking-wide">Structured order collection for the binding floor</p>
             </div>
             <button onClick={onClose} className="p-4 bg-white hover:bg-slate-100 rounded-3xl text-slate-400 transition-all border border-slate-200 shadow-sm"><X size={24} /></button>
          </div>

          <div className="flex-1 overflow-y-auto p-12 space-y-12 custom-scrollbar">
             <div className="grid grid-cols-2 gap-10">
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1">Customer / Reference</label>
                   <input 
                     type="text" 
                     value={customerName}
                     onChange={(e) => setCustomerName(e.target.value)}
                     className="w-full px-6 py-4.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-bold text-slate-800"
                     placeholder="John Doe / City Library"
                   />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-1">Institutional Entity</label>
                   <input 
                     type="text" 
                     value={schoolName}
                     onChange={(e) => setSchoolName(e.target.value)}
                     className="w-full px-6 py-4.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-bold text-slate-800"
                     placeholder="Bakhshali Public School"
                   />
                </div>
             </div>

             <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                   <h3 className="text-lg font-black text-slate-800 tracking-tight">Production Sets</h3>
                   <button onClick={addSet} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 hover:text-emerald-700 transition-colors">
                      <Plus size={16} className="stroke-[3]" />
                      Add Logic Set
                   </button>
                </div>
                
                <div className="space-y-4">
                   {details.map((d, i) => (
                      <div key={i} className="grid grid-cols-12 gap-4 items-end bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100">
                         <div className="col-span-4 space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Class Target</label>
                            <input type="text" value={d.className} onChange={(e) => updateDetail(i, 'className', e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl font-bold" />
                         </div>
                         <div className="col-span-2 space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 px-1">Books In</label>
                            <input type="number" value={d.booksIn} onChange={(e) => updateDetail(i, 'booksIn', Number(e.target.value))} className="w-full px-4 py-3 border border-slate-200 rounded-xl font-bold text-center" />
                         </div>
                         <div className="col-span-2 space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 px-1">Bindings</label>
                            <input type="number" value={d.bindings} onChange={(e) => updateDetail(i, 'bindings', Number(e.target.value))} className="w-full px-4 py-3 border border-slate-200 rounded-xl font-bold text-center" />
                         </div>
                         <div className="col-span-2 space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 px-1">Rate</label>
                            <input type="number" value={d.price} onChange={(e) => updateDetail(i, 'price', Number(e.target.value))} className="w-full px-4 py-3 border border-slate-200 rounded-xl font-mono font-black text-center text-emerald-600" />
                         </div>
                         <div className="col-span-2 text-right">
                            <p className="text-[10px] font-black text-slate-400 mb-2 invisible">Total</p>
                            <span className="font-mono font-black text-slate-800 tracking-tighter">{formatCurrency(d.total)}</span>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
          </div>

          <div className="p-12 border-t border-slate-100 flex items-center justify-between bg-white bg-slate-50/10">
             <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-1 leading-none">Gross Terminal Value</span>
                <span className="text-4xl font-black text-emerald-600 tracking-tighter leading-none">{formatCurrency(totalAmount)}</span>
             </div>
             <div className="flex gap-4">
                <button onClick={onClose} className="px-10 py-5 bg-slate-100 text-slate-500 rounded-[1.5rem] font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all">Abort Job</button>
                <button 
                   onClick={() => onSave({ customerName, schoolName, details, totalAmount })}
                   className="px-12 py-5 bg-emerald-500 text-slate-900 rounded-[1.5rem] font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-emerald-500/40 hover:bg-emerald-400 transition-all flex items-center gap-3 active:scale-[0.98]"
                >
                   <Save size={18} className="stroke-[3]" />
                   Finalize & Print
                </button>
             </div>
          </div>
       </motion.div>
    </div>
  );
}
