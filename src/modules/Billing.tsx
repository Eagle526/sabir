import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Trash2, 
  Plus, 
  Minus, 
  Save, 
  Printer, 
  UserPlus, 
  RefreshCcw,
  ShoppingCart,
  Receipt,
  ChevronRight,
  ChevronDown,
  DollarSign
} from 'lucide-react';
import { Storage } from '../services/storage';
import { Item, Customer, Sale, SaleItem, Transaction } from '../types';
import { formatCurrency, generateId, generateBillId, cn } from '../utils';
import { fuzzyMatch, getSearchTokens, HighlightMatches } from '../utils/search';

export default function Billing() {
  const allItems = Storage.getItems();
  const customers = Storage.getCustomers();

  const [cart, setCart] = useState<SaleItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('1'); // Default walk-in
  const [priceTier, setPriceTier] = useState<'retail' | 'wholesale'>('retail');
  const [discount, setDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [showPrintView, setShowPrintView] = useState(false);
  const [lastSavedSale, setLastSavedSale] = useState<Sale | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Focus search on mount
    searchInputRef.current?.focus();
  }, []);

  const filteredItems = useMemo(() => {
    if (!search.trim()) return [];
    const tokens = getSearchTokens(search);
    return allItems.filter(item => 
      fuzzyMatch(item.name, tokens) || 
      fuzzyMatch(item.code, tokens)
    ).slice(0, 5);
  }, [search, allItems]);

  const subtotal = useMemo(() => 
    cart.reduce((acc, item) => acc + item.total, 0)
  , [cart]);

  const totalItems = useMemo(() => 
    cart.reduce((acc, item) => acc + item.quantity, 0)
  , [cart]);

  const shopConfig = Storage.getShopConfig();
  const taxAmount = (subtotal - discount) * (shopConfig.taxRate / 100);
  const total = subtotal - discount + taxAmount;

  const balance = Math.max(0, total - amountPaid);
  const change = Math.max(0, amountPaid - total);
  
  const handleQuickCash = () => {
    setAmountPaid(total);
  };

  const addToCart = (item: Item, customPrice?: number) => {
    const existing = cart.find(i => i.itemId === item.id);
    const price = customPrice ?? (priceTier === 'retail' ? item.retailPrice : item.wholesalePrice);
    
    if (existing) {
      setCart(cart.map(i => i.itemId === item.id 
        ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.price } 
        : i
      ));
    } else {
      setCart([{ 
        itemId: item.id, 
        name: item.name, 
        price, 
        quantity: 1, 
        total: price 
      }, ...cart]);
    }
    setSearch('');
    searchInputRef.current?.focus();
  };

  const updateCartItem = (itemId: string, updates: Partial<SaleItem>) => {
    setCart(cart.map(i => {
      if (i.itemId === itemId) {
        const updated = { ...i, ...updates };
        return { ...updated, total: updated.quantity * updated.price };
      }
      return i;
    }));
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart(cart.map(i => {
      if (i.itemId === itemId) {
        const newQty = Math.max(1, i.quantity + delta);
        return { ...i, quantity: newQty, total: newQty * i.price };
      }
      return i;
    }));
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(i => i.itemId !== itemId));
  };

  const handleSaveAndPrint = () => {
    if (cart.length === 0) return;

    const customersList = Storage.getCustomers();
    const currentCustomer = customersList.find(c => c.id === selectedCustomerId);
    const prevBalance = currentCustomer ? currentCustomer.balance : 0;

    const newSale: Sale = {
      id: generateId(),
      billId: generateBillId(),
      date: new Date().toISOString(),
      customerId: selectedCustomerId,
      items: [...cart],
      subtotal,
      discount,
      total,
      paid: amountPaid,
      balance,
      previousBalance: prevBalance
    };

    // Update Storage
    const sales = Storage.getSales();
    Storage.saveSales([...sales, newSale]);

    // Update Customer Balance
    let balanceAfter = 0;
    if (selectedCustomerId !== '1' && currentCustomer) {
      const updatedCustomers = customersList.map(c => {
        if (c.id === selectedCustomerId) {
          const newBalance = c.balance + (total - amountPaid);
          balanceAfter = newBalance;
          return { ...c, balance: newBalance };
        }
        return c;
      });
      Storage.saveCustomers(updatedCustomers);
    }

    // Add to Ledger Transactions
    if (selectedCustomerId !== '1') {
      const transactions = Storage.getTransactions();
      const saleTransaction: Transaction = {
        id: generateId(),
        date: new Date().toISOString(),
        partyType: 'Customer',
        partyId: selectedCustomerId,
        type: 'Sale',
        description: `Sale Bill #${newSale.billId}`,
        amount: total,
        balanceAfter
      };
      
      // Also record the payment if any
      if (amountPaid > 0) {
        const paymentTransaction: Transaction = {
          id: generateId(),
          date: new Date().toISOString(),
          partyType: 'Customer',
          partyId: selectedCustomerId,
          type: 'Payment Received',
          description: `Payment for Bill #${newSale.billId}`,
          amount: amountPaid,
          balanceAfter: balanceAfter // Note: we should probably compute these correctly in sequence
        };
        // If we record Sale then Payment:
        // Sale: balance = prev + total
        // Payment: balance = (prev + total) - paid = balanceAfter
        saleTransaction.balanceAfter = prevBalance + total;
        Storage.saveTransactions([paymentTransaction, saleTransaction, ...transactions]);
      } else {
        Storage.saveTransactions([saleTransaction, ...transactions]);
      }
    }

    // Update Stock
    const items = Storage.getItems();
    const updatedItems = items.map(item => {
      const sold = cart.find(ci => ci.itemId === item.id);
      if (sold) return { ...item, stock: item.stock - sold.quantity };
      return item;
    });
    Storage.saveItems(updatedItems);

    setLastSavedSale(newSale);
    setShowPrintView(true);
  };

  const resetBilling = () => {
    setCart([]);
    setSearch('');
    setDiscount(0);
    setAmountPaid(0);
    setShowPrintView(false);
    setLastSavedSale(null);
    searchInputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      setSelectedIndex(prev => (prev + 1) % filteredItems.length);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      setSelectedIndex(prev => (prev - 1 + filteredItems.length) % filteredItems.length);
      e.preventDefault();
    } else if (e.key === 'Enter' && filteredItems.length > 0) {
      addToCart(filteredItems[selectedIndex]);
      e.preventDefault();
    } else if (e.key === 'Escape') {
      setSearch('');
    }
  };

  if (showPrintView && lastSavedSale) {
    return <PrintPreview sale={lastSavedSale} onBack={resetBilling} />;
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8 h-full max-h-[calc(100vh-140px)]">
      {/* Search and Product Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
             <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-800">Transaction Registry</h2>
                <p className="text-sm text-slate-500 font-medium">Search and scan items to add to bill</p>
             </div>
             <div className="flex items-center p-1 bg-slate-100 rounded-xl">
               <button 
                  onClick={() => setPriceTier('retail')}
                  className={cn("px-4 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider", priceTier === 'retail' ? "bg-white text-emerald-600 shadow-sm" : "text-slate-400 hover:text-slate-600")}
               >
                 Retail
               </button>
               <button 
                  onClick={() => setPriceTier('wholesale')}
                  className={cn("px-4 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider", priceTier === 'wholesale' ? "bg-white text-emerald-600 shadow-sm" : "text-slate-400 hover:text-slate-600")}
               >
                 Wholesale
               </button>
             </div>
          </div>

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
              <Search size={20} />
            </div>
            <input 
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSelectedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search by Product Name or KB Code (e.g. KB-001)..."
              className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-lg font-medium"
            />
            
            {/* Instant Search Results */}
            {filteredItems.length > 0 && (
              <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden py-2 animate-in fade-in slide-in-from-top-1 duration-200">
                {filteredItems.map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item)}
                    className={cn(
                      "w-full flex items-center justify-between px-6 py-4 transition-colors group border-b border-slate-50 last:border-0",
                      index === selectedIndex ? "bg-emerald-50" : "hover:bg-slate-50"
                    )}
                  >
                    <div className="text-left">
                      <p className="font-bold text-slate-800">
                        <HighlightMatches text={item.name} query={search} />
                      </p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs font-mono text-slate-400 font-bold uppercase">
                          <HighlightMatches text={item.code} query={search} />
                        </span>
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase">{item.category}</span>
                        {item.buyingPrice > 0 && (
                          <span className="text-[10px] text-emerald-600 font-bold uppercase">
                            Buy: {formatCurrency(item.buyingPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-emerald-600">{formatCurrency(priceTier === 'retail' ? item.retailPrice : item.wholesalePrice)}</p>
                      <span className={cn("text-[10px] font-bold uppercase", item.stock < 10 ? "text-rose-500" : "text-slate-400")}>
                        {item.stock} in stock
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cart Display */}
        <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
             <div className="flex items-center gap-2">
                <ShoppingCart size={20} className="text-slate-400" />
                <h3 className="text-lg font-bold text-slate-800 tracking-tight">Current Cart</h3>
             </div>
             <span className="text-xs font-bold px-2 py-1 bg-white border border-slate-200 rounded-lg text-slate-500">
               {cart.length} ITEMS
             </span>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4 opacity-50 italic">
                <ShoppingCart size={64} strokeWidth={1} />
                <p className="text-lg font-medium">Cart is empty</p>
              </div>
            ) : (
              <table className="w-full border-separate border-spacing-y-3">
                <thead className="text-left text-xs font-bold uppercase tracking-wider text-slate-400 sticky top-0 bg-white z-10 pb-4">
                  <tr>
                    <th className="px-4 pb-2 w-8">#</th>
                    <th className="px-4 pb-2">Item Description</th>
                    <th className="px-4 pb-2 text-center">Price</th>
                    <th className="px-4 pb-2 text-center">Qty</th>
                    <th className="px-4 pb-2 text-right">Total</th>
                    <th className="px-4 pb-2 text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item, index) => {
                    const originalItem = allItems.find(ai => ai.id === item.itemId);
                    return (
                      <motion.tr 
                        layout
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        key={item.itemId} 
                        className="bg-white border border-slate-200 group hover:border-emerald-200 transition-colors"
                      >
                        <td className="px-4 py-4 rounded-l-2xl border-l border-y border-slate-100 group-hover:border-emerald-100 text-slate-400 font-bold">
                          {index + 1}
                        </td>
                        <td className="px-4 py-4 border-y border-slate-100 group-hover:border-emerald-100">
                          <p className="font-bold text-slate-800">{item.name}</p>
                          {originalItem?.buyingPrice && (
                            <p className="text-[10px] font-bold text-slate-400">Buy: {formatCurrency(originalItem.buyingPrice)}</p>
                          )}
                        </td>
                        <td className="px-4 py-4 border-y border-slate-100 group-hover:border-emerald-100 text-center">
                          <input 
                            type="number"
                            value={item.price}
                            onChange={(e) => updateCartItem(item.itemId, { price: parseFloat(e.target.value) || 0 })}
                            className="w-20 text-center font-mono font-bold text-slate-600 bg-slate-50 rounded-lg py-1 focus:ring-1 focus:ring-emerald-500/20"
                          />
                        </td>
                        <td className="px-4 py-4 border-y border-slate-100 group-hover:border-emerald-100">
                          <div className="flex items-center justify-center gap-2">
                            <button 
                              onClick={() => updateQuantity(item.itemId, -1)}
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                            >
                              <Minus size={12} />
                            </button>
                            <input 
                              type="number"
                              value={item.quantity}
                              onChange={(e) => updateCartItem(item.itemId, { quantity: parseFloat(e.target.value) || 0 })}
                              className="w-12 text-center font-black text-slate-800 bg-slate-50 rounded-lg py-1 focus:ring-1 focus:ring-emerald-500/20"
                            />
                            <button 
                              onClick={() => updateQuantity(item.itemId, 1)}
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-4 border-y border-slate-100 group-hover:border-emerald-100 text-right">
                          <span className="font-mono font-black text-emerald-600">{formatCurrency(item.total)}</span>
                        </td>
                        <td className="px-4 py-4 rounded-r-2xl border-r border-y border-slate-100 group-hover:border-emerald-100 text-right">
                          <button 
                            onClick={() => removeFromCart(item.itemId)}
                            className="p-2 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Checkout Sidebar */}
      <div className="w-full lg:w-[400px] flex flex-col gap-6 shrink-0">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <UserPlus size={20} className="text-slate-400" />
              Customer Details
            </h3>
            <select 
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800 cursor-pointer"
            >
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.name} {c.phone !== 'N/A' && `(${c.phone})`}</option>
              ))}
            </select>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100">
             <div className="flex items-center justify-between text-slate-500 font-bold uppercase tracking-widest text-xs">
               <span>Gross Subtotal</span>
               <span className="font-mono text-base font-black text-slate-800">{formatCurrency(subtotal)}</span>
             </div>

             <div className="flex items-center justify-between text-slate-500 font-bold uppercase tracking-widest text-xs border-t border-slate-50 pt-2">
               <span>Total Items</span>
               <span className="font-mono text-base font-black text-slate-800">{totalItems}</span>
             </div>

             {discount > 0 && (
                <div className="flex items-center justify-between text-rose-500 font-bold uppercase tracking-widest text-xs">
                  <span>Discount</span>
                  <span className="font-mono text-base font-black">-{formatCurrency(discount)}</span>
                </div>
             )}

             {shopConfig.taxRate > 0 && (
                <div className="flex items-center justify-between text-slate-500 font-bold uppercase tracking-widest text-xs">
                  <span>Tax ({shopConfig.taxRate}%)</span>
                  <span className="font-mono text-base font-black text-slate-800">{formatCurrency(taxAmount)}</span>
                </div>
             )}
             
             <div className="space-y-1.5 overflow-hidden group border-t border-slate-50 pt-2">
               <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                 Discount (Amount)
                 <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
               </label>
               <input 
                 type="number" 
                 value={discount}
                 onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                 className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-emerald-500/20 font-mono font-bold"
                 placeholder="0.00"
               />
             </div>

             <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-widest text-emerald-600">Total Payable</label>
                  <span className="text-3xl font-black text-emerald-600 drop-shadow-sm">{formatCurrency(total)}</span>
                </div>
             </div>

             <div className="space-y-1.5 pt-4 border-t border-dashed border-slate-200">
               <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Amount Paid</label>
               <div className="relative">
                 <input 
                   type="number" 
                   value={amountPaid}
                   onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
                   className="w-full pl-4 pr-12 py-4 bg-emerald-50 border border-emerald-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-xl font-black text-emerald-700 placeholder:text-emerald-300"
                   placeholder="0.00"
                 />
                 <div className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-400">
                    <DollarSign size={20} />
                 </div>
               </div>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Balance</p>
                  <p className={cn("font-mono font-bold", balance > 0 ? "text-rose-600" : "text-slate-400")}>
                    {balance > 0 ? formatCurrency(balance) : formatCurrency(0)}
                  </p>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                  <p className="text-[10px] font-bold text-emerald-400 uppercase mb-1">Change</p>
                  <p className="font-mono font-bold text-emerald-700">{formatCurrency(change)}</p>
                </div>
             </div>
          </div>

          <div className="flex flex-col gap-3 pt-6">
            <button 
              onClick={handleSaveAndPrint}
              disabled={cart.length === 0}
              className="w-full flex items-center justify-center gap-2 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-200 disabled:cursor-not-allowed text-white rounded-2xl font-black text-lg shadow-xl shadow-emerald-500/20 active:scale-[0.98] transition-all uppercase tracking-wider"
            >
              <Save size={20} />
              Save & Print
            </button>
            <button 
              onClick={resetBilling}
              className="w-full flex items-center justify-center gap-2 py-3 text-slate-400 hover:text-slate-600 font-bold uppercase tracking-wider text-sm transition-colors"
            >
              <RefreshCcw size={16} />
              Clear Terminal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PrintPreview({ sale, onBack }: { sale: Sale, onBack: () => void }) {
  const customer = Storage.getCustomers().find(c => c.id === sale.customerId);
  const config = Storage.getShopConfig();

  const totalItems = sale.items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-xl mx-auto bg-white p-8 md:p-12 rounded-3xl shadow-2xl border border-slate-200 font-mono print:shadow-none print:border-none print:p-4 print:max-w-none print:w-full print:rounded-none print:absolute print:top-0 print:left-0 print:z-[9999]"
    >
      <div className="text-center mb-8 border-b-2 border-dashed border-slate-200 pb-8">
        <h2 className="text-2xl font-black tracking-tighter uppercase mb-1">{config.name}</h2>
        <p className="text-sm font-medium text-slate-500">{config.address}</p>
        <p className="text-sm font-medium text-slate-500">Tel: {config.phone}</p>
      </div>

      <div className="flex justify-between mb-8 text-sm uppercase font-bold tracking-tight text-slate-600">
        <div>
          <p>Bill ID: <span className="text-slate-900 font-black">{sale.billId}</span></p>
          <p>Date: {new Date(sale.date).toLocaleString()}</p>
        </div>
        <div className="text-right">
          <p>Customer: {customer?.name}</p>
          <p>Phone: {customer?.phone}</p>
        </div>
      </div>

      <table className="w-full mb-8">
        <thead>
          <tr className="border-b border-slate-900 text-sm font-black text-slate-900">
            <th className="text-left py-2 w-8">#</th>
            <th className="text-left py-2">Item</th>
            <th className="text-center py-2">Qty</th>
            <th className="text-right py-2">Total</th>
          </tr>
        </thead>
        <tbody className="text-sm">
          {sale.items.map((item, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0 text-slate-700">
              <td className="py-3 font-bold text-slate-400">{i + 1}</td>
              <td className="py-3 font-bold">{item.name}</td>
              <td className="text-center py-3">{item.quantity}</td>
              <td className="text-right py-3 font-black">{formatCurrency(item.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-slate-900">
            <td colSpan={4} className="py-2 text-xs font-black text-slate-800 uppercase tracking-tighter">
              Total Items in Bill: {totalItems}
            </td>
          </tr>
        </tfoot>
      </table>

      <div className="space-y-2 pt-4 border-t-2 border-dashed border-slate-200">
        <div className="flex justify-between text-sm font-bold text-slate-500">
          <span>Subtotal:</span>
          <span>{formatCurrency(sale.subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm font-bold text-slate-500">
          <span>Discount:</span>
          <span>{sale.discount > 0 ? `-${formatCurrency(sale.discount)}` : formatCurrency(0)}</span>
        </div>
        <div className="flex justify-between text-xl font-black text-slate-900 border-t border-slate-200 pt-2 mt-2">
          <span>TOTAL:</span>
          <span>{formatCurrency(sale.total)}</span>
        </div>
        <div className="flex justify-between text-sm font-bold text-emerald-600">
          <span>Amount Paid:</span>
          <span>{formatCurrency(sale.paid)}</span>
        </div>
        
        {sale.customerId !== '1' && (
          <div className="mt-4 pt-4 border-t border-slate-200 space-y-1 bg-slate-50/50 p-4 rounded-2xl">
             <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
               <span>Account Prev. Balance:</span>
               <span className="font-mono text-slate-600">{formatCurrency(sale.previousBalance || 0)}</span>
             </div>
             <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
               <span>This Transaction:</span>
               <span className="font-mono text-slate-600">{formatCurrency(sale.total)}</span>
             </div>
             <div className="flex justify-between text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
               <span>Cash Paid:</span>
               <span className="font-mono text-emerald-600">-{formatCurrency(sale.paid)}</span>
             </div>
             <div className="flex justify-between text-sm font-black text-rose-600 uppercase border-t border-slate-200 pt-2 mt-2">
               <span>Current Net Balance:</span>
               <span className="text-base">{formatCurrency((sale.previousBalance || 0) + (sale.total - sale.paid))}</span>
             </div>
          </div>
        )}

        {sale.customerId === '1' && sale.balance > 0 && (
          <div className="flex justify-between text-sm font-bold text-rose-600">
            <span>Remaining Balance:</span>
            <span>{formatCurrency(sale.balance)}</span>
          </div>
        )}
      </div>

      <div className="mt-12 text-center text-xs font-bold uppercase tracking-widest text-slate-400 italic">
        *** {config.message} ***
      </div>

      <div className="mt-12 flex gap-4 no-print">
        <button 
          onClick={() => window.print()}
          className="flex-1 bg-emerald-500 text-white py-4 rounded-2xl font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <Printer size={20} />
          Print Thermal
        </button>
        <button 
          onClick={onBack}
          className="bg-slate-100 text-slate-600 px-8 py-4 rounded-2xl font-black uppercase tracking-wider transition-all hover:bg-slate-200"
        >
          New Bill
        </button>
      </div>
    </motion.div>
  );
}
