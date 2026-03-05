import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  MessageSquare,
  Copy,
  Plus,
  Edit,
  Trash2,
  Send,
  Calendar,
  User,
  Phone,
  CheckCircle2,
  Search
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

const templateTypeLabels = {
  confirmacao: 'Confirmação',
  lembrete: 'Lembrete',
  cobranca: 'Cobrança',
  retorno: 'Retorno',
  aniversario: 'Aniversário',
  personalizado: 'Personalizado'
};

export default function Communication() {
  const [templates, setTemplates] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    type: 'confirmacao',
    message: '',
    is_active: true
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const nextWeek = format(addDays(new Date(), 7), 'yyyy-MM-dd');

      const [tmpl, appts] = await Promise.all([
        base44.entities.MessageTemplate.list(),
        base44.entities.Appointment.list('-date', 50)
      ]);

      const upcomingAppts = appts.filter(a => 
        a.date >= today && a.date <= nextWeek && 
        !['cancelado', 'atendido', 'faltou'].includes(a.status)
      );

      setTemplates(tmpl);
      setAppointments(upcomingAppts);
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTemplate = async () => {
    try {
      if (editingTemplate) {
        await base44.entities.MessageTemplate.update(editingTemplate.id, formData);
      } else {
        await base44.entities.MessageTemplate.create(formData);
      }
      await loadData();
      setShowForm(false);
      setEditingTemplate(null);
      resetForm();
    } catch (error) {
      console.error('Erro:', error);
    }
  };

  const handleDeleteTemplate = async (template) => {
    if (confirm('Excluir este modelo?')) {
      await base44.entities.MessageTemplate.delete(template.id);
      await loadData();
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'confirmacao',
      message: '',
      is_active: true
    });
  };

  const handleEditTemplate = (template) => {
    setFormData({
      name: template.name,
      type: template.type,
      message: template.message,
      is_active: template.is_active
    });
    setEditingTemplate(template);
    setShowForm(true);
  };

  const generateMessage = (template, appointment) => {
    let msg = template.message;
    msg = msg.replace('{paciente}', appointment.patient_name || 'Paciente');
    msg = msg.replace('{data}', format(new Date(appointment.date), "dd 'de' MMMM", { locale: ptBR }));
    msg = msg.replace('{horario}', appointment.start_time);
    msg = msg.replace('{procedimento}', appointment.procedure || 'consulta');
    return msg;
  };

  const copyToClipboard = async (text) => {
    await navigator.clipboard.writeText(text);
    toast.success('Mensagem copiada!');
  };

  const openWhatsApp = (phone, message) => {
    const cleanPhone = phone?.replace(/\D/g, '');
    if (!cleanPhone) {
      toast.error('Telefone não disponível');
      return;
    }
    const url = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const defaultTemplates = [
    {
      name: 'Confirmação de Consulta',
      type: 'confirmacao',
      message: 'Olá {paciente}! 😊\n\nLembramos que você tem uma consulta agendada para {data} às {horario}.\n\nPor favor, confirme sua presença respondendo esta mensagem.\n\nAtenciosamente,\nClínica Odonto'
    },
    {
      name: 'Lembrete de Retorno',
      type: 'retorno',
      message: 'Olá {paciente}! 👋\n\nJá faz um tempo desde sua última consulta. Que tal agendar um retorno para cuidar da sua saúde bucal?\n\nEntre em contato conosco para agendar.\n\nAtenciosamente,\nClínica Odonto'
    },
    {
      name: 'Cobrança Amigável',
      type: 'cobranca',
      message: 'Olá {paciente}!\n\nIdentificamos um pagamento pendente em sua conta. Por favor, entre em contato conosco para regularizar.\n\nAgradecemos sua atenção.\nClínica Odonto'
    }
  ];

  const createDefaultTemplates = async () => {
    for (const tmpl of defaultTemplates) {
      await base44.entities.MessageTemplate.create({ ...tmpl, is_active: true });
    }
    await loadData();
    toast.success('Templates criados!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Comunicação</h1>
          <p className="text-slate-500 mt-1">Envie mensagens para seus pacientes</p>
        </div>
        <Button onClick={() => { resetForm(); setEditingTemplate(null); setShowForm(true); }} className="bg-teal-600 hover:bg-teal-700">
          <Plus className="h-4 w-4 mr-2" />
          Novo Template
        </Button>
      </div>

      <Tabs defaultValue="send" className="w-full">
        <TabsList>
          <TabsTrigger value="send">
            <Send className="h-4 w-4 mr-2" />
            Enviar Mensagem
          </TabsTrigger>
          <TabsTrigger value="templates">
            <MessageSquare className="h-4 w-4 mr-2" />
            Templates ({templates.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="send" className="mt-4 space-y-4">
          {/* Upcoming Appointments */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Consultas Próximas</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : appointments.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Calendar className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p>Nenhuma consulta próxima</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {appointments.map(apt => (
                    <div key={apt.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="text-center min-w-[60px]">
                          <p className="text-lg font-bold text-slate-800">
                            {format(new Date(apt.date), 'dd/MM')}
                          </p>
                          <p className="text-sm text-slate-500">{apt.start_time}</p>
                        </div>
                        <div>
                          <p className="font-medium">{apt.patient_name}</p>
                          <p className="text-sm text-slate-500">{apt.procedure || 'Consulta'}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Select onValueChange={(templateId) => {
                          const template = templates.find(t => t.id === templateId);
                          if (template) {
                            setSelectedMessage({
                              appointment: apt,
                              template,
                              message: generateMessage(template, apt)
                            });
                          }
                        }}>
                          <SelectTrigger className="w-[160px]">
                            <SelectValue placeholder="Enviar..." />
                          </SelectTrigger>
                          <SelectContent>
                            {templates.filter(t => t.is_active).map(t => (
                              <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="mt-4">
          <Card>
            <CardContent className="p-4">
              {templates.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p className="text-slate-500 mb-4">Nenhum template cadastrado</p>
                  <Button onClick={createDefaultTemplates} variant="outline">
                    Criar Templates Padrão
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {templates.map(template => (
                    <div key={template.id} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{template.name}</h3>
                            <Badge variant="outline">{templateTypeLabels[template.type]}</Badge>
                            {!template.is_active && (
                              <Badge variant="secondary">Inativo</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEditTemplate(template)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleDeleteTemplate(template)}
                            className="text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 whitespace-pre-wrap line-clamp-3">
                        {template.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Template Form Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { setShowForm(open); if (!open) { setEditingTemplate(null); resetForm(); }}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTemplate ? 'Editar Template' : 'Novo Template'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Nome do template"
              />
            </div>

            <div>
              <Label>Tipo</Label>
              <Select value={formData.type} onValueChange={(v) => setFormData(prev => ({ ...prev, type: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(templateTypeLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Mensagem *</Label>
              <Textarea
                value={formData.message}
                onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                placeholder="Digite a mensagem..."
                rows={6}
              />
              <p className="text-xs text-slate-500 mt-1">
                Variáveis: {'{paciente}'}, {'{data}'}, {'{horario}'}, {'{procedimento}'}
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={handleSaveTemplate}
                disabled={!formData.name || !formData.message}
                className="bg-teal-600 hover:bg-teal-700"
              >
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Message Preview Dialog */}
      <Dialog open={!!selectedMessage} onOpenChange={() => setSelectedMessage(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar Mensagem</DialogTitle>
          </DialogHeader>
          {selectedMessage && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <User className="h-4 w-4 text-slate-400" />
                  <span className="font-medium">{selectedMessage.appointment.patient_name}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{selectedMessage.message}</p>
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => copyToClipboard(selectedMessage.message)}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar
                </Button>
                <Button 
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  onClick={() => {
                    // Here we would need the patient's phone
                    // For now, just copy
                    copyToClipboard(selectedMessage.message);
                    toast.success('Mensagem copiada! Cole no WhatsApp.');
                  }}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  WhatsApp
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}