import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Storage } from './services/storage';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  const config = Storage.getShopConfig();
  const symbol = config?.currency || 'Rs';
  
  // Handle NaN or non-number inputs
  const safeAmount = isNaN(amount) ? 0 : amount;
  
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
  }).format(safeAmount).replace('PKR', symbol);
}

export function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export function generateBillId() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}
