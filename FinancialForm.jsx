import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Search } from 'lucide-react';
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

export default function FinancialForm({ record, onSave, onCancel }) {
  const [patients, setPatients] = useState([]);
  const [showPatientSearch, setShowPatientSearch] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    type: 'receita',
    patient_id: '',
    patient_name: '',
    category: 'procedimento',
    description: '',
    total_amount: 0,
    installments: 1,
    due_date: format(new Date(), 'yyyy-MM-dd'),
    observations: ''
  });

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (record) {
      setFormData({
        type: record.type || 'receita',
        patient_id: record.patient_id || '',
        patient_name: record.patient_name || '',
        category: record.category || 'procedimento',
        description: record.description || '',
        total_amount: record.total_amount || 0,
        installments: record.installments || 1,
        due_date: record.due_date || format(new Date(), 'yyyy-MM-dd'),
        observations: record.observations || ''
      });
    }
  }, [record]);

  const loadPatients = async () => {
    try {
      const data = await base44.entities.Patient.filter({ status: 'ativo' });
      setPatients(data);
    } catch (error) {
      console.error('Erro:', error);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSave(formData);
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label>Tipo *</Label>
        <Select value={formData.type} onValueChange={(v) => handleChange('type', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="receita">Receita (Entrada)</SelectItem>
            <SelectItem value="despesa">Despesa (Saída)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {formData.type === 'receita' && (
        <div>
          <Label>Paciente</Label>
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
      )}

      <div>
        <Label>Categoria</Label>
        <Select value={formData.category} onValueChange={(v) => handleChange('category', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="consulta">Consulta</SelectItem>
            <SelectItem value="procedimento">Procedimento</SelectItem>
            <SelectItem value="material">Material</SelectItem>
            <SelectItem value="aluguel">Aluguel</SelectItem>
            <SelectItem value="salario">Salário</SelectItem>
            <SelectItem value="outros">Outros</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>Descrição *</Label>
        <Input
          value={formData.description}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="Descreva o lançamento"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Valor Total *</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.total_amount}
            onChange={(e) => handleChange('total_amount', parseFloat(e.target.value) || 0)}
            required
          />
        </div>
        <div>
          <Label>Parcelas</Label>
          <Select value={String(formData.installments)} onValueChange={(v) => handleChange('installments', parseInt(v))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => (
                <SelectItem key={n} value={String(n)}>{n}x</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {formData.installments > 1 && (
        <p className="text-sm text-slate-500">
          {formData.installments}x de R$ {(formData.total_amount / formData.installments).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </p>
      )}

      <div>
        <Label>Data de Vencimento *</Label>
        <Input
          type="date"
          value={formData.due_date}
          onChange={(e) => handleChange('due_date', e.target.value)}
          required
        />
      </div>

      <div>
        <Label>Observações</Label>
        <Textarea
          value={formData.observations}
          onChange={(e) => handleChange('observations', e.target.value)}
          rows={2}
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700">
          {loading ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </form>
  );
}