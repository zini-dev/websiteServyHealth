import React from 'react';
import { Clock, User, FileText, MoreHorizontal } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const statusConfig = {
  agendado: { label: 'Agendado', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  confirmado: { label: 'Confirmado', color: 'bg-green-100 text-green-700 border-green-200' },
  em_atendimento: { label: 'Em Atendimento', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  atendido: { label: 'Atendido', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  faltou: { label: 'Faltou', color: 'bg-red-100 text-red-700 border-red-200' },
  cancelado: { label: 'Cancelado', color: 'bg-slate-100 text-slate-600 border-slate-200' },
  reagendado: { label: 'Reagendado', color: 'bg-purple-100 text-purple-700 border-purple-200' }
};

export default function AppointmentCard({ appointment, onEdit, onStatusChange, onDelete }) {
  const status = statusConfig[appointment.status] || statusConfig.agendado;

  return (
    <div className={`
      p-4 rounded-lg border bg-white
      hover:shadow-md transition-shadow cursor-pointer
      ${appointment.is_emergency ? 'border-l-4 border-l-orange-500' : ''}
    `}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Badge className={`${status.color} border`}>
              {status.label}
            </Badge>
            {appointment.is_emergency && (
              <Badge variant="outline" className="border-orange-300 text-orange-600">
                Encaixe
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
            <Clock className="h-3.5 w-3.5" />
            <span>{appointment.start_time} - {appointment.end_time}</span>
          </div>
          
          <div className="flex items-center gap-2 mb-1">
            <User className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-medium text-slate-800 truncate">
              {appointment.patient_name}
            </span>
          </div>
          
          {appointment.procedure && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <FileText className="h-3.5 w-3.5" />
              <span className="truncate">{appointment.procedure}</span>
            </div>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(appointment)}>
              Editar
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {Object.entries(statusConfig).map(([key, value]) => (
              <DropdownMenuItem 
                key={key} 
                onClick={() => onStatusChange(appointment, key)}
                disabled={appointment.status === key}
              >
                Marcar como {value.label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => onDelete(appointment)}
              className="text-red-600"
            >
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}