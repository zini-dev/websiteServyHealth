import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import {
  Plus,
  Search,
  Paperclip,
  Image,
  FileText,
  Download,
  Trash2,
  Eye,
  Upload,
  X,
  User
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Skeleton } from "@/components/ui/skeleton";

const fileTypeConfig = {
  imagem: { icon: Image, color: 'bg-blue-100 text-blue-700' },
  documento: { icon: FileText, color: 'bg-green-100 text-green-700' },
  radiografia: { icon: Image, color: 'bg-purple-100 text-purple-700' },
  outro: { icon: Paperclip, color: 'bg-slate-100 text-slate-600' }
};

export default function Attachments() {
  const [attachments, setAttachments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showPreview, setShowPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showPatientSearch, setShowPatientSearch] = useState(false);

  const [uploadForm, setUploadForm] = useState({
    patient_id: '',
    patient_name: '',
    file: null,
    file_type: 'documento',
    description: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [atts, pats] = await Promise.all([
        base44.entities.Attachment.list('-created_date'),
        base44.entities.Patient.filter({ status: 'ativo' })
      ]);
      setAttachments(atts);
      setPatients(pats);
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!uploadForm.file || !uploadForm.patient_id) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: uploadForm.file });
      
      await base44.entities.Attachment.create({
        patient_id: uploadForm.patient_id,
        file_url,
        file_name: uploadForm.file.name,
        file_type: uploadForm.file_type,
        description: uploadForm.description
      });

      await loadData();
      setShowUpload(false);
      setUploadForm({
        patient_id: '',
        patient_name: '',
        file: null,
        file_type: 'documento',
        description: ''
      });
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (attachment) => {
    if (confirm('Tem certeza que deseja excluir este anexo?')) {
      await base44.entities.Attachment.delete(attachment.id);
      await loadData();
    }
  };

  const handlePatientSelect = (patient) => {
    setUploadForm(prev => ({
      ...prev,
      patient_id: patient.id,
      patient_name: patient.full_name
    }));
    setShowPatientSearch(false);
  };

  const filteredAttachments = attachments.filter(a => {
    const matchesSearch = a.file_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPatient = !selectedPatient || a.patient_id === selectedPatient;
    return matchesSearch && matchesPatient;
  });

  const getPatientName = (patientId) => {
    const patient = patients.find(p => p.id === patientId);
    return patient?.full_name || 'Paciente não encontrado';
  };

  const isImage = (fileName) => {
    const ext = fileName?.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Anexos</h1>
          <p className="text-slate-500 mt-1">{attachments.length} arquivos</p>
        </div>
        <Button onClick={() => setShowUpload(true)} className="bg-teal-600 hover:bg-teal-700">
          <Upload className="h-4 w-4 mr-2" />
          Enviar Arquivo
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar arquivo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedPatient || 'all'} onValueChange={(v) => setSelectedPatient(v === 'all' ? null : v)}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Todos os pacientes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os pacientes</SelectItem>
                {patients.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Attachments Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : filteredAttachments.length === 0 ? (
        <Card className="p-12 text-center">
          <Paperclip className="h-12 w-12 mx-auto mb-3 text-slate-300" />
          <p className="text-slate-500">Nenhum anexo encontrado</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredAttachments.map((attachment) => {
            const config = fileTypeConfig[attachment.file_type] || fileTypeConfig.outro;
            const Icon = config.icon;

            return (
              <Card key={attachment.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                {/* Preview */}
                <div 
                  className="h-32 bg-slate-100 flex items-center justify-center cursor-pointer"
                  onClick={() => setShowPreview(attachment)}
                >
                  {isImage(attachment.file_name) ? (
                    <img 
                      src={attachment.file_url} 
                      alt={attachment.file_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Icon className="h-12 w-12 text-slate-400" />
                  )}
                </div>

                {/* Info */}
                <CardContent className="p-3">
                  <p className="font-medium text-sm text-slate-800 truncate mb-1">
                    {attachment.file_name}
                  </p>
                  <div className="flex items-center gap-1 text-xs text-slate-500 mb-2">
                    <User className="h-3 w-3" />
                    <span className="truncate">{getPatientName(attachment.patient_id)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge className={config.color} variant="secondary">
                      {attachment.file_type}
                    </Badge>
                    <div className="flex gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8"
                        onClick={() => window.open(attachment.file_url, '_blank')}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-red-500 hover:text-red-600"
                        onClick={() => handleDelete(attachment)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar Arquivo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Paciente *</Label>
              <Popover open={showPatientSearch} onOpenChange={setShowPatientSearch}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start">
                    <Search className="h-4 w-4 mr-2 text-slate-400" />
                    {uploadForm.patient_name || 'Selecionar paciente...'}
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
                            {patient.full_name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <Label>Arquivo *</Label>
              <Input
                type="file"
                onChange={(e) => setUploadForm(prev => ({ ...prev, file: e.target.files[0] }))}
                accept="image/*,.pdf,.doc,.docx"
              />
            </div>

            <div>
              <Label>Tipo</Label>
              <Select 
                value={uploadForm.file_type} 
                onValueChange={(v) => setUploadForm(prev => ({ ...prev, file_type: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="imagem">Imagem</SelectItem>
                  <SelectItem value="documento">Documento</SelectItem>
                  <SelectItem value="radiografia">Radiografia</SelectItem>
                  <SelectItem value="outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Descrição</Label>
              <Textarea
                value={uploadForm.description}
                onChange={(e) => setUploadForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Descrição do arquivo"
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowUpload(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={handleUpload}
                disabled={!uploadForm.file || !uploadForm.patient_id || uploading}
                className="bg-teal-600 hover:bg-teal-700"
              >
                {uploading ? 'Enviando...' : 'Enviar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={!!showPreview} onOpenChange={() => setShowPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{showPreview?.file_name}</DialogTitle>
          </DialogHeader>
          {showPreview && (
            <div className="flex flex-col items-center">
              {isImage(showPreview.file_name) ? (
                <img 
                  src={showPreview.file_url} 
                  alt={showPreview.file_name}
                  className="max-w-full max-h-[70vh] object-contain"
                />
              ) : (
                <div className="py-12">
                  <FileText className="h-24 w-24 mx-auto text-slate-300 mb-4" />
                  <p className="text-slate-500">Visualização não disponível</p>
                </div>
              )}
              <div className="flex gap-2 mt-4">
                <Button asChild>
                  <a href={showPreview.file_url} target="_blank" rel="noopener noreferrer">
                    <Download className="h-4 w-4 mr-2" />
                    Baixar
                  </a>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}