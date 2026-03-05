import React, { useState, useEffect } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function PatientForm({ patient, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    full_name: '',
    cpf: '',
    birth_date: '',
    gender: 'masculino',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    responsible_name: '',
    responsible_cpf: '',
    responsible_phone: '',
    health_insurance: '',
    insurance_number: '',
    observations: '',
    status: 'ativo'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (patient) {
      setFormData({
        full_name: patient.full_name || '',
        cpf: patient.cpf || '',
        birth_date: patient.birth_date || '',
        gender: patient.gender || 'masculino',
        phone: patient.phone || '',
        whatsapp: patient.whatsapp || '',
        email: patient.email || '',
        address: patient.address || '',
        city: patient.city || '',
        state: patient.state || '',
        zip_code: patient.zip_code || '',
        responsible_name: patient.responsible_name || '',
        responsible_cpf: patient.responsible_cpf || '',
        responsible_phone: patient.responsible_phone || '',
        health_insurance: patient.health_insurance || '',
        insurance_number: patient.insurance_number || '',
        observations: patient.observations || '',
        status: patient.status || 'ativo'
      });
    }
  }, [patient]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSave(formData);
    setLoading(false);
  };

  const formatCPF = (value) => {
    const nums = value.replace(/\D/g, '').slice(0, 11);
    return nums.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  const formatPhone = (value) => {
    const nums = value.replace(/\D/g, '').slice(0, 11);
    if (nums.length <= 10) {
      return nums.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    }
    return nums.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Tabs defaultValue="dados" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="dados">Dados Pessoais</TabsTrigger>
          <TabsTrigger value="contato">Contato</TabsTrigger>
          <TabsTrigger value="responsavel">Responsável</TabsTrigger>
        </TabsList>

        <TabsContent value="dados" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="full_name">Nome Completo *</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => handleChange('full_name', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="cpf">CPF</Label>
              <Input
                id="cpf"
                value={formData.cpf}
                onChange={(e) => handleChange('cpf', formatCPF(e.target.value))}
                placeholder="000.000.000-00"
              />
            </div>
            <div>
              <Label htmlFor="birth_date">Data de Nascimento</Label>
              <Input
                id="birth_date"
                type="date"
                value={formData.birth_date}
                onChange={(e) => handleChange('birth_date', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="gender">Sexo</Label>
              <Select value={formData.gender} onValueChange={(v) => handleChange('gender', v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="masculino">Masculino</SelectItem>
                  <SelectItem value="feminino">Feminino</SelectItem>
                  <SelectItem value="outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(v) => handleChange('status', v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="health_insurance">Convênio</Label>
              <Input
                id="health_insurance"
                value={formData.health_insurance}
                onChange={(e) => handleChange('health_insurance', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="insurance_number">Número do Convênio</Label>
              <Input
                id="insurance_number"
                value={formData.insurance_number}
                onChange={(e) => handleChange('insurance_number', e.target.value)}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="contato" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">Telefone *</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleChange('phone', formatPhone(e.target.value))}
                placeholder="(00) 00000-0000"
                required
              />
            </div>
            <div>
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <Input
                id="whatsapp"
                value={formData.whatsapp}
                onChange={(e) => handleChange('whatsapp', formatPhone(e.target.value))}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="address">Endereço</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => handleChange('address', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="city">Cidade</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => handleChange('city', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="state">Estado</Label>
              <Input
                id="state"
                value={formData.state}
                onChange={(e) => handleChange('state', e.target.value)}
                maxLength={2}
              />
            </div>
            <div>
              <Label htmlFor="zip_code">CEP</Label>
              <Input
                id="zip_code"
                value={formData.zip_code}
                onChange={(e) => handleChange('zip_code', e.target.value)}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="responsavel" className="space-y-4 mt-4">
          <p className="text-sm text-slate-500 mb-4">
            Preencha os dados do responsável para pacientes menores de idade
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="responsible_name">Nome do Responsável</Label>
              <Input
                id="responsible_name"
                value={formData.responsible_name}
                onChange={(e) => handleChange('responsible_name', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="responsible_cpf">CPF do Responsável</Label>
              <Input
                id="responsible_cpf"
                value={formData.responsible_cpf}
                onChange={(e) => handleChange('responsible_cpf', formatCPF(e.target.value))}
                placeholder="000.000.000-00"
              />
            </div>
            <div>
              <Label htmlFor="responsible_phone">Telefone do Responsável</Label>
              <Input
                id="responsible_phone"
                value={formData.responsible_phone}
                onChange={(e) => handleChange('responsible_phone', formatPhone(e.target.value))}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="observations">Observações</Label>
              <Textarea
                id="observations"
                value={formData.observations}
                onChange={(e) => handleChange('observations', e.target.value)}
                rows={4}
              />
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700">
          {loading ? 'Salvando...' : patient ? 'Atualizar' : 'Cadastrar'}
        </Button>
      </div>
    </form>
  );
}