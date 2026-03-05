import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

const conditionColors = {
  sadio: 'bg-green-500',
  carie: 'bg-red-500',
  restaurado: 'bg-blue-500',
  ausente: 'bg-gray-400',
  extração_indicada: 'bg-orange-500',
  implante: 'bg-purple-500',
  protese: 'bg-pink-500',
  canal: 'bg-yellow-500',
  fratura: 'bg-red-700',
  selante: 'bg-cyan-500'
};

const conditionLabels = {
  sadio: 'Sadio',
  carie: 'Cárie',
  restaurado: 'Restaurado',
  ausente: 'Ausente',
  extração_indicada: 'Extração Indicada',
  implante: 'Implante',
  protese: 'Prótese',
  canal: 'Canal',
  fratura: 'Fratura',
  selante: 'Selante'
};

// Permanent teeth - FDI notation
const upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

export default function OdontogramView({ patient }) {
  const [odontogramData, setOdontogramData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTooth, setSelectedTooth] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    condition: 'sadio',
    surface: '',
    procedure_done: '',
    observations: ''
  });

  useEffect(() => {
    if (patient) {
      loadOdontogramData();
    }
  }, [patient]);

  const loadOdontogramData = async () => {
    try {
      const data = await base44.entities.Odontogram.filter({ patient_id: patient.id });
      setOdontogramData(data);
    } catch (error) {
      console.error('Erro ao carregar odontograma:', error);
    } finally {
      setLoading(false);
    }
  };

  const getToothData = (toothNumber) => {
    return odontogramData.find(o => o.tooth_number === toothNumber);
  };

  const handleToothClick = (toothNumber) => {
    setSelectedTooth(toothNumber);
    const existing = getToothData(toothNumber);
    if (existing) {
      setFormData({
        condition: existing.condition || 'sadio',
        surface: existing.surface || '',
        procedure_done: existing.procedure_done || '',
        observations: existing.observations || ''
      });
    } else {
      setFormData({
        condition: 'sadio',
        surface: '',
        procedure_done: '',
        observations: ''
      });
    }
    setShowDialog(true);
  };

  const handleSave = async () => {
    try {
      const existing = getToothData(selectedTooth);
      const data = {
        patient_id: patient.id,
        tooth_number: selectedTooth,
        ...formData
      };

      if (existing) {
        await base44.entities.Odontogram.update(existing.id, data);
      } else {
        await base44.entities.Odontogram.create(data);
      }

      await loadOdontogramData();
      setShowDialog(false);
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const renderTooth = (toothNumber) => {
    const data = getToothData(toothNumber);
    const condition = data?.condition || 'sadio';
    const color = conditionColors[condition] || conditionColors.sadio;

    return (
      <button
        key={toothNumber}
        onClick={() => handleToothClick(toothNumber)}
        className={`
          w-10 h-12 rounded-md border-2 border-slate-300
          flex flex-col items-center justify-center gap-0.5
          hover:border-teal-500 hover:shadow-md transition-all
          ${condition === 'ausente' ? 'opacity-50' : ''}
        `}
      >
        <div className={`w-5 h-5 rounded-full ${color}`}></div>
        <span className="text-xs text-slate-600">{toothNumber}</span>
      </button>
    );
  };

  if (loading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Odontograma</CardTitle>
          <div className="flex flex-wrap gap-2">
            {Object.entries(conditionLabels).slice(0, 5).map(([key, label]) => (
              <div key={key} className="flex items-center gap-1">
                <div className={`w-3 h-3 rounded-full ${conditionColors[key]}`}></div>
                <span className="text-xs text-slate-500">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Upper Teeth */}
        <div className="mb-6">
          <p className="text-sm text-slate-500 mb-2 text-center">Arcada Superior</p>
          <div className="flex justify-center gap-1 flex-wrap">
            {upperTeeth.map(tooth => renderTooth(tooth))}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-slate-300 my-4"></div>

        {/* Lower Teeth */}
        <div>
          <div className="flex justify-center gap-1 flex-wrap">
            {lowerTeeth.map(tooth => renderTooth(tooth))}
          </div>
          <p className="text-sm text-slate-500 mt-2 text-center">Arcada Inferior</p>
        </div>

        {/* Legend */}
        <div className="mt-6 p-3 bg-slate-50 rounded-lg">
          <p className="text-sm font-medium text-slate-600 mb-2">Legenda:</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {Object.entries(conditionLabels).map(([key, label]) => (
              <div key={key} className="flex items-center gap-1.5">
                <div className={`w-3 h-3 rounded-full ${conditionColors[key]}`}></div>
                <span className="text-xs text-slate-600">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>

      {/* Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dente {selectedTooth}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Condição</Label>
              <Select value={formData.condition} onValueChange={(v) => setFormData(prev => ({ ...prev, condition: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(conditionLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${conditionColors[key]}`}></div>
                        {label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Faces Afetadas</Label>
              <div className="flex gap-2 mt-1">
                {['M', 'D', 'O', 'V', 'L', 'P'].map(face => (
                  <Button
                    key={face}
                    type="button"
                    variant={formData.surface?.includes(face) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      const current = formData.surface || '';
                      const newSurface = current.includes(face)
                        ? current.replace(face, '')
                        : current + face;
                      setFormData(prev => ({ ...prev, surface: newSurface }));
                    }}
                  >
                    {face}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                M=Mesial, D=Distal, O=Oclusal, V=Vestibular, L=Lingual, P=Palatina
              </p>
            </div>

            <div>
              <Label>Procedimento Realizado</Label>
              <Textarea
                value={formData.procedure_done}
                onChange={(e) => setFormData(prev => ({ ...prev, procedure_done: e.target.value }))}
                placeholder="Descreva o procedimento..."
                rows={2}
              />
            </div>

            <div>
              <Label>Observações</Label>
              <Textarea
                value={formData.observations}
                onChange={(e) => setFormData(prev => ({ ...prev, observations: e.target.value }))}
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={() => setShowDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} className="bg-teal-600 hover:bg-teal-700">
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}