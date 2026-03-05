import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format, startOfMonth, endOfMonth, isAfter } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Plus,
  Search,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle2,
  Clock,
  MoreHorizontal,
  Receipt,
  CreditCard,
  Banknote,
  Filter
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import FinancialForm from '@/components/financial/FinancialForm';
import PaymentForm from '@/components/financial/PaymentForm';

const statusConfig = {
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  pago: { label: 'Pago', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  atrasado: { label: 'Atrasado', color: 'bg-red-100 text-red-700', icon: AlertCircle },
  cancelado: { label: 'Cancelado', color: 'bg-slate-100 text-slate-600', icon: null }
};

const paymentMethodLabels = {
  dinheiro: 'Dinheiro',
  pix: 'PIX',
  cartao_credito: 'Cartão Crédito',
  cartao_debito: 'Cartão Débito',
  boleto: 'Boleto',
  cheque: 'Cheque',
  transferencia: 'Transferência'
};

export default function Financial() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [payingRecord, setPayingRecord] = useState(null);
  const [stats, setStats] = useState({
    totalReceitas: 0,
    totalPago: 0,
    totalPendente: 0,
    totalAtrasado: 0
  });

  useEffect(() => {
    loadRecords();
  }, []);

  const loadRecords = async () => {
    try {
      const data = await base44.entities.Financial.list('-due_date');
      
      // Update overdue status
      const today = new Date();
      const updatedData = data.map(r => {
        if (r.status === 'pendente' && isAfter(today, new Date(r.due_date))) {
          return { ...r, status: 'atrasado' };
        }
        return r;
      });

      setRecords(updatedData);
      calculateStats(updatedData);
    } catch (error) {
      console.error('Erro ao carregar registros:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    const monthStart = startOfMonth(new Date());
    const monthEnd = endOfMonth(new Date());

    const monthRecords = data.filter(r => {
      const dueDate = new Date(r.due_date);
      return dueDate >= monthStart && dueDate <= monthEnd && r.type === 'receita';
    });

    setStats({
      totalReceitas: monthRecords.reduce((sum, r) => sum + (r.installment_value || r.total_amount || 0), 0),
      totalPago: monthRecords.filter(r => r.status === 'pago').reduce((sum, r) => sum + (r.installment_value || r.total_amount || 0), 0),
      totalPendente: data.filter(r => r.status === 'pendente' && r.type === 'receita').reduce((sum, r) => sum + (r.installment_value || r.total_amount || 0), 0),
      totalAtrasado: data.filter(r => r.status === 'atrasado' && r.type === 'receita').reduce((sum, r) => sum + (r.installment_value || r.total_amount || 0), 0)
    });
  };

  const handleSave = async (data) => {
    try {
      if (editingRecord) {
        await base44.entities.Financial.update(editingRecord.id, data);
      } else {
        // Create installments if needed
        if (data.installments > 1) {
          const installmentValue = data.total_amount / data.installments;
          const baseDate = new Date(data.due_date);
          
          for (let i = 0; i < data.installments; i++) {
            const dueDate = new Date(baseDate);
            dueDate.setMonth(dueDate.getMonth() + i);
            
            await base44.entities.Financial.create({
              ...data,
              installment_number: i + 1,
              installment_value: installmentValue,
              due_date: format(dueDate, 'yyyy-MM-dd'),
              description: `${data.description} - Parcela ${i + 1}/${data.installments}`
            });
          }
        } else {
          await base44.entities.Financial.create({
            ...data,
            installment_number: 1,
            installment_value: data.total_amount
          });
        }
      }
      await loadRecords();
      setShowForm(false);
      setEditingRecord(null);
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const handlePayment = async (paymentData) => {
    try {
      await base44.entities.Financial.update(payingRecord.id, {
        status: 'pago',
        payment_date: paymentData.payment_date,
        payment_method: paymentData.payment_method,
        observations: paymentData.observations
      });
      await loadRecords();
      setShowPayment(false);
      setPayingRecord(null);
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error);
    }
  };

  const handleDelete = async (record) => {
    if (confirm('Tem certeza que deseja excluir este registro?')) {
      await base44.entities.Financial.delete(record.id);
      await loadRecords();
    }
  };

  const filteredRecords = records.filter(r => {
    const matchesSearch = r.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const receivables = filteredRecords.filter(r => r.type === 'receita');
  const expenses = filteredRecords.filter(r => r.type === 'despesa');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Financeiro</h1>
          <p className="text-slate-500 mt-1">Controle de receitas e despesas</p>
        </div>
        <Button onClick={() => { setEditingRecord(null); setShowForm(true); }} className="bg-teal-600 hover:bg-teal-700">
          <Plus className="h-4 w-4 mr-2" />
          Novo Lançamento
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Receitas do Mês</p>
                <p className="text-2xl font-bold text-slate-800">
                  R$ {stats.totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Recebido</p>
                <p className="text-2xl font-bold text-green-600">
                  R$ {stats.totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Pendente</p>
                <p className="text-2xl font-bold text-yellow-600">
                  R$ {stats.totalPendente.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Atrasado</p>
                <p className="text-2xl font-bold text-red-600">
                  R$ {stats.totalAtrasado.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar por paciente ou descrição..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filtrar status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {Object.entries(statusConfig).map(([key, config]) => (
                  <SelectItem key={key} value={key}>{config.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Records Tabs */}
      <Tabs defaultValue="receivables" className="w-full">
        <TabsList>
          <TabsTrigger value="receivables">
            <TrendingUp className="h-4 w-4 mr-2" />
            Contas a Receber ({receivables.length})
          </TabsTrigger>
          <TabsTrigger value="expenses">
            <TrendingDown className="h-4 w-4 mr-2" />
            Despesas ({expenses.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="receivables" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-6 space-y-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : receivables.length === 0 ? (
                <div className="text-center py-12">
                  <DollarSign className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p className="text-slate-500">Nenhum registro encontrado</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Paciente / Descrição</TableHead>
                        <TableHead>Vencimento</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receivables.map((record) => {
                        const status = statusConfig[record.status] || statusConfig.pendente;
                        return (
                          <TableRow key={record.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium text-slate-800">{record.patient_name || '-'}</p>
                                <p className="text-sm text-slate-500">{record.description}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <p>{format(new Date(record.due_date), 'dd/MM/yyyy')}</p>
                              {record.payment_date && (
                                <p className="text-xs text-green-600">
                                  Pago em {format(new Date(record.payment_date), 'dd/MM/yyyy')}
                                </p>
                              )}
                            </TableCell>
                            <TableCell>
                              <p className="font-semibold">
                                R$ {(record.installment_value || record.total_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                              {record.installments > 1 && (
                                <p className="text-xs text-slate-500">
                                  Parcela {record.installment_number}/{record.installments}
                                </p>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge className={status.color}>{status.label}</Badge>
                            </TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {record.status !== 'pago' && (
                                    <DropdownMenuItem onClick={() => { setPayingRecord(record); setShowPayment(true); }}>
                                      <CheckCircle2 className="h-4 w-4 mr-2" />
                                      Registrar Pagamento
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem onClick={() => handleDelete(record)} className="text-red-600">
                                    Excluir
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {expenses.length === 0 ? (
                <div className="text-center py-12">
                  <Receipt className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p className="text-slate-500">Nenhuma despesa registrada</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Descrição</TableHead>
                        <TableHead>Categoria</TableHead>
                        <TableHead>Vencimento</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expenses.map((record) => {
                        const status = statusConfig[record.status] || statusConfig.pendente;
                        return (
                          <TableRow key={record.id}>
                            <TableCell>{record.description}</TableCell>
                            <TableCell className="capitalize">{record.category?.replace('_', ' ')}</TableCell>
                            <TableCell>{format(new Date(record.due_date), 'dd/MM/yyyy')}</TableCell>
                            <TableCell className="font-semibold text-red-600">
                              - R$ {(record.installment_value || record.total_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell>
                              <Badge className={status.color}>{status.label}</Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Record Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { setShowForm(open); if (!open) setEditingRecord(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Novo Lançamento</DialogTitle>
          </DialogHeader>
          <FinancialForm
            record={editingRecord}
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingRecord(null); }}
          />
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={showPayment} onOpenChange={(open) => { setShowPayment(open); if (!open) setPayingRecord(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Pagamento</DialogTitle>
          </DialogHeader>
          <PaymentForm
            record={payingRecord}
            onSave={handlePayment}
            onCancel={() => { setShowPayment(false); setPayingRecord(null); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}