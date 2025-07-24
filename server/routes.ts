import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertVendorSchema, insertTvSalesSchema, insertPhoneSalesSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Vendor routes
  app.get("/api/vendors", async (req, res) => {
    try {
      const vendors = await storage.getVendors();
      res.json(vendors);
    } catch (error) {
      console.error("Error getting vendors:", error);
      res.status(500).json({ message: "Failed to get vendors" });
    }
  });

  app.post("/api/vendors", async (req, res) => {
    try {
      const vendor = insertVendorSchema.parse({
        ...req.body,
        name: req.body.name.toUpperCase(),
        number: req.body.number
      });
      const existing = await storage.getVendorByNumber(vendor.number);
      if (existing) {
        return res.status(400).json({ message: "Vendor number already exists" });
      }
      const newVendor = await storage.createVendor(vendor);
      res.json(newVendor);
    } catch (error) {
      res.status(400).json({ message: "Invalid vendor data" });
    }
  });

  app.put("/api/vendors/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Check if vendor exists
      const existingVendor = await storage.getVendor(id);
      if (!existingVendor) {
        return res.status(404).json({ message: "Vendor not found" });
      }
      
      // Check if the new number conflicts with another vendor (only if number is changing)
      if (req.body.number !== existingVendor.number) {
        const vendorWithSameNumber = await storage.getVendorByNumber(req.body.number);
        if (vendorWithSameNumber && vendorWithSameNumber.id !== id) {
          return res.status(400).json({ message: "El número de vendedor ya existe" });
        }
      }
      
      const vendor = insertVendorSchema.parse({
        ...req.body,
        name: req.body.name.toUpperCase(),
        number: req.body.number
      });
      
      const updated = await storage.updateVendor(id, vendor);
      if (!updated) {
        return res.status(404).json({ message: "Vendor not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating vendor:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Datos de vendedor inválidos", 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  app.delete("/api/vendors/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteVendor(id);
      if (!deleted) {
        return res.status(404).json({ message: "Vendor not found" });
      }
      res.json({ message: "Vendor deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete vendor" });
    }
  });

  // Day start initialization
  app.post("/api/day-start", async (req, res) => {
    try {
      const { date, differences } = req.body;
      if (!Array.isArray(differences)) {
        return res.status(400).json({ message: "Differences must be an array" });
      }
      await storage.initializeDayStart(date, differences);
      res.json({ message: "Day initialized successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to initialize day" });
    }
  });

  // Phone sales routes
  app.post("/api/phone-sales", async (req, res) => {
    try {
      const saleData = {
        ...req.body,
        date: req.body.date || new Date().toISOString().split('T')[0]
      };
      const sale = insertPhoneSalesSchema.extend({
        date: z.string()
      }).parse(saleData);
      
      // Apply +18% bonus for Raquel Navalón (58153990)
      const vendor = await storage.getVendor(sale.vendorId);
      let amount = parseFloat(sale.amount);
      if (vendor && vendor.number === "58153990") {
        amount = amount * 1.18;
      }
      
      const newSale = await storage.addPhoneSale({
        ...sale,
        amount: amount.toString()
      });
      res.json(newSale);
    } catch (error) {
      res.status(400).json({ message: "Invalid phone sale data" });
    }
  });

  // TV sales routes
  app.post("/api/tv-sales", async (req, res) => {
    try {
      const sale = insertTvSalesSchema.parse(req.body);
      
      // Apply +18% bonus for Raquel Navalón (58153990)
      const vendor = await storage.getVendor(sale.vendorId);
      let amount = parseFloat(sale.amount);
      if (vendor && vendor.number === "58153990") {
        amount = amount * 1.18;
      }
      
      const newSale = await storage.addTvSale({
        ...sale,
        amount: amount.toString()
      });
      res.json(newSale);
    } catch (error) {
      res.status(400).json({ message: "Invalid TV sale data" });
    }
  });

  // Get phone sales for specific date
  app.get("/api/phone-sales/:date", async (req, res) => {
    try {
      const date = req.params.date;
      const sales = await storage.getPhoneSalesForDate(date);
      res.json(sales);
    } catch (error) {
      res.status(500).json({ message: "Failed to get phone sales" });
    }
  });

  // Get TV sales for today (all TV sales)
  app.get("/api/tv-sales/:date", async (req, res) => {
    try {
      const sales = await storage.getAllTvSales();
      res.json(sales);
    } catch (error) {
      res.status(500).json({ message: "Failed to get TV sales" });
    }
  });

  // Dashboard data route
  app.get("/api/dashboard/:date", async (req, res) => {
    try {
      const date = req.params.date;
      const vendors = await storage.getVendors();
      const dailySales = await storage.getDailySales(date);
      
      const dashboardData = await Promise.all(vendors.map(async (vendor) => {
        const todaySales = dailySales.find(ds => ds.vendorId === vendor.id);
        const tvTotal = await storage.getTvSalesTotal(vendor.id);
        const phoneSalesToday = await storage.getPhoneSalesForVendorToday(vendor.id, date);
        const phoneOnlyToday = phoneSalesToday.reduce((sum: number, sale: any) => sum + parseFloat(sale.amount), 0);
        
        return {
          vendor,
          phoneToday: phoneOnlyToday.toString(),
          tvTotal: tvTotal,
          startingDifference: todaySales?.startingDifference || "0",
          totalGreen: todaySales?.phoneAmount || "0", // Total green including TV sales
        };
      }));
      
      res.json(dashboardData);
    } catch (error) {
      res.status(500).json({ message: "Failed to get dashboard data" });
    }
  });

  // Clear day data route
  app.delete("/api/day/:date", async (req, res) => {
    try {
      const date = req.params.date;
      await storage.clearDayData(date);
      res.json({ message: "Day data cleared successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to clear day data" });
    }
  });

  // Update vendor amounts with password protection
  app.put("/api/vendor-amounts/:id", async (req, res) => {
    try {
      const { password, phoneAmount, tvAmount } = req.body;
      const vendorId = parseInt(req.params.id);
      
      // Generate password: today's date + 1
      const today = new Date();
      const expectedPassword = (today.getDate() + 1).toString();
      
      if (password !== expectedPassword) {
        return res.status(401).json({ message: "Clave incorrecta" });
      }
      
      await storage.updateVendorAmounts(vendorId, phoneAmount, tvAmount);
      res.json({ message: "Amounts updated successfully" });
    } catch (error) {
      console.error("Error updating vendor amounts:", error);
      res.status(500).json({ message: "Error al actualizar los importes" });
    }
  });

  // Admin routes for transaction management
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

  // Validate admin password is configured
  if (!ADMIN_PASSWORD) {
    console.error("ADMIN_PASSWORD environment variable is not set");
  }

  app.get("/api/admin/all-transactions", async (req, res) => {
    try {
      const { password } = req.query;
      
      if (!ADMIN_PASSWORD || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ message: "Clave de administrador incorrecta" });
      }

      const [phoneSales, tvSales, vendors] = await Promise.all([
        storage.getAllPhoneSales(),
        storage.getAllTvSales(),
        storage.getVendors()
      ]);

      const vendorMap = new Map(vendors.map(v => [v.id, v]));

      const allTransactions = [
        ...phoneSales.map(sale => {
          const timestamp = sale.timestamp ? new Date(sale.timestamp) : new Date();
          return {
            ...sale,
            type: 'phone' as const,
            vendor: vendorMap.get(sale.vendorId),
            displayDate: timestamp.toLocaleDateString('es-ES'),
            displayTime: timestamp.toLocaleTimeString('es-ES', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })
          };
        }),
        ...tvSales.map(sale => {
          const timestamp = sale.timestamp ? new Date(sale.timestamp) : new Date();
          return {
            ...sale,
            type: 'tv' as const,
            vendor: vendorMap.get(sale.vendorId),
            displayDate: timestamp.toLocaleDateString('es-ES'),
            displayTime: timestamp.toLocaleTimeString('es-ES', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })
          };
        })
      ].sort((a, b) => {
        const timestampA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const timestampB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return timestampB - timestampA;
      });

      res.json(allTransactions);
    } catch (error) {
      console.error("Error getting all transactions:", error);
      res.status(500).json({ message: "Error al obtener las transacciones" });
    }
  });

  app.put("/api/admin/phone-sale/:id", async (req, res) => {
    try {
      const { password, amount } = req.body;
      const id = parseInt(req.params.id);
      
      if (!ADMIN_PASSWORD || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ message: "Clave de administrador incorrecta" });
      }

      const updated = await storage.updatePhoneSale(id, amount);
      if (!updated) {
        return res.status(404).json({ message: "Venta no encontrada" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating phone sale:", error);
      res.status(500).json({ message: "Error al actualizar la venta" });
    }
  });

  app.delete("/api/admin/phone-sale/:id", async (req, res) => {
    try {
      const { password } = req.body;
      const id = parseInt(req.params.id);
      
      if (!ADMIN_PASSWORD || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ message: "Clave de administrador incorrecta" });
      }

      const deleted = await storage.deletePhoneSale(id);
      if (!deleted) {
        return res.status(404).json({ message: "Venta no encontrada" });
      }

      res.json({ message: "Venta eliminada correctamente" });
    } catch (error) {
      console.error("Error deleting phone sale:", error);
      res.status(500).json({ message: "Error al eliminar la venta" });
    }
  });

  app.put("/api/admin/tv-sale/:id", async (req, res) => {
    try {
      const { password, amount } = req.body;
      const id = parseInt(req.params.id);
      
      if (!ADMIN_PASSWORD || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ message: "Clave de administrador incorrecta" });
      }

      const updated = await storage.updateTvSale(id, amount);
      if (!updated) {
        return res.status(404).json({ message: "Venta no encontrada" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating TV sale:", error);
      res.status(500).json({ message: "Error al actualizar la venta" });
    }
  });

  app.delete("/api/admin/tv-sale/:id", async (req, res) => {
    try {
      const { password } = req.body;
      const id = parseInt(req.params.id);
      
      if (!ADMIN_PASSWORD || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ message: "Clave de administrador incorrecta" });
      }

      const deleted = await storage.deleteTvSale(id);
      if (!deleted) {
        return res.status(404).json({ message: "Venta no encontrada" });
      }

      res.json({ message: "Venta eliminada correctamente" });
    } catch (error) {
      console.error("Error deleting TV sale:", error);
      res.status(500).json({ message: "Error al eliminar la venta" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
