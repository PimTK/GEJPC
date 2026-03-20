/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  UserCheck, 
  FileText, 
  Settings, 
  Plus, 
  Edit2, 
  Trash2, 
  ChevronRight, 
  LogOut, 
  Save, 
  X,
  Shield,
  Tent,
  Flame,
  UserPlus,
  Printer,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { generateScoutImage } from './services/imageService';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Types
type View = 'login' | 'dashboard' | 'cadastro' | 'presenca' | 'relatorio' | 'configuracao';
type CadastroTab = 'tropas' | 'chefes' | 'patrulhas' | 'jovens';
type Action = 'list' | 'add' | 'modify' | 'delete';

interface Secao {
  id: string;
  nome: string;
  tipo: 'Tropa' | 'Alcateia' | 'Clã';
}

interface Chefe {
  id: string;
  nome: string;
  secaoId: string;
}

interface Patrulha {
  id: string;
  nome: string;
  secaoId: string;
}

interface Jovem {
  id: string;
  nome: string;
  secaoId: string;
  patrulhaId: string;
  dataUEB: string;
  dataCartorio: string;
}

interface User {
  id: string;
  login: string;
  pass: string;
  isImmutable?: boolean;
}

interface AttendanceData {
  [personId: string]: {
    [date: string]: 'P' | 'F' | '';
  };
}

export default function App() {
  const [view, setView] = useState<View>('login');
  const [cadastroTab, setCadastroTab] = useState<CadastroTab>('tropas');
  const [action, setAction] = useState<Action>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [scoutImage, setScoutImage] = useState<string | null>(null);
  const [isLoadingImage, setIsLoadingImage] = useState(false);

  // Filter State (Lifted to fix bug)
  const [filterSecao, setFilterSecao] = useState(() => localStorage.getItem('filterSecao') || 'TODAS');
  const [filterMes, setFilterMes] = useState(() => parseInt(localStorage.getItem('filterMes') || new Date().getMonth().toString()));
  const [filterAno, setFilterAno] = useState(() => parseInt(localStorage.getItem('filterAno') || new Date().getFullYear().toString()));

  // Data State
  const [secoes, setSecoes] = useState<Secao[]>(() => JSON.parse(localStorage.getItem('secoes') || '[]'));
  const [chefes, setChefes] = useState<Chefe[]>(() => JSON.parse(localStorage.getItem('chefes') || '[]'));
  const [patrulhas, setPatrulhas] = useState<Patrulha[]>(() => JSON.parse(localStorage.getItem('patrulhas') || '[]'));
  const [jovens, setJovens] = useState<Jovem[]>(() => JSON.parse(localStorage.getItem('jovens') || '[]'));
  const [users, setUsers] = useState<User[]>(() => {
    const saved = JSON.parse(localStorage.getItem('users') || '[]');
    const adminIndex = saved.findIndex((u: User) => u.login === 'Admin');
    if (adminIndex === -1) {
      return [{ id: 'admin-id', login: 'Admin', pass: 'JPC2026', isImmutable: true }, ...saved];
    }
    // Ensure Admin is immutable and has correct password
    const updated = [...saved];
    updated[adminIndex] = { ...updated[adminIndex], pass: 'JPC2026', isImmutable: true };
    return updated;
  });
  const [attendance, setAttendance] = useState<AttendanceData>(() => JSON.parse(localStorage.getItem('attendance') || '{}'));

  // Persistence
  useEffect(() => localStorage.setItem('secoes', JSON.stringify(secoes)), [secoes]);
  useEffect(() => localStorage.setItem('chefes', JSON.stringify(chefes)), [chefes]);
  useEffect(() => localStorage.setItem('patrulhas', JSON.stringify(patrulhas)), [patrulhas]);
  useEffect(() => localStorage.setItem('jovens', JSON.stringify(jovens)), [jovens]);
  useEffect(() => localStorage.setItem('users', JSON.stringify(users)), [users]);
  useEffect(() => localStorage.setItem('attendance', JSON.stringify(attendance)), [attendance]);
  useEffect(() => localStorage.setItem('filterSecao', filterSecao), [filterSecao]);
  useEffect(() => localStorage.setItem('filterMes', filterMes.toString()), [filterMes]);
  useEffect(() => localStorage.setItem('filterAno', filterAno.toString()), [filterAno]);

  // Load Scout Image
  useEffect(() => {
    if (view === 'login' && !scoutImage) {
      setIsLoadingImage(true);
      generateScoutImage().then(img => {
        setScoutImage(img);
        setIsLoadingImage(false);
      });
    }
  }, [view]);

  const showMessage = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

// --- Attendance View ---
const PresencaView = ({ 
  isReadOnly = false,
  setView,
  filterSecao,
  setFilterSecao,
  filterMes,
  setFilterMes,
  filterAno,
  setFilterAno,
  secoes,
  jovens,
  chefes,
  patrulhas,
  attendance,
  setAttendance
}: { 
  isReadOnly?: boolean;
  setView: (v: View) => void;
  filterSecao: string;
  setFilterSecao: (v: string) => void;
  filterMes: number;
  setFilterMes: (v: number) => void;
  filterAno: number;
  setFilterAno: (v: number) => void;
  secoes: Secao[];
  jovens: Jovem[];
  chefes: Chefe[];
  patrulhas: Patrulha[];
  attendance: AttendanceData;
  setAttendance: React.Dispatch<React.SetStateAction<AttendanceData>>;
  key?: string;
}) => {
  const anos = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 11 }, (_, i) => currentYear + i);
  }, []);

  const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const sabados = useMemo(() => {
    const days: string[] = [];
    if (filterMes === -1) {
      const start = new Date(filterAno, 0, 1);
      const end = new Date(filterAno, 11, 31);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        if (d.getDay() === 6) {
          days.push(format(new Date(d), 'yyyy-MM-dd'));
        }
      }
    } else {
      const start = new Date(filterAno, filterMes, 1);
      const end = new Date(filterAno, filterMes + 1, 0);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        if (d.getDay() === 6) {
          days.push(format(new Date(d), 'yyyy-MM-dd'));
        }
      }
    }
    return days;
  }, [filterMes, filterAno]);

  const filteredJovens = useMemo(() => {
    return jovens
      .filter(j => filterSecao === 'TODAS' || j.secaoId === filterSecao)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [jovens, filterSecao]);

  const filteredChefes = useMemo(() => {
    return chefes
      .filter(c => filterSecao === 'TODAS' || c.secaoId === filterSecao)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [chefes, filterSecao]);

  const isLate = (dateStr: string) => {
    if (!dateStr) return false;
    const date = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date <= today;
  };

  const toggleAttendance = (personId: string, date: string) => {
    setAttendance(prev => {
      const personData = prev[personId] || {};
      const current = personData[date] || '';
      let next: 'P' | 'F' | '' = '';
      if (current === '') next = 'P';
      else if (current === 'P') next = 'F';
      else next = '';

      return {
        ...prev,
        [personId]: {
          ...personData,
          [date]: next
        }
      };
    });
  };

  const renderRow = (person: Jovem | Chefe, isChefe: boolean) => {
    const secao = secoes.find(s => s.id === person.secaoId);
    const patrulha = !isChefe ? patrulhas.find(p => p.id === (person as Jovem).patrulhaId) : null;

    return (
      <tr key={person.id} className={cn("border-b hover:bg-neutral-50 transition-colors", isChefe ? "bg-neutral-50/50" : "bg-white")}>
        <td className="p-4 font-medium text-neutral-800 sticky left-0 bg-inherit z-10 border-r">{person.nome}</td>
        <td className="p-4 text-neutral-600 border-r">{secao?.nome || '-'}</td>
        <td className="p-4 text-neutral-600 border-r">{patrulha?.nome || '-'}</td>
        <td className={cn("p-4 border-r", !isChefe && isLate((person as Jovem).dataUEB) ? "text-red-600 font-bold" : "text-neutral-600")}>
          {!isChefe ? format(new Date((person as Jovem).dataUEB + 'T00:00:00'), 'dd/MM/yy') : '-'}
        </td>
        <td className={cn("p-4 border-r", !isChefe && isLate((person as Jovem).dataCartorio) ? "text-red-600 font-bold" : "text-neutral-600")}>
          {!isChefe ? format(new Date((person as Jovem).dataCartorio + 'T00:00:00'), 'dd/MM/yy') : '-'}
        </td>
        {sabados.map(date => {
          const status = attendance[person.id]?.[date] || '';
          return (
            <td key={date} className="p-2 text-center border-r min-w-[60px]">
              {isReadOnly ? (
                <div className={cn(
                  "w-10 h-10 rounded-xl font-bold flex items-center justify-center mx-auto",
                  status === 'P' ? "bg-emerald-100 text-emerald-600" :
                  status === 'F' ? "bg-red-100 text-red-600" :
                  "bg-neutral-50 text-neutral-300"
                )}>
                  {status || '-'}
                </div>
              ) : (
                <button
                  onClick={() => toggleAttendance(person.id, date)}
                  className={cn(
                    "w-10 h-10 rounded-xl font-bold transition-all transform active:scale-90 flex items-center justify-center mx-auto",
                    status === 'P' ? "bg-emerald-500 text-white shadow-lg shadow-emerald-100" :
                    status === 'F' ? "bg-red-500 text-white shadow-lg shadow-red-100" :
                    "bg-neutral-100 text-neutral-400 hover:bg-neutral-200"
                  )}
                >
                  {status || '-'}
                </button>
              )}
            </td>
          );
        })}
      </tr>
    );
  };

  const handleExportExcel = () => {
    const data: any[] = [];
    const header = ['Nome', 'Tipo', 'Seção', 'Patrulha/Matilha', 'UEB', 'Cartório', ...sabados.map(d => format(new Date(d + 'T00:00:00'), 'dd/MM/yy'))];
    data.push(header);

    filteredJovens.forEach(j => {
      const row = [
        j.nome, 'Jovem', secoes.find(s => s.id === j.secaoId)?.nome || '',
        patrulhas.find(p => p.id === j.patrulhaId)?.nome || '', j.dataUEB, j.dataCartorio,
        ...sabados.map(d => attendance[j.id]?.[d] || '')
      ];
      data.push(row);
    });

    filteredChefes.forEach(c => {
      const row = [
        c.nome, 'Chefe', secoes.find(s => s.id === c.secaoId)?.nome || '', '-', '-', '-',
        ...sabados.map(d => attendance[c.id]?.[d] || '')
      ];
      data.push(row);
    });

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Presença");
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const finalData = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    saveAs(finalData, `Relatorio_Presenca_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-neutral-50 p-6 md:p-12 print:p-0 print:bg-white">
      <div className="max-w-[95vw] mx-auto">
        <header className="flex items-center justify-between mb-8 print:hidden">
          <div className="flex items-center space-x-4">
            <button onClick={() => setView('dashboard')} className="p-2 hover:bg-neutral-200 rounded-full transition-colors">
              <X className="w-6 h-6" />
            </button>
            <h1 className="text-3xl font-bold text-neutral-900">{isReadOnly ? 'Relatório' : 'Presença'}</h1>
          </div>
        </header>

        {/* Filters */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-neutral-100 mb-8 grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Seção</label>
            <select
              value={filterSecao}
              onChange={(e) => setFilterSecao(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="TODAS">TODAS</option>
              {secoes.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Mês</label>
            <select
              value={filterMes}
              onChange={(e) => setFilterMes(parseInt(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            >
              {isReadOnly && <option value="-1">TODOS</option>}
              {meses.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Ano</label>
            <select
              value={filterAno}
              onChange={(e) => setFilterAno(parseInt(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            >
              {anos.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-neutral-100 overflow-hidden print:shadow-none print:border-none">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-800 text-white print:bg-neutral-200 print:text-black">
                  <th className="p-4 font-bold uppercase text-xs tracking-wider sticky left-0 bg-neutral-800 z-20 border-r print:bg-neutral-200">Nome</th>
                  <th className="p-4 font-bold uppercase text-xs tracking-wider border-r">Seção</th>
                  <th className="p-4 font-bold uppercase text-xs tracking-wider border-r">Patrulha</th>
                  <th className="p-4 font-bold uppercase text-xs tracking-wider border-r">Data UEB</th>
                  <th className="p-4 font-bold uppercase text-xs tracking-wider border-r">Data Cartório</th>
                  {sabados.map(date => (
                    <th key={date} className="p-4 font-bold uppercase text-xs tracking-wider text-center border-r min-w-[60px]">
                      {format(new Date(date + 'T00:00:00'), 'dd/MM')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Jovens Section */}
                {filteredJovens.length > 0 && (
                  <>
                    <tr className="bg-blue-50/50">
                      <td colSpan={5 + sabados.length} className="px-4 py-2 text-xs font-bold text-blue-600 uppercase tracking-widest border-b">
                        Jovens
                      </td>
                    </tr>
                    {filteredJovens.map(j => renderRow(j, false))}
                  </>
                )}

                {/* Divider Line */}
                {(filteredJovens.length > 0 && filteredChefes.length > 0) && (
                  <tr className="h-4 bg-neutral-100 print:hidden"><td colSpan={5 + sabados.length}></td></tr>
                )}

                {/* Chefes Section */}
                {filteredChefes.length > 0 && (
                  <>
                    <tr className="bg-amber-50/50">
                      <td colSpan={5 + sabados.length} className="px-4 py-2 text-xs font-bold text-amber-600 uppercase tracking-widest border-b">
                        Chefes
                      </td>
                    </tr>
                    {filteredChefes.map(c => renderRow(c, true))}
                  </>
                )}

                {filteredJovens.length === 0 && filteredChefes.length === 0 && (
                  <tr>
                    <td colSpan={5 + sabados.length} className="p-12 text-center text-neutral-400 italic">
                      Nenhum registro encontrado para os filtros selecionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Report Actions */}
        {isReadOnly && (
          <div className="mt-8 flex justify-center space-x-6 print:hidden">
            <button 
              onClick={() => {
                window.focus();
                window.print();
              }}
              className="flex items-center space-x-2 bg-neutral-800 text-white px-8 py-4 rounded-xl font-bold shadow-lg hover:bg-neutral-900 transition-all transform active:scale-95"
            >
              <Printer className="w-5 h-5" />
              <span>IMPRIMIR</span>
            </button>
            <button 
              onClick={handleExportExcel}
              className="flex items-center space-x-2 bg-emerald-600 text-white px-8 py-4 rounded-xl font-bold shadow-lg hover:bg-emerald-700 transition-all transform active:scale-95"
            >
              <Download className="w-5 h-5" />
              <span>EXPORTAR EXCEL</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Login View ---
const LoginView = ({ 
  users, 
  setView, 
  showMessage,
  isLoadingImage,
  scoutImage
}: { 
  users: User[]; 
  setView: (v: View) => void; 
  showMessage: (text: string, type?: 'success' | 'error') => void;
  isLoadingImage: boolean;
  scoutImage: string | null;
  key?: string;
}) => {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const foundUser = users.find(u => u.login === user && u.pass === pass);
    if (foundUser) {
      setView('dashboard');
    } else {
      showMessage('Usuário ou senha incorretos.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-4xl w-full flex flex-col md:flex-row"
      >
        <div className="md:w-1/2 bg-blue-600 p-12 flex flex-col items-center justify-center text-white relative">
          <div className="absolute top-0 left-0 w-full h-2 bg-red-600" />
          <div className="absolute bottom-0 left-0 w-full h-2 bg-white" />
          
          {isLoadingImage ? (
            <div className="w-48 h-48 rounded-full bg-blue-500 animate-pulse flex items-center justify-center">
              <Tent className="w-20 h-20 opacity-20" />
            </div>
          ) : scoutImage ? (
            <img src={scoutImage} alt="Scout Logo" className="w-64 h-64 object-contain rounded-2xl shadow-lg border-4 border-white/20" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-48 h-48 rounded-full bg-blue-500 flex items-center justify-center">
              <Shield className="w-20 h-20" />
            </div>
          )}
          <h1 className="mt-8 text-3xl font-bold text-center tracking-tight">Presença do GE JPC</h1>
          <p className="mt-2 text-blue-100 text-center font-medium italic">Sempre Alerta!</p>
        </div>

        <div className="md:w-1/2 p-12 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-neutral-800 mb-8">Bem-vindo</h2>
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase tracking-wider">Usuário</label>
              <input 
                type="text" 
                value={user}
                onChange={(e) => setUser(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                placeholder="Seu usuário"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase tracking-wider">Senha</label>
              <input 
                type="password" 
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                placeholder="••••••••"
              />
            </div>
            <button 
              type="submit"
              disabled={!user || !pass}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-300 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-200 transition-all transform active:scale-95"
            >
              ENTRAR
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

// --- Dashboard View ---
const DashboardView = ({ setView }: { setView: (v: View) => void; key?: string }) => (
  <div className="min-h-screen bg-neutral-50 p-6 md:p-12">
    <header className="max-w-6xl mx-auto flex justify-between items-center mb-12">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900">Painel de Controle</h1>
        <p className="text-neutral-500">Grupo Escoteiro JPC</p>
      </div>
      <button onClick={() => setView('login')} className="p-3 rounded-full hover:bg-red-50 text-red-500 transition-colors">
        <LogOut className="w-6 h-6" />
      </button>
    </header>

    <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[
        { id: 'cadastro', label: 'Cadastro', icon: UserPlus, color: 'bg-blue-500' },
        { id: 'presenca', label: 'Presença', icon: UserCheck, color: 'bg-emerald-500' },
        { id: 'relatorio', label: 'Relatório', icon: FileText, color: 'bg-amber-500' },
        { id: 'configuracao', label: 'Configuração', icon: Settings, color: 'bg-neutral-700' },
      ].map((item) => (
        <motion.button
          key={item.id}
          whileHover={{ y: -5 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setView(item.id as View)}
          className="bg-white p-8 rounded-3xl shadow-sm border border-neutral-100 flex flex-col items-center text-center space-y-4 hover:shadow-xl transition-all"
        >
          <div className={cn("p-4 rounded-2xl text-white", item.color)}>
            <item.icon className="w-8 h-8" />
          </div>
          <span className="text-lg font-bold text-neutral-800">{item.label}</span>
        </motion.button>
      ))}
    </div>
  </div>
);

  // --- CRUD Components ---

  const SecaoForm = ({ 
    initialData, 
    isDelete = false,
    secoes,
    setSecoes,
    chefes,
    patrulhas,
    jovens,
    showMessage,
    setAction,
    setSelectedId
  }: { 
    initialData?: Secao, 
    isDelete?: boolean,
    secoes: Secao[],
    setSecoes: React.Dispatch<React.SetStateAction<Secao[]>>,
    chefes: Chefe[],
    patrulhas: Patrulha[],
    jovens: Jovem[],
    showMessage: (text: string, type?: 'success' | 'error') => void,
    setAction: (a: Action) => void,
    setSelectedId: (id: string | null) => void
  }) => {
    const [nome, setNome] = useState(initialData?.nome || '');
    const [tipo, setTipo] = useState<Secao['tipo']>(initialData?.tipo || 'Tropa');

    const isValid = nome.length > 0 && nome.length <= 20 && tipo;

    const handleSave = () => {
      if (isDelete) {
        const hasChefes = chefes.some(c => c.secaoId === initialData?.id);
        const hasPatrulhas = patrulhas.some(p => p.secaoId === initialData?.id);
        const hasJovens = jovens.some(j => j.secaoId === initialData?.id);

        if (hasChefes || hasPatrulhas || hasJovens) {
          showMessage('Não é possível excluir: existem Chefes, Patrulhas ou Jovens vinculados a esta Tropa/Alcateia.', 'error');
          return;
        }

        setSecoes(prev => prev.filter(s => s.id !== initialData?.id));
        showMessage('Registro excluído com sucesso!');
      } else if (initialData) {
        setSecoes(prev => prev.map(s => s.id === initialData.id ? { ...s, nome, tipo } : s));
        showMessage('Registro atualizado com sucesso!');
      } else {
        setSecoes(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), nome, tipo }]);
        showMessage('Registro salvo com sucesso!');
      }
      setAction('list');
      setSelectedId(null);
    };

    return (
      <div className="space-y-6 bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm">
        <h3 className="text-xl font-bold text-neutral-800">{isDelete ? 'Excluir' : initialData ? 'Modificar' : 'Adicionar'} Tropa/Alcateia</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Nome (Máx 20)</label>
            <input 
              type="text" 
              value={nome}
              onChange={(e) => setNome(e.target.value.slice(0, 20))}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Tipo</label>
            <select 
              value={tipo}
              onChange={(e) => setTipo(e.target.value as Secao['tipo'])}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Tropa">Tropa</option>
              <option value="Alcateia">Alcateia</option>
              <option value="Clã">Clã</option>
            </select>
          </div>
        </div>
        <div className="flex space-x-4">
          <button 
            onClick={handleSave}
            disabled={!isDelete && !isValid}
            className={cn(
              "flex-1 py-4 rounded-xl font-bold text-white transition-all transform active:scale-95",
              isDelete ? "bg-red-500 hover:bg-red-600" : "bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-300"
            )}
          >
            {isDelete ? 'EXCLUIR' : 'SALVAR'}
          </button>
          <button onClick={() => { setAction('list'); setSelectedId(null); }} className="px-8 py-4 rounded-xl font-bold text-neutral-500 hover:bg-neutral-100 transition-all">
            CANCELAR
          </button>
        </div>
      </div>
    );
  };

  const ChefeForm = ({ 
    initialData, 
    isDelete = false,
    secoes,
    chefes,
    setChefes,
    showMessage,
    setAction,
    setSelectedId
  }: { 
    initialData?: Chefe, 
    isDelete?: boolean,
    secoes: Secao[],
    chefes: Chefe[],
    setChefes: React.Dispatch<React.SetStateAction<Chefe[]>>,
    showMessage: (text: string, type?: 'success' | 'error') => void,
    setAction: (a: Action) => void,
    setSelectedId: (id: string | null) => void
  }) => {
    const [nome, setNome] = useState(initialData?.nome || '');
    const [secaoId, setSecaoId] = useState(initialData?.secaoId || (secoes[0]?.id || ''));

    const isValid = nome.length > 0 && nome.length <= 20 && secaoId !== '';

    const handleSave = () => {
      if (isDelete) {
        setChefes(prev => prev.filter(c => c.id !== initialData?.id));
        showMessage('Registro excluído com sucesso!');
      } else if (initialData) {
        setChefes(prev => prev.map(c => c.id === initialData.id ? { ...c, nome, secaoId } : c));
        showMessage('Registro atualizado com sucesso!');
      } else {
        setChefes(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), nome, secaoId }]);
        showMessage('Registro salvo com sucesso!');
      }
      setAction('list');
      setSelectedId(null);
    };

    return (
      <div className="space-y-6 bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm">
        <h3 className="text-xl font-bold text-neutral-800">{isDelete ? 'Excluir' : initialData ? 'Modificar' : 'Adicionar'} Chefe</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Nome (Máx 20)</label>
            <input 
              type="text" 
              value={nome}
              onChange={(e) => setNome(e.target.value.slice(0, 20))}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Seção</label>
            <select 
              value={secaoId}
              onChange={(e) => setSecaoId(e.target.value)}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Selecione uma Seção</option>
              {secoes.map(s => <option key={s.id} value={s.id}>{s.nome} ({s.tipo})</option>)}
            </select>
            {secoes.length === 0 && <p className="text-xs text-red-500 mt-1">Cadastre uma Tropa/Alcateia primeiro.</p>}
          </div>
        </div>
        <div className="flex space-x-4">
          <button 
            onClick={handleSave}
            disabled={!isDelete && (!isValid || secoes.length === 0)}
            className={cn(
              "flex-1 py-4 rounded-xl font-bold text-white transition-all transform active:scale-95",
              isDelete ? "bg-red-500 hover:bg-red-600" : "bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-300"
            )}
          >
            {isDelete ? 'EXCLUIR' : 'SALVAR'}
          </button>
          <button onClick={() => { setAction('list'); setSelectedId(null); }} className="px-8 py-4 rounded-xl font-bold text-neutral-500 hover:bg-neutral-100 transition-all">
            CANCELAR
          </button>
        </div>
      </div>
    );
  };

  const JovemForm = ({ 
    initialData, 
    isDelete = false,
    secoes,
    patrulhas,
    jovens,
    setJovens,
    showMessage,
    setAction,
    setSelectedId
  }: { 
    initialData?: Jovem, 
    isDelete?: boolean,
    secoes: Secao[],
    patrulhas: Patrulha[],
    jovens: Jovem[],
    setJovens: React.Dispatch<React.SetStateAction<Jovem[]>>,
    showMessage: (text: string, type?: 'success' | 'error') => void,
    setAction: (a: Action) => void,
    setSelectedId: (id: string | null) => void
  }) => {
    const [nome, setNome] = useState(initialData?.nome || '');
    const [secaoId, setSecaoId] = useState(initialData?.secaoId || (secoes[0]?.id || ''));
    const [patrulhaId, setPatrulhaId] = useState(initialData?.patrulhaId || (patrulhas[0]?.id || ''));
    const [dataUEB, setDataUEB] = useState(initialData?.dataUEB || '');
    const [dataCartorio, setDataCartorio] = useState(initialData?.dataCartorio || '');

    const isValid = nome.length > 0 && nome.length <= 20 && secaoId !== '' && patrulhaId !== '' && dataUEB && dataCartorio;

    const handleSave = () => {
      if (isDelete) {
        setJovens(prev => prev.filter(j => j.id !== initialData?.id));
        showMessage('Registro excluído com sucesso!');
      } else if (initialData) {
        setJovens(prev => prev.map(j => j.id === initialData.id ? { ...j, nome, secaoId, patrulhaId, dataUEB, dataCartorio } : j));
        showMessage('Registro atualizado com sucesso!');
      } else {
        setJovens(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), nome, secaoId, patrulhaId, dataUEB, dataCartorio }]);
        showMessage('Registro salvo com sucesso!');
      }
      setAction('list');
      setSelectedId(null);
    };

    return (
      <div className="space-y-6 bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm">
        <h3 className="text-xl font-bold text-neutral-800">{isDelete ? 'Excluir' : initialData ? 'Modificar' : 'Adicionar'} Jovem</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Nome (Máx 20)</label>
            <input 
              type="text" 
              value={nome}
              onChange={(e) => setNome(e.target.value.slice(0, 20))}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Seção</label>
            <select 
              value={secaoId}
              onChange={(e) => setSecaoId(e.target.value)}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Selecione</option>
              {secoes.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Patrulha/Matilha</label>
            <select 
              value={patrulhaId}
              onChange={(e) => setPatrulhaId(e.target.value)}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Selecione</option>
              {patrulhas.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Data UEB</label>
            <input 
              type="date" 
              value={dataUEB}
              onChange={(e) => setDataUEB(e.target.value)}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Data Cartório</label>
            <input 
              type="date" 
              value={dataCartorio}
              onChange={(e) => setDataCartorio(e.target.value)}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="flex space-x-4">
          <button 
            onClick={handleSave}
            disabled={!isDelete && (!isValid || secoes.length === 0 || patrulhas.length === 0)}
            className={cn(
              "flex-1 py-4 rounded-xl font-bold text-white transition-all transform active:scale-95",
              isDelete ? "bg-red-500 hover:bg-red-600" : "bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-300"
            )}
          >
            {isDelete ? 'EXCLUIR' : 'SALVAR'}
          </button>
          <button onClick={() => { setAction('list'); setSelectedId(null); }} className="px-8 py-4 rounded-xl font-bold text-neutral-500 hover:bg-neutral-100 transition-all">
            CANCELAR
          </button>
        </div>
      </div>
    );
  };

  const PatrulhaForm = ({ 
    initialData, 
    isDelete = false,
    secoes,
    patrulhas,
    setPatrulhas,
    jovens,
    showMessage,
    setAction,
    setSelectedId
  }: { 
    initialData?: Patrulha, 
    isDelete?: boolean,
    secoes: Secao[],
    patrulhas: Patrulha[],
    setPatrulhas: React.Dispatch<React.SetStateAction<Patrulha[]>>,
    jovens: Jovem[],
    showMessage: (text: string, type?: 'success' | 'error') => void,
    setAction: (a: Action) => void,
    setSelectedId: (id: string | null) => void
  }) => {
    const [nome, setNome] = useState(initialData?.nome || '');
    const [secaoId, setSecaoId] = useState(initialData?.secaoId || (secoes[0]?.id || ''));

    const isValid = nome.length > 0 && nome.length <= 20 && secaoId !== '';

    const handleSave = () => {
      if (isDelete) {
        const hasJovens = jovens.some(j => j.patrulhaId === initialData?.id);

        if (hasJovens) {
          showMessage('Não é possível excluir: existem Jovens vinculados a esta Patrulha/Matilha.', 'error');
          return;
        }

        setPatrulhas(prev => prev.filter(p => p.id !== initialData?.id));
        showMessage('Registro excluído com sucesso!');
      } else if (initialData) {
        setPatrulhas(prev => prev.map(p => p.id === initialData.id ? { ...p, nome, secaoId } : p));
        showMessage('Registro atualizado com sucesso!');
      } else {
        setPatrulhas(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), nome, secaoId }]);
        showMessage('Registro salvo com sucesso!');
      }
      setAction('list');
      setSelectedId(null);
    };

    return (
      <div className="space-y-6 bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm">
        <h3 className="text-xl font-bold text-neutral-800">{isDelete ? 'Excluir' : initialData ? 'Modificar' : 'Adicionar'} Patrulha/Matilha</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Nome (Máx 20)</label>
            <input 
              type="text" 
              value={nome}
              onChange={(e) => setNome(e.target.value.slice(0, 20))}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Seção</label>
            <select 
              value={secaoId}
              onChange={(e) => setSecaoId(e.target.value)}
              disabled={isDelete}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Selecione uma Seção</option>
              {secoes.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </div>
        </div>
        <div className="flex space-x-4">
          <button 
            onClick={handleSave}
            disabled={!isDelete && (!isValid || secoes.length === 0)}
            className={cn(
              "flex-1 py-4 rounded-xl font-bold text-white transition-all transform active:scale-95",
              isDelete ? "bg-red-500 hover:bg-red-600" : "bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-300"
            )}
          >
            {isDelete ? 'EXCLUIR' : 'SALVAR'}
          </button>
          <button onClick={() => { setAction('list'); setSelectedId(null); }} className="px-8 py-4 rounded-xl font-bold text-neutral-500 hover:bg-neutral-100 transition-all">
            CANCELAR
          </button>
        </div>
      </div>
    );
  };

// --- Configuration View ---
const ConfiguracaoView = ({
  setView,
  users,
  setUsers,
  action,
  setAction,
  selectedId,
  setSelectedId,
  showMessage
}: {
  setView: (v: View) => void;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  action: Action;
  setAction: (a: Action) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  showMessage: (text: string, type?: 'success' | 'error') => void;
  key?: string;
}) => {
  const [userLogin, setUserLogin] = useState('');
  const [userPass, setUserPass] = useState('');

  const renderList = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-neutral-800">Usuários</h2>
        <button onClick={() => setAction('add')} className="bg-neutral-800 text-white p-3 rounded-full shadow-lg hover:bg-neutral-900 transition-all">
          <Plus className="w-6 h-6" />
        </button>
      </div>
      <div className="grid gap-3">
        {users.map(u => (
          <div 
            key={u.id}
            onClick={() => setSelectedId(selectedId === u.id ? null : u.id)}
            className={cn(
              "p-5 rounded-2xl border transition-all cursor-pointer flex justify-between items-center",
              selectedId === u.id ? "bg-neutral-50 border-neutral-300 shadow-md" : "bg-white border-neutral-100 hover:border-neutral-200"
            )}
          >
            <div>
              <p className="font-bold text-neutral-800">{u.login}</p>
              <p className="text-sm text-neutral-500">••••••••</p>
            </div>
            {selectedId === u.id && !u.isImmutable && (
              <div className="flex space-x-2">
                <button onClick={(e) => { e.stopPropagation(); setAction('modify'); setUserLogin(u.login); setUserPass(u.pass); }} className="p-2 bg-amber-100 text-amber-600 rounded-lg hover:bg-amber-200"><Edit2 className="w-5 h-5" /></button>
                <button onClick={(e) => { e.stopPropagation(); setAction('delete'); }} className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"><Trash2 className="w-5 h-5" /></button>
              </div>
            )}
            {u.isImmutable && <Shield className="w-5 h-5 text-neutral-300" />}
          </div>
        ))}
      </div>
    </div>
  );

  const handleSave = () => {
    if (action === 'delete' && selectedId) {
      setUsers(prev => prev.filter(u => u.id !== selectedId));
      showMessage('Usuário excluído!');
    } else if (action === 'modify' && selectedId) {
      setUsers(prev => prev.map(u => u.id === selectedId ? { ...u, login: userLogin, pass: userPass } : u));
      showMessage('Usuário atualizado!');
    } else {
      setUsers(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), login: userLogin, pass: userPass }]);
      showMessage('Usuário criado!');
    }
    setAction('list');
    setSelectedId(null);
    setUserLogin('');
    setUserPass('');
  };

  return (
    <div className="min-h-screen bg-neutral-50 p-6 md:p-12">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center space-x-4 mb-8">
          <button onClick={() => setView('dashboard')} className="p-2 hover:bg-neutral-200 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
          <h1 className="text-3xl font-bold text-neutral-900">Configuração</h1>
        </header>

        <AnimatePresence mode="wait">
          {action === 'list' ? renderList() : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-8 rounded-3xl border border-neutral-100 shadow-sm space-y-6">
              <h3 className="text-xl font-bold text-neutral-800">{action === 'delete' ? 'Excluir' : action === 'modify' ? 'Modificar' : 'Adicionar'} Usuário</h3>
              {action !== 'delete' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Login</label>
                    <input type="text" value={userLogin} onChange={(e) => setUserLogin(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-neutral-600 mb-2 uppercase">Senha</label>
                    <input type="password" value={userPass} onChange={(e) => setUserPass(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              )}
              <div className="flex space-x-4">
                <button onClick={handleSave} className={cn("flex-1 py-4 rounded-xl font-bold text-white", action === 'delete' ? "bg-red-500" : "bg-neutral-800")}>
                  {action === 'delete' ? 'EXCLUIR' : 'SALVAR'}
                </button>
                <button onClick={() => setAction('list')} className="px-8 py-4 rounded-xl font-bold text-neutral-500 hover:bg-neutral-100">CANCELAR</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// --- Cadastro View ---
const CadastroView = ({
  setView,
  cadastroTab,
  setCadastroTab,
  action,
  setAction,
  selectedId,
  setSelectedId,
  secoes,
  setSecoes,
  chefes,
  setChefes,
  patrulhas,
  setPatrulhas,
  jovens,
  setJovens,
  showMessage
}: {
  setView: (v: View) => void;
  cadastroTab: CadastroTab;
  setCadastroTab: (t: CadastroTab) => void;
  action: Action;
  setAction: (a: Action) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  secoes: Secao[];
  setSecoes: React.Dispatch<React.SetStateAction<Secao[]>>;
  chefes: Chefe[];
  setChefes: React.Dispatch<React.SetStateAction<Chefe[]>>;
  patrulhas: Patrulha[];
  setPatrulhas: React.Dispatch<React.SetStateAction<Patrulha[]>>;
  jovens: Jovem[];
  setJovens: React.Dispatch<React.SetStateAction<Jovem[]>>;
  showMessage: (text: string, type?: 'success' | 'error') => void;
  key?: string;
}) => {
  const tabs: { id: CadastroTab; label: string }[] = [
    { id: 'tropas', label: 'Tropa/Alcateias' },
    { id: 'chefes', label: 'Chefes' },
    { id: 'patrulhas', label: 'Patrulha/Matilha' },
    { id: 'jovens', label: 'Jovens' },
  ];

  const renderList = () => {
    let items: any[] = [];
    if (cadastroTab === 'tropas') items = secoes;
    if (cadastroTab === 'chefes') items = chefes;
    if (cadastroTab === 'patrulhas') items = patrulhas;
    if (cadastroTab === 'jovens') items = jovens;

    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-neutral-800">Registros</h2>
          <button 
            onClick={() => setAction('add')}
            className="bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition-all"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
        
        {items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-neutral-300 text-neutral-400">
            Nenhum registro encontrado.
          </div>
        ) : (
          <div className="grid gap-3">
            {items.map(item => (
              <div 
                key={item.id}
                onClick={() => setSelectedId(selectedId === item.id ? null : item.id)}
                className={cn(
                  "p-5 rounded-2xl border transition-all cursor-pointer flex justify-between items-center",
                  selectedId === item.id ? "bg-blue-50 border-blue-200 shadow-md" : "bg-white border-neutral-100 hover:border-blue-100"
                )}
              >
                <div>
                  <p className="font-bold text-neutral-800">{item.nome}</p>
                  <p className="text-sm text-neutral-500">
                    {cadastroTab === 'tropas' && item.tipo}
                    {cadastroTab === 'chefes' && secoes.find(s => s.id === item.secaoId)?.nome}
                    {cadastroTab === 'patrulhas' && secoes.find(s => s.id === item.secaoId)?.nome}
                    {cadastroTab === 'jovens' && `${secoes.find(s => s.id === item.secaoId)?.nome} | ${patrulhas.find(p => p.id === item.patrulhaId)?.nome}`}
                  </p>
                </div>
                {selectedId === item.id && (
                  <div className="flex space-x-2">
                    <button onClick={(e) => { e.stopPropagation(); setAction('modify'); }} className="p-2 bg-amber-100 text-amber-600 rounded-lg hover:bg-amber-200"><Edit2 className="w-5 h-5" /></button>
                    <button onClick={(e) => { e.stopPropagation(); setAction('delete'); }} className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"><Trash2 className="w-5 h-5" /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-neutral-50 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center space-x-4 mb-8">
          <button onClick={() => setView('dashboard')} className="p-2 hover:bg-neutral-200 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
          <h1 className="text-3xl font-bold text-neutral-900">Cadastro</h1>
        </header>

        <div className="flex space-x-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setCadastroTab(tab.id); setAction('list'); setSelectedId(null); }}
              className={cn(
                "px-6 py-3 rounded-full font-bold whitespace-nowrap transition-all",
                cadastroTab === tab.id ? "bg-blue-600 text-white shadow-lg" : "bg-white text-neutral-500 hover:bg-neutral-100"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${cadastroTab}-${action}`}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {action === 'list' && renderList()}
            {action === 'add' && (
              <>
                {cadastroTab === 'tropas' && <SecaoForm secoes={secoes} setSecoes={setSecoes} chefes={chefes} patrulhas={patrulhas} jovens={jovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} />}
                {cadastroTab === 'chefes' && <ChefeForm secoes={secoes} chefes={chefes} setChefes={setChefes} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} />}
                {cadastroTab === 'patrulhas' && <PatrulhaForm secoes={secoes} patrulhas={patrulhas} setPatrulhas={setPatrulhas} jovens={jovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} />}
                {cadastroTab === 'jovens' && <JovemForm secoes={secoes} patrulhas={patrulhas} jovens={jovens} setJovens={setJovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} />}
              </>
            )}
            {action === 'modify' && selectedId && (
              <>
                {cadastroTab === 'tropas' && <SecaoForm secoes={secoes} setSecoes={setSecoes} chefes={chefes} patrulhas={patrulhas} jovens={jovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} initialData={secoes.find(s => s.id === selectedId)} />}
                {cadastroTab === 'chefes' && <ChefeForm secoes={secoes} chefes={chefes} setChefes={setChefes} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} initialData={chefes.find(c => c.id === selectedId)} />}
                {cadastroTab === 'patrulhas' && <PatrulhaForm secoes={secoes} patrulhas={patrulhas} setPatrulhas={setPatrulhas} jovens={jovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} initialData={patrulhas.find(p => p.id === selectedId)} />}
                {cadastroTab === 'jovens' && <JovemForm secoes={secoes} patrulhas={patrulhas} jovens={jovens} setJovens={setJovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} initialData={jovens.find(j => j.id === selectedId)} />}
              </>
            )}
            {action === 'delete' && selectedId && (
              <>
                {cadastroTab === 'tropas' && <SecaoForm secoes={secoes} setSecoes={setSecoes} chefes={chefes} patrulhas={patrulhas} jovens={jovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} initialData={secoes.find(s => s.id === selectedId)} isDelete />}
                {cadastroTab === 'chefes' && <ChefeForm secoes={secoes} chefes={chefes} setChefes={setChefes} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} initialData={chefes.find(c => c.id === selectedId)} isDelete />}
                {cadastroTab === 'patrulhas' && <PatrulhaForm secoes={secoes} patrulhas={patrulhas} setPatrulhas={setPatrulhas} jovens={jovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} initialData={patrulhas.find(p => p.id === selectedId)} isDelete />}
                {cadastroTab === 'jovens' && <JovemForm secoes={secoes} patrulhas={patrulhas} jovens={jovens} setJovens={setJovens} showMessage={showMessage} setAction={setAction} setSelectedId={setSelectedId} initialData={jovens.find(j => j.id === selectedId)} isDelete />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

  // --- Main Render ---
  return (
    <div className="font-sans text-neutral-900">
      <AnimatePresence mode="wait">
        {view === 'login' && (
          <LoginView 
            key="login" 
            users={users} 
            setView={setView} 
            showMessage={showMessage}
            isLoadingImage={isLoadingImage}
            scoutImage={scoutImage}
          />
        )}
        {view === 'dashboard' && (
          <DashboardView 
            key="dashboard" 
            setView={setView} 
          />
        )}
        {view === 'cadastro' && (
          <CadastroView 
            key="cadastro" 
            setView={setView}
            cadastroTab={cadastroTab}
            setCadastroTab={setCadastroTab}
            action={action}
            setAction={setAction}
            selectedId={selectedId}
            setSelectedId={setSelectedId}
            secoes={secoes}
            setSecoes={setSecoes}
            chefes={chefes}
            setChefes={setChefes}
            patrulhas={patrulhas}
            setPatrulhas={setPatrulhas}
            jovens={jovens}
            setJovens={setJovens}
            showMessage={showMessage}
          />
        )}
        {view === 'presenca' && (
          <PresencaView 
            key="presenca" 
            setView={setView}
            filterSecao={filterSecao}
            setFilterSecao={setFilterSecao}
            filterMes={filterMes}
            setFilterMes={setFilterMes}
            filterAno={filterAno}
            setFilterAno={setFilterAno}
            secoes={secoes}
            jovens={jovens}
            chefes={chefes}
            patrulhas={patrulhas}
            attendance={attendance}
            setAttendance={setAttendance}
          />
        )}
        {view === 'relatorio' && (
          <PresencaView 
            key="relatorio" 
            isReadOnly 
            setView={setView}
            filterSecao={filterSecao}
            setFilterSecao={setFilterSecao}
            filterMes={filterMes}
            setFilterMes={setFilterMes}
            filterAno={filterAno}
            setFilterAno={setFilterAno}
            secoes={secoes}
            jovens={jovens}
            chefes={chefes}
            patrulhas={patrulhas}
            attendance={attendance}
            setAttendance={setAttendance}
          />
        )}
        {view === 'configuracao' && (
          <ConfiguracaoView 
            key="configuracao" 
            setView={setView}
            users={users}
            setUsers={setUsers}
            action={action}
            setAction={setAction}
            selectedId={selectedId}
            setSelectedId={setSelectedId}
            showMessage={showMessage}
          />
        )}
      </AnimatePresence>

      {/* Global Message Toast */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={cn(
              "fixed bottom-8 left-1/2 -translate-x-1/2 px-8 py-4 rounded-2xl shadow-2xl text-white font-bold z-50",
              message.type === 'success' ? "bg-emerald-500" : "bg-red-500"
            )}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
