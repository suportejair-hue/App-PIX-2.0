import React, { useState, useEffect, useMemo } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams, Navigate } from 'react-router-dom';
import { 
  Plus, 
  Settings, 
  LogOut, 
  Copy, 
  ExternalLink, 
  Trash2, 
  QrCode, 
  Building2, 
  CreditCard, 
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Palette,
  Globe,
  ArrowLeft,
  Share2
} from 'lucide-react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  onSnapshot, 
  deleteDoc, 
  updateDoc,
  increment,
  serverTimestamp
} from 'firebase/firestore';
import { QRCodeSVG } from 'qrcode.react';
import { auth, db } from './firebase';
import { Empresa, ChavePIX, LinkPagamento } from './types';
import { BANCOS, TIPOS_CHAVE } from './constants';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Button = ({ 
  className, 
  variant = 'primary', 
  size = 'md', 
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { 
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}) => {
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm',
    secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
    danger: 'bg-red-50 text-red-600 hover:bg-red-100',
    ghost: 'bg-transparent hover:bg-gray-100 text-gray-600',
    outline: 'bg-transparent border border-gray-200 hover:border-gray-300 text-gray-600'
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg'
  };
  return (
    <button 
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )} 
      {...props} 
    />
  );
};

const Card = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }) => (
  <div className={cn('bg-white rounded-2xl border border-gray-100 shadow-sm p-6', className)} {...props}>
    {children}
  </div>
);

const Input = ({ className, label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) => (
  <div className="space-y-1.5 w-full">
    {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
    <input 
      className={cn(
        'w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all',
        className
      )} 
      {...props} 
    />
  </div>
);

const Select = ({ className, label, options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string, options: { value: string, label: string }[] }) => (
  <div className="space-y-1.5 w-full">
    {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
    <select 
      className={cn(
        'w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all',
        className
      )} 
      {...props}
    >
      {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  </div>
);

// --- Logic Helpers ---

const detectarBancoPorChave = (chave: string, tipo: string): string => {
  if (tipo === 'E-mail') {
    if (chave.includes('@nubank.com.br')) return 'Nubank';
    if (chave.includes('@inter.com.br')) return 'Inter';
    if (chave.includes('@pagseguro')) return 'PagBank';
    if (chave.includes('@picpay')) return 'PicPay';
    if (chave.includes('@itau.com.br')) return 'Itaú';
    if (chave.includes('@bradesco.com.br')) return 'Bradesco';
  }
  return 'Outro';
};

const getIconeBanco = (nome: string) => {
  const banco = BANCOS.find(b => b.name === nome);
  return banco?.icon || '';
};

const gerarCodigoUnico = () => Math.random().toString(36).substring(2, 10).toUpperCase();

// --- Pages ---

const LoginPage = () => {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8 text-center">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 mb-6">
            <CreditCard className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">MeuPIX Manager</h1>
          <p className="text-gray-500 mt-2">Gerencie suas chaves e receba pagamentos com profissionalismo.</p>
        </div>

        <Card className="p-8">
          <h2 className="text-xl font-semibold mb-6">Bem-vindo de volta</h2>
          <Button onClick={handleLogin} className="w-full py-4 gap-3" size="lg">
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
            Entrar com Google
          </Button>
          <p className="text-xs text-gray-400 mt-6">
            Ao entrar, você concorda com nossos termos de serviço.
          </p>
        </Card>
      </div>
    </div>
  );
};

const Dashboard = ({ user, empresa }: { user: User, empresa: Empresa | null }) => {
  const [chaves, setChaves] = useState<ChavePIX[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [editingChave, setEditingChave] = useState<ChavePIX | null>(null);
  const [selectedChaveForLink, setSelectedChaveForLink] = useState<ChavePIX | null>(null);
  const [loading, setLoading] = useState(true);

  // Form state
  const [tipo, setTipo] = useState<ChavePIX['tipo']>('CPF');
  const [chave, setChave] = useState('');
  const [apelido, setApelido] = useState('');
  const [bancoTipo, setBancoTipo] = useState<'auto' | 'manual'>('auto');
  const [bancoManual, setBancoManual] = useState('Nubank');

  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, 'chaves'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChavePIX));
      setChaves(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user.uid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let bancoSelecionado = bancoManual;
    if (bancoTipo === 'auto') {
      bancoSelecionado = detectarBancoPorChave(chave, tipo);
    }

    const dados: Omit<ChavePIX, 'id'> = {
      tipo,
      chave,
      apelido,
      banco: bancoSelecionado,
      bancoDetectado: bancoTipo === 'auto',
      iconeBanco: getIconeBanco(bancoSelecionado),
      uid: user.uid
    };

    try {
      if (editingChave?.id) {
        await setDoc(doc(db, 'chaves', editingChave.id), dados);
      } else {
        await setDoc(doc(collection(db, 'chaves')), dados);
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error saving key:', error);
    }
  };

  const resetForm = () => {
    setTipo('CPF');
    setChave('');
    setApelido('');
    setBancoTipo('auto');
    setBancoManual('Nubank');
    setEditingChave(null);
  };

  const handleEdit = (c: ChavePIX) => {
    setEditingChave(c);
    setTipo(c.tipo);
    setChave(c.chave);
    setApelido(c.apelido || '');
    setBancoTipo(c.bancoDetectado ? 'auto' : 'manual');
    setBancoManual(c.banco);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Deseja realmente excluir esta chave?')) {
      await deleteDoc(doc(db, 'chaves', id));
    }
  };

  const handleGerarLink = (c: ChavePIX) => {
    setSelectedChaveForLink(c);
    setIsLinkModalOpen(true);
  };

  const onLinkGenerated = (url: string) => {
    navigator.clipboard.writeText(url);
    alert('Link gerado e copiado para a área de transferência!\n' + url);
    setIsLinkModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Minhas Chaves PIX</h1>
          <p className="text-gray-500">Gerencie suas chaves e gere links de pagamento.</p>
        </div>
        <Button onClick={() => { resetForm(); setIsModalOpen(true); }} className="gap-2">
          <Plus size={20} />
          Nova Chave
        </Button>
      </header>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : chaves.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center border-dashed border-2">
          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
            <CreditCard className="text-gray-300 w-8 h-8" />
          </div>
          <h3 className="text-lg font-medium text-gray-900">Nenhuma chave cadastrada</h3>
          <p className="text-gray-500 max-w-xs mt-1">Cadastre sua primeira chave PIX para começar a receber pagamentos.</p>
          <Button variant="outline" onClick={() => setIsModalOpen(true)} className="mt-6">
            Cadastrar Chave
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {chaves.map(c => (
            <Card key={c.id} className="group hover:border-blue-200 transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center border border-gray-100 overflow-hidden">
                    {c.iconeBanco ? (
                      <img src={c.iconeBanco} alt={c.banco} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <Building2 className="text-gray-400 w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{c.apelido || c.tipo}</h4>
                    <p className="text-xs text-gray-500">{c.banco}</p>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(c)}>
                    <Settings size={16} />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(c.id!)}>
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-3 mb-4">
                <p className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-1">{c.tipo}</p>
                <p className="text-sm font-mono break-all text-gray-700">{c.chave}</p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 gap-2 text-sm" onClick={() => handleGerarLink(c)}>
                  <Share2 size={16} />
                  Gerar Link
                </Button>
                <Button variant="outline" className="gap-2 text-sm" onClick={() => {
                  navigator.clipboard.writeText(c.chave);
                  alert('Chave copiada!');
                }}>
                  <Copy size={16} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Gerar Link */}
      {isLinkModalOpen && selectedChaveForLink && (
        <LinkModal 
          user={user} 
          chave={selectedChaveForLink} 
          onClose={() => setIsLinkModalOpen(false)} 
          onGenerated={onLinkGenerated}
        />
      )}

      {/* Modal Cadastro/Edição */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">{editingChave ? 'Editar Chave' : 'Nova Chave PIX'}</h2>
              <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
                <Plus className="rotate-45" />
              </Button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <Select 
                label="Tipo de Chave" 
                value={tipo} 
                onChange={(e) => setTipo(e.target.value as any)}
                options={TIPOS_CHAVE.map(t => ({ value: t, label: t }))}
              />
              <Input 
                label="Chave PIX" 
                placeholder="Digite a chave..." 
                value={chave} 
                onChange={(e) => setChave(e.target.value)}
                required
              />
              <Input 
                label="Apelido (Opcional)" 
                placeholder="Ex: Conta Corrente" 
                value={apelido} 
                onChange={(e) => setApelido(e.target.value)}
              />

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Banco</label>
                <div className="flex gap-2">
                  <Button 
                    type="button"
                    variant={bancoTipo === 'auto' ? 'primary' : 'outline'} 
                    className="flex-1"
                    onClick={() => setBancoTipo('auto')}
                  >
                    Automático
                  </Button>
                  <Button 
                    type="button"
                    variant={bancoTipo === 'manual' ? 'primary' : 'outline'} 
                    className="flex-1"
                    onClick={() => setBancoTipo('manual')}
                  >
                    Manual
                  </Button>
                </div>
              </div>

              {bancoTipo === 'manual' && (
                <Select 
                  label="Selecione o Banco" 
                  value={bancoManual} 
                  onChange={(e) => setBancoManual(e.target.value)}
                  options={BANCOS.map(b => ({ value: b.name, label: b.name }))}
                />
              )}

              <div className="flex gap-3 pt-4">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1">
                  {editingChave ? 'Salvar Alterações' : 'Cadastrar Chave'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

const LinkModal = ({ user, chave, onClose, onGenerated }: { user: User, chave: ChavePIX, onClose: () => void, onGenerated: (url: string) => void }) => {
  const [valorTipo, setValorTipo] = useState<'livre' | 'fixo' | 'minimo'>('livre');
  const [valor, setValor] = useState('');
  const [valorMinimo, setValorMinimo] = useState('');
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    
    const codigo = Math.random().toString(36).substring(2, 10).toUpperCase();
    const valorNum = valorTipo === 'fixo' ? parseFloat(valor.replace(',', '.')) : null;
    const valorMinNum = valorTipo === 'minimo' ? parseFloat(valorMinimo.replace(',', '.')) : null;

    const linkData: Omit<LinkPagamento, 'id'> = {
      codigo,
      chaveId: chave.id!,
      valor: valorNum,
      valorMinimo: valorMinNum,
      valorTipo,
      expira: Date.now() + 86400000,
      criadoEm: Date.now(),
      acessos: 0,
      uid: user.uid
    };

    try {
      await setDoc(doc(db, 'links_pagamento', codigo), linkData);
      const url = `${window.location.origin}/pagar/${codigo}`;
      onGenerated(url);
    } catch (error) {
      console.error('Error generating link:', error);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Gerar Link de Pagamento</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <Plus className="rotate-45" />
          </Button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-6">
          <div className="space-y-3">
            <label className="text-sm font-medium text-gray-700">Opções de Valor</label>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setValorTipo('livre')}
                className={cn(
                  "flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left",
                  valorTipo === 'livre' ? "border-blue-600 bg-blue-50" : "border-gray-100 hover:border-gray-200"
                )}
              >
                <div>
                  <p className="font-semibold text-gray-900">Link sem valor</p>
                  <p className="text-xs text-gray-500">O cliente digita quanto quer pagar</p>
                </div>
                {valorTipo === 'livre' && <CheckCircle2 className="text-blue-600" size={20} />}
              </button>

              <button
                type="button"
                onClick={() => setValorTipo('fixo')}
                className={cn(
                  "flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left",
                  valorTipo === 'fixo' ? "border-blue-600 bg-blue-50" : "border-gray-100 hover:border-gray-200"
                )}
              >
                <div>
                  <p className="font-semibold text-gray-900">Link com valor fixo</p>
                  <p className="text-xs text-gray-500">Você define o valor exato</p>
                </div>
                {valorTipo === 'fixo' && <CheckCircle2 className="text-blue-600" size={20} />}
              </button>

              <button
                type="button"
                onClick={() => setValorTipo('minimo')}
                className={cn(
                  "flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left",
                  valorTipo === 'minimo' ? "border-blue-600 bg-blue-50" : "border-gray-100 hover:border-gray-200"
                )}
              >
                <div>
                  <p className="font-semibold text-gray-900">Link com valor mínimo</p>
                  <p className="text-xs text-gray-500">O cliente deve pagar ao menos este valor</p>
                </div>
                {valorTipo === 'minimo' && <CheckCircle2 className="text-blue-600" size={20} />}
              </button>
            </div>
          </div>

          {valorTipo === 'fixo' && (
            <div className="animate-in slide-in-from-top-2 duration-200">
              <Input 
                label="Valor Fixo (R$)" 
                placeholder="0,00" 
                value={valor} 
                onChange={(e) => setValor(e.target.value)}
                required
              />
            </div>
          )}

          {valorTipo === 'minimo' && (
            <div className="animate-in slide-in-from-top-2 duration-200">
              <Input 
                label="Valor Mínimo (R$)" 
                placeholder="0,00" 
                value={valorMinimo} 
                onChange={(e) => setValorMinimo(e.target.value)}
                required
              />
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={generating}>
              {generating ? 'Gerando...' : 'Gerar Link'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

const SettingsPage = ({ user, empresa, onUpdateEmpresa }: { user: User, empresa: Empresa | null, onUpdateEmpresa: (e: Empresa) => void }) => {
  const [nome, setNome] = useState(empresa?.nomeEmpresa || '');
  const [logo, setLogo] = useState(empresa?.logoUrl || '');
  const [cor, setCor] = useState(empresa?.corPrimaria || '#2563eb');
  const [dominio, setDominio] = useState(empresa?.dominio || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const data: Empresa = {
      nomeEmpresa: nome,
      logoUrl: logo,
      corPrimaria: cor,
      dominio
    };
    try {
      await setDoc(doc(db, 'empresas', user.uid), data);
      onUpdateEmpresa(data);
      alert('Configurações salvas com sucesso!');
    } catch (error) {
      console.error('Error saving settings:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Minha Empresa</h1>
        <p className="text-gray-500">Personalize a aparência dos seus links de pagamento.</p>
      </header>

      <Card>
        <form onSubmit={handleSave} className="space-y-6">
          <div className="flex flex-col items-center p-6 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
            <div className="w-24 h-24 bg-white rounded-2xl shadow-sm flex items-center justify-center overflow-hidden mb-4 border border-gray-100">
              {logo ? (
                <img src={logo} alt="Logo Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <ImageIcon className="text-gray-300 w-8 h-8" />
              )}
            </div>
            <Input 
              label="URL da Logo (PNG/JPG)" 
              placeholder="https://exemplo.com/logo.png" 
              value={logo} 
              onChange={(e) => setLogo(e.target.value)}
            />
            <p className="text-xs text-gray-400 mt-2">Recomendado: 512x512px, fundo transparente.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input 
              label="Nome da Empresa" 
              placeholder="Ex: Lojas FDias" 
              value={nome} 
              onChange={(e) => setNome(e.target.value)}
              required
            />
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Cor Principal</label>
              <div className="flex gap-2">
                <input 
                  type="color" 
                  className="h-10 w-12 p-1 bg-white border border-gray-200 rounded-xl cursor-pointer"
                  value={cor}
                  onChange={(e) => setCor(e.target.value)}
                />
                <Input 
                  placeholder="#000000" 
                  value={cor} 
                  onChange={(e) => setCor(e.target.value)}
                />
              </div>
            </div>
          </div>

          <Input 
            label="Domínio Personalizado (Opcional)" 
            placeholder="pagamento.suaempresa.com.br" 
            value={dominio} 
            onChange={(e) => setDominio(e.target.value)}
          />

          <div className="pt-4">
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="bg-blue-50 border-blue-100">
        <div className="flex gap-4">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Globe className="text-blue-600 w-5 h-5" />
          </div>
          <div>
            <h4 className="font-semibold text-blue-900">Dica de Profissional</h4>
            <p className="text-sm text-blue-700 mt-1">
              Use uma cor que combine com a sua marca. Isso aumenta a confiança do cliente na hora de realizar o pagamento.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

const PaymentPage = () => {
  const { codigo } = useParams();
  const [link, setLink] = useState<LinkPagamento | null>(null);
  const [chave, setChave] = useState<ChavePIX | null>(null);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!codigo) return;
      try {
        const linkDoc = await getDoc(doc(db, 'links_pagamento', codigo));
        if (linkDoc.exists()) {
          const l = { id: linkDoc.id, ...linkDoc.data() } as LinkPagamento;
          setLink(l);

          // Update access count
          await updateDoc(doc(db, 'links_pagamento', codigo), {
            acessos: increment(1)
          });

          const [chaveDoc, empresaDoc] = await Promise.all([
            getDoc(doc(db, 'chaves', l.chaveId)),
            getDoc(doc(db, 'empresas', l.uid))
          ]);

          if (chaveDoc.exists()) setChave(chaveDoc.data() as ChavePIX);
          if (empresaDoc.exists()) setEmpresa(empresaDoc.data() as Empresa);
        }
      } catch (error) {
        console.error('Error fetching payment data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [codigo]);

  const handleCopy = () => {
    if (chave) {
      navigator.clipboard.writeText(chave.chave);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!link || !chave) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 text-center">
        <AlertCircle className="text-red-500 w-16 h-16 mb-4" />
        <h1 className="text-2xl font-bold text-gray-900">Link Inválido ou Expirado</h1>
        <p className="text-gray-500 mt-2">Este link de pagamento não existe mais ou foi removido.</p>
        <Link to="/" className="mt-8 text-blue-600 font-medium">Voltar para o Início</Link>
      </div>
    );
  }

  const corPrimaria = empresa?.corPrimaria || '#2563eb';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header Empresa */}
        <div className="flex flex-col items-center text-center">
          {empresa?.logoUrl && (
            <img 
              src={empresa.logoUrl} 
              alt={empresa.nomeEmpresa} 
              className="w-20 h-20 rounded-2xl shadow-md mb-4 object-cover border-2 border-white"
              referrerPolicy="no-referrer"
            />
          )}
          <h1 className="text-xl font-bold text-gray-900">{empresa?.nomeEmpresa || 'Pagamento PIX'}</h1>
        </div>

        <Card className="p-8 text-center space-y-6">
          <div>
            <h2 className="text-gray-500 font-medium mb-1">Pagamento via PIX</h2>
            {link.valorTipo === 'fixo' ? (
              <p className="text-4xl font-bold" style={{ color: corPrimaria }}>
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(link.valor!)}
              </p>
            ) : link.valorTipo === 'minimo' ? (
              <div className="space-y-1">
                <p className="text-4xl font-bold" style={{ color: corPrimaria }}>
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(link.valorMinimo!)}
                </p>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Valor Mínimo</p>
              </div>
            ) : (
              <p className="text-2xl font-bold text-gray-400">Valor Livre</p>
            )}
          </div>

          <div className="flex flex-col items-center bg-gray-50 rounded-2xl p-6 border border-gray-100">
            <div className="bg-white p-4 rounded-2xl shadow-sm mb-4">
              <QRCodeSVG value={chave.chave} size={180} />
            </div>
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-4">
              {chave.iconeBanco && (
                <img src={chave.iconeBanco} alt={chave.banco} className="w-5 h-5 rounded-full" referrerPolicy="no-referrer" />
              )}
              <span>{chave.banco}</span>
              <span className="text-gray-300">•</span>
              <span>{chave.tipo}</span>
            </div>
            <div className="w-full bg-white border border-gray-200 rounded-xl p-3 font-mono text-sm break-all text-gray-600">
              {chave.chave}
            </div>
          </div>

          <Button 
            className="w-full py-4 text-lg gap-3" 
            style={{ backgroundColor: corPrimaria }}
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <CheckCircle2 size={24} />
                COPIADO!
              </>
            ) : (
              <>
                <Copy size={24} />
                COPIAR CHAVE PIX
              </>
            )}
          </Button>

          <p className="text-sm text-gray-400">
            Cole a chave no seu banco e realize o pagamento.
          </p>
        </Card>

        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
            <AlertCircle size={14} />
            <span>Link expira em 24h</span>
          </div>
          <p className="text-xs text-gray-400">
            Pagamento processado de forma segura pelo seu banco.
          </p>
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

const Layout = ({ user, empresa, children }: { user: User, empresa: Empresa | null, children: React.ReactNode }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              {empresa?.logoUrl ? (
                <img src={empresa.logoUrl} alt="Logo" className="w-full h-full object-cover rounded-xl" referrerPolicy="no-referrer" />
              ) : (
                <CreditCard className="text-white w-5 h-5" />
              )}
            </div>
            <span className="font-bold text-gray-900 hidden sm:block">
              {empresa?.nomeEmpresa || 'MeuPIX Manager'}
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link to="/settings">
              <Button variant="ghost" size="sm" className="gap-2">
                <Settings size={18} />
                <span className="hidden sm:block">Configurações</span>
              </Button>
            </Link>
            <div className="h-6 w-px bg-gray-100 mx-2" />
            <div className="flex items-center gap-3 pl-2">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user.displayName}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <img src={user.photoURL || ''} alt="User" className="w-8 h-8 rounded-full border border-gray-200" />
              <Button variant="ghost" size="sm" onClick={() => signOut(auth)}>
                <LogOut size={18} className="text-red-500" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8">
        {children}
      </main>

      <footer className="bg-white border-t border-gray-100 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm text-gray-400">© 2026 MeuPIX Manager. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const docRef = doc(db, 'empresas', u.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setEmpresa(docSnap.data() as Empresa);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Payment Route */}
        <Route path="/pagar/:codigo" element={<PaymentPage />} />

        {/* Auth Routes */}
        {!user ? (
          <Route path="*" element={<LoginPage />} />
        ) : (
          <>
            <Route path="/" element={
              <Layout user={user} empresa={empresa}>
                <Dashboard user={user} empresa={empresa} />
              </Layout>
            } />
            <Route path="/settings" element={
              <Layout user={user} empresa={empresa}>
                <SettingsPage user={user} empresa={empresa} onUpdateEmpresa={setEmpresa} />
              </Layout>
            } />
            <Route path="*" element={<Navigate to="/" />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
}
