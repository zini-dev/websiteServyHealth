import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Search, AlertCircle, Trash2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

const statusOptions = [
  { value: 'agendado', label: 'Agendado', color: 'bg-blue-100 text-blue-700' },
  { value: 'confirmado', label: 'Confirmado', color: 'bg-green-100 text-green-700' },
  { value: 'em_atendimento', label: 'Em Atendimento', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'atendido', label: 'Atendido', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'faltou', label: 'Faltou', color: 'bg-red-100 text-red-700' },
  { value: 'cancelado', label: 'Cancelado', color: 'bg-slate-100 text-slate-700' },
  { value: 'reagendado', label: 'Reagendado', color: 'bg-purple-100 text-purple-700' }
];

export default function AppointmentForm({ 
  appointment, 
  dentists, 
  selectedDate, 
  onSave, 
  onCancel,
  onStatusChange,
  onDelete 
}) {
  const [patients, setPatients] = useState([]);
  const [procedures, setProcedures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [showPatientSearch, setShowPatientSearch] = useState(false);

  const [formData, setFormData] = useState({
    patient_id: '',
    patient_name: '',
    dentist_id: '',
    dentist_name: '',
    date: format(selectedDate, 'yyyy-MM-dd'),
    start_time: '08:00',
    end_time: '08:30',
    procedure: '',
    status: 'agendado',
    is_emergency: false,
    observations: '',
    return_reminder: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (appointment) {
      setFormData({
        patient_id: appointment.patient_id || '',
        patient_name: appointment.patient_name || '',
        dentist_id: appointment.dentist_id || '',
        dentist_name: appointment.dentist_name || '',
        date: appointment.date || format(selectedDate, 'yyyy-MM-dd'),
        start_time: appointment.start_time || '08:00',
        end_time: appointment.end_time || '08:30',
        procedure: appointment.procedure || '',
        status: appointment.status || 'agendado',
        is_emergency: appointment.is_emergency || false,
        observations: appointment.observations || '',
        return_reminder: appointment.return_reminder || ''
      });
    }
  }, [appointment, selectedDate]);

  const loadData = async () => {
    try {
      const [pats, procs] = await Promise.all([
        base44.entities.Patient.filter({ status: 'ativo' }),
        base44.entities.Procedure.filter({ is_active: true })
      ]);
      setPatients(pats);
      setProcedures(procs);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePatientSelect = (patient) => {
    setFormData(prev => ({
      ...prev,
      patient_id: patient.id,
      patient_name: patient.full_name
    }));
    setShowPatientSearch(false);
    setPatientSearch('');
  };

  const handleDentistSelect = (dentistId) => {
    const dentist = dentists.find(d => d.id === dentistId);
    setFormData(prev => ({
      ...prev,
      dentist_id: dentistId,
      dentist_name: dentist?.full_name || ''
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSave(formData);
    setLoading(false);
  };

  const filteredPatients = patients.filter(p => 
    p.full_name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
    p.phone?.includes(patientSearch)
  );

  const generateTimeOptions = () => {
    const times = [];
    for (let h = 7; h <= 21; h++) {
      times.push(`${h.toString().padStart(2, '0')}:00`);
      times.push(`${h.toString().padStart(2, '0')}:30`);
    }
    return times;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Patient Selection */}
      <div className="space-y-2">
        <Label>Paciente *</Label>
        <Popover open={showPatientSearch} onOpenChange={setShowPatientSearch}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full justify-start">
              <Search className="h-4 w-4 mr-2 text-slate-400" />
              {formData.patient_name || 'Selecionar paciente...'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0" align="start">
            <Command>
              <CommandInput 
                placeholder="Buscar paciente..." 
                value={patientSearch}
                onValueChange={setPatientSearch}
              />
              <CommandList>
                <CommandEmpty>Nenhum paciente encontrado</CommandEmpty>
                <CommandGroup>
                  {filteredPatients.slice(0, 10).map(patient => (
                    <CommandItem 
                      key={patient.id} 
                      onSelect={() => handlePatientSelect(patient)}
                    >
                      <div>
                        <p className="font-medium">{patient.full_name}</p>
                        <p className="text-xs text-slate-500">{patient.phone}</p>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {/* Dentist */}
      <div className="space-y-2">
        <Label>Dentista</Label>
        <Select value={formData.dentist_id} onValueChange={handleDentistSelect}>
          <SelectTrigger>
            <SelectValue placeholder="Selecionar dentista" />
          </SelectTrigger>
          <SelectContent>
            {dentists.map(d => (
              <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Date and Time */}
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-2">
          <Label>Data *</Label>
          <Input
            type="date"
            value={formData.date}
            onChange={(e) => handleChange('date', e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Início *</Label>
          <Select value={formData.start_time} onValueChange={(v) => handleChange('start_time', v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {generateTimeOptions().map(time => (
                <SelectItem key={time} value={time}>{time}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Fim</Label>
          <Select value={formData.end_time} onValueChange={(v) => handleChange('end_time', v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {generateTimeOptions().map(time => (
                <SelectItem key={time} value={time}>{time}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Procedure */}
      <div className="space-y-2">
        <Label>Procedimento</Label>
        <Select value={formData.procedure} onValueChange={(v) => handleChange('procedure', v)}>
          <SelectTrigger>
            <SelectValue placeholder="Selecionar procedimento" />
          </SelectTrigger>
          <SelectContent>
            {procedures.map(p => (
              <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Status */}
      {appointment && (
        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={formData.status} onValueChange={(v) => handleChange('status', v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map(s => (
                <SelectItem key={s.value} value={s.value}>
                  <Badge className={s.color}>{s.label}</Badge>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Emergency */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="is_emergency"
          checked={formData.is_emergency}
          onCheckedChange={(checked) => handleChange('is_emergency', checked)}
        />
        <Label htmlFor="is_emergency" className="text-sm">
          Encaixe / Emergência
        </Label>
      </div>

      {/* Return Reminder */}
      <div className="space-y-2">
        <Label>Lembrete de Retorno</Label>
        <Input
          type="date"
          value={formData.return_reminder}
          onChange={(e) => handleChange('return_reminder', e.target.value)}
        />
      </div>

      {/* Observations */}
      <div className="space-y-2">
        <Label>Observações</Label>
        <Textarea
          value={formData.observations}
          onChange={(e) => handleChange('observations', e.target.value)}
          rows={3}
        />
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-4 border-t">
        <div>
          {appointment && (
            <Button 
              type="button" 
              variant="destructive" 
              onClick={() => onDelete(appointment)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" disabled={loading || !formData.patient_id} className="bg-teal-600 hover:bg-teal-700">
            {loading ? 'Salvando...' : appointment ? 'Atualizar' : 'Agendar'}
          </Button>
        </div>
      </div>
    </form>
  );
}