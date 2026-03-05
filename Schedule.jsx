import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useSearchParams } from 'react-router-dom';
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Calendar as CalendarIcon,
  Clock,
  User,
  Filter,
  LayoutGrid,
  List
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import AppointmentForm from '@/components/schedule/AppointmentForm';
import AppointmentCard from '@/components/schedule/AppointmentCard';

export default function Schedule() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState([]);
  const [dentists, setDentists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('day'); // day, week
  const [selectedDentist, setSelectedDentist] = useState('all');
  const [showForm, setShowForm] = useState(searchParams.get('action') === 'new');
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [selectedDate, viewMode]);

  const loadData = async () => {
    try {
      const users = await base44.entities.User.list();
      const dents = users.filter(u => u.role === 'dentista');
      setDentists(dents);
    } catch (error) {
      console.error('Erro ao carregar dentistas:', error);
    }
  };

  const loadAppointments = async () => {
    setLoading(true);
    try {
      let start, end;
      if (viewMode === 'day') {
        start = format(selectedDate, 'yyyy-MM-dd');
        end = start;
      } else {
        const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
        const weekEnd = endOfWeek(selectedDate, { weekStartsOn: 1 });
        start = format(weekStart, 'yyyy-MM-dd');
        end = format(weekEnd, 'yyyy-MM-dd');
      }

      const data = await base44.entities.Appointment.list();
      const filtered = data.filter(apt => {
        const aptDate = apt.date;
        return aptDate >= start && aptDate <= end;
      });
      
      setAppointments(filtered.sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.start_time.localeCompare(b.start_time);
      }));
    } catch (error) {
      console.error('Erro ao carregar agenda:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (data) => {
    try {
      if (editingAppointment) {
        await base44.entities.Appointment.update(editingAppointment.id, data);
      } else {
        await base44.entities.Appointment.create(data);
      }
      await loadAppointments();
      setShowForm(false);
      setEditingAppointment(null);
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const handleStatusChange = async (appointment, newStatus) => {
    await base44.entities.Appointment.update(appointment.id, { status: newStatus });
    await loadAppointments();
  };

  const handleDelete = async (appointment) => {
    if (confirm('Tem certeza que deseja excluir este agendamento?')) {
      await base44.entities.Appointment.delete(appointment.id);
      await loadAppointments();
    }
  };

  const navigateDate = (direction) => {
    const days = viewMode === 'day' ? 1 : 7;
    setSelectedDate(prev => addDays(prev, direction * days));
  };

  const getFilteredAppointments = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return appointments
      .filter(apt => apt.date === dateStr)
      .filter(apt => selectedDentist === 'all' || apt.dentist_id === selectedDentist);
  };

  const timeSlots = [];
  for (let h = 7; h <= 20; h++) {
    timeSlots.push(`${h.toString().padStart(2, '0')}:00`);
    timeSlots.push(`${h.toString().padStart(2, '0')}:30`);
  }

  const weekDays = viewMode === 'week' 
    ? eachDayOfInterval({
        start: startOfWeek(selectedDate, { weekStartsOn: 1 }),
        end: endOfWeek(selectedDate, { weekStartsOn: 1 })
      })
    : [selectedDate];

  const statusColors = {
    agendado: 'border-l-blue-500 bg-blue-50',
    confirmado: 'border-l-green-500 bg-green-50',
    em_atendimento: 'border-l-yellow-500 bg-yellow-50',
    atendido: 'border-l-emerald-500 bg-emerald-50',
    faltou: 'border-l-red-500 bg-red-50',
    cancelado: 'border-l-slate-400 bg-slate-50',
    reagendado: 'border-l-purple-500 bg-purple-50'
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agenda</h1>
          <p className="text-slate-500 mt-1">
            {format(selectedDate, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex border rounded-lg overflow-hidden">
            <Button 
              variant={viewMode === 'day' ? 'default' : 'ghost'} 
              size="sm"
              onClick={() => setViewMode('day')}
              className={viewMode === 'day' ? 'bg-teal-600' : ''}
            >
              <LayoutGrid className="h-4 w-4 mr-1" />
              Dia
            </Button>
            <Button 
              variant={viewMode === 'week' ? 'default' : 'ghost'} 
              size="sm"
              onClick={() => setViewMode('week')}
              className={viewMode === 'week' ? 'bg-teal-600' : ''}
            >
              <List className="h-4 w-4 mr-1" />
              Semana
            </Button>
          </div>

          <Select value={selectedDentist} onValueChange={setSelectedDentist}>
            <SelectTrigger className="w-[180px]">
              <User className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Todos dentistas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos dentistas</SelectItem>
              {dentists.map(d => (
                <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <CalendarIcon className="h-4 w-4 mr-2" />
                Calendário
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>

          <Button onClick={() => { setEditingAppointment(null); setShowForm(true); }} className="bg-teal-600 hover:bg-teal-700">
            <Plus className="h-4 w-4 mr-2" />
            Agendar
          </Button>
        </div>
      </div>

      {/* Navigation */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={() => navigateDate(-1)}>
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedDate(new Date())}>
                Hoje
              </Button>
              <h2 className="text-lg font-semibold">
                {viewMode === 'day' 
                  ? format(selectedDate, "d 'de' MMMM", { locale: ptBR })
                  : `${format(startOfWeek(selectedDate, { weekStartsOn: 1 }), 'd')} - ${format(endOfWeek(selectedDate, { weekStartsOn: 1 }), "d 'de' MMMM", { locale: ptBR })}`
                }
              </h2>
            </div>
            <Button variant="ghost" size="icon" onClick={() => navigateDate(1)}>
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Schedule Grid */}
      {loading ? (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <div className="min-w-[800px]">
              {/* Header */}
              <div className="grid border-b bg-slate-50" style={{ gridTemplateColumns: `80px repeat(${weekDays.length}, 1fr)` }}>
                <div className="p-3 border-r"></div>
                {weekDays.map(day => (
                  <div 
                    key={day.toISOString()} 
                    className={`p-3 text-center border-r last:border-r-0 ${
                      isSameDay(day, new Date()) ? 'bg-teal-50' : ''
                    }`}
                  >
                    <p className="text-sm text-slate-500">{format(day, 'EEE', { locale: ptBR })}</p>
                    <p className={`text-lg font-bold ${
                      isSameDay(day, new Date()) ? 'text-teal-600' : 'text-slate-800'
                    }`}>
                      {format(day, 'd')}
                    </p>
                  </div>
                ))}
              </div>

              {/* Time slots */}
              {timeSlots.map(time => (
                <div 
                  key={time} 
                  className="grid border-b last:border-b-0"
                  style={{ gridTemplateColumns: `80px repeat(${weekDays.length}, 1fr)` }}
                >
                  <div className="p-2 border-r text-xs text-slate-500 text-right pr-3">
                    {time}
                  </div>
                  {weekDays.map(day => {
                    const dayAppts = getFilteredAppointments(day).filter(apt => apt.start_time === time);
                    return (
                      <div 
                        key={day.toISOString()} 
                        className="p-1 border-r last:border-r-0 min-h-[48px]"
                      >
                        {dayAppts.map(apt => (
                          <div
                            key={apt.id}
                            onClick={() => {
                              setEditingAppointment(apt);
                              setShowForm(true);
                            }}
                            className={`
                              p-2 rounded-md border-l-4 cursor-pointer
                              hover:shadow-md transition-shadow
                              ${statusColors[apt.status]}
                            `}
                          >
                            <p className="text-xs font-medium truncate">{apt.patient_name}</p>
                            <p className="text-xs text-slate-500 truncate">{apt.procedure}</p>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Appointment Form Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { setShowForm(open); if (!open) setEditingAppointment(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAppointment ? 'Editar Agendamento' : 'Novo Agendamento'}
            </DialogTitle>
          </DialogHeader>
          <AppointmentForm
            appointment={editingAppointment}
            dentists={dentists}
            selectedDate={selectedDate}
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingAppointment(null); }}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}