import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  FileText,
  DollarSign,
  Paperclip,
  Edit,
  Clock,
  Heart
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

export default function PatientDetails({ patient, onEdit, onClose }) {
  const [appointments, setAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [financials, setFinancials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (patient) {
      loadPatientData();
    }
  }, [patient]);

  const loadPatientData = async () => {
    try {
      const [appts, recs, fins] = await Promise.all([
        base44.entities.Appointment.filter({ patient_id: patient.id }, '-date', 10),
        base44.entities.MedicalRecord.filter({ patient_id: patient.id }, '-created_date', 10),
        base44.entities.Financial.filter({ patient_id: patient.id }, '-due_date', 10)
      ]);
      setAppointments(appts);
      setRecords(recs);
      setFinancials(fins);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!patient) return null;

  const getInitials = (name) => {
    if (!name) return 'P';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const calculateAge = (birthDate) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const statusColors = {
    agendado: 'bg-blue-100 text-blue-700',
    confirmado: 'bg-green-100 text-green-700',
    atendido: 'bg-emerald-100 text-emerald-700',
    faltou: 'bg-red-100 text-red-700',
    cancelado: 'bg-slate-100 text-slate-700'
  };

  const statusLabels = {
    agendado: 'Agendado',
    confirmado: 'Confirmado',
    atendido: 'Atendido',
    faltou: 'Faltou',
    cancelado: 'Cancelado'
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={patient.photo_url} />
            <AvatarFallback className="bg-teal-100 text-teal-700 text-xl">
              {getInitials(patient.full_name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{patient.full_name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={patient.status === 'ativo' ? 'default' : 'secondary'}>
                {patient.status === 'ativo' ? 'Ativo' : 'Inativo'}
              </Badge>
              {patient.birth_date && (
                <span className="text-sm text-slate-500">
                  {calculateAge(patient.birth_date)} anos
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onEdit}>
            <Edit className="h-4 w-4 mr-2" />
            Editar
          </Button>
          <Button asChild className="bg-teal-600 hover:bg-teal-700">
            <Link to={createPageUrl('Schedule') + `?patient=${patient.id}`}>
              <Calendar className="h-4 w-4 mr-2" />
              Agendar
            </Link>
          </Button>
        </div>
      </div>

      {/* Quick Info */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {patient.phone && (
          <div className="flex items-center gap-2 text-slate-600">
            <Phone className="h-4 w-4 text-slate-400" />
            <span>{patient.phone}</span>
          </div>
        )}
        {patient.email && (
          <div className="flex items-center gap-2 text-slate-600">
            <Mail className="h-4 w-4 text-slate-400" />
            <span className="truncate">{patient.email}</span>
          </div>
        )}
        {patient.city && (
          <div className="flex items-center gap-2 text-slate-600">
            <MapPin className="h-4 w-4 text-slate-400" />
            <span>{patient.city}, {patient.state}</span>
          </div>
        )}
      </div>

      <Tabs defaultValue="info" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="info">Informações</TabsTrigger>
          <TabsTrigger value="history">Consultas</TabsTrigger>
          <TabsTrigger value="records">Prontuário</TabsTrigger>
          <TabsTrigger value="financial">Financeiro</TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-500">Dados Pessoais</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">CPF</span>
                  <span className="text-sm font-medium">{patient.cpf || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Data de Nascimento</span>
                  <span className="text-sm font-medium">
                    {patient.birth_date ? format(new Date(patient.birth_date), 'dd/MM/yyyy') : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Sexo</span>
                  <span className="text-sm font-medium capitalize">{patient.gender || '-'}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-500">Convênio</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Operadora</span>
                  <span className="text-sm font-medium">{patient.health_insurance || 'Particular'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Carteirinha</span>
                  <span className="text-sm font-medium">{patient.insurance_number || '-'}</span>
                </div>
              </CardContent>
            </Card>

            {patient.responsible_name && (
              <Card className="md:col-span-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-500">Responsável</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <span className="text-sm text-slate-500">Nome</span>
                    <p className="font-medium">{patient.responsible_name}</p>
                  </div>
                  <div>
                    <span className="text-sm text-slate-500">CPF</span>
                    <p className="font-medium">{patient.responsible_cpf || '-'}</p>
                  </div>
                  <div>
                    <span className="text-sm text-slate-500">Telefone</span>
                    <p className="font-medium">{patient.responsible_phone || '-'}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {patient.observations && (
              <Card className="md:col-span-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-500">Observações</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{patient.observations}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Calendar className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>Nenhuma consulta registrada</p>
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map(apt => (
                <Card key={apt.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-center min-w-[80px]">
                        <p className="text-lg font-bold text-slate-800">
                          {format(new Date(apt.date), 'dd/MM', { locale: ptBR })}
                        </p>
                        <p className="text-sm text-slate-500">{apt.start_time}</p>
                      </div>
                      <div>
                        <p className="font-medium">{apt.procedure || 'Consulta'}</p>
                        <p className="text-sm text-slate-500">{apt.dentist_name}</p>
                      </div>
                    </div>
                    <Badge className={statusColors[apt.status]}>
                      {statusLabels[apt.status]}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="records" className="mt-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FileText className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>Nenhum registro no prontuário</p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map(record => (
                <Card key={record.id} className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                      <FileText className="h-5 w-5 text-teal-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {record.record_type}
                        </Badge>
                        <span className="text-sm text-slate-500">
                          {format(new Date(record.created_date), "dd/MM/yyyy 'às' HH:mm")}
                        </span>
                      </div>
                      {record.clinical_notes && (
                        <p className="text-sm text-slate-700 mt-2 line-clamp-2">
                          {record.clinical_notes}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 mt-1">Por: {record.dentist_name}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="financial" className="mt-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : financials.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <DollarSign className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>Nenhum registro financeiro</p>
            </div>
          ) : (
            <div className="space-y-3">
              {financials.map(fin => (
                <Card key={fin.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{fin.description || 'Pagamento'}</p>
                      <p className="text-sm text-slate-500">
                        Venc: {format(new Date(fin.due_date), 'dd/MM/yyyy')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-800">
                        R$ {(fin.installment_value || fin.total_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                      <Badge variant={fin.status === 'pago' ? 'default' : fin.status === 'atrasado' ? 'destructive' : 'secondary'}>
                        {fin.status === 'pago' ? 'Pago' : fin.status === 'atrasado' ? 'Atrasado' : 'Pendente'}
                      </Badge>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}