import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ChevronDown, Phone, Tv, Play, Plus, Edit, Trash2, BarChart3, TrendingUp, Zap, Clock, History, Undo2, Shield } from "lucide-react";
import type { Vendor } from "@shared/schema";


interface DashboardData {
  vendor: Vendor;
  phoneToday: string;
  tvTotal: string;
  startingDifference: string;
  totalGreen?: string;
}

export default function Dashboard() {
  const { toast } = useToast();
  const today = new Date().toISOString().split('T')[0];
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showDayStart, setShowDayStart] = useState(false);
  const [showEditVendor, setShowEditVendor] = useState(false);
  const [showEditAmounts, setShowEditAmounts] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editingAmountsVendor, setEditingAmountsVendor] = useState<DashboardData | null>(null);
  const [newVendor, setNewVendor] = useState({ number: "", name: "" });
  const [saleAmount, setSaleAmount] = useState("");
  const [dayStartDifferences, setDayStartDifferences] = useState<{[key: number]: string}>({});
  const [editPassword, setEditPassword] = useState("");
  const [editPhoneAmount, setEditPhoneAmount] = useState("");
  const [editTvAmount, setEditTvAmount] = useState("");
  const [showSalesHistory, setShowSalesHistory] = useState(false);
  const [showWeeklyTrends, setShowWeeklyTrends] = useState(false);
  const [quickSaleAmount, setQuickSaleAmount] = useState("");

  // Fetch vendors
  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  // Fetch dashboard data
  const { data: dashboardData = [] } = useQuery<DashboardData[]>({
    queryKey: ["/api/dashboard", today],
  });

  // Fetch today's sales history
  const { data: todayPhoneSales = [] } = useQuery({
    queryKey: ["/api/phone-sales", today],
    enabled: showSalesHistory,
  });

  const { data: todayTvSales = [] } = useQuery({
    queryKey: ["/api/tv-sales", today], 
    enabled: showSalesHistory,
  });

  // Add vendor mutation
  const addVendorMutation = useMutation({
    mutationFn: async (vendor: { number: string; name: string }) => {
      const response = await apiRequest("POST", "/api/vendors", vendor);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setShowAddVendor(false);
      setNewVendor({ number: "", name: "" });
      toast({ title: "Vendedor agregado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al agregar vendedor", variant: "destructive" });
    },
  });

  // Edit vendor mutation
  const editVendorMutation = useMutation({
    mutationFn: async ({ id, vendor }: { id: number; vendor: { number: string; name: string } }) => {
      const response = await apiRequest("PUT", `/api/vendors/${id}`, vendor);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setShowEditVendor(false);
      setEditingVendor(null);
      toast({ title: "Vendedor actualizado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al actualizar vendedor", variant: "destructive" });
    },
  });

  // Delete vendor mutation
  const deleteVendorMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/vendors/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Vendedor eliminado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar vendedor", variant: "destructive" });
    },
  });

  // Day start mutation
  const dayStartMutation = useMutation({
    mutationFn: async (differences: { vendorId: number; amount: string }[]) => {
      const response = await fetch("/api/day-start", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ date: today, differences }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al iniciar el día');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard", today] });
      setShowDayStart(false);
      setDayStartDifferences({});
      toast({ title: "Día iniciado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al iniciar el día", variant: "destructive" });
    },
  });

  // Phone sale mutation
  const phoneSaleMutation = useMutation({
    mutationFn: async ({ vendorId, amount }: { vendorId: number; amount: string }) => {
      const response = await fetch("/api/phone-sales", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vendorId, amount }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al registrar venta de teléfono');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard", today] });
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      setSaleAmount("");
      toast({ title: "Venta de telefonía registrada" });
    },
  });

  // TV sale mutation
  const tvSaleMutation = useMutation({
    mutationFn: async ({ vendorId, amount }: { vendorId: number; amount: string }) => {
      const response = await fetch("/api/tv-sales", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vendorId, amount }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al registrar venta de TV');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard", today] });
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      setSaleAmount("");
      toast({ title: "Venta de televisión registrada" });
    },
  });

  // Clear day mutation
  const clearDayMutation = useMutation({
    mutationFn: async (date: string) => {
      const response = await fetch(`/api/day/${date}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al borrar el día');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard", today] });
      setShowDayStart(false);
      toast({ title: "Día borrado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al borrar el día", variant: "destructive" });
    },
  });

  // Edit amounts mutation
  const editAmountsMutation = useMutation({
    mutationFn: async ({ vendorId, password, phoneAmount, tvAmount }: { 
      vendorId: number; 
      password: string; 
      phoneAmount: string; 
      tvAmount: string; 
    }) => {
      const response = await fetch(`/api/vendor-amounts/${vendorId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          password, 
          phoneAmount, 
          tvAmount 
        }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al editar montos');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard", today] });
      setShowEditAmounts(false);
      setEditingAmountsVendor(null);
      setEditPassword("");
      setEditPhoneAmount("");
      setEditTvAmount("");
      toast({ title: "Importes actualizados exitosamente" });
    },
    onError: (error: any) => {
      toast({ 
        title: error.message || "Error al actualizar importes", 
        variant: "destructive" 
      });
    },
  });

  const handleAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (newVendor.number && newVendor.name) {
      addVendorMutation.mutate(newVendor);
    }
  };

  const handleDayStart = (e: React.FormEvent) => {
    e.preventDefault();
    const differences = Object.entries(dayStartDifferences)
      .filter(([_, amount]) => amount !== "")
      .map(([vendorId, amount]) => ({
        vendorId: parseInt(vendorId),
        amount: amount
      }));
    
    if (differences.length > 0) {
      dayStartMutation.mutate(differences);
    } else {
      toast({ title: "Debe ingresar al menos una diferencia", variant: "destructive" });
    }
  };

  const handleEditVendor = (vendor: Vendor) => {
    setEditingVendor(vendor);
    setShowEditVendor(true);
  };

  const handleEditAmounts = (vendorData: DashboardData) => {
    setEditingAmountsVendor(vendorData);
    setEditPhoneAmount(vendorData.phoneToday);
    setEditTvAmount(vendorData.tvTotal);
    setShowEditAmounts(true);
  };

  const handleClearDay = () => {
    if (confirm("¿Está seguro de que desea borrar todos los datos del día? Esta acción no se puede deshacer.")) {
      clearDayMutation.mutate(today);
    }
  };

  const handleEditVendorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingVendor) {
      editVendorMutation.mutate({
        id: editingVendor.id,
        vendor: { number: editingVendor.number, name: editingVendor.name }
      });
    }
  };

  const handleEditAmountsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAmountsVendor && editPassword && editPhoneAmount && editTvAmount) {
      editAmountsMutation.mutate({
        vendorId: editingAmountsVendor.vendor.id,
        password: editPassword,
        phoneAmount: editPhoneAmount,
        tvAmount: editTvAmount,
      });
    }
  };

  const handleDifferenceChange = (vendorId: number, value: string) => {
    setDayStartDifferences(prev => ({
      ...prev,
      [vendorId]: value
    }));
  };

  const handleSale = (vendorId: number, type: 'phone' | 'tv') => {
    const amount = prompt(`Ingrese el monto de la venta de ${type === 'phone' ? 'telefonía' : 'televisión'}:`);
    if (amount && !isNaN(parseFloat(amount))) {
      if (type === 'phone') {
        phoneSaleMutation.mutate({ vendorId, amount });
      } else {
        tvSaleMutation.mutate({ vendorId, amount });
      }
    }
  };

  // Quick sale handler - no prompts, uses quickSaleAmount
  const handleQuickSale = (vendorId: number, type: 'phone' | 'tv') => {
    if (quickSaleAmount && !isNaN(parseFloat(quickSaleAmount))) {
      if (type === 'phone') {
        phoneSaleMutation.mutate({ vendorId, amount: quickSaleAmount });
      } else {
        tvSaleMutation.mutate({ vendorId, amount: quickSaleAmount });
      }
      setQuickSaleAmount(""); // Clear after use
    } else {
      toast({ title: "Ingrese un monto válido para venta rápida", variant: "destructive" });
    }
  };



  // Sort vendors by accumulated phone sales (green history) - lowest to highest
  const sortedDashboardData = [...dashboardData].sort((a, b) => {
    const aPhoneTotal = parseFloat(a.totalGreen || a.phoneToday || "0") + parseFloat(a.startingDifference || "0");
    const bPhoneTotal = parseFloat(b.totalGreen || b.phoneToday || "0") + parseFloat(b.startingDifference || "0");
    return aPhoneTotal - bPhoneTotal;
  });

  // Add keyboard event listener
  useEffect(() => {
    const handleKeyboardEvent = (e: KeyboardEvent) => {
      if (e.altKey && quickSaleAmount) {
        const key = e.key;
        const vendorIndex = parseInt(key) - 1;
        if (vendorIndex >= 0 && vendorIndex < sortedDashboardData.length) {
          e.preventDefault();
          if (e.shiftKey) {
            handleQuickSale(sortedDashboardData[vendorIndex].vendor.id, 'tv');
          } else {
            handleQuickSale(sortedDashboardData[vendorIndex].vendor.id, 'phone');
          }
        }
      }
    };
    
    document.addEventListener('keydown', handleKeyboardEvent);
    return () => document.removeEventListener('keydown', handleKeyboardEvent);
  }, [quickSaleAmount, sortedDashboardData]);

  // Find vendor with lowest TV sales for highlighting
  const lowestTvVendor = dashboardData.reduce((prev, current) => {
    const prevTv = parseFloat(prev.tvTotal || "0");
    const currentTv = parseFloat(current.tvTotal || "0");
    return currentTv < prevTv ? current : prev;
  }, dashboardData[0]);

  // Find vendor with lowest green total (phone + TV + starting difference) for phone sales assignment
  const lowestGreenVendor = sortedDashboardData[0]; // Already sorted by lowest green total first

  return (
    <div className="dashboard-bg">
      {/* Header */}
      <header className="header-professional">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="samsung-logo-container">
                <svg className="w-36 h-14" viewBox="0 0 450 90" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="samsungGradientPro" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="50%" stopColor="#f8fafc" />
                      <stop offset="100%" stopColor="#e2e8f0" />
                    </linearGradient>
                    <filter id="textShadow">
                      <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.3"/>
                    </filter>
                  </defs>
                  <text x="225" y="55" textAnchor="middle" fill="url(#samsungGradientPro)" fontSize="32" fontWeight="bold" fontFamily="Arial, sans-serif" letterSpacing="3px" filter="url(#textShadow)">SAMSUNG</text>
                </svg>
              </div>
              <div className="bg-gradient-to-r from-blue-100 to-indigo-100 px-4 py-2 rounded-lg shadow-sm border border-blue-200">
                <span className="text-sm font-semibold text-blue-800 tracking-wide">
                  {new Date().toLocaleDateString('es-ES', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-6">
              {/* Vendor for Phone Sales (Green) */}
              <div className="text-center">
                <div className="text-sm text-gray-500">Próxima Venta Telefonía</div>
                <div className="text-lg font-bold text-green-700">
                  {lowestGreenVendor?.vendor.name.split(' ')[0] || 'N/A'}
                </div>
              </div>
              
              {/* Vendor for TV Sales (Red) */}
              <div className="text-center">
                <div className="text-sm text-gray-500">Próxima Venta Televisión</div>
                <div className="text-lg font-bold text-red-700">
                  {lowestTvVendor?.vendor.name.split(' ')[0] || 'N/A'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Control Panel */}
        <div className="card-control-panel mb-8 animate-fade-in">
          <div className="p-8">
            {/* Quick Sale Input */}
            <div className="mb-6 flex justify-center">
              <div className="w-80">
                <Label htmlFor="quickSale" className="text-2xl font-bold text-indigo-800 mb-4 block text-center">🚀 Venta Rápida</Label>
                <Input
                  id="quickSale"
                  type="number"
                  placeholder="Ingrese el monto..."
                  value={quickSaleAmount}
                  onChange={(e) => setQuickSaleAmount(e.target.value)}
                  className="text-3xl font-bold text-center py-6 px-4 border-2 border-indigo-300 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
                <div className="text-center mt-3 text-sm text-gray-500 space-y-1">
                  <div>Alt + 1-4: Teléfono</div>
                  <div>Alt + Shift + 1-4: TV</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Dialog open={showDayStart} onOpenChange={setShowDayStart}>
                <DialogTrigger asChild>
                  <Button className="btn-control bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white focus:ring-slate-200">
                    <Play className="w-5 h-5 mr-2" />
                    Arranque de Día
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Arranque de Día - Diferencias</DialogTitle>
                    <DialogDescription>
                      Configure las diferencias del día anterior para cada vendedor
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleDayStart} className="space-y-4">
                    <div className="space-y-3">
                      <p className="text-sm text-gray-600">
                        Ingrese las diferencias del día anterior para cada vendedor (normalmente valores negativos):
                      </p>
                      {sortedDashboardData.map((data) => {
                        const currentTotal = parseFloat(data.phoneToday || "0") + parseFloat(data.startingDifference || "0");
                        return (
                          <div key={data.vendor.id} className="space-y-2">
                            <Label htmlFor={`difference-${data.vendor.id}`} className="flex justify-between items-center">
                              <span>{data.vendor.name} ({data.vendor.number})</span>
                              <span className={`text-sm ${currentTotal < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                Actual: €{currentTotal.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                              </span>
                            </Label>
                            <Input
                              id={`difference-${data.vendor.id}`}
                              type="number"
                              step="0.01"
                              value={dayStartDifferences[data.vendor.id] || ""}
                              onChange={(e) => handleDifferenceChange(data.vendor.id, e.target.value)}
                              placeholder="Ej: -150.00"
                              className="text-right"
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between items-center pt-4">
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={handleClearDay}
                        disabled={clearDayMutation.isPending}
                      >
                        Borrar Día
                      </Button>
                      <div className="flex space-x-3">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowDayStart(false)}
                        >
                          Cancelar
                        </Button>
                        <Button type="submit" disabled={dayStartMutation.isPending} className="btn-primary-modern">
                          Iniciar Día
                        </Button>
                      </div>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="bg-green-600 hover:bg-green-700 text-white">
                    <Phone className="w-5 h-5 mr-2" />
                    Venta Telefonía
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  {vendors.map((vendor) => (
                    <DropdownMenuItem
                      key={vendor.id}
                      onClick={() => handleSale(vendor.id, 'phone')}
                      className="hover:bg-telefonia-50"
                    >
                      {vendor.name} ({vendor.number})
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="bg-red-600 hover:bg-red-700 text-white">
                    <Tv className="w-5 h-5 mr-2" />
                    Venta Televisión
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  {vendors.map((vendor) => (
                    <DropdownMenuItem
                      key={vendor.id}
                      onClick={() => handleSale(vendor.id, 'tv')}
                      className="hover:bg-television-50"
                    >
                      {vendor.name} ({vendor.number})
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="btn-admin-modern">
                    <Shield className="w-5 h-5 mr-2" />
                    Admin
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setShowSalesHistory(!showSalesHistory)}>
                    <History className="w-4 h-4 mr-2" />
                    Historial Hoy
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowWeeklyTrends(!showWeeklyTrends)}>
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Tendencias
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => window.open('/admin', '_blank')}>
                    <Shield className="w-4 h-4 mr-2" />
                    Panel Administrativo
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Sales History Panel */}
        {showSalesHistory && (
          <div className="card-modern mb-8 animate-slide-up">
            <div className="vendor-header">
              <h3 className="text-xl font-bold text-slate-800">📊 Historial de Ventas del Día</h3>
            </div>
            <div className="vendor-content">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-lg font-bold text-green-800 mb-4 flex items-center">
                    <Phone className="w-5 h-5 mr-2" />
                    Ventas de Telefonía
                  </h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {todayPhoneSales.length > 0 ? (
                      todayPhoneSales.map((sale: any, index: number) => (
                        <div key={index} className="stat-container">
                          <span className="text-sm font-medium text-slate-700">
                            {vendors.find(v => v.id === sale.vendorId)?.name || 'N/A'}
                          </span>
                          <span className="stat-value-telefonia">
                            €{parseFloat(sale.amount).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-500 text-sm italic">Sin ventas de telefonía hoy</p>
                    )}
                  </div>
                </div>
                <div>
                  <h4 className="text-lg font-bold text-red-800 mb-4 flex items-center">
                    <Tv className="w-5 h-5 mr-2" />
                    Ventas de Televisión
                  </h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {todayTvSales.length > 0 ? (
                      todayTvSales.slice(0, 10).map((sale: any, index: number) => (
                        <div key={index} className="stat-container">
                          <span className="text-sm font-medium text-slate-700">
                            {vendors.find(v => v.id === sale.vendorId)?.name || 'N/A'}
                          </span>
                          <span className="stat-value-television">
                            €{parseFloat(sale.amount).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-500 text-sm italic">Sin ventas de televisión hoy</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Weekly Trends Panel */}
        {showWeeklyTrends && (
          <Card className="mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Tendencias de la Semana</h3>
            </div>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {sortedDashboardData.map((data, index) => (
                  <div key={data.vendor.id} className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-sm font-medium text-gray-700">{data.vendor.name.split(' ')[0]}</div>
                    <div className="text-lg font-bold text-telefonia-600 mt-2">
                      €{(parseFloat(data.totalGreen || data.phoneToday || "0") + parseFloat(data.startingDifference || "0")).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs text-gray-500">Posición #{index + 1}</div>
                    <div className="mt-2 text-sm">
                      <div className="text-telefonia-600">Tel: €{data.phoneToday}</div>
                      <div className="text-television-600">TV: €{data.tvTotal}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Vendors Management */}
        <div className="card-modern mb-8">
          <div className="vendor-header">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-800">Gestión de Vendedores</h2>
              <Dialog open={showAddVendor} onOpenChange={setShowAddVendor}>
                <DialogTrigger asChild>
                  <Button className="btn-control bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white focus:ring-slate-200">
                    <Plus className="w-4 h-4 mr-2" />
                    Agregar Vendedor
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Agregar Nuevo Vendedor</DialogTitle>
                    <DialogDescription>
                      Complete la información del nuevo vendedor
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddVendor} className="space-y-4">
                    <div>
                      <Label htmlFor="number">Número de Vendedor</Label>
                      <Input
                        id="number"
                        value={newVendor.number}
                        onChange={(e) => setNewVendor({ ...newVendor, number: e.target.value })}
                        placeholder="Ej: 12345678"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="name">Nombre Completo</Label>
                      <Input
                        id="name"
                        value={newVendor.name}
                        onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })}
                        placeholder="Ej: María García López"
                        required
                      />
                    </div>
                    <div className="flex justify-end space-x-3 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowAddVendor(false)}
                      >
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={addVendorMutation.isPending}>
                        Agregar Vendedor
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Edit Vendor Dialog */}
          <Dialog open={showEditVendor} onOpenChange={setShowEditVendor}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Editar Vendedor</DialogTitle>
                <DialogDescription>
                  Modifique la información del vendedor
                </DialogDescription>
              </DialogHeader>
              {editingVendor && (
                <form onSubmit={handleEditVendorSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="edit-number">Número de Vendedor</Label>
                    <Input
                      id="edit-number"
                      value={editingVendor.number}
                      onChange={(e) => setEditingVendor({ ...editingVendor, number: e.target.value })}
                      placeholder="Ej: 12345678"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-name">Nombre Completo</Label>
                    <Input
                      id="edit-name"
                      value={editingVendor.name}
                      onChange={(e) => setEditingVendor({ ...editingVendor, name: e.target.value })}
                      placeholder="Ej: María García López"
                      required
                    />
                  </div>
                  <div className="flex justify-end space-x-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowEditVendor(false);
                        setEditingVendor(null);
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={editVendorMutation.isPending}>
                      Actualizar Vendedor
                    </Button>
                  </div>
                </form>
              )}
            </DialogContent>
          </Dialog>

          {/* Edit Amounts Dialog */}
          <Dialog open={showEditAmounts} onOpenChange={setShowEditAmounts}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Editar Importes</DialogTitle>
                <DialogDescription>
                  Modifique los importes del vendedor. Se requiere clave de seguridad.
                </DialogDescription>
              </DialogHeader>
              {editingAmountsVendor && (
                <form onSubmit={handleEditAmountsSubmit} className="space-y-4">
                  <div className="text-sm text-gray-600 mb-4">
                    Vendedor: <strong>{editingAmountsVendor.vendor.name}</strong>
                  </div>
                  <div>
                    <Label htmlFor="edit-phone-amount" className="text-green-700 font-semibold">Importe Telefonía (Verde)</Label>
                    <Input
                      id="edit-phone-amount"
                      type="number"
                      step="0.01"
                      value={editPhoneAmount}
                      onChange={(e) => setEditPhoneAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-tv-amount" className="text-red-700 font-semibold">Importe Televisión (Rojo)</Label>
                    <Input
                      id="edit-tv-amount"
                      type="number"
                      step="0.01"
                      value={editTvAmount}
                      onChange={(e) => setEditTvAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-password">Clave de Seguridad</Label>
                    <Input
                      id="edit-password"
                      type="password"
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      placeholder="Ingrese la clave"
                      required
                    />

                  </div>
                  <div className="flex justify-end space-x-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowEditAmounts(false);
                        setEditingAmountsVendor(null);
                        setEditPassword("");
                        setEditPhoneAmount("");
                        setEditTvAmount("");
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={editAmountsMutation.isPending}>
                      Actualizar Importes
                    </Button>
                  </div>
                </form>
              )}
            </DialogContent>
          </Dialog>
          <div className="table-modern">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-slate-700 font-semibold">Número</TableHead>
                  <TableHead className="text-slate-700 font-semibold">Nombre</TableHead>
                  <TableHead className="text-green-700 font-semibold">Telefonía Hoy</TableHead>
                  <TableHead className="text-red-700 font-semibold">Televisión Total</TableHead>
                  <TableHead className="text-slate-700 font-semibold">Venta Rápida</TableHead>
                  <TableHead className="text-slate-700 font-semibold">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedDashboardData.map((data) => (
                  <TableRow key={data.vendor.id}>
                    <TableCell className="font-medium">{data.vendor.number}</TableCell>
                    <TableCell>
                      {data.vendor.name}
                      {data.vendor.number === "58153990" && (
                        <Badge variant="secondary" className="ml-2 bg-yellow-100 text-yellow-800">
                          +18%
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="badge-telefonia-modern">
                        €{(parseFloat(data.totalGreen || data.phoneToday || "0") + parseFloat(data.startingDifference || "0")).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <div className="badge-television-modern">
                          €{parseFloat(data.tvTotal || "0").toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                        </div>
                        {lowestTvVendor && data.vendor.id === lowestTvVendor.vendor.id && (
                          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300 text-xs">
                            ⭐ PRÓXIMO
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Button 
                          size="sm" 
                          onClick={() => handleQuickSale(data.vendor.id, 'phone')}
                          disabled={!quickSaleAmount || phoneSaleMutation.isPending}
                          className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1"
                          title="Venta Rápida Teléfono"
                        >
                          <Phone className="w-3 h-3 mr-1" />
                          <Zap className="w-3 h-3" />
                        </Button>
                        <Button 
                          size="sm" 
                          onClick={() => handleQuickSale(data.vendor.id, 'tv')}
                          disabled={!quickSaleAmount || tvSaleMutation.isPending}
                          className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1"
                          title="Venta Rápida TV"
                        >
                          <Tv className="w-3 h-3 mr-1" />
                          <Zap className="w-3 h-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => handleEditVendor(data.vendor)}
                          title="Editar Vendedor"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => handleEditAmounts(data)}
                          title="Editar Importes"
                        >
                          <BarChart3 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteVendorMutation.mutate(data.vendor.id)}
                          disabled={deleteVendorMutation.isPending}
                          title="Eliminar Vendedor"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>


      </div>


    </div>
  );
}
