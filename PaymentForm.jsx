import React, { useState } from 'react';
import { format } from 'date-fns';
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

export default function PaymentForm({ record, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    payment_date: format(new Date(), 'yyyy-MM-dd'),
    payment_method: 'dinheiro',
    observations: ''
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSave(formData);
    setLoading(false);
  };

  if (!record) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 bg-slate-50 rounded-lg">
        <p className="text-sm text-slate-500">Valor a receber</p>
        <p className="text-2xl font-bold text-teal-600">
          R$ {(record.installment_value || record.total_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </p>
        {record.patient_name && (
          <p className="text-sm text-slate-600 mt-1">{record.patient_name}</p>
        )}
      </div>

      <div>
        <Label>Data do Pagamento *</Label>
        <Input
          type="date"
          value={formData.payment_date}
          onChange={(e) => handleChange('payment_date', e.target.value)}
          required
        />
      </div>

      <div>
        <Label>Forma de Pagamento *</Label>
        <Select value={formData.payment_method} onValueChange={(v) => handleChange('payment_method', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="dinheiro">Dinheiro</SelectItem>
            <SelectItem value="pix">PIX</SelectItem>
            <SelectItem value="cartao_credito">Cartão de Crédito</SelectItem>
            <SelectItem value="cartao_debito">Cartão de Débito</SelectItem>
            <SelectItem value="boleto">Boleto</SelectItem>
            <SelectItem value="cheque">Cheque</SelectItem>
            <SelectItem value="transferencia">Transferência</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>Observações</Label>
        <Textarea
          value={formData.observations}
          onChange={(e) => handleChange('observations', e.target.value)}
          placeholder="Observações sobre o pagamento"
          rows={2}
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700">
          {loading ? 'Salvando...' : 'Confirmar Pagamento'}
        </Button>
      </div>
    </form>
  );
}