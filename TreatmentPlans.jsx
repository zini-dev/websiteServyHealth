import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import {
  Plus,
  Search,
  FileText,
  DollarSign,
  CheckCircle2,
  Clock,
  User,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Printer
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import TreatmentPlanForm from '@/components/treatment/TreatmentPlanForm';

const statusConfig = {
  orcado: { label: 'Orçado', color: 'bg-blue-100 text-blue-700' },
  aprovado: { label: 'Aprovado', color: 'bg-green-100 text-green-700' },
  em_andamento: { label: 'Em Andamento', color: 'bg-yellow-100 text-yellow-700' },
  concluido: { label: 'Concluído', color: 'bg-emerald-100 text-emerald-700' },
  cancelado: { label: 'Cancelado', color: 'bg-slate-100 text-slate-600' }
};

export default function TreatmentPlans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const data = await base44.entities.TreatmentPlan.list('-created_date');
      setPlans(data);
    } catch (error) {
      console.error('Erro ao carregar planos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (data) => {
    try {
      if (editingPlan) {
        await base44.entities.TreatmentPlan.update(editingPlan.id, data);
      } else {
        await base44.entities.TreatmentPlan.create(data);
      }
      await loadPlans();
      setShowForm(false);
      setEditingPlan(null);
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const handleDelete = async (plan) => {
    if (confirm('Tem certeza que deseja excluir este plano de tratamento?')) {
      await base44.entities.TreatmentPlan.delete(plan.id);
      await loadPlans();
    }
  };

  const handleStatusChange = async (plan, newStatus) => {
    await base44.entities.TreatmentPlan.update(plan.id, { 
      status: newStatus,
      approval_date: newStatus === 'aprovado' ? format(new Date(), 'yyyy-MM-dd') : plan.approval_date
    });
    await loadPlans();
  };

  const filteredPlans = plans.filter(p => {
    const matchesSearch = p.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Planos de Tratamento</h1>
          <p className="text-slate-500 mt-1">{plans.length} planos cadastrados</p>
        </div>
        <Button onClick={() => { setEditingPlan(null); setShowForm(true); }} className="bg-teal-600 hover:bg-teal-700">
          <Plus className="h-4 w-4 mr-2" />
          Novo Plano
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar por paciente ou título..."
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
                <SelectItem value="all">Todos os status</SelectItem>
                {Object.entries(statusConfig).map(([key, config]) => (
                  <SelectItem key={key} value={key}>{config.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Plans List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : filteredPlans.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p className="text-slate-500">Nenhum plano encontrado</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Paciente / Título</TableHead>
                    <TableHead className="hidden md:table-cell">Procedimentos</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Data</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPlans.map((plan) => {
                    const status = statusConfig[plan.status] || statusConfig.orcado;
                    const proceduresCount = plan.procedures?.length || 0;
                    const completedCount = plan.procedures?.filter(p => p.status === 'concluido').length || 0;
                    
                    return (
                      <TableRow key={plan.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-slate-800">{plan.patient_name}</p>
                            <p className="text-sm text-slate-500">{plan.title}</p>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">
                              {completedCount}/{proceduresCount} concluídos
                            </span>
                            <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-teal-500 rounded-full"
                                style={{ width: `${proceduresCount > 0 ? (completedCount / proceduresCount) * 100 : 0}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold text-slate-800">
                            R$ {(plan.final_value || plan.total_value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge className={status.color}>{status.label}</Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-sm text-slate-500">
                          {format(new Date(plan.created_date), 'dd/MM/yyyy')}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => { setEditingPlan(plan); setShowForm(true); }}>
                                <Edit className="h-4 w-4 mr-2" />
                                Editar
                              </DropdownMenuItem>
                              {plan.status === 'orcado' && (
                                <DropdownMenuItem onClick={() => handleStatusChange(plan, 'aprovado')}>
                                  <CheckCircle2 className="h-4 w-4 mr-2" />
                                  Aprovar
                                </DropdownMenuItem>
                              )}
                              {plan.status === 'aprovado' && (
                                <DropdownMenuItem onClick={() => handleStatusChange(plan, 'em_andamento')}>
                                  <Clock className="h-4 w-4 mr-2" />
                                  Iniciar Tratamento
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => handleDelete(plan)} className="text-red-600">
                                <Trash2 className="h-4 w-4 mr-2" />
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

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { setShowForm(open); if (!open) setEditingPlan(null); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPlan ? 'Editar Plano de Tratamento' : 'Novo Plano de Tratamento'}
            </DialogTitle>
          </DialogHeader>
          <TreatmentPlanForm
            plan={editingPlan}
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingPlan(null); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}