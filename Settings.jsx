import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import {
  Building2,
  Clock,
  FileText,
  CreditCard,
  Users,
  Shield,
  Save,
  Plus,
  Edit,
  Trash2,
  UserPlus
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

const weekDays = [
  { value: 'segunda', label: 'Segunda-feira' },
  { value: 'terca', label: 'Terça-feira' },
  { value: 'quarta', label: 'Quarta-feira' },
  { value: 'quinta', label: 'Quinta-feira' },
  { value: 'sexta', label: 'Sexta-feira' },
  { value: 'sabado', label: 'Sábado' },
  { value: 'domingo', label: 'Domingo' }
];

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clinicSettings, setClinicSettings] = useState(null);
  const [procedures, setProcedures] = useState([]);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [showProcedureForm, setShowProcedureForm] = useState(false);
  const [editingProcedure, setEditingProcedure] = useState(null);
  const [showInviteForm, setShowInviteForm] = useState(false);

  const [clinicForm, setClinicForm] = useState({
    clinic_name: '',
    cnpj: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    working_days: ['segunda', 'terca', 'quarta', 'quinta', 'sexta'],
    opening_time: '08:00',
    closing_time: '18:00',
    slot_duration: 30
  });

  const [procedureForm, setProcedureForm] = useState({
    code: '',
    name: '',
    category: 'outro',
    default_price: 0,
    duration_minutes: 30,
    description: '',
    is_active: true
  });

  const [inviteForm, setInviteForm] = useState({
    email: '',
    role: 'recepcao'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [settings, procs, usrs, logs] = await Promise.all([
        base44.entities.ClinicSettings.list(),
        base44.entities.Procedure.list(),
        base44.entities.User.list(),
        base44.entities.AuditLog.list('-created_date', 50)
      ]);

      if (settings.length > 0) {
        setClinicSettings(settings[0]);
        setClinicForm({
          clinic_name: settings[0].clinic_name || '',
          cnpj: settings[0].cnpj || '',
          phone: settings[0].phone || '',
          whatsapp: settings[0].whatsapp || '',
          email: settings[0].email || '',
          address: settings[0].address || '',
          city: settings[0].city || '',
          state: settings[0].state || '',
          zip_code: settings[0].zip_code || '',
          working_days: settings[0].working_days || ['segunda', 'terca', 'quarta', 'quinta', 'sexta'],
          opening_time: settings[0].opening_time || '08:00',
          closing_time: settings[0].closing_time || '18:00',
          slot_duration: settings[0].slot_duration || 30
        });
      }

      setProcedures(procs);
      setUsers(usrs);
      setAuditLogs(logs);
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClinic = async () => {
    setSaving(true);
    try {
      if (clinicSettings) {
        await base44.entities.ClinicSettings.update(clinicSettings.id, clinicForm);
      } else {
        await base44.entities.ClinicSettings.create(clinicForm);
      }
      toast.success('Configurações salvas!');
      await loadData();
    } catch (error) {
      console.error('Erro:', error);
      toast.error('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProcedure = async () => {
    try {
      if (editingProcedure) {
        await base44.entities.Procedure.update(editingProcedure.id, procedureForm);
      } else {
        await base44.entities.Procedure.create(procedureForm);
      }
      await loadData();
      setShowProcedureForm(false);
      setEditingProcedure(null);
      resetProcedureForm();
    } catch (error) {
      console.error('Erro:', error);
    }
  };

  const handleDeleteProcedure = async (proc) => {
    if (confirm('Excluir este procedimento?')) {
      await base44.entities.Procedure.delete(proc.id);
      await loadData();
    }
  };

  const handleInviteUser = async () => {
    try {
      await base44.users.inviteUser(inviteForm.email, inviteForm.role);
      toast.success('Convite enviado!');
      setShowInviteForm(false);
      setInviteForm({ email: '', role: 'recepcao' });
    } catch (error) {
      console.error('Erro:', error);
      toast.error('Erro ao enviar convite');
    }
  };

  const resetProcedureForm = () => {
    setProcedureForm({
      code: '',
      name: '',
      category: 'outro',
      default_price: 0,
      duration_minutes: 30,
      description: '',
      is_active: true
    });
  };

  const handleEditProcedure = (proc) => {
    setProcedureForm({
      code: proc.code || '',
      name: proc.name,
      category: proc.category || 'outro',
      default_price: proc.default_price || 0,
      duration_minutes: proc.duration_minutes || 30,
      description: proc.description || '',
      is_active: proc.is_active !== false
    });
    setEditingProcedure(proc);
    setShowProcedureForm(true);
  };

  const toggleWorkingDay = (day) => {
    setClinicForm(prev => ({
      ...prev,
      working_days: prev.working_days.includes(day)
        ? prev.working_days.filter(d => d !== day)
        : [...prev.working_days, day]
    }));
  };

  const roleLabels = {
    admin: 'Administrador',
    dentista: 'Dentista',
    recepcao: 'Recepção'
  };

  const categoryLabels = {
    preventivo: 'Preventivo',
    restaurador: 'Restaurador',
    endodontia: 'Endodontia',
    periodontia: 'Periodontia',
    cirurgia: 'Cirurgia',
    protese: 'Prótese',
    ortodontia: 'Ortodontia',
    implante: 'Implante',
    estetica: 'Estética',
    outro: 'Outro'
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Configurações</h1>
        <p className="text-slate-500 mt-1">Gerencie as configurações da clínica</p>
      </div>

      <Tabs defaultValue="clinic" className="w-full">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:grid-cols-none lg:flex">
          <TabsTrigger value="clinic">
            <Building2 className="h-4 w-4 mr-2" />
            Clínica
          </TabsTrigger>
          <TabsTrigger value="procedures">
            <FileText className="h-4 w-4 mr-2" />
            Procedimentos
          </TabsTrigger>
          <TabsTrigger value="users">
            <Users className="h-4 w-4 mr-2" />
            Usuários
          </TabsTrigger>
          <TabsTrigger value="logs">
            <Shield className="h-4 w-4 mr-2" />
            Auditoria
          </TabsTrigger>
        </TabsList>

        {/* Clinic Settings */}
        <TabsContent value="clinic" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dados da Clínica</CardTitle>
              <CardDescription>Informações gerais da clínica</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Nome da Clínica *</Label>
                  <Input
                    value={clinicForm.clinic_name}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, clinic_name: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>CNPJ</Label>
                  <Input
                    value={clinicForm.cnpj}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, cnpj: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Telefone</Label>
                  <Input
                    value={clinicForm.phone}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>WhatsApp</Label>
                  <Input
                    value={clinicForm.whatsapp}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, whatsapp: e.target.value }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={clinicForm.email}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Endereço</Label>
                  <Input
                    value={clinicForm.address}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Cidade</Label>
                  <Input
                    value={clinicForm.city}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, city: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Estado</Label>
                  <Input
                    value={clinicForm.state}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, state: e.target.value }))}
                    maxLength={2}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Horário de Funcionamento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="mb-2 block">Dias de Atendimento</Label>
                <div className="flex flex-wrap gap-2">
                  {weekDays.map(day => (
                    <Button
                      key={day.value}
                      type="button"
                      variant={clinicForm.working_days.includes(day.value) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleWorkingDay(day.value)}
                      className={clinicForm.working_days.includes(day.value) ? 'bg-teal-600' : ''}
                    >
                      {day.label.slice(0, 3)}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Abertura</Label>
                  <Input
                    type="time"
                    value={clinicForm.opening_time}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, opening_time: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Fechamento</Label>
                  <Input
                    type="time"
                    value={clinicForm.closing_time}
                    onChange={(e) => setClinicForm(prev => ({ ...prev, closing_time: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Duração do Slot (min)</Label>
                  <Select 
                    value={String(clinicForm.slot_duration)} 
                    onValueChange={(v) => setClinicForm(prev => ({ ...prev, slot_duration: parseInt(v) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 min</SelectItem>
                      <SelectItem value="30">30 min</SelectItem>
                      <SelectItem value="45">45 min</SelectItem>
                      <SelectItem value="60">60 min</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={handleSaveClinic} disabled={saving} className="bg-teal-600 hover:bg-teal-700">
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </div>
        </TabsContent>

        {/* Procedures */}
        <TabsContent value="procedures" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Procedimentos</CardTitle>
                <CardDescription>Gerencie os procedimentos e preços</CardDescription>
              </div>
              <Button onClick={() => { resetProcedureForm(); setEditingProcedure(null); setShowProcedureForm(true); }}>
                <Plus className="h-4 w-4 mr-2" />
                Novo Procedimento
              </Button>
            </CardHeader>
            <CardContent>
              {procedures.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <FileText className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p>Nenhum procedimento cadastrado</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Código</TableHead>
                        <TableHead>Nome</TableHead>
                        <TableHead>Categoria</TableHead>
                        <TableHead>Preço</TableHead>
                        <TableHead>Duração</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[80px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {procedures.map(proc => (
                        <TableRow key={proc.id}>
                          <TableCell className="font-mono text-sm">{proc.code || '-'}</TableCell>
                          <TableCell className="font-medium">{proc.name}</TableCell>
                          <TableCell>{categoryLabels[proc.category] || proc.category}</TableCell>
                          <TableCell>R$ {(proc.default_price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell>{proc.duration_minutes || 30} min</TableCell>
                          <TableCell>
                            <Badge variant={proc.is_active !== false ? 'default' : 'secondary'}>
                              {proc.is_active !== false ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" onClick={() => handleEditProcedure(proc)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDeleteProcedure(proc)} className="text-red-500">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users */}
        <TabsContent value="users" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Usuários</CardTitle>
                <CardDescription>Gerencie os usuários do sistema</CardDescription>
              </div>
              <Button onClick={() => setShowInviteForm(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Convidar Usuário
              </Button>
            </CardHeader>
            <CardContent>
              {users.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Users className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p>Nenhum usuário cadastrado</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Perfil</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map(user => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">{user.full_name}</TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{roleLabels[user.role] || user.role}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={user.is_active !== false ? 'default' : 'secondary'}>
                              {user.is_active !== false ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit Logs */}
        <TabsContent value="logs" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Logs de Auditoria</CardTitle>
              <CardDescription>Últimas ações no sistema</CardDescription>
            </CardHeader>
            <CardContent>
              {auditLogs.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Shield className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p>Nenhum log registrado</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {auditLogs.map(log => (
                    <div key={log.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                      <div className="flex-1">
                        <p className="text-sm">
                          <span className="font-medium">{log.user_name || log.user_email}</span>
                          {' '}
                          <Badge variant="outline" className="text-xs">{log.action}</Badge>
                          {' '}
                          {log.entity_type && <span className="text-slate-500">em {log.entity_type}</span>}
                        </p>
                        {log.description && (
                          <p className="text-sm text-slate-600 mt-1">{log.description}</p>
                        )}
                        <p className="text-xs text-slate-400 mt-1">
                          {new Date(log.created_date).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Procedure Form Dialog */}
      <Dialog open={showProcedureForm} onOpenChange={(open) => { setShowProcedureForm(open); if (!open) { setEditingProcedure(null); resetProcedureForm(); }}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingProcedure ? 'Editar Procedimento' : 'Novo Procedimento'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Código</Label>
                <Input
                  value={procedureForm.code}
                  onChange={(e) => setProcedureForm(prev => ({ ...prev, code: e.target.value }))}
                  placeholder="Ex: PROC001"
                />
              </div>
              <div>
                <Label>Categoria</Label>
                <Select value={procedureForm.category} onValueChange={(v) => setProcedureForm(prev => ({ ...prev, category: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Nome *</Label>
              <Input
                value={procedureForm.name}
                onChange={(e) => setProcedureForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Nome do procedimento"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Preço Padrão</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={procedureForm.default_price}
                  onChange={(e) => setProcedureForm(prev => ({ ...prev, default_price: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <Label>Duração (min)</Label>
                <Input
                  type="number"
                  value={procedureForm.duration_minutes}
                  onChange={(e) => setProcedureForm(prev => ({ ...prev, duration_minutes: parseInt(e.target.value) || 30 }))}
                />
              </div>
            </div>

            <div>
              <Label>Descrição</Label>
              <Textarea
                value={procedureForm.description}
                onChange={(e) => setProcedureForm(prev => ({ ...prev, description: e.target.value }))}
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                checked={procedureForm.is_active}
                onCheckedChange={(checked) => setProcedureForm(prev => ({ ...prev, is_active: checked }))}
              />
              <Label>Procedimento ativo</Label>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowProcedureForm(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveProcedure} disabled={!procedureForm.name} className="bg-teal-600 hover:bg-teal-700">
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invite User Dialog */}
      <Dialog open={showInviteForm} onOpenChange={setShowInviteForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convidar Usuário</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Email *</Label>
              <Input
                type="email"
                value={inviteForm.email}
                onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))}
                placeholder="email@exemplo.com"
              />
            </div>
            <div>
              <Label>Perfil</Label>
              <Select value={inviteForm.role} onValueChange={(v) => setInviteForm(prev => ({ ...prev, role: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="dentista">Dentista</SelectItem>
                  <SelectItem value="recepcao">Recepção</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowInviteForm(false)}>
                Cancelar
              </Button>
              <Button onClick={handleInviteUser} disabled={!inviteForm.email} className="bg-teal-600 hover:bg-teal-700">
                Enviar Convite
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}