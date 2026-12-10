import { useState, type FormEvent } from 'react';
import { KeyRound, LogIn, LogOut, Ticket, UserPlus, X } from 'lucide-react';
import { useTable } from '../context/useTable';

interface AuthModalProps {
  mode: 'auth' | 'join';
  onClose: () => void;
}

export function AuthModal({ mode: initialMode, onClose }: AuthModalProps) {
  const {
    authUser,
    guestProfileId,
    setGuestProfileId,
    signIn,
    signUp,
    signOut,
    joinCampaignByCode,
  } = useTable();
  const [tab, setTab] = useState<'login' | 'signup' | 'join'>(
    initialMode === 'join' ? 'join' : 'login'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      setSubmitting(true);
      if (tab === 'login') {
        await signIn(email, password);
        onClose();
      } else if (tab === 'signup') {
        const msg = await signUp(email, password);
        if (msg) setSuccess(msg);
        else onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro na autenticação');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoinSubmit(e: FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setError(null);
    setSuccess(null);
    try {
      setSubmitting(true);
      const campaign = await joinCampaignByCode(inviteCode);
      setSuccess(`Você entrou na campanha "${campaign.nome}"!`);
      setInviteCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar na campanha');
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    'w-full rounded-xl border border-zinc-700/60 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="grimoire-panel w-full max-w-md rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-300 font-bold">
            <KeyRound className="h-4 w-4" />
            <span>{tab === 'join' ? 'Entrar em Campanha' : 'Conta & Acesso'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-700/60 bg-zinc-900 p-1.5 text-zinc-400 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('join');
              setError(null);
              setSuccess(null);
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-semibold ${
              tab === 'join' ? 'arcane-btn-primary' : 'arcane-btn-secondary'
            }`}
          >
            Código Convite
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
              setSuccess(null);
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-semibold ${
              tab === 'login' ? 'arcane-btn-primary' : 'arcane-btn-secondary'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setError(null);
              setSuccess(null);
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-semibold ${
              tab === 'signup' ? 'arcane-btn-primary' : 'arcane-btn-secondary'
            }`}
          >
            Criar Conta
          </button>
        </div>

        {authUser && tab !== 'join' && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/35 p-3.5 flex items-center justify-between text-xs">
            <div>
              <span className="text-zinc-400 block">Conectado como:</span>
              <strong className="text-emerald-300">{authUser.email}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                void signOut();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-950/40 px-2.5 py-1.5 text-red-200 hover:border-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/45 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-200">
            {success}
          </div>
        )}

        {tab === 'join' ? (
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Código de convite da mesa
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="Ex: A1B2C3D4"
                className={`${inputCls} font-mono uppercase tracking-widest`}
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="arcane-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold"
            >
              <Ticket className="h-4 w-4" />
              {submitting ? 'Entrando...' : 'Entrar na Campanha'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aventureiro@mesa.com"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Senha</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="arcane-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold"
            >
              {tab === 'login' ? (
                <>
                  <LogIn className="h-4 w-4" />
                  {submitting ? 'Entrando...' : 'Entrar com Supabase'}
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {submitting ? 'Criando...' : 'Criar Conta'}
                </>
              )}
            </button>
          </form>
        )}

        {!authUser && (
          <div className="rounded-xl border border-zinc-700/60 bg-zinc-950/75 p-3 space-y-2">
            <span className="block text-[11px] font-semibold text-zinc-300">
              Perfil de Convidado (para testar permissões localmente):
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              {(
                [
                  ['11111111-1111-1111-1111-111111111111', 'Mestre'],
                  ['22222222-2222-2222-2222-222222222222', 'Jogador 1'],
                  ['33333333-3333-3333-3333-333333333333', 'Jogador 2'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setGuestProfileId(id)}
                  className={`rounded-lg py-1.5 font-semibold transition ${
                    guestProfileId === id ? 'arcane-btn-primary' : 'arcane-btn-secondary'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="text-[11px] text-zinc-500 text-center">
          Sem login você continua no modo Convidado local usando as mesas de demonstração.
        </p>
      </div>
    </div>
  );
}
