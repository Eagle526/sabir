import React, { useMemo } from 'react';
import { 
  Storage 
} from '../services/storage';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight,
  Printer,
  Download,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { formatCurrency, cn } from '../utils';

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function Reports() {
  const sales = Storage.getSales();
  const purchases = Storage.getPurchases();
  const expenses = Storage.getExpenses();

  const metrics = useMemo(() => {
    const totalSales = sales.reduce((acc, s) => acc + s.total, 0);
    const totalPurchases = purchases.reduce((acc, p) => acc + p.totalCost, 0);
    const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
    const netProfit = totalSales - (totalPurchases * 0.8) - totalExpenses; // Mock COGS 80%

    // Performance by day
    const last30Days = Array.from({ length: 15 }).map((_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString();
      
      const daySales = sales.filter(s => new Date(s.date).toLocaleDateString() === dateStr);
      const dayExpenses = expenses.filter(e => new Date(e.date).toLocaleDateString() === dateStr);
      
      return {
        name: date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
        revenue: daySales.reduce((acc, s) => acc + s.total, 0),
        spending: dayExpenses.reduce((acc, e) => acc + e.amount, 0),
      };
    }).reverse();

    // Expense breakdown
    const expenseCats = expenses.reduce((acc: any, e) => {
       acc[e.category] = (acc[e.category] || 0) + e.amount;
       return acc;
    }, {});
    const expenseData = Object.entries(expenseCats).map(([name, value]) => ({ name, value }));

    return {
      totalSales,
      totalExpenses,
      netProfit,
      performance: last30Days,
      expenseSplit: expenseData,
      transactionCount: sales.length,
      averageTicket: totalSales / (sales.length || 1)
    };
  }, [sales, purchases, expenses]);

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
         <div className="flex items-center gap-5">
            <div className="w-14 h-14 rounded-[1.5rem] bg-indigo-600 text-white flex items-center justify-center shadow-2xl shadow-indigo-600/30">
               <TrendingUp size={28} />
            </div>
            <div>
               <h2 className="text-3xl font-black text-slate-800 tracking-tight">Intelligence Ledger</h2>
               <p className="text-sm text-slate-500 font-medium">Aggregated performance and fiscal audit logs</p>
            </div>
         </div>
         <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-6 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all border border-slate-200 shadow-sm">
               <Calendar size={16} />
               Q1 2026
            </button>
            <button className="flex items-center gap-2 px-6 py-4 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-emerald-500/20 hover:bg-emerald-600 transition-all flex items-center gap-2 active:scale-[0.98]">
               <Download size={16} />
               Dossier Export
            </button>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
         <ReportStatCard label="Aggregate Yield" value={formatCurrency(metrics.totalSales)} trend="+18.4%" icon={DollarSign} color="text-emerald-500" />
         <ReportStatCard label="Operational Drain" value={formatCurrency(metrics.totalExpenses)} trend="-2.1%" icon={TrendingDown} color="text-rose-500" />
         <ReportStatCard label="Net Alpha Yield" value={formatCurrency(metrics.netProfit)} trend="+10.2%" icon={Layers} color="text-indigo-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
         <div className="lg:col-span-8 bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm flex flex-col h-[500px]">
            <div className="flex items-center justify-between mb-10">
               <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">Fiscal Trajectory</h3>
                  <p className="text-xs font-black uppercase tracking-widest text-slate-400 mt-1">Revenue vs Expenditure (15-Day Logic)</p>
               </div>
               <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full bg-indigo-600" />
                     <span className="text-[10px] font-black uppercase text-slate-400">Revenue</span>
                  </div>
                  <div className="flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full bg-rose-400" />
                     <span className="text-[10px] font-black uppercase text-slate-400">Burn</span>
                  </div>
               </div>
            </div>
            <div className="flex-1 min-h-0">
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.performance}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorSpending" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#F43F5E" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }} dy={15} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }} />
                    <Tooltip 
                       contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)', padding: '20px' }}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#4F46E5" strokeWidth={4} fillOpacity={1} fill="url(#colorRevenue)" />
                    <Area type="monotone" dataKey="spending" stroke="#F43F5E" strokeWidth={4} fillOpacity={1} fill="url(#colorSpending)" />
                  </AreaChart>
               </ResponsiveContainer>
            </div>
         </div>

         <div className="lg:col-span-4 bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm flex flex-col items-center">
            <div className="w-full text-center mb-10">
               <h3 className="text-xl font-black text-slate-800 tracking-tight">Cost Structure</h3>
               <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">Aggregate Expense Breakdown</p>
            </div>
            <div className="flex-1 w-full min-h-[300px]">
               <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.expenseSplit}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={120}
                      paddingAngle={8}
                      dataKey="value"
                    >
                      {metrics.expenseSplit.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                       contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)' }}
                    />
                  </PieChart>
               </ResponsiveContainer>
            </div>
            <div className="w-full space-y-4 font-sans mt-6">
              {metrics.expenseSplit.map((item, i) => (
                <div key={item.name} className="flex items-center justify-between group">
                   <div className="flex items-center gap-3">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500">{item.name}</span>
                   </div>
                   <span className="text-sm font-black text-slate-900">{formatCurrency((item as any).value)}</span>
                </div>
              ))}
            </div>
         </div>
      </div>

      <div className="bg-[#0F172A] p-12 rounded-[3.5rem] text-white shadow-2xl relative overflow-hidden">
         <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] pointer-events-none">
            <div className="grid grid-cols-12 h-full">
               {Array.from({ length: 48 }).map((_, i) => (
                 <div key={i} className="border border-white/20 aspect-video" />
               ))}
            </div>
         </div>
         <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-12 divide-y md:divide-y-0 md:divide-x divide-white/10">
            <MetricItem label="Operational Flux" value={metrics.transactionCount.toString()} sub="Total Transactions" />
            <MetricItem label="Efficiency Ratio" value="1.8x" sub="Revenue vs Spend" />
            <MetricItem label="Average Ticket" value={formatCurrency(metrics.averageTicket)} sub="Mean Sale Value" />
            <MetricItem label="Equity Velocity" value="+4.2%" sub="Month over Month" />
         </div>
      </div>
    </div>
  );
}

function ReportStatCard({ label, value, trend, icon: Icon, color }: any) {
  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm relative group overflow-hidden hover:shadow-xl transition-all">
       <div className={cn("absolute top-0 right-0 p-10 opacity-[0.03] transition-transform duration-700 group-hover:scale-150 group-hover:rotate-12", color)}>
          <Icon size={120} />
       </div>
       <div className="flex items-center gap-4 mb-6">
          <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center bg-slate-50 shadow-inner", color)}>
             <Icon size={24} />
          </div>
          <div className={cn("px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600", color === 'text-rose-500' && "bg-rose-50 text-rose-600 border border-rose-100")}>
             {trend}
          </div>
       </div>
       <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">{label}</p>
          <p className="text-3xl font-black text-slate-900 tracking-tighter">{value}</p>
       </div>
    </div>
  );
}

function MetricItem({ label, value, sub }: any) {
  return (
    <div className="text-center md:text-left py-6 md:py-0 md:px-8 first:pl-0 last:pr-0">
       <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/50 mb-3">{label}</p>
       <div className="flex items-baseline gap-2 mb-1">
          <span className="text-5xl font-black tracking-tighter">{value}</span>
       </div>
       <p className="text-xs font-bold text-white/30 uppercase tracking-widest">{sub}</p>
    </div>
  );
}
