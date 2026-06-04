export type Role = 'Admin' | 'Cashier';

export interface User {
  id: string;
  name: string;
  email: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  role: Role;
  password?: string;
}

export interface Item {
  id: string;
  code: string;
  name: string;
  category: string;
  retailPrice: number;
  wholesalePrice: number;
  buyingPrice: number;
  stock: number;
  minStock: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  balance: number;
}

export interface Dealer {
  id: string;
  name: string;
  phone: string;
  address: string;
  amountOwed: number;
}

export interface Transaction {
  id: string;
  date: string;
  partyType: 'Customer' | 'Dealer';
  partyId: string;
  type: 'Payment Paid' | 'Payment Received' | 'Sale' | 'Purchase';
  description: string;
  amount: number;
  balanceAfter: number;
}

export interface Purchase {
  id: string;
  dealerId: string;
  itemId: string;
  date: string;
  quantity: number;
  unitPrice: number;
  totalCost: number;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  description: string;
}

export interface SaleItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
}

export interface Sale {
  id: string;
  billId: string;
  date: string;
  customerId: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  balance: number;
  previousBalance?: number;
}

export interface BookBindingJob {
  id: string;
  jobId: string;
  customerName: string;
  schoolName?: string;
  details: {
    className: string;
    booksIn: number;
    bindings: number;
    price: number;
    total: number;
  }[];
  totalAmount: number;
  status: 'Received' | 'Processing' | 'Ready' | 'Delivered';
  orderDate: string;
}

export interface LedgerEntry {
  id: string;
  date: string;
  partyType: 'Customer' | 'Dealer';
  partyId: string;
  type: 'Payment Paid' | 'Payment Received';
  amount: number;
  description: string;
  balanceAfter: number;
}

export interface ShopConfig {
  name: string;
  address: string;
  phone: string;
  email: string;
  message: string;
  currency: string;
  taxRate: number;
  primaryColor: string;
}

export type ViewType = 
  | 'Dashboard' 
  | 'Billing' 
  | 'Items' 
  | 'Customers' 
  | 'Purchases' 
  | 'Dealers' 
  | 'Reports' 
  | 'Users' 
  | 'Expenses' 
  | 'BookBinding'
  | 'Ledger'
  | 'Settings';
