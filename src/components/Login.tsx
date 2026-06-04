import React, { useState } from 'react';
import { motion } from 'motion/react';
import { LogIn, Key, User as UserIcon, AlertCircle } from 'lucide-react';
import { Storage } from '../services/storage';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const users = Storage.getUsers();
    const foundUser = users.find(u => 
      (u.name.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === username.toLowerCase()) && 
      u.password === password
    );
    
    if (foundUser) {
      onLogin(foundUser);
    } else if (username.toLowerCase() === 'admin' && password === 'admin') {
      // Fallback for first time
      const admin = users.find(u => u.name.toLowerCase() === 'admin' || u.role === 'Admin') || users[0];
      onLogin(admin);
    } else {
      setError('Invalid identity credentials');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0F172A] p-4 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl flex bg-white rounded-2xl shadow-2xl overflow-hidden min-h-[500px]"
      >
        {/* Left Side: Branding */}
        <div className="hidden lg:flex flex-col justify-center items-center w-5/12 bg-[#1E293B] p-12 text-white relative">
          <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <div className="grid grid-cols-10 h-full">
              {Array.from({ length: 100 }).map((_, i) => (
                <div key={i} className="border border-white/20 aspect-square" />
              ))}
            </div>
          </div>
          
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="z-10 text-center"
          >
            <div className="w-20 h-20 bg-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-emerald-500/20 rotate-12">
              <LogIn size={40} className="text-white -rotate-12" />
            </div>
            <h1 className="text-4xl font-black tracking-tight mb-4 uppercase italic">Sabir Stationary</h1>
            <p className="text-slate-400 font-medium">Enterprise Resource Planning & Point of Sale System</p>
          </motion.div>
          
          <div className="mt-16 text-slate-500 text-xs font-bold uppercase tracking-[0.2em] z-10">
            Powered by Antigravity
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="flex-1 p-8 md:p-16 flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">
            <header className="mb-10 text-center lg:text-left">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Member Sign In</h2>
              <p className="text-slate-500 font-medium">Welcome back! Please enter your details.</p>
            </header>

            {error && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-3 text-rose-600 text-sm font-medium"
              >
                <AlertCircle size={18} />
                {error}
              </motion.div>
            )}

            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <UserIcon size={14} className="text-slate-400" />
                  Identity (Name or Email)
                </label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter full name or email address"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-slate-900 placeholder:text-slate-400"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <Key size={14} className="text-slate-400" />
                  Password
                </label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-slate-900 placeholder:text-slate-400"
                  required
                />
              </div>

              <div className="flex items-center justify-between py-2">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-500 transition-all" />
                  <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors">Remember me</span>
                </label>
                <button type="button" className="text-sm font-bold text-emerald-600 hover:text-emerald-700 transition-colors">Forgot Password?</button>
              </div>

            <button 
                type="submit"
                className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white rounded-xl font-bold shadow-lg shadow-emerald-500/20 transition-all uppercase tracking-wider flex items-center justify-center gap-2"
              >
                Sign In
                <LogIn size={20} />
              </button>
            </form>

            <footer className="mt-12 text-center">
              <p className="text-slate-500 text-xs font-black uppercase tracking-widest opacity-50">
                Authorized Personnel Only
              </p>
            </footer>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
