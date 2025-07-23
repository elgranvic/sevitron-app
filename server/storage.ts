import { 
  vendors, 
  dailySales, 
  tvSalesHistory, 
  phoneSalesHistory,
  type Vendor, 
  type InsertVendor,
  type DailySales,
  type InsertDailySales,
  type TvSalesHistory,
  type InsertTvSales,
  type PhoneSalesHistory,
  type InsertPhoneSales
} from "@shared/schema";

export interface IStorage {
  // Vendor management
  getVendors(): Promise<Vendor[]>;
  getVendor(id: number): Promise<Vendor | undefined>;
  getVendorByNumber(number: string): Promise<Vendor | undefined>;
  createVendor(vendor: InsertVendor): Promise<Vendor>;
  updateVendor(id: number, vendor: Partial<InsertVendor>): Promise<Vendor | undefined>;
  deleteVendor(id: number): Promise<boolean>;

  // Daily sales management
  getDailySales(date: string): Promise<DailySales[]>;
  getDailySalesByVendor(vendorId: number, date: string): Promise<DailySales | undefined>;
  createOrUpdateDailySales(sales: InsertDailySales): Promise<DailySales>;
  initializeDayStart(date: string, differences: { vendorId: number; amount: string }[]): Promise<void>;

  // Phone sales (daily)
  addPhoneSale(sale: InsertPhoneSales): Promise<PhoneSalesHistory>;
  getPhoneSalesForDate(date: string): Promise<PhoneSalesHistory[]>;

  // TV sales (permanent)
  addTvSale(sale: InsertTvSales): Promise<TvSalesHistory>;
  getTvSalesTotal(vendorId: number): Promise<string>;
  getAllTvSales(): Promise<TvSalesHistory[]>;
}

export class MemStorage implements IStorage {
  private vendors: Map<number, Vendor> = new Map();
  private dailySales: Map<string, DailySales> = new Map(); // key: `${vendorId}-${date}`
  private tvSalesHistory: TvSalesHistory[] = [];
  private phoneSalesHistory: PhoneSalesHistory[] = [];
  private currentVendorId = 1;
  private currentDailySalesId = 1;
  private currentTvSalesId = 1;
  private currentPhoneSalesId = 1;

  constructor() {
    // Initialize with some default vendors
    this.createVendor({ number: "12345", name: "Eva García" });
    this.createVendor({ number: "58153990", name: "Raquel Navalón" });
    this.createVendor({ number: "67890", name: "Camilo Ruiz" });
  }

  async getVendors(): Promise<Vendor[]> {
    return Array.from(this.vendors.values());
  }

  async getVendor(id: number): Promise<Vendor | undefined> {
    return this.vendors.get(id);
  }

  async getVendorByNumber(number: string): Promise<Vendor | undefined> {
    return Array.from(this.vendors.values()).find(v => v.number === number);
  }

  async createVendor(vendor: InsertVendor): Promise<Vendor> {
    const id = this.currentVendorId++;
    const newVendor: Vendor = { ...vendor, id };
    this.vendors.set(id, newVendor);
    return newVendor;
  }

  async updateVendor(id: number, vendor: Partial<InsertVendor>): Promise<Vendor | undefined> {
    const existing = this.vendors.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...vendor };
    this.vendors.set(id, updated);
    return updated;
  }

  async deleteVendor(id: number): Promise<boolean> {
    return this.vendors.delete(id);
  }

  async getDailySales(date: string): Promise<DailySales[]> {
    return Array.from(this.dailySales.values()).filter(ds => ds.date === date);
  }

  async getDailySalesByVendor(vendorId: number, date: string): Promise<DailySales | undefined> {
    const key = `${vendorId}-${date}`;
    return this.dailySales.get(key);
  }

  async createOrUpdateDailySales(sales: InsertDailySales): Promise<DailySales> {
    const key = `${sales.vendorId}-${sales.date}`;
    const existing = this.dailySales.get(key);
    
    if (existing) {
      const updated: DailySales = {
        ...existing,
        phoneAmount: sales.phoneAmount || existing.phoneAmount,
        tvAmount: sales.tvAmount || existing.tvAmount,
        startingDifference: sales.startingDifference || existing.startingDifference,
      };
      this.dailySales.set(key, updated);
      return updated;
    } else {
      const newSales: DailySales = {
        id: this.currentDailySalesId++,
        ...sales,
        phoneAmount: sales.phoneAmount || "0",
        tvAmount: sales.tvAmount || "0",
        startingDifference: sales.startingDifference || "0",
      };
      this.dailySales.set(key, newSales);
      return newSales;
    }
  }

  async initializeDayStart(date: string, differences: { vendorId: number; amount: string }[]): Promise<void> {
    for (const diff of differences) {
      await this.createOrUpdateDailySales({
        vendorId: diff.vendorId,
        date,
        startingDifference: diff.amount,
        phoneAmount: "0",
        tvAmount: "0",
      });
    }
  }

  async addPhoneSale(sale: InsertPhoneSales): Promise<PhoneSalesHistory> {
    const newSale: PhoneSalesHistory = {
      id: this.currentPhoneSalesId++,
      ...sale,
      timestamp: new Date(),
    };
    this.phoneSalesHistory.push(newSale);

    // Update daily sales
    const dailySale = await this.getDailySalesByVendor(sale.vendorId, sale.date);
    const currentPhoneAmount = dailySale?.phoneAmount || "0";
    const newPhoneAmount = (parseFloat(currentPhoneAmount) + parseFloat(sale.amount)).toString();
    
    await this.createOrUpdateDailySales({
      vendorId: sale.vendorId,
      date: sale.date,
      phoneAmount: newPhoneAmount,
      tvAmount: dailySale?.tvAmount || "0",
      startingDifference: dailySale?.startingDifference || "0",
    });

    return newSale;
  }

  async getPhoneSalesForDate(date: string): Promise<PhoneSalesHistory[]> {
    return this.phoneSalesHistory.filter(ps => ps.date === date);
  }

  async addTvSale(sale: InsertTvSales): Promise<TvSalesHistory> {
    const newSale: TvSalesHistory = {
      id: this.currentTvSalesId++,
      ...sale,
      timestamp: new Date(),
    };
    this.tvSalesHistory.push(newSale);

    // Update daily sales for today
    const today = new Date().toISOString().split('T')[0];
    const dailySale = await this.getDailySalesByVendor(sale.vendorId, today);
    const currentTvAmount = dailySale?.tvAmount || "0";
    const newTvAmount = (parseFloat(currentTvAmount) + parseFloat(sale.amount)).toString();
    
    await this.createOrUpdateDailySales({
      vendorId: sale.vendorId,
      date: today,
      phoneAmount: dailySale?.phoneAmount || "0",
      tvAmount: newTvAmount,
      startingDifference: dailySale?.startingDifference || "0",
    });

    return newSale;
  }

  async getTvSalesTotal(vendorId: number): Promise<string> {
    const total = this.tvSalesHistory
      .filter(ts => ts.vendorId === vendorId)
      .reduce((sum, ts) => sum + parseFloat(ts.amount), 0);
    return total.toString();
  }

  async getAllTvSales(): Promise<TvSalesHistory[]> {
    return this.tvSalesHistory;
  }
}

export const storage = new MemStorage();
