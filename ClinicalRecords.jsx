import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Search,
  Plus,
  FileText,
  Stethoscope,
  Pill,
  FileCheck,
  Clock,
  User,
  ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import MedicalRecordForm from '@/components/clinical/MedicalRecordForm';
import OdontogramView from '@/components/clinical/OdontogramView.jsx';

export default function ClinicalRecords() {
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [recordType, setRecordType] = useState('evolucao');
  const [editingRecord, setEditingRecord] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      loadPatientRecords();
    }
  }, [selectedPatient]);

  const loadData = async () => {
    try {
      const [pats, user] = await Promise.all([
        base44.entities.Patient.filter({ status: 'ativo' }, '-created_date'),
        base44.auth.me()
      ]);
      setPatients(pats);
      setCurrentUser(user);

      const patientId = searchParams.get('patient');
      if (patientId) {
        const patient = pats.find(p => p.id === patientId);
        if (patient) setSelectedPatient(patient);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPatientRecords = async () => {
    try {
      const data = await base44.entities.MedicalRecord.filter(
        { patient_id: selectedPatient.id },
        '-created_date'
      );
      setRecords(data);
    } catch (error) {
      console.error('Erro ao carregar prontuário:', error);
    }
  };

  const handleSaveRecord = async (data) => {
    try {
      const recordData = {
        ...data,
        patient_id: selectedPatient.id,
        dentist_id: currentUser?.id,
        dentist_name: currentUser?.full_name,
        record_type: recordType
      };

      if (editingRecord) {
        await base44.entities.MedicalRecord.update(editingRecord.id, recordData);
      } else {
        await base44.entities.MedicalRecord.create(recordData);
      }
      
      await loadPatientRecords();
      setShowForm(false);
      setEditingRecord(null);
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const filteredPatients = patients.filter(p =>
    p.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.phone?.includes(searchTerm)
  );

  const getInitials = (name) => {
    if (!name) return 'P';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const recordTypeConfig = {
    anamnese: { icon: FileText, label: 'Anamnese', color: 'bg-blue-100 text-blue-700' },
    evolucao: { icon: Stethoscope, label: 'Evolução', color: 'bg-green-100 text-green-700' },
    prescricao: { icon: Pill, label: 'Prescrição', color: 'bg-purple-100 text-purple-700' },
    atestado: { icon: FileCheck, label: 'Atestado', color: 'bg-amber-100 text-amber-700' }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Atendimento / Prontuário</h1>
        <p className="text-slate-500 mt-1">
          {selectedPatient ? `Prontuário de ${selectedPatient.full_name}` : 'Selecione um paciente'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Patient List */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Pacientes</CardTitle>
            <div className="relative mt-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar paciente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0 max-h-[600px] overflow-y-auto">
            {filteredPatients.length === 0 ? (
              <div className="p-6 text-center text-slate-500">
                Nenhum paciente encontrado
              </div>
            ) : (
              <div className="divide-y">
                {filteredPatients.map(patient => (
                  <button
                    key={patient.id}
                    onClick={() => setSelectedPatient(patient)}
                    className={`
                      w-full flex items-center gap-3 p-3 text-left
                      hover:bg-slate-50 transition-colors
                      ${selectedPatient?.id === patient.id ? 'bg-teal-50 border-l-2 border-teal-500' : ''}
                    `}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={patient.photo_url} />
                      <AvatarFallback className="bg-teal-100 text-teal-700 text-sm">
                        {getInitials(patient.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 truncate">{patient.full_name}</p>
                      <p className="text-sm text-slate-500">{patient.phone}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Records Section */}
        <div className="lg:col-span-2 space-y-4">
          {!selectedPatient ? (
            <Card className="p-12 text-center">
              <User className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <h3 className="text-lg font-medium text-slate-600">Selecione um paciente</h3>
              <p className="text-slate-500 mt-1">Escolha um paciente para ver ou criar registros</p>
            </Card>
          ) : (
            <>
              {/* Patient Header */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={selectedPatient.photo_url} />
                        <AvatarFallback className="bg-teal-100 text-teal-700">
                          {getInitials(selectedPatient.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-semibold text-slate-800">{selectedPatient.full_name}</h3>
                        <p className="text-sm text-slate-500">{selectedPatient.phone}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        onClick={() => { setRecordType('evolucao'); setEditingRecord(null); setShowForm(true); }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Nova Evolução
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tabs */}
              <Tabs defaultValue="records" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="records">Prontuário</TabsTrigger>
                  <TabsTrigger value="odontogram">Odontograma</TabsTrigger>
                  <TabsTrigger value="anamnese">Anamnese</TabsTrigger>
                </TabsList>

                <TabsContent value="records" className="mt-4 space-y-3">
                  {/* Quick Actions */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {Object.entries(recordTypeConfig).map(([type, config]) => (
                      <Button
                        key={type}
                        variant="outline"
                        size="sm"
                        onClick={() => { setRecordType(type); setEditingRecord(null); setShowForm(true); }}
                      >
                        <config.icon className="h-4 w-4 mr-1" />
                        {config.label}
                      </Button>
                    ))}
                  </div>

                  {/* Records List */}
                  {records.length === 0 ? (
                    <Card className="p-8 text-center">
                      <FileText className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                      <p className="text-slate-500">Nenhum registro no prontuário</p>
                    </Card>
                  ) : (
                    <div className="space-y-3">
                      {records.map(record => {
                        const config = recordTypeConfig[record.record_type] || recordTypeConfig.evolucao;
                        return (
                          <Card key={record.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-4">
                              <div className="flex items-start gap-4">
                                <div className={`w-10 h-10 rounded-full ${config.color} flex items-center justify-center`}>
                                  <config.icon className="h-5 w-5" />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Badge className={config.color}>{config.label}</Badge>
                                    <span className="text-sm text-slate-500">
                                      {format(new Date(record.created_date), "dd/MM/yyyy 'às' HH:mm")}
                                    </span>
                                  </div>
                                  {record.clinical_notes && (
                                    <p className="text-sm text-slate-700 whitespace-pre-wrap line-clamp-3">
                                      {record.clinical_notes}
                                    </p>
                                  )}
                                  {record.procedures_performed && (
                                    <p className="text-sm text-slate-600 mt-1">
                                      <strong>Procedimentos:</strong> {record.procedures_performed}
                                    </p>
                                  )}
                                  <p className="text-xs text-slate-500 mt-2">
                                    Por: {record.dentist_name}
                                  </p>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => { setRecordType(record.record_type); setEditingRecord(record); setShowForm(true); }}
                                >
                                  Editar
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="odontogram" className="mt-4">
                  <OdontogramView patient={selectedPatient} />
                </TabsContent>

                <TabsContent value="anamnese" className="mt-4">
                  <Card>
                    <CardContent className="p-6">
                      {records.filter(r => r.record_type === 'anamnese').length === 0 ? (
                        <div className="text-center py-8">
                          <FileText className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                          <p className="text-slate-500 mb-4">Nenhuma anamnese registrada</p>
                          <Button onClick={() => { setRecordType('anamnese'); setEditingRecord(null); setShowForm(true); }}>
                            <Plus className="h-4 w-4 mr-2" />
                            Criar Anamnese
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {records.filter(r => r.record_type === 'anamnese').map(record => (
                            <div key={record.id} className="border-b pb-4 last:border-0">
                              <div className="flex justify-between items-start mb-2">
                                <span className="text-sm text-slate-500">
                                  {format(new Date(record.created_date), "dd/MM/yyyy")}
                                </span>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => { setRecordType('anamnese'); setEditingRecord(record); setShowForm(true); }}
                                >
                                  Editar
                                </Button>
                              </div>
                              {record.chief_complaint && (
                                <div className="mb-2">
                                  <p className="text-sm font-medium text-slate-600">Queixa Principal:</p>
                                  <p className="text-sm text-slate-700">{record.chief_complaint}</p>
                                </div>
                              )}
                              {record.medical_history && (
                                <div className="mb-2">
                                  <p className="text-sm font-medium text-slate-600">Histórico Médico:</p>
                                  <p className="text-sm text-slate-700">{record.medical_history}</p>
                                </div>
                              )}
                              {record.allergies && (
                                <div className="mb-2">
                                  <p className="text-sm font-medium text-slate-600">Alergias:</p>
                                  <p className="text-sm text-slate-700">{record.allergies}</p>
                                </div>
                              )}
                              {record.medications && (
                                <div>
                                  <p className="text-sm font-medium text-slate-600">Medicamentos em Uso:</p>
                                  <p className="text-sm text-slate-700">{record.medications}</p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </div>

      {/* Record Form Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { setShowForm(open); if (!open) setEditingRecord(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRecord ? 'Editar' : 'Novo'} {recordTypeConfig[recordType]?.label}
            </DialogTitle>
          </DialogHeader>
          <MedicalRecordForm
            record={editingRecord}
            recordType={recordType}
            onSave={handleSaveRecord}
            onCancel={() => { setShowForm(false); setEditingRecord(null); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}