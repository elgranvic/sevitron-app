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
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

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
  clearDayData(date: string): Promise<void>;
  updateVendorAmounts(vendorId: number, phoneAmount: string, tvAmount: string): Promise<void>;

  // Phone sales (daily)
  addPhoneSale(sale: InsertPhoneSales): Promise<PhoneSalesHistory>;
  getPhoneSalesForDate(date: string): Promise<PhoneSalesHistory[]>;
  getPhoneSalesForVendorToday(vendorId: number, date: string): Promise<PhoneSalesHistory[]>;
  getAllTvSales(): Promise<TvSalesHistory[]>;

  // TV sales (permanent)
  addTvSale(sale: InsertTvSales): Promise<TvSalesHistory>;
  getTvSalesTotal(vendorId: number): Promise<string>;
  getAllTvSales(): Promise<TvSalesHistory[]>;

  // Admin functions for transaction management
  getAllPhoneSales(): Promise<PhoneSalesHistory[]>;
  updatePhoneSale(id: number, amount: string): Promise<PhoneSalesHistory | undefined>;
  deletePhoneSale(id: number): Promise<boolean>;
  updateTvSale(id: number, amount: string): Promise<TvSalesHistory | undefined>;
  deleteTvSale(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeDefaultVendors();
  }

  private async initializeDefaultVendors() {
    try {
      // Check if vendors already exist
      const existingVendors = await db.select().from(vendors).limit(1);
      
      if (existingVendors.length === 0) {
        // Initialize with default vendors
        await db.insert(vendors).values([
          { number: "12345", name: "EVA GARCÍA" },
          { number: "58153990", name: "RAQUEL NAVALÓN" },
          { number: "67890", name: "CAMILO RUIZ" }
        ]);
      }
    } catch (error) {
      console.error("Error initializing default vendors:", error);
    }
  }

  async getVendors(): Promise<Vendor[]> {
    return await db.select().from(vendors);
  }

  async getVendor(id: number): Promise<Vendor | undefined> {
    const [vendor] = await db.select().from(vendors).where(eq(vendors.id, id));
    return vendor || undefined;
  }

  async getVendorByNumber(number: string): Promise<Vendor | undefined> {
    const [vendor] = await db.select().from(vendors).where(eq(vendors.number, number));
    return vendor || undefined;
  }

  async createVendor(vendor: InsertVendor): Promise<Vendor> {
    const [newVendor] = await db
      .insert(vendors)
      .values(vendor)
      .returning();
    return newVendor;
  }

  async updateVendor(id: number, vendor: Partial<InsertVendor>): Promise<Vendor | undefined> {
    const [updated] = await db
      .update(vendors)
      .set(vendor)
      .where(eq(vendors.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteVendor(id: number): Promise<boolean> {
    const result = await db.delete(vendors).where(eq(vendors.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getDailySales(date: string): Promise<DailySales[]> {
    return await db.select().from(dailySales).where(eq(dailySales.date, date));
  }

  async getDailySalesByVendor(vendorId: number, date: string): Promise<DailySales | undefined> {
    const [sale] = await db
      .select()
      .from(dailySales)
      .where(and(eq(dailySales.vendorId, vendorId), eq(dailySales.date, date)));
    return sale || undefined;
  }

  async createOrUpdateDailySales(sales: InsertDailySales): Promise<DailySales> {
    const existing = await this.getDailySalesByVendor(sales.vendorId, sales.date);
    
    if (existing) {
      const [updated] = await db
        .update(dailySales)
        .set({
          phoneAmount: sales.phoneAmount || existing.phoneAmount,
          tvAmount: sales.tvAmount || existing.tvAmount,
          startingDifference: sales.startingDifference || existing.startingDifference,
        })
        .where(eq(dailySales.id, existing.id))
        .returning();
      return updated;
    } else {
      const [newSales] = await db
        .insert(dailySales)
        .values({
          ...sales,
          phoneAmount: sales.phoneAmount || "0",
          tvAmount: sales.tvAmount || "0",
          startingDifference: sales.startingDifference || "0",
        })
        .returning();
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
    const [newSale] = await db
      .insert(phoneSalesHistory)
      .values(sale)
      .returning();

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
    return await db.select().from(phoneSalesHistory).where(eq(phoneSalesHistory.date, date));
  }

  async getPhoneSalesForVendorToday(vendorId: number, date: string): Promise<PhoneSalesHistory[]> {
    return await db.select().from(phoneSalesHistory)
      .where(and(eq(phoneSalesHistory.vendorId, vendorId), eq(phoneSalesHistory.date, date)));
  }

  async getAllTvSales(): Promise<TvSalesHistory[]> {
    return await db.select().from(tvSalesHistory).orderBy(desc(tvSalesHistory.timestamp));
  }

  // Admin functions for transaction management
  async getAllPhoneSales(): Promise<PhoneSalesHistory[]> {
    return await db.select().from(phoneSalesHistory).orderBy(desc(phoneSalesHistory.timestamp));
  }

  async updatePhoneSale(id: number, amount: string): Promise<PhoneSalesHistory | undefined> {
    const [updated] = await db
      .update(phoneSalesHistory)
      .set({ amount })
      .where(eq(phoneSalesHistory.id, id))
      .returning();
    return updated;
  }

  async deletePhoneSale(id: number): Promise<boolean> {
    const result = await db.delete(phoneSalesHistory).where(eq(phoneSalesHistory.id, id));
    return result.rowCount > 0;
  }

  async updateTvSale(id: number, amount: string): Promise<TvSalesHistory | undefined> {
    const [updated] = await db
      .update(tvSalesHistory)
      .set({ amount })
      .where(eq(tvSalesHistory.id, id))
      .returning();
    return updated;
  }

  async deleteTvSale(id: number): Promise<boolean> {
    const result = await db.delete(tvSalesHistory).where(eq(tvSalesHistory.id, id));
    return result.rowCount > 0;
  }

  async addTvSale(sale: InsertTvSales): Promise<TvSalesHistory> {
    const [newSale] = await db
      .insert(tvSalesHistory)
      .values(sale)
      .returning();

    // Update daily sales for today - TV sales also count towards phone (green) sales
    const today = new Date().toISOString().split('T')[0];
    const dailySale = await this.getDailySalesByVendor(sale.vendorId, today);
    const currentTvAmount = dailySale?.tvAmount || "0";
    const currentPhoneAmount = dailySale?.phoneAmount || "0";
    const newTvAmount = (parseFloat(currentTvAmount) + parseFloat(sale.amount)).toString();
    const newPhoneAmount = (parseFloat(currentPhoneAmount) + parseFloat(sale.amount)).toString();
    
    await this.createOrUpdateDailySales({
      vendorId: sale.vendorId,
      date: today,
      phoneAmount: newPhoneAmount, // TV sales also add to phone amount
      tvAmount: newTvAmount,
      startingDifference: dailySale?.startingDifference || "0",
    });

    return newSale;
  }

  async getTvSalesTotal(vendorId: number): Promise<string> {
    const sales = await db.select().from(tvSalesHistory).where(eq(tvSalesHistory.vendorId, vendorId));
    const total = sales.reduce((sum, ts) => sum + parseFloat(ts.amount), 0);
    return total.toString();
  }

  async getAllTvSales(): Promise<TvSalesHistory[]> {
    return await db.select().from(tvSalesHistory);
  }

  async clearDayData(date: string): Promise<void> {
    // Clear daily sales for the date
    await db.delete(dailySales).where(eq(dailySales.date, date));
    // Clear phone sales history for the date
    await db.delete(phoneSalesHistory).where(eq(phoneSalesHistory.date, date));
  }

  async updateVendorAmounts(vendorId: number, phoneAmount: string, tvAmount: string): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const dailySale = await this.getDailySalesByVendor(vendorId, today);
    
    // Clear existing phone sales for today for this vendor
    await db.delete(phoneSalesHistory)
      .where(and(eq(phoneSalesHistory.vendorId, vendorId), eq(phoneSalesHistory.date, today)));
    
    // Clear existing TV sales for this vendor (since they're permanent, we replace all)
    await db.delete(tvSalesHistory).where(eq(tvSalesHistory.vendorId, vendorId));
    
    // Add new phone sale record if amount > 0
    if (parseFloat(phoneAmount) > 0) {
      await db.insert(phoneSalesHistory).values({
        vendorId: vendorId,
        amount: phoneAmount,
        date: today
      });
    }
    
    // Add new TV sale record - use the exact amount provided
    if (parseFloat(tvAmount) > 0) {
      await db.insert(tvSalesHistory).values({
        vendorId: vendorId,
        amount: tvAmount
      });
    }
    
    // Update daily sales record
    await this.createOrUpdateDailySales({
      vendorId: vendorId,
      date: today,
      phoneAmount: phoneAmount,
      tvAmount: "0", // TV amount in daily sales should be 0 as it's tracked separately
      startingDifference: dailySale?.startingDifference || "0",
    });
  }
}

export const storage = new DatabaseStorage();
