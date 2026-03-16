export interface Empresa {
  logoUrl?: string;
  nomeEmpresa: string;
  corPrimaria: string;
  dominio?: string;
}

export interface ChavePIX {
  id?: string;
  tipo: 'CPF' | 'CNPJ' | 'E-mail' | 'Telefone' | 'Chave Aleatória';
  chave: string;
  apelido?: string;
  banco: string;
  bancoDetectado: boolean;
  iconeBanco?: string;
  uid: string;
}

export interface LinkPagamento {
  id?: string;
  codigo: string;
  chaveId: string;
  valor: number | null;
  valorMinimo: number | null;
  valorTipo: 'livre' | 'fixo' | 'minimo';
  expira: number;
  criadoEm: number;
  acessos: number;
  uid: string;
}
