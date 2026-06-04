import React, { useState, useRef } from 'react';
import { 
  Settings as SettingsIcon, 
  Save, 
  Store, 
  MapPin, 
  Phone, 
  Mail, 
  MessageSquare,
  Database,
  Trash2,
  Download,
  Upload,
  RefreshCcw,
  ChevronRight,
  Palette,
  Percent,
  DollarSign,
  Keyboard,
  HardDrive,
  Info
} from 'lucide-react';
import { motion } from 'motion/react';
import { Storage } from '../services/storage';
import { ShopConfig } from '../types';
import ConfirmDialog from '../components/ConfirmDialog';
import { AnimatePresence } from 'motion/react';

const THEME_COLORS = [
  { name: 'Emerald', value: '#10b981' },
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Rose', value: '#f43f5e' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Slate', value: '#475569' },
  { name: 'Violet', value: '#8b5cf6' },
];

export default function Settings() {
  const [config, setConfig] = useState<ShopConfig>(Storage.getShopConfig());
  const [isSaved, setIsSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const storageUsage = parseFloat((JSON.stringify(localStorage).length / 1024 / 1024).toFixed(2));
  const storageLimit = 5; // Appox 5MB for localStorage

  const handleSave = () => {
    Storage.saveShopConfig(config);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
    // Force a minor delay then reload if color changed to apply style
    if (config.primaryColor !== Storage.getShopConfig().primaryColor) {
        window.location.reload();
    }
  };

  const handleBackup = () => {
    const data = {
      items: Storage.getItems(),
      customers: Storage.getCustomers(),
      dealers: Storage.getDealers(),
      sales: Storage.getSales(),
      purchases: Storage.getPurchases(),
      expenses: Storage.getExpenses(),
      config: Storage.getShopConfig(),
      transactions: Storage.getTransactions()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sabir_pos_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        showConfirm(
          'Overwrite Database?',
          'Importing this backup data will completely overwrite your current database. Direct entries will be replaced. Proceed?',
          () => {
            if (data.items) Storage.saveItems(data.items);
            if (data.customers) Storage.saveCustomers(data.customers);
            if (data.dealers) Storage.saveDealers(data.dealers);
            if (data.sales) Storage.saveSales(data.sales);
            if (data.purchases) Storage.savePurchases(data.purchases);
            if (data.expenses) Storage.saveExpenses(data.expenses);
            if (data.config) Storage.saveShopConfig(data.config);
            if (data.transactions) Storage.saveTransactions(data.transactions);
            
            showAlert('Backup Restored', 'Data has been imported successfully! The terminal is rebooting.', 'info');
            setTimeout(() => {
              window.location.reload();
            }, 2500);
          },
          'danger'
        );
      } catch (err) {
        showAlert('Import Failure', 'Invalid backup file format.', 'danger');
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    showConfirm(
      'Factory Reset Terminal?',
      'Are you absolutely sure you want to perform a factory reset? This will wipe ALL stores, transactions, and user metadata completely. This action CANNOT be undone.',
      () => {
        localStorage.clear();
        window.location.reload();
      },
      'danger'
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <SettingsIcon size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">System Settings</h2>
            <p className="text-sm text-slate-500 font-medium italic">Configure shop identity, taxes, and manage data</p>
          </div>
        </div>
        
        <button 
          onClick={handleSave}
          className="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
        >
          <Save size={20} />
          {isSaved ? 'Settings Saved' : 'Save Changes'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Settings Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Shop Identity */}
          <section className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <Store className="text-indigo-500" size={24} />
              <h3 className="text-lg font-black text-slate-800 tracking-tight">Shop Identity & Receipt</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Shop Name</label>
                <div className="relative">
                  <Store size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="text"
                    value={config.name}
                    onChange={(e) => setConfig({ ...config, name: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Shop Address</label>
                <div className="relative">
                  <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="text"
                    value={config.address}
                    onChange={(e) => setConfig({ ...config, address: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Phone</label>
                <div className="relative">
                  <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="text"
                    value={config.phone}
                    onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Email</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="email"
                    value={config.email}
                    onChange={(e) => setConfig({ ...config, email: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Receipt Footer Message</label>
              <div className="relative">
                <MessageSquare size={18} className="absolute left-4 top-4 text-slate-300" />
                <textarea 
                  value={config.message}
                  onChange={(e) => setConfig({ ...config, message: e.target.value })}
                  rows={2}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium text-sm"
                />
              </div>
            </div>
          </section>

          {/* Regional & UI Settings */}
          <section className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <Palette className="text-rose-500" size={24} />
              <h3 className="text-lg font-black text-slate-800 tracking-tight">Localization & Appearance</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Currency Symbol</label>
                <div className="relative">
                  <DollarSign size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="text"
                    value={config.currency}
                    onChange={(e) => setConfig({ ...config, currency: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium"
                    placeholder="Rs, $, etc."
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Default Tax (%)</label>
                <div className="relative">
                  <Percent size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="number"
                    value={config.taxRate}
                    onChange={(e) => setConfig({ ...config, taxRate: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Primary Brand Color</label>
                <div className="flex flex-wrap gap-3">
                  {THEME_COLORS.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => setConfig({ ...config, primaryColor: color.value })}
                      className={`w-12 h-12 rounded-2xl transition-all shadow-md flex items-center justify-center ${
                        config.primaryColor === color.value 
                        ? 'ring-4 ring-slate-200 scale-110 shadow-lg' 
                        : 'hover:scale-105 active:scale-95'
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                    >
                      {config.primaryColor === color.value && <RefreshCcw size={16} className="text-white animate-spin-slow" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Keyboard Shortcuts Reference */}
          <section className="bg-slate-900 p-8 rounded-3xl shadow-xl text-white">
            <div className="flex items-center gap-3 mb-6">
              <Keyboard className="text-emerald-400" size={24} />
              <h3 className="text-lg font-black tracking-tight">POS Keyboard Shortcuts</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: 'F2', action: 'Focus Search / Add Item' },
                { key: 'F9', action: 'Quick Checkout (Full Paid)' },
                { key: 'F10', action: 'Complete Sale & Print' },
                { key: 'ESC', action: 'Close Modal / Cancel' },
                { key: 'CTRL + P', action: 'Direct Print (Print Preview)' },
                { key: 'ALT + S', action: 'Switch Module: Sales' },
              ].map((sc) => (
                <div key={sc.key} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                  <span className="text-xs font-black uppercase tracking-widest text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-md">{sc.key}</span>
                  <span className="text-sm font-medium text-slate-300">{sc.action}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar Settings Column */}
        <div className="space-y-8">
          {/* Data Management */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <Database className="text-emerald-500" size={24} />
              <h3 className="text-lg font-black text-slate-800 tracking-tight">Data Management</h3>
            </div>
            
            <div className="space-y-4">
              <button 
                onClick={handleBackup}
                className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-emerald-50 border border-slate-100 rounded-2xl group transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                    <Download size={20} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-slate-800">Export Backup</p>
                    <p className="text-xs text-slate-400 font-medium">Download JSON snapshot</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-300" />
              </button>

              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".json" 
                onChange={handleImport}
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-2xl group transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-500 group-hover:scale-110 transition-transform">
                    <Upload size={20} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-slate-800">Import Data</p>
                    <p className="text-xs text-slate-400 font-medium">Restore from backup file</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-300" />
              </button>

              <div className="pt-4 mt-4 border-t border-slate-100">
                <button 
                  onClick={handleReset}
                  className="w-full flex items-center justify-between p-4 bg-rose-50 hover:bg-rose-100 border border-rose-100 rounded-2xl group transition-all shadow-sm"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white border border-rose-100 flex items-center justify-center text-rose-500 group-hover:rotate-12 transition-transform">
                      <Trash2 size={20} />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-rose-600">Factory Reset</p>
                      <p className="text-xs text-rose-400 font-medium italic">Wipe all local storage</p>
                    </div>
                  </div>
                  <RefreshCcw size={18} className="text-rose-300" />
                </button>
              </div>
            </div>
          </div>

          {/* System Info */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <Info className="text-slate-400" size={24} />
              <h3 className="text-lg font-black text-slate-800 tracking-tight">System Info</h3>
            </div>

            <div className="space-y-4">
               <div>
                  <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                    <div className="flex items-center gap-1.5">
                      <HardDrive size={12} />
                      <span>Storage Used</span>
                    </div>
                    <span>{storageUsage} / {storageLimit} MB</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-500 rounded-full transition-all duration-1000"
                      style={{ width: `${(storageUsage / storageLimit) * 100}%` }}
                    />
                  </div>
               </div>

               <div className="pt-4 space-y-2">
                  <div className="flex justify-between text-sm py-2 border-b border-slate-50">
                    <span className="text-slate-500 font-medium">App Version</span>
                    <span className="font-black text-slate-800">v3.5.0-LTS</span>
                  </div>
                  <div className="flex justify-between text-sm py-2 border-b border-slate-50">
                    <span className="text-slate-500 font-medium">Engine</span>
                    <span className="font-black text-slate-800 tracking-tighter uppercase">Titan POS v2</span>
                  </div>
                  <div className="flex justify-between text-sm py-2 border-b border-slate-50">
                    <span className="text-slate-500 font-medium">Last Audit</span>
                    <span className="font-black text-slate-800">10 May 2026</span>
                  </div>
               </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-8 rounded-3xl shadow-xl text-white">
            <h4 className="text-lg font-black mb-2 tracking-tight">Professional Support</h4>
            <p className="text-slate-400 text-sm font-medium italic mb-6">Unlock cloud syncing, multi-store management, and advanced analytics.</p>
            <button className="w-full py-3 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl font-bold transition-all text-xs uppercase tracking-widest">
               Upgrade to Enterprise
            </button>
          </div>
        </div>
      </div>
      <AnimatePresence>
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
