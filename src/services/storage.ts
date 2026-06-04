import { 
  User, Item, Customer, Dealer, Purchase, Expense, Sale, BookBindingJob, Transaction, ShopConfig
} from '../types';
import { 
  initialItems, 
  initialCustomers, 
  initialDealers, 
  initialPurchases 
} from '../data/mock';

const KEYS = {
  USERS: 'pos_users',
  ITEMS: 'pos_items',
  CUSTOMERS: 'pos_customers',
  DEALERS: 'pos_dealers',
  PURCHASES: 'pos_purchases',
  EXPENSES: 'pos_expenses',
  SALES: 'pos_sales',
  BOOKBINDING: 'pos_bookbinding',
  TRANSACTIONS: 'pos_transactions',
  CURRENT_USER: 'pos_current_user',
  SHOP_CONFIG: 'pos_shop_config',
};

interface IStorage {
  get<T>(key: string, defaultValue: T): T;
  set<T>(key: string, value: T): void;
  init(): void;
  getCurrentUser(): User | null;
  setCurrentUser(user: User | null): void;
  getUsers(): User[];
  saveUsers(users: User[]): void;
  getItems(): Item[];
  saveItems(items: Item[]): void;
  getCustomers(): Customer[];
  saveCustomers(customers: Customer[]): void;
  getDealers(): Dealer[];
  saveDealers(dealers: Dealer[]): void;
  getPurchases(): Purchase[];
  savePurchases(purchases: Purchase[]): void;
  getExpenses(): Expense[];
  saveExpenses(expenses: Expense[]): void;
  getSales(): Sale[];
  saveSales(sales: Sale[]): void;
  getBookBindingJobs(): BookBindingJob[];
  saveBookBindingJobs(jobs: BookBindingJob[]): void;
  getTransactions(): Transaction[];
  saveTransactions(transactions: Transaction[]): void;
  getShopConfig(): ShopConfig;
  saveShopConfig(config: ShopConfig): void;
  recordLedgerPayment(partyType: 'Customer' | 'Dealer', partyId: string, amount: number, type: 'Payment Paid' | 'Payment Received', description: string): void;
}

export const Storage: IStorage = {
  get<T>(key: string, defaultValue: T): T {
    const data = localStorage.getItem(key);
    try {
      return data ? (JSON.parse(data) as T) : defaultValue;
    } catch {
      return defaultValue;
    }
  },

  set<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
  },

  init() {
    if (!localStorage.getItem(KEYS.USERS)) {
      Storage.set(KEYS.USERS, [
        {
          id: '1',
          name: 'Admin User',
          email: 'admin@example.com',
          dob: '1990-01-01',
          gender: 'Male',
          phone: '0000000000',
          role: 'Admin',
          password: 'admin',
        },
      ]);
    }
    
    // Migration logic for V5 (Delete all dealers and customers except walk-in)
    const STORAGE_VERSION = '5.0';
    const currentVersion = localStorage.getItem('pos_storage_version');
    
    if (currentVersion !== STORAGE_VERSION) {
      // Force refresh data to Sabir Stationary clean default data
      Storage.set(KEYS.DEALERS, initialDealers);
      Storage.set(KEYS.CUSTOMERS, initialCustomers);
      Storage.set(KEYS.ITEMS, initialItems);
      Storage.set(KEYS.EXPENSES, []);
      Storage.set(KEYS.SALES, []);
      Storage.set(KEYS.BOOKBINDING, []);
      Storage.set(KEYS.TRANSACTIONS, []);
      Storage.set(KEYS.PURCHASES, initialPurchases);
      Storage.set(KEYS.SHOP_CONFIG, {
        name: 'Sabir Stationary',
        address: 'Shop #4, College Road, Main Market',
        phone: '0300-9876543',
        email: 'info@sabirstationary.com',
        message: 'THANK YOU FOR SHOPPING WITH SABIR STATIONARY!',
        currency: 'Rs',
        taxRate: 0,
        primaryColor: '#10b981'
      });
      localStorage.setItem('pos_storage_version', STORAGE_VERSION);
    }
    
    // Initialize Items first
    let items = Storage.get(KEYS.ITEMS, initialItems);
    
    // Initialize Purchases
    const purchases = Storage.get(KEYS.PURCHASES, initialPurchases);
    
    // Update items with latest buying prices from initial purchases if not already set
    if (!localStorage.getItem(KEYS.PURCHASES)) {
      // Group purchases by itemId and find latest date or just use last in list
      const latestBuyingPrices: Record<string, number> = {};
      purchases.forEach(p => {
        latestBuyingPrices[p.itemId] = p.unitPrice;
      });
      
      items = items.map(item => ({
        ...item,
        buyingPrice: latestBuyingPrices[item.id] || item.buyingPrice
      }));
      
      Storage.set(KEYS.PURCHASES, purchases);
      Storage.set(KEYS.ITEMS, items);
    } else {
      if (!localStorage.getItem(KEYS.ITEMS)) Storage.set(KEYS.ITEMS, items);
    }

    if (!localStorage.getItem(KEYS.CUSTOMERS)) Storage.set(KEYS.CUSTOMERS, initialCustomers);
    
    if (!localStorage.getItem(KEYS.EXPENSES)) Storage.set(KEYS.EXPENSES, []);
    if (!localStorage.getItem(KEYS.SALES)) Storage.set(KEYS.SALES, []);
    if (!localStorage.getItem(KEYS.BOOKBINDING)) Storage.set(KEYS.BOOKBINDING, []);
    if (!localStorage.getItem(KEYS.TRANSACTIONS)) Storage.set(KEYS.TRANSACTIONS, []);
    
    if (!localStorage.getItem(KEYS.SHOP_CONFIG)) {
      Storage.set(KEYS.SHOP_CONFIG, {
        name: 'Sabir Stationary',
        address: 'Shop #4, College Road, Main Market',
        phone: '0300-9876543',
        email: 'info@sabirstationary.com',
        message: 'THANK YOU FOR SHOPPING WITH SABIR STATIONARY!',
        currency: 'Rs',
        taxRate: 0,
        primaryColor: '#10b981'
      });
    }
  },

  // Auth
  getCurrentUser(): User | null {
    return Storage.get<User | null>(KEYS.CURRENT_USER, null);
  },
  setCurrentUser(user: User | null) {
    Storage.set(KEYS.CURRENT_USER, user);
  },
  
  getUsers(): User[] { return Storage.get(KEYS.USERS, []); },
  saveUsers(users: User[]) { Storage.set(KEYS.USERS, users); },

  getItems(): Item[] { return Storage.get(KEYS.ITEMS, []); },
  saveItems(items: Item[]) { Storage.set(KEYS.ITEMS, items); },

  getCustomers(): Customer[] { return Storage.get(KEYS.CUSTOMERS, []); },
  saveCustomers(customers: Customer[]) { Storage.set(KEYS.CUSTOMERS, customers); },

  getDealers(): Dealer[] { return Storage.get(KEYS.DEALERS, []); },
  saveDealers(dealers: Dealer[]) { Storage.set(KEYS.DEALERS, dealers); },

  getPurchases(): Purchase[] { return Storage.get(KEYS.PURCHASES, []); },
  savePurchases(purchases: Purchase[]) { Storage.set(KEYS.PURCHASES, purchases); },

  getExpenses(): Expense[] { return Storage.get(KEYS.EXPENSES, []); },
  saveExpenses(expenses: Expense[]) { Storage.set(KEYS.EXPENSES, expenses); },

  getSales(): Sale[] { return Storage.get(KEYS.SALES, []); },
  saveSales(sales: Sale[]) { Storage.set(KEYS.SALES, sales); },

  getBookBindingJobs(): BookBindingJob[] { return Storage.get(KEYS.BOOKBINDING, []); },
  saveBookBindingJobs(jobs: BookBindingJob[]) { Storage.set(KEYS.BOOKBINDING, jobs); },

  getTransactions(): Transaction[] { return Storage.get(KEYS.TRANSACTIONS, []); },
  saveTransactions(transactions: Transaction[]) { Storage.set(KEYS.TRANSACTIONS, transactions); },

  getShopConfig(): ShopConfig {
    const defaults: ShopConfig = {
      name: 'Sabir Stationary',
      address: 'Shop #4, College Road, Main Market',
      phone: '0300-9876543',
      email: 'info@sabirstationary.com',
      message: 'THANK YOU FOR SHOPPING WITH SABIR STATIONARY!',
      currency: 'Rs',
      taxRate: 0,
      primaryColor: '#10b981'
    };
    const stored = Storage.get<Partial<ShopConfig>>(KEYS.SHOP_CONFIG, {});
    return { ...defaults, ...stored };
  },
  saveShopConfig(config: ShopConfig) { Storage.set(KEYS.SHOP_CONFIG, config); },

  recordLedgerPayment(partyType, partyId, amount, type, description) {
    const transactions = Storage.getTransactions();
    let balanceAfter = 0;

    if (partyType === 'Customer') {
      const customers = Storage.getCustomers();
      const customer = customers.find(c => c.id === partyId);
      if (customer) {
        // Customer Paying us: balance decreases
        // We Paying Customer: balance increases (unlikely but possible for returns)
        if (type === 'Payment Received') {
          customer.balance -= amount;
        } else {
          customer.balance += amount;
        }
        balanceAfter = customer.balance;
        Storage.saveCustomers(customers);
      }
    } else {
      const dealers = Storage.getDealers();
      const dealer = dealers.find(d => d.id === partyId);
      if (dealer) {
        // We Paying Dealer: amountOwed decreases
        // Dealer Paying us (e.g. return refund): amountOwed increases
        if (type === 'Payment Paid') {
          dealer.amountOwed -= amount;
        } else {
          dealer.amountOwed += amount;
        }
        balanceAfter = dealer.amountOwed;
        Storage.saveDealers(dealers);
      }
    }

    const newTransaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      partyType,
      partyId,
      type,
      description,
      amount,
      balanceAfter
    };

    Storage.saveTransactions([newTransaction, ...transactions]);
  }
};
