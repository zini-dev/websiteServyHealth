import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, isToday, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Users, 
  Calendar, 
  DollarSign, 
  Clock, 
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  UserPlus,
  ArrowRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalPatients: 0,
    newPatientsMonth: 0,
    todayAppointments: 0,
    pendingPayments: 0,
    monthRevenue: 0
  });
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd');
      const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd');

      const [patients, appointments, financials] = await Promise.all([
        base44.entities.Patient.list(),
        base44.entities.Appointment.filter({ date: today }),
        base44.entities.Financial.filter({ status: 'pendente' })
      ]);

      const newPatientsThisMonth = patients.filter(p => {
        const createdDate = new Date(p.created_date);
        return createdDate >= startOfMonth(new Date()) && createdDate <= endOfMonth(new Date());
      });

      const monthPayments = await base44.entities.Financial.filter({ status: 'pago' });
      const monthRevenue = monthPayments
        .filter(p => {
          const paymentDate = new Date(p.payment_date);
          return paymentDate >= startOfMonth(new Date()) && paymentDate <= endOfMonth(new Date());
        })
        .reduce((sum, p) => sum + (p.installment_value || p.total_amount || 0), 0);

      const pendingTotal = financials.reduce((sum, f) => sum + (f.installment_value || f.total_amount || 0), 0);

      setStats({
        totalPatients: patients.length,
        newPatientsMonth: newPatientsThisMonth.length,
        todayAppointments: appointments.length,
        pendingPayments: pendingTotal,
        monthRevenue
      });

      setTodayAppointments(appointments.sort((a, b) => a.start_time.localeCompare(b.start_time)).slice(0, 5));
      setPendingPayments(financials.slice(0, 5));

    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const statusColors = {
    agendado: 'bg-blue-100 text-blue-700',
    confirmado: 'bg-green-100 text-green-700',
    em_atendimento: 'bg-yellow-100 text-yellow-700',
    atendido: 'bg-emerald-100 text-emerald-700',
    faltou: 'bg-red-100 text-red-700',
    cancelado: 'bg-slate-100 text-slate-700'
  };

  const statusLabels = {
    agendado: 'Agendado',
    confirmado: 'Confirmado',
    em_atendimento: 'Em atendimento',
    atendido: 'Atendido',
    faltou: 'Faltou',
    cancelado: 'Cancelado'
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">
            {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to={createPageUrl('Patients') + '?action=new'}>
              <UserPlus className="h-4 w-4 mr-2" />
              Novo Paciente
            </Link>
          </Button>
          <Button asChild className="bg-teal-600 hover:bg-teal-700">
            <Link to={createPageUrl('Schedule') + '?action=new'}>
              <Calendar className="h-4 w-4 mr-2" />
              Agendar
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-teal-500 to-teal-600 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-teal-100 text-sm font-medium">Total Pacientes</p>
                <p className="text-3xl font-bold mt-1">{stats.totalPatients}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <Users className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-teal-100">
              <UserPlus className="h-4 w-4 mr-1" />
              +{stats.newPatientsMonth} este mês
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">Consultas Hoje</p>
                <p className="text-3xl font-bold mt-1">{stats.todayAppointments}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <Calendar className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-blue-100">
              <Clock className="h-4 w-4 mr-1" />
              Agendamentos do dia
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm font-medium">Receita do Mês</p>
                <p className="text-3xl font-bold mt-1">
                  R$ {stats.monthRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-emerald-100">
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Pagamentos confirmados
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-sm font-medium">A Receber</p>
                <p className="text-3xl font-bold mt-1">
                  R$ {stats.pendingPayments.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <DollarSign className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-amber-100">
              <AlertCircle className="h-4 w-4 mr-1" />
              Pagamentos pendentes
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Appointments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg font-semibold">Agenda de Hoje</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to={createPageUrl('Schedule')}>
                Ver tudo <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {todayAppointments.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Calendar className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p>Nenhuma consulta agendada para hoje</p>
              </div>
            ) : (
              <div className="space-y-3">
                {todayAppointments.map((apt) => (
                  <div key={apt.id} className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                    <div className="text-center min-w-[60px]">
                      <p className="text-lg font-bold text-slate-800">{apt.start_time}</p>
                      <p className="text-xs text-slate-500">{apt.end_time}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 truncate">{apt.patient_name}</p>
                      <p className="text-sm text-slate-500 truncate">{apt.procedure || 'Consulta'}</p>
                    </div>
                    <Badge className={statusColors[apt.status]}>
                      {statusLabels[apt.status]}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Payments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg font-semibold">Pagamentos Pendentes</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to={createPageUrl('Financial')}>
                Ver tudo <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {pendingPayments.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p>Nenhum pagamento pendente</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingPayments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{payment.patient_name || 'Paciente'}</p>
                      <p className="text-sm text-slate-500">{payment.description || 'Pagamento'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-800">
                        R$ {(payment.installment_value || payment.total_amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-xs text-slate-500">
                        Venc: {format(new Date(payment.due_date), 'dd/MM/yyyy')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}