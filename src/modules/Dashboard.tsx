import React, { useMemo } from 'react';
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
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown,
  Package, 
  Users, 
  AlertTriangle, 
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Storage } from '../services/storage';
import { formatCurrency, cn } from '../utils';

const COLORS = ['#10B981', '#F59E0B', '#3B82F6', '#EF4444', '#8B5CF6'];

export default function Dashboard({ onViewChange }: { onViewChange?: (view: any) => void }) {
  const sales = Storage.getSales();
  const items = Storage.getItems();
  const customers = Storage.getCustomers();
  const [activeList, setActiveList] = React.useState<'low-stock' | 'recent-sales' | null>(null);

  const stats = useMemo(() => {
    const totalRevenue = sales.reduce((acc, sale) => acc + sale.total, 0);
    const lowStockItems = items.filter(i => i.stock <= i.minStock);
    const recentSales = sales.slice(-5).reverse();
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString();
      const daySales = sales.filter(s => new Date(s.date).toLocaleDateString() === dateStr);
      return {
        name: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
        total: daySales.reduce((acc, s) => acc + s.total, 0),
        count: daySales.length
      };
    }).reverse();

    // Category distribution
    const categories = items.reduce((acc: any, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {});
    const categoryData = Object.entries(categories).map(([name, value]) => ({ name, value })).slice(0, 5);

    const receivables = customers.reduce((acc, c) => acc + c.balance, 0);
    const payables = Storage.getDealers().reduce((acc, d) => acc + d.amountOwed, 0);

    return {
      revenue: totalRevenue,
      itemCount: items.length,
      customerCount: customers.length,
      lowStockCount: lowStockItems.length,
      receivables,
      payables,
      dailySales: last7Days,
      categoryDistribution: categoryData,
      profit: totalRevenue * 0.2, // Mock 20% margin
      lowStockItems,
      recentSales
    };
  }, [sales, items, customers]);

  const lowStockItems = stats.lowStockItems;

  return (
    <div className="space-y-8 pb-8">
      <AnimatePresence>
        {activeList === 'low-stock' && (
          <ListModal 
            title="Low Inventory Alert" 
            icon={AlertTriangle}
            color="rose"
            onClose={() => setActiveList(null)}
          >
            <div className="overflow-hidden rounded-2xl border border-slate-100">
               <table className="w-full text-left text-sm">
                 <thead className="bg-slate-50 font-black uppercase tracking-widest text-[10px] text-slate-400">
                   <tr>
                     <th className="px-4 py-3">Item</th>
                     <th className="px-4 py-3 text-center">Current</th>
                     <th className="px-4 py-3 text-center">Min</th>
                     <th className="px-4 py-3 text-right">Action</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-50">
                   {lowStockItems.map(item => (
                     <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                       <td className="px-4 py-4">
                         <p className="font-bold text-slate-800">{item.name}</p>
                         <p className="text-[10px] font-mono text-slate-400 font-bold">{item.code}</p>
                       </td>
                       <td className="px-4 py-4 text-center">
                         <span className="px-2 py-1 bg-rose-50 text-rose-600 rounded-lg font-black">{item.stock}</span>
                       </td>
                       <td className="px-4 py-4 text-center font-bold text-slate-500">{item.minStock}</td>
                       <td className="px-4 py-4 text-right">
                         <button 
                            onClick={() => {
                               onViewChange?.('Purchases');
                               setActiveList(null);
                            }}
                            className="text-[10px] font-black uppercase text-emerald-600 hover:underline"
                         >
                            Restock
                         </button>
                       </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
            </div>
          </ListModal>
        )}
      </AnimatePresence>
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <MetricCard 
          title="Total Revenue" 
          value={formatCurrency(stats.revenue)} 
          icon={DollarSign} 
          trend="+12.5%" 
          trendUp={true}
          color="bg-emerald-500"
          onClick={() => onViewChange?.('Reports')}
        />
        <MetricCard 
          title="Total Payables" 
          value={formatCurrency(stats.payables)} 
          icon={TrendingDown} 
          trend="Outstanding" 
          trendUp={false}
          color="bg-rose-500"
          onClick={() => onViewChange?.('Dealers')}
        />
        <MetricCard 
          title="Total Receivables" 
          value={formatCurrency(stats.receivables)} 
          icon={TrendingUp} 
          trend="Collection" 
          trendUp={true} 
          color="bg-amber-500"
          onClick={() => onViewChange?.('Customers')}
        />
        <MetricCard 
          title="Settings" 
          value="System Config" 
          icon={DollarSign} 
          trend="Identity" 
          trendUp={true}
          color="bg-indigo-500"
          onClick={() => onViewChange?.('Settings')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Weekly Revenue</h3>
              <p className="text-sm text-slate-500 font-medium">Daily performance overview</p>
            </div>
            <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1 rounded-full text-emerald-600 text-xs font-bold">
              <TrendingUp size={14} />
              <span>UP BY 8%</span>
            </div>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.dailySales}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748B', fontSize: 12, fontWeight: 500 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748B', fontSize: 12, fontWeight: 500 }}
                  tickFormatter={(val) => `Rs.${val / 1000}k`}
                />
                <Tooltip 
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(val: number) => [formatCurrency(val), 'Revenue']}
                />
                <Bar 
                  dataKey="total" 
                  fill="#10B981" 
                  radius={[6, 6, 0, 0]} 
                  barSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-1">Inventory Split</h3>
          <p className="text-sm text-slate-500 font-medium mb-8">Top 5 categories by item count</p>
          <div className="flex-1 min-h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.categoryDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.categoryDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 mt-4">
            {stats.categoryDistribution.map((cat, i) => (
              <div key={cat.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-sm font-semibold text-slate-600">{cat.name}</span>
                </div>
                <span className="text-sm font-bold text-slate-800">{(cat as any).value} items</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Recent Transactions</h3>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Real-time sale events</p>
          </div>
          <button 
            onClick={() => onViewChange?.('Reports')}
            className="text-xs font-black uppercase text-emerald-600 hover:bg-emerald-50 px-4 py-2 rounded-xl transition-all"
          >
            Full Audit Log
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <th className="px-6 py-4">Bill ID</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Items</th>
                <th className="px-6 py-4 text-right">Amount</th>
                <th className="px-6 py-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {stats.recentSales.map(sale => (
                <tr key={sale.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono font-bold text-slate-500">#{sale.billId}</span>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-700">
                    {customers.find(c => c.id === sale.customerId)?.name || 'Walk-in'}
                  </td>
                  <td className="px-6 py-4 text-xs font-medium text-slate-500">
                    {sale.items.length} items
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="font-mono font-black text-emerald-600">{formatCurrency(sale.total)}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="px-2 py-1 bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase rounded-lg">Completed</span>
                  </td>
                </tr>
              ))}
              {stats.recentSales.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-300 font-bold uppercase tracking-widest italic">
                    No recent transactions found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, trend, trendUp, color, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm group hover:border-emerald-500 transition-all hover:shadow-lg text-left w-full active:scale-[0.98]"
    >
      <div className="flex items-start justify-between">
        <div className={cn("p-3 rounded-xl text-white shadow-lg shadow-emerald-500/10", color)}>
          <Icon size={24} />
        </div>
        <div className={cn(
          "flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg",
          trendUp ? "text-emerald-600 bg-emerald-50" : "text-rose-600 bg-rose-50"
        )}>
          {trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {trend}
        </div>
      </div>
      <div className="mt-5">
        <h4 className="text-slate-500 text-sm font-bold uppercase tracking-wider">{title}</h4>
        <p className="text-2xl font-black text-slate-900 mt-1">{value}</p>
      </div>
    </button>
  );
}

function ListModal({ title, icon: Icon, color, children, onClose }: any) {
   const colorClasses: any = {
      rose: "bg-rose-500 shadow-rose-500/20",
      emerald: "bg-emerald-500 shadow-emerald-500/20"
   };

   return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
         <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden"
         >
            <div className="p-8 border-b border-slate-50 flex items-center justify-between">
               <div className="flex items-center gap-4">
                  <div className={cn("w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-lg", colorClasses[color])}>
                     <Icon size={24} />
                  </div>
                  <div>
                     <h2 className="text-xl font-black text-slate-800 tracking-tight">{title}</h2>
                     <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Active System Alert</p>
                  </div>
               </div>
               <button onClick={onClose} className="p-3 bg-slate-50 text-slate-400 hover:text-slate-600 rounded-2xl transition-colors">
                  <X size={18} />
               </button>
            </div>
            <div className="p-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
               {children}
            </div>
         </motion.div>
      </div>
   );
}

function SummaryItem({ label, value, sub }: any) {
  return (
    <div className="text-center md:text-left py-4 md:py-0 px-0 md:px-4">
      <h5 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">{label}</h5>
      <p className="text-2xl font-black text-slate-800 tracking-tight">{value}</p>
      <p className="text-xs text-slate-500 font-medium mt-1 uppercase tracking-wide">{sub}</p>
    </div>
  );
}
