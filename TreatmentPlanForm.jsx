import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Search } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function TreatmentPlanForm({ plan, onSave, onCancel }) {
  const [patients, setPatients] = useState([]);
  const [proceduresList, setProceduresList] = useState([]);
  const [dentists, setDentists] = useState([]);
  const [showPatientSearch, setShowPatientSearch] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    patient_id: '',
    patient_name: '',
    dentist_id: '',
    dentist_name: '',
    title: '',
    status: 'orcado',
    procedures: [],
    total_value: 0,
    discount: 0,
    final_value: 0,
    observations: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (plan) {
      setFormData({
        patient_id: plan.patient_id || '',
        patient_name: plan.patient_name || '',
        dentist_id: plan.dentist_id || '',
        dentist_name: plan.dentist_name || '',
        title: plan.title || '',
        status: plan.status || 'orcado',
        procedures: plan.procedures || [],
        total_value: plan.total_value || 0,
        discount: plan.discount || 0,
        final_value: plan.final_value || 0,
        observations: plan.observations || ''
      });
    }
  }, [plan]);

  const loadData = async () => {
    try {
      const [pats, procs, users] = await Promise.all([
        base44.entities.Patient.filter({ status: 'ativo' }),
        base44.entities.Procedure.filter({ is_active: true }),
        base44.entities.User.filter({ role: 'dentista' })
      ]);
      setPatients(pats);
      setProceduresList(procs);
      setDentists(users);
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
  };

  const handleDentistSelect = (dentistId) => {
    const dentist = dentists.find(d => d.id === dentistId);
    setFormData(prev => ({
      ...prev,
      dentist_id: dentistId,
      dentist_name: dentist?.full_name || ''
    }));
  };

  const addProcedure = () => {
    setFormData(prev => ({
      ...prev,
      procedures: [...prev.procedures, { name: '', tooth: '', value: 0, status: 'pendente' }]
    }));
  };

  const updateProcedure = (index, field, value) => {
    const newProcedures = [...formData.procedures];
    newProcedures[index] = { ...newProcedures[index], [field]: value };
    
    const total = newProcedures.reduce((sum, p) => sum + (parseFloat(p.value) || 0), 0);
    const finalValue = total - (formData.discount || 0);
    
    setFormData(prev => ({
      ...prev,
      procedures: newProcedures,
      total_value: total,
      final_value: finalValue
    }));
  };

  const removeProcedure = (index) => {
    const newProcedures = formData.procedures.filter((_, i) => i !== index);
    const total = newProcedures.reduce((sum, p) => sum + (parseFloat(p.value) || 0), 0);
    const finalValue = total - (formData.discount || 0);
    
    setFormData(prev => ({
      ...prev,
      procedures: newProcedures,
      total_value: total,
      final_value: finalValue
    }));
  };

  const handleDiscountChange = (discount) => {
    const discountValue = parseFloat(discount) || 0;
    setFormData(prev => ({
      ...prev,
      discount: discountValue,
      final_value: prev.total_value - discountValue
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSave(formData);
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Patient Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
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
                <CommandInput placeholder="Buscar paciente..." />
                <CommandList>
                  <CommandEmpty>Nenhum paciente encontrado</CommandEmpty>
                  <CommandGroup>
                    {patients.slice(0, 10).map(patient => (
                      <CommandItem key={patient.id} onSelect={() => handlePatientSelect(patient)}>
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

        <div>
          <Label>Dentista Responsável</Label>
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
      </div>

      <div>
        <Label>Título do Plano *</Label>
        <Input
          value={formData.title}
          onChange={(e) => handleChange('title', e.target.value)}
          placeholder="Ex: Tratamento completo, Ortodontia..."
          required
        />
      </div>

      {/* Procedures */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <Label>Procedimentos</Label>
          <Button type="button" variant="outline" size="sm" onClick={addProcedure}>
            <Plus className="h-4 w-4 mr-1" />
            Adicionar
          </Button>
        </div>

        {formData.procedures.length > 0 ? (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Procedimento</TableHead>
                  <TableHead className="w-[100px]">Dente</TableHead>
                  <TableHead className="w-[120px]">Valor</TableHead>
                  <TableHead className="w-[120px]">Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {formData.procedures.map((proc, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Select
                        value={proc.name}
                        onValueChange={(v) => {
                          const procedure = proceduresList.find(p => p.name === v);
                          updateProcedure(index, 'name', v);
                          if (procedure) {
                            updateProcedure(index, 'value', procedure.default_price);
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecionar" />
                        </SelectTrigger>
                        <SelectContent>
                          {proceduresList.map(p => (
                            <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input
                        value={proc.tooth}
                        onChange={(e) => updateProcedure(index, 'tooth', e.target.value)}
                        placeholder="Ex: 11"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        value={proc.value}
                        onChange={(e) => updateProcedure(index, 'value', parseFloat(e.target.value) || 0)}
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        value={proc.status}
                        onValueChange={(v) => updateProcedure(index, 'status', v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pendente">Pendente</SelectItem>
                          <SelectItem value="em_andamento">Em Andamento</SelectItem>
                          <SelectItem value="concluido">Concluído</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeProcedure(index)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-4">
            Nenhum procedimento adicionado
          </p>
        )}
      </div>

      {/* Values */}
      <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-lg">
        <div>
          <Label className="text-sm text-slate-500">Subtotal</Label>
          <p className="text-lg font-semibold">
            R$ {formData.total_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div>
          <Label>Desconto</Label>
          <Input
            type="number"
            value={formData.discount}
            onChange={(e) => handleDiscountChange(e.target.value)}
            placeholder="0.00"
          />
        </div>
        <div>
          <Label className="text-sm text-slate-500">Total</Label>
          <p className="text-xl font-bold text-teal-600">
            R$ {formData.final_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <div>
        <Label>Observações</Label>
        <Textarea
          value={formData.observations}
          onChange={(e) => handleChange('observations', e.target.value)}
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading || !formData.patient_id || !formData.title} className="bg-teal-600 hover:bg-teal-700">
          {loading ? 'Salvando...' : plan ? 'Atualizar' : 'Criar Plano'}
        </Button>
      </div>
    </form>
  );
}