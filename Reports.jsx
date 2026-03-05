import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format, startOfMonth, endOfMonth, subMonths, eachDayOfInterval, startOfWeek, endOfWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  BarChart3,
  Calendar,
  Users,
  DollarSign,
  TrendingUp,
  FileText,
  Download,
  Filter
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';

const COLORS = ['#14b8a6', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#10b981'];

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));

  const [appointmentsData, setAppointmentsData] = useState([]);
  const [financialData, setFinancialData] = useState([]);
  const [patientsData, setPatientsData] = useState([]);
  const [proceduresData, setProceduresData] = useState([]);

  const [stats, setStats] = useState({
    totalAppointments: 0,
    completedAppointments: 0,
    missedAppointments: 0,
    canceledAppointments: 0,
    newPatients: 0,
    totalRevenue: 0,
    avgTicket: 0
  });

  useEffect(() => {
    loadReports();
  }, [startDate, endDate]);

  useEffect(() => {
    if (period === 'month') {
      setStartDate(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
      setEndDate(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
    } else if (period === 'last3months') {
      setStartDate(format(startOfMonth(subMonths(new Date(), 2)), 'yyyy-MM-dd'));
      setEndDate(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
    } else if (period === 'year') {
      const year = new Date().getFullYear();
      setStartDate(`${year}-01-01`);
      setEndDate(`${year}-12-31`);
    }
  }, [period]);

  const loadReports = async () => {
    setLoading(true);
    try {
      const [appointments, patients, financials] = await Promise.all([
        base44.entities.Appointment.list(),
        base44.entities.Patient.list(),
        base44.entities.Financial.list()
      ]);

      // Filter by date range
      const filteredAppointments = appointments.filter(a => 
        a.date >= startDate && a.date <= endDate
      );

      const filteredFinancials = financials.filter(f => 
        f.type === 'receita' && f.status === 'pago' &&
        f.payment_date >= startDate && f.payment_date <= endDate
      );

      const filteredPatients = patients.filter(p => {
        const created = format(new Date(p.created_date), 'yyyy-MM-dd');
        return created >= startDate && created <= endDate;
      });

      // Calculate stats
      const completed = filteredAppointments.filter(a => a.status === 'atendido').length;
      const missed = filteredAppointments.filter(a => a.status === 'faltou').length;
      const canceled = filteredAppointments.filter(a => a.status === 'cancelado').length;
      const totalRevenue = filteredFinancials.reduce((sum, f) => sum + (f.installment_value || f.total_amount || 0), 0);

      setStats({
        totalAppointments: filteredAppointments.length,
        completedAppointments: completed,
        missedAppointments: missed,
        canceledAppointments: canceled,
        newPatients: filteredPatients.length,
        totalRevenue,
        avgTicket: completed > 0 ? totalRevenue / completed : 0
      });

      // Appointments by status
      const statusCount = {
        atendido: completed,
        faltou: missed,
        cancelado: canceled,
        agendado: filteredAppointments.filter(a => a.status === 'agendado').length,
        confirmado: filteredAppointments.filter(a => a.status === 'confirmado').length
      };
      setAppointmentsData(Object.entries(statusCount).map(([name, value]) => ({ name, value })));

      // Revenue by day/month
      const revenueByDate = {};
      filteredFinancials.forEach(f => {
        const date = format(new Date(f.payment_date), 'dd/MM');
        revenueByDate[date] = (revenueByDate[date] || 0) + (f.installment_value || f.total_amount || 0);
      });
      setFinancialData(Object.entries(revenueByDate).map(([name, value]) => ({ name, value })));

      // Procedures count
      const procCount = {};
      filteredAppointments.forEach(a => {
        if (a.procedure) {
          procCount[a.procedure] = (procCount[a.procedure] || 0) + 1;
        }
      });
      setProceduresData(
        Object.entries(procCount)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([name, value]) => ({ name, value }))
      );

    } catch (error) {
      console.error('Erro ao carregar relatórios:', error);
    } finally {
      setLoading(false);
    }
  };

  const statusLabels = {
    atendido: 'Atendido',
    faltou: 'Faltou',
    cancelado: 'Cancelado',
    agendado: 'Agendado',
    confirmado: 'Confirmado'
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Relatórios</h1>
          <p className="text-slate-500 mt-1">Análise de desempenho da clínica</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Este mês</SelectItem>
              <SelectItem value="last3months">Últimos 3 meses</SelectItem>
              <SelectItem value="year">Este ano</SelectItem>
              <SelectItem value="custom">Personalizado</SelectItem>
            </SelectContent>
          </Select>
          {period === 'custom' && (
            <>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-[150px]"
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-[150px]"
              />
            </>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Total Consultas</p>
                  <p className="text-2xl font-bold">{stats.totalAppointments}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Atendimentos</p>
                  <p className="text-2xl font-bold">{stats.completedAppointments}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                  <Users className="h-5 w-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Novos Pacientes</p>
                  <p className="text-2xl font-bold">{stats.newPatients}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                  <DollarSign className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Receita</p>
                  <p className="text-2xl font-bold">
                    R$ {stats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointments by Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Consultas por Status</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64" />
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={appointmentsData.filter(d => d.value > 0)}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${statusLabels[name] || name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {appointmentsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Receita por Período</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64" />
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={financialData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value) => [`R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Receita']}
                  />
                  <Bar dataKey="value" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Top Procedures */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Procedimentos Mais Realizados</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64" />
            ) : proceduresData.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <FileText className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p>Nenhum procedimento registrado no período</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={proceduresData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={150} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-red-50 border-red-100">
          <CardContent className="p-4">
            <p className="text-sm text-red-600">Faltas</p>
            <p className="text-2xl font-bold text-red-700">{stats.missedAppointments}</p>
            <p className="text-xs text-red-500">
              {stats.totalAppointments > 0 
                ? `${((stats.missedAppointments / stats.totalAppointments) * 100).toFixed(1)}% do total`
                : '0%'
              }
            </p>
          </CardContent>
        </Card>

        <Card className="bg-amber-50 border-amber-100">
          <CardContent className="p-4">
            <p className="text-sm text-amber-600">Cancelamentos</p>
            <p className="text-2xl font-bold text-amber-700">{stats.canceledAppointments}</p>
            <p className="text-xs text-amber-500">
              {stats.totalAppointments > 0 
                ? `${((stats.canceledAppointments / stats.totalAppointments) * 100).toFixed(1)}% do total`
                : '0%'
              }
            </p>
          </CardContent>
        </Card>

        <Card className="bg-teal-50 border-teal-100">
          <CardContent className="p-4">
            <p className="text-sm text-teal-600">Taxa de Comparecimento</p>
            <p className="text-2xl font-bold text-teal-700">
              {stats.totalAppointments > 0 
                ? `${((stats.completedAppointments / stats.totalAppointments) * 100).toFixed(1)}%`
                : '0%'
              }
            </p>
          </CardContent>
        </Card>

        <Card className="bg-emerald-50 border-emerald-100">
          <CardContent className="p-4">
            <p className="text-sm text-emerald-600">Ticket Médio</p>
            <p className="text-2xl font-bold text-emerald-700">
              R$ {stats.avgTicket.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}