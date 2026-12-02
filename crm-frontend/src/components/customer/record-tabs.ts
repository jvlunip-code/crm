export type RecordTab = 'servicos' | 'documentos' | 'notas';

export const RECORD_TABS: RecordTab[] = ['servicos', 'documentos', 'notas'];

export const RECORD_LABELS: Record<RecordTab, string> = {
  servicos: 'Serviços',
  documentos: 'Documentos',
  notas: 'Notas',
};
