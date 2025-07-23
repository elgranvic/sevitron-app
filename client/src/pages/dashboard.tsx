import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ChevronDown, Phone, Tv, Play, Plus, Edit, Trash2, BarChart3, TrendingUp } from "lucide-react";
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

  // Fetch vendors
  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  // Fetch dashboard data
  const { data: dashboardData = [] } = useQuery<DashboardData[]>({
    queryKey: ["/api/dashboard", today],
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
      await apiRequest("POST", "/api/day-start", { date: today, differences });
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
      await apiRequest("POST", "/api/phone-sales", { vendorId, amount });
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
      await apiRequest("POST", "/api/tv-sales", { vendorId, amount });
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
      await apiRequest("DELETE", `/api/day/${date}`);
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
      await apiRequest("PUT", `/api/vendor-amounts/${vendorId}`, { 
        password, 
        phoneAmount, 
        tvAmount 
      });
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

  // Sort vendors by accumulated phone sales (green history) - lowest to highest
  const sortedDashboardData = [...dashboardData].sort((a, b) => {
    const aPhoneTotal = parseFloat(a.totalGreen || a.phoneToday || "0") + parseFloat(a.startingDifference || "0");
    const bPhoneTotal = parseFloat(b.totalGreen || b.phoneToday || "0") + parseFloat(b.startingDifference || "0");
    return aPhoneTotal - bPhoneTotal;
  });

  // Find vendor with lowest TV sales for highlighting
  const lowestTvVendor = dashboardData.reduce((prev, current) => {
    const prevTv = parseFloat(prev.tvTotal || "0");
    const currentTv = parseFloat(current.tvTotal || "0");
    return currentTv < prevTv ? current : prev;
  }, dashboardData[0]);

  // Calculate totals
  const totalPhoneToday = dashboardData.reduce((sum, data) => sum + parseFloat(data.phoneToday || "0"), 0);
  const totalTvYear = dashboardData.reduce((sum, data) => sum + parseFloat(data.tvTotal || "0"), 0);
  const totalBalance = totalPhoneToday + totalTvYear;

  // Calculate max value for chart scaling including starting differences - use sorted data
  const chartData = sortedDashboardData.map(data => {
    const phoneToday = parseFloat(data.totalGreen || data.phoneToday || "0");
    const startingDiff = parseFloat(data.startingDifference || "0");
    return phoneToday + startingDiff;
  });
  const maxValue = Math.max(...chartData, 0);
  const minValue = Math.min(...chartData, 0);
  const chartScale = Math.max(Math.abs(maxValue), Math.abs(minValue)) * 1.1 || 100;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-semibold text-gray-900">Dashboard de Ventas</h1>
              <div className="bg-blue-50 px-3 py-1 rounded-md">
                <span className="text-sm font-medium text-blue-700">
                  {new Date().toLocaleDateString('es-ES')}
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <div className="text-sm text-gray-500">Balance Total</div>
                <div className="text-lg font-bold text-gray-900">
                  €{totalBalance.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Control Panel */}
        <Card className="mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Panel de Control</h2>
          </div>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Dialog open={showDayStart} onOpenChange={setShowDayStart}>
                <DialogTrigger asChild>
                  <Button className="flex items-center justify-center px-4 py-3 bg-blue-600 hover:bg-blue-700">
                    <Play className="w-4 h-4 mr-2" />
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
                        <Button type="submit" disabled={dayStartMutation.isPending}>
                          Iniciar Día
                        </Button>
                      </div>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="w-full flex items-center justify-center px-4 py-3 bg-telefonia-600 hover:bg-telefonia-700">
                    <Phone className="w-4 h-4 mr-2" />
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
                  <Button className="w-full flex items-center justify-center px-4 py-3 bg-television-600 hover:bg-television-700">
                    <Tv className="w-4 h-4 mr-2" />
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
            </div>
          </CardContent>
        </Card>

        {/* Vendors Management */}
        <Card className="mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Gestión de Vendedores</h2>
              <Dialog open={showAddVendor} onOpenChange={setShowAddVendor}>
                <DialogTrigger asChild>
                  <Button className="px-4 py-2 bg-gray-600 hover:bg-gray-700">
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
                    <Label htmlFor="edit-phone-amount">Importe Telefonía (Verde)</Label>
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
                    <Label htmlFor="edit-tv-amount">Importe Televisión (Rojo)</Label>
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
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Telefonía Hoy</TableHead>
                  <TableHead>Televisión Total</TableHead>
                  <TableHead>Acciones</TableHead>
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
                      <Badge className="bg-telefonia-100 text-telefonia-800">
                        €{(parseFloat(data.totalGreen || data.phoneToday || "0") + parseFloat(data.startingDifference || "0")).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-television-100 text-television-800">
                          €{parseFloat(data.tvTotal || "0").toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                        </Badge>
                        {lowestTvVendor && data.vendor.id === lowestTvVendor.vendor.id && (
                          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300 text-xs">
                            ⭐ PRÓXIMO
                          </Badge>
                        )}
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
        </Card>

        {/* Sales Chart */}
        <Card className="mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Ventas del Día - Visualización</h2>
          </div>
          <CardContent className="p-6">
            <div className="relative h-80">
              {/* Y-axis labels */}
              <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-500 pr-4">
                <span>€{Math.round(chartScale).toLocaleString()}</span>
                <span>€{Math.round(chartScale * 0.8).toLocaleString()}</span>
                <span>€{Math.round(chartScale * 0.6).toLocaleString()}</span>
                <span>€{Math.round(chartScale * 0.4).toLocaleString()}</span>
                <span>€{Math.round(chartScale * 0.2).toLocaleString()}</span>
                <span>€0</span>
              </div>

              {/* Chart area */}
              <div className="ml-16 h-full border-l border-b border-gray-200 relative">
                {/* Grid lines */}
                <div className="absolute inset-0 flex flex-col justify-between">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="border-t border-gray-100" />
                  ))}
                </div>

                {/* Bars */}
                <div className="absolute bottom-0 inset-x-0 flex items-end justify-around h-full px-4">
                  {/* Zero line for negative values */}
                  <div 
                    className="absolute left-0 right-0 border-t-2 border-gray-400"
                    style={{ 
                      bottom: `${Math.abs(minValue) / (maxValue - minValue) * 100}%` 
                    }}
                  />
                  
                  {sortedDashboardData.map((data) => {
                    const phoneAmount = parseFloat(data.phoneToday || "0");
                    const startingDiff = parseFloat(data.startingDifference || "0");
                    const totalAmount = phoneAmount + startingDiff;
                    
                    const isNegative = totalAmount < 0;
                    const heightPercent = Math.abs(totalAmount) / (maxValue - minValue) * 100;
                    const zeroLinePercent = Math.abs(minValue) / (maxValue - minValue) * 100;
                    
                    return (
                      <div key={data.vendor.id} className="flex flex-col items-center space-y-2 relative">
                        {totalAmount !== 0 && (
                          <div
                            className={`w-12 transition-all duration-300 ${
                              isNegative 
                                ? 'bg-red-500 hover:bg-red-600' 
                                : 'bg-telefonia-500 hover:bg-telefonia-600'
                            }`}
                            style={{ 
                              height: `${heightPercent}%`,
                              position: 'absolute',
                              bottom: isNegative ? `${zeroLinePercent - heightPercent}%` : `${zeroLinePercent}%`
                            }}
                            title={`Total: €${totalAmount.toLocaleString('es-ES', { minimumFractionDigits: 2 })} (Hoy: €${phoneAmount.toLocaleString('es-ES', { minimumFractionDigits: 2 })}, Diferencia: €${startingDiff.toLocaleString('es-ES', { minimumFractionDigits: 2 })})`}
                          />
                        )}
                        <span className="text-xs text-gray-600 font-medium" style={{ position: 'absolute', bottom: '-25px', whiteSpace: 'nowrap' }}>
                          {data.vendor.name.split(' ')[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart labels */}
              <div className="mt-6 flex justify-around text-xs text-gray-600">
                {sortedDashboardData.map((data) => (
                  <div key={data.vendor.id} className="text-center">
                    <div className="font-medium">{data.vendor.name.split(' ')[0]}</div>
                    <div className="text-gray-500">
                      €{(parseFloat(data.phoneToday || "0") + parseFloat(data.startingDifference || "0")).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary Card at bottom */}
      <Card className="max-w-7xl mx-auto mb-6">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-telefonia-600">
                €{totalPhoneToday.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-sm text-gray-600">Telefonía Hoy</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-television-600">
                €{totalTvYear.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-sm text-gray-600">Televisión Total</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600">
                €{totalBalance.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-sm text-gray-600">Balance Total</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-600">
                {sortedDashboardData.length}
              </div>
              <div className="text-sm text-gray-600">Vendedores Activos</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
