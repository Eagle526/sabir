import { Item, Customer, Dealer, Purchase } from '../types';
import { initialItemsData } from './items_data';
import { initialDealersData } from './dealers_data';
import { initialPurchasesData } from './purchases_data';

export const initialItems: Item[] = initialItemsData;
export const initialDealers: Dealer[] = [];
export const initialPurchases: Purchase[] = [];

export const initialCustomers: Customer[] = [
  { id: '1', name: 'Walk-in Customer', phone: 'N/A', address: 'N/A', balance: 0 },
];
