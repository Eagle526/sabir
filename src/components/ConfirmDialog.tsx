import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'danger' | 'warning' | 'info';
  isAlert?: boolean;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  type = 'danger',
  isAlert = false
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  const typeConfig = {
    danger: {
      iconBg: 'bg-rose-50 text-rose-500 border border-rose-100',
      btnBg: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/10 hover:shadow-rose-600/20 shadow-lg',
    },
    warning: {
      iconBg: 'bg-amber-50 text-amber-500 border border-amber-100',
      btnBg: 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/10 hover:shadow-amber-500/20 shadow-lg',
    },
    info: {
      iconBg: 'bg-indigo-50 text-indigo-500 border border-indigo-100',
      btnBg: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/10 hover:shadow-indigo-600/20 shadow-lg',
    }
  };

  const colors = typeConfig[type] || typeConfig.danger;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white w-full max-w-md rounded-3xl border border-slate-200 shadow-2xl overflow-hidden font-sans"
        >
          <div className="p-8 flex flex-col items-center text-center">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-5 ${colors.iconBg}`}>
              <AlertTriangle size={28} />
            </div>
            
            <h3 className="text-xl font-bold text-slate-850 tracking-tight mb-2 leading-tight">
              {title}
            </h3>
            
            <p className="text-slate-500 font-medium text-sm leading-relaxed max-w-sm whitespace-pre-wrap">
              {message}
            </p>
          </div>

          <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
            {!isAlert && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-3.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-bold uppercase tracking-wider text-xs shadow-sm transition-all"
              >
                {cancelText}
              </button>
            )}
            <button
              type="button"
              onClick={onConfirm}
              className={`flex-1 py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs transition-all ${colors.btnBg}`}
            >
              {isAlert ? 'OK' : confirmText}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
