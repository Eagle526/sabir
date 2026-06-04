import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Save, DollarSign, Calendar, MessageSquare, User, Truck } from 'lucide-react';
import { Storage } from '../services/storage';
import { formatCurrency, cn } from '../utils';

interface PaymentModalProps {
  partyType: 'Customer' | 'Dealer';
  party: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PaymentModal({ partyType, party, onClose, onSuccess }: PaymentModalProps) {
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const type = partyType === 'Customer' ? 'Payment Received' : 'Payment Paid';
  const currentBalance = partyType === 'Customer' ? party.balance : party.amountOwed;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;

    setIsSubmitting(true);
    try {
      Storage.recordLedgerPayment(
        partyType,
        party.id,
        amount,
        type,
        description || `${type} from ${party.name}`
      );
      onSuccess();
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden"
      >
        <div className={cn(
          "p-8 border-b border-slate-100 flex items-center justify-between",
          partyType === 'Customer' ? "bg-amber-50/50" : "bg-indigo-50/50"
        )}>
          <div className="flex items-center gap-4">
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg",
              partyType === 'Customer' ? "bg-amber-500 shadow-amber-500/20" : "bg-indigo-500 shadow-indigo-500/20"
            )}>
              {partyType === 'Customer' ? <User size={24} className="text-white" /> : <Truck size={24} className="text-white" />}
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-800 tracking-tight">Record Payment</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Financial Entry</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full text-slate-400 border border-transparent hover:border-slate-200 transition-all">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Current Balance</p>
              <p className="text-sm font-bold text-slate-800">{party.name}</p>
            </div>
            <div className="text-right">
              <p className={cn(
                "text-lg font-black tracking-tight",
                currentBalance > 0 ? "text-rose-600" : "text-emerald-600"
              )}>
                {formatCurrency(currentBalance)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-slate-400 px-1">Payment Amount</label>
            <div className="relative">
              <input 
                autoFocus
                required
                type="number" 
                step="0.01"
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-mono text-xl font-black text-emerald-700"
                placeholder="0.00"
              />
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500">
                <DollarSign size={24} />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-slate-400 px-1">Description / Notes</label>
            <div className="relative">
              <textarea 
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-slate-500/10 focus:border-slate-400 transition-all font-medium text-slate-700 resize-none"
                placeholder={description || `Payment of ${formatCurrency(amount || 0)}`}
              />
              <div className="absolute left-4 top-6 text-slate-300">
                <MessageSquare size={20} />
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <button 
              type="button" 
              onClick={onClose} 
              className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all"
            >
              Discard
            </button>
            <button 
              type="submit" 
              disabled={isSubmitting || amount <= 0}
              className={cn(
                "flex-[2] py-4 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2",
                partyType === 'Customer' ? "bg-amber-500 shadow-amber-500/20 hover:bg-amber-600" : "bg-indigo-600 shadow-indigo-600/20 hover:bg-indigo-700",
                (isSubmitting || amount <= 0) && "opacity-50 cursor-not-allowed"
              )}
            >
              <Save size={18} />
              {isSubmitting ? 'Recording...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
