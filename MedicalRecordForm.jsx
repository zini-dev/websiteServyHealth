import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function MedicalRecordForm({ record, recordType, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    chief_complaint: '',
    medical_history: '',
    allergies: '',
    medications: '',
    clinical_notes: '',
    procedures_performed: '',
    prescription_text: '',
    certificate_text: '',
    observations: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (record) {
      setFormData({
        chief_complaint: record.chief_complaint || '',
        medical_history: record.medical_history || '',
        allergies: record.allergies || '',
        medications: record.medications || '',
        clinical_notes: record.clinical_notes || '',
        procedures_performed: record.procedures_performed || '',
        prescription_text: record.prescription_text || '',
        certificate_text: record.certificate_text || '',
        observations: record.observations || ''
      });
    }
  }, [record]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSave(formData);
    setLoading(false);
  };

  const renderAnamneseForm = () => (
    <div className="space-y-4">
      <div>
        <Label>Queixa Principal</Label>
        <Textarea
          value={formData.chief_complaint}
          onChange={(e) => handleChange('chief_complaint', e.target.value)}
          placeholder="Descreva a queixa principal do paciente"
          rows={3}
        />
      </div>
      <div>
        <Label>Histórico Médico</Label>
        <Textarea
          value={formData.medical_history}
          onChange={(e) => handleChange('medical_history', e.target.value)}
          placeholder="Doenças prévias, cirurgias, internações..."
          rows={4}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Alergias</Label>
          <Textarea
            value={formData.allergies}
            onChange={(e) => handleChange('allergies', e.target.value)}
            placeholder="Alergias a medicamentos, materiais..."
            rows={3}
          />
        </div>
        <div>
          <Label>Medicamentos em Uso</Label>
          <Textarea
            value={formData.medications}
            onChange={(e) => handleChange('medications', e.target.value)}
            placeholder="Medicamentos de uso contínuo..."
            rows={3}
          />
        </div>
      </div>
      <div>
        <Label>Observações Adicionais</Label>
        <Textarea
          value={formData.observations}
          onChange={(e) => handleChange('observations', e.target.value)}
          rows={3}
        />
      </div>
    </div>
  );

  const renderEvolucaoForm = () => (
    <div className="space-y-4">
      <div>
        <Label>Anotações Clínicas *</Label>
        <Textarea
          value={formData.clinical_notes}
          onChange={(e) => handleChange('clinical_notes', e.target.value)}
          placeholder="Descreva o atendimento realizado, observações clínicas..."
          rows={6}
          required
        />
      </div>
      <div>
        <Label>Procedimentos Realizados</Label>
        <Textarea
          value={formData.procedures_performed}
          onChange={(e) => handleChange('procedures_performed', e.target.value)}
          placeholder="Liste os procedimentos realizados neste atendimento"
          rows={3}
        />
      </div>
      <div>
        <Label>Observações</Label>
        <Textarea
          value={formData.observations}
          onChange={(e) => handleChange('observations', e.target.value)}
          placeholder="Observações adicionais, recomendações..."
          rows={3}
        />
      </div>
    </div>
  );

  const renderPrescricaoForm = () => (
    <div className="space-y-4">
      <div>
        <Label>Prescrição *</Label>
        <Textarea
          value={formData.prescription_text}
          onChange={(e) => handleChange('prescription_text', e.target.value)}
          placeholder={`1) Medicamento - dose - posologia - duração\n2) Medicamento - dose - posologia - duração\n...`}
          rows={10}
          required
          className="font-mono"
        />
      </div>
      <div>
        <Label>Observações</Label>
        <Textarea
          value={formData.observations}
          onChange={(e) => handleChange('observations', e.target.value)}
          placeholder="Orientações adicionais ao paciente..."
          rows={3}
        />
      </div>
    </div>
  );

  const renderAtestadoForm = () => (
    <div className="space-y-4">
      <div>
        <Label>Texto do Atestado *</Label>
        <Textarea
          value={formData.certificate_text}
          onChange={(e) => handleChange('certificate_text', e.target.value)}
          placeholder="Atesto para os devidos fins que o(a) paciente..."
          rows={8}
          required
        />
      </div>
      <div>
        <Label>Observações Internas</Label>
        <Textarea
          value={formData.observations}
          onChange={(e) => handleChange('observations', e.target.value)}
          placeholder="Observações (não aparecem no atestado)"
          rows={2}
        />
      </div>
    </div>
  );

  const renderForm = () => {
    switch (recordType) {
      case 'anamnese':
        return renderAnamneseForm();
      case 'evolucao':
        return renderEvolucaoForm();
      case 'prescricao':
        return renderPrescricaoForm();
      case 'atestado':
        return renderAtestadoForm();
      default:
        return renderEvolucaoForm();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {renderForm()}

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700">
          {loading ? 'Salvando...' : record ? 'Atualizar' : 'Salvar'}
        </Button>
      </div>
    </form>
  );
}