import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Shield, Download, Edit, Trash2, Phone, Tv, ExternalLink } from "lucide-react";

interface Transaction {
  id: number;
  vendorId: number;
  amount: string;
  date: string;
  timestamp: string;
  type: 'phone' | 'tv';
  vendor: {
    id: number;
    name: string;
    number: string;
  };
  displayDate: string;
  displayTime: string;
}

export default function Admin() {
  const { toast } = useToast();
  const [adminPassword, setAdminPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  // Fetch all transactions
  const { data: transactions = [], refetch: refetchTransactions } = useQuery<Transaction[]>({
    queryKey: ["/api/admin/all-transactions"],
    queryFn: async () => {
      if (!isAuthenticated) return [];
      const response = await fetch(`/api/admin/all-transactions?password=${adminPassword}`);
      if (!response.ok) throw new Error('Failed to fetch transactions');
      return response.json();
    },
    enabled: isAuthenticated,
  });

  // Update transaction mutation
  const updateTransactionMutation = useMutation({
    mutationFn: async ({ id, type, amount }: { id: number; type: 'phone' | 'tv'; amount: string }) => {
      const endpoint = type === 'phone' ? `/api/admin/phone-sale/${id}` : `/api/admin/tv-sale/${id}`;
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: adminPassword, amount }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al actualizar la transacción');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Transacción actualizada",
        description: "La transacción se ha actualizado correctamente",
      });
      setShowEditDialog(false);
      setEditingTransaction(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/all-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      refetchTransactions();
    },
    onError: (error: any) => {
      console.error("Error updating transaction:", error);
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar la transacción",
        variant: "destructive",
      });
    },
  });

  // Delete transaction mutation
  const deleteTransactionMutation = useMutation({
    mutationFn: async ({ id, type }: { id: number; type: 'phone' | 'tv' }) => {
      const endpoint = type === 'phone' ? `/api/admin/phone-sale/${id}` : `/api/admin/tv-sale/${id}`;
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: adminPassword }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al eliminar la transacción');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Transacción eliminada",
        description: "La transacción se ha eliminado correctamente",
      });
      setShowDeleteDialog(false);
      setDeletingTransaction(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/all-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      refetchTransactions();
    },
    onError: (error: any) => {
      console.error("Error deleting transaction:", error);
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar la transacción",
        variant: "destructive",
      });
    },
  });

  const handleLogin = async () => {
    try {
      const response = await fetch(`/api/admin/all-transactions?password=${adminPassword}`);
      if (response.ok) {
        setIsAuthenticated(true);
        toast({
          title: "Acceso autorizado",
          description: "Bienvenido al panel administrativo",
        });
      } else {
        toast({
          title: "Acceso denegado",
          description: "Clave de administrador incorrecta",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al verificar credenciales",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setEditAmount(transaction.amount);
    setShowEditDialog(true);
  };

  const handleDelete = (transaction: Transaction) => {
    setDeletingTransaction(transaction);
    setShowDeleteDialog(true);
  };

  const confirmEdit = () => {
    if (editingTransaction && editAmount) {
      updateTransactionMutation.mutate({
        id: editingTransaction.id,
        type: editingTransaction.type,
        amount: editAmount,
      });
    }
  };

  const confirmDelete = () => {
    if (deletingTransaction) {
      deleteTransactionMutation.mutate({
        id: deletingTransaction.id,
        type: deletingTransaction.type,
      });
    }
  };

  const exportToExcel = () => {
    if (transactions.length === 0) return;

    const csvData = [
      ['Fecha', 'Hora', 'Vendedor', 'Número', 'Tipo', 'Monto (€)'],
      ...transactions.map(t => [
        t.displayDate,
        t.displayTime,
        t.vendor?.name || 'N/A',
        t.vendor?.number || 'N/A',
        t.type === 'phone' ? 'Telefonía' : 'Televisión',
        parseFloat(t.amount).toLocaleString('es-ES', { minimumFractionDigits: 2 })
      ])
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `transacciones_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openInNewWindow = () => {
    const newWindow = window.open('', '_blank', 'width=1200,height=800,scrollbars=yes,resizable=yes');
    if (newWindow && tableRef.current) {
      const tableHtml = tableRef.current.innerHTML;
      newWindow.document.write(`
        <html>
          <head>
            <title>Transacciones - Panel Administrativo</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              table { border-collapse: collapse; width: 100%; }
              th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
              th { background-color: #f4f4f4; }
              .phone { color: #059669; font-weight: bold; }
              .tv { color: #dc2626; font-weight: bold; }
            </style>
          </head>
          <body>
            <h1>Transacciones - Panel Administrativo</h1>
            <p>Generado el: ${new Date().toLocaleString('es-ES')}</p>
            ${tableHtml}
          </body>
        </html>
      `);
      newWindow.document.close();
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center mb-6">
              <Shield className="w-12 h-12 mx-auto mb-4 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Panel Administrativo</h1>
              <p className="text-gray-600 mt-2">Ingrese la clave de administrador para continuar</p>
            </div>
            <div className="space-y-4">
              <div>
                <Label htmlFor="password">Clave de Administrador</Label>
                <Input
                  id="password"
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Ingrese la clave..."
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
              </div>
              <Button onClick={handleLogin} className="w-full">
                <Shield className="w-4 h-4 mr-2" />
                Acceder
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Panel Administrativo</h1>
              <p className="text-gray-600 mt-2">Gestión completa de transacciones</p>
            </div>
            <div className="flex space-x-3">
              <Button onClick={exportToExcel} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Exportar Excel
              </Button>
              <Button onClick={openInNewWindow} variant="outline">
                <ExternalLink className="w-4 h-4 mr-2" />
                Nueva Ventana
              </Button>
              <Button onClick={() => window.location.href = '/'} variant="outline">
                Volver al Dashboard
              </Button>
            </div>
          </div>
        </div>

        <Card>
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">
              Todas las Transacciones ({transactions.length})
            </h2>
          </div>
          <CardContent className="p-0">
            <div ref={tableRef} className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Hora</TableHead>
                    <TableHead>Vendedor</TableHead>
                    <TableHead>Número</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Monto</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => (
                    <TableRow key={`${transaction.type}-${transaction.id}`}>
                      <TableCell>{transaction.displayDate}</TableCell>
                      <TableCell className="text-sm text-gray-600">{transaction.displayTime}</TableCell>
                      <TableCell className="font-medium">
                        {transaction.vendor?.name || 'N/A'}
                      </TableCell>
                      <TableCell>{transaction.vendor?.number || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge className={transaction.type === 'phone' ? 'bg-telefonia-100 text-telefonia-800' : 'bg-television-100 text-television-800'}>
                          {transaction.type === 'phone' ? (
                            <>
                              <Phone className="w-3 h-3 mr-1" />
                              Telefonía
                            </>
                          ) : (
                            <>
                              <Tv className="w-3 h-3 mr-1" />
                              Televisión
                            </>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        €{parseFloat(transaction.amount).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(transaction)}
                            title="Editar Transacción"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(transaction)}
                            title="Eliminar Transacción"
                            className="text-red-600 hover:text-red-700"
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
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar Transacción</DialogTitle>
              <DialogDescription>
                Modifique el monto de la transacción seleccionada
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Vendedor</Label>
                <Input value={editingTransaction?.vendor?.name || ''} disabled />
              </div>
              <div>
                <Label>Tipo</Label>
                <Input 
                  value={editingTransaction?.type === 'phone' ? 'Telefonía' : 'Televisión'} 
                  disabled 
                />
              </div>
              <div>
                <Label htmlFor="editAmount">Nuevo Monto (€)</Label>
                <Input
                  id="editAmount"
                  type="number"
                  step="0.01"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={confirmEdit}
                disabled={updateTransactionMutation.isPending || !editAmount}
              >
                Actualizar
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Eliminar Transacción</DialogTitle>
              <DialogDescription>
                Esta acción no se puede deshacer. ¿Está seguro de que desea eliminar esta transacción?
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <p><strong>Vendedor:</strong> {deletingTransaction?.vendor?.name}</p>
              <p><strong>Tipo:</strong> {deletingTransaction?.type === 'phone' ? 'Telefonía' : 'Televisión'}</p>
              <p><strong>Monto:</strong> €{deletingTransaction && parseFloat(deletingTransaction.amount).toLocaleString('es-ES', { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                Cancelar
              </Button>
              <Button 
                variant="destructive"
                onClick={confirmDelete}
                disabled={deleteTransactionMutation.isPending}
              >
                Eliminar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}