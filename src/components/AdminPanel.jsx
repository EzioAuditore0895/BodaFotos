import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../supabase.js';
import {
  deleteMemory,
  getMemoryDownloadUrl,
  isGalleryAdmin,
  listAdminMemories,
  moveMemory,
} from '../services/supabaseMemories.js';

const filters = ['pending', 'approved', 'rejected'];
const filterLabels = {
  pending: 'Pendientes',
  approved: 'Aprobadas',
  rejected: 'Rechazadas',
};

export default function AdminPanel() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [adminLoading, setAdminLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState('mamanicarlos887@gmail.com');
  const [password, setPassword] = useState('');
  const [memories, setMemories] = useState([]);
  const [memoriesLoaded, setMemoriesLoaded] = useState(false);
  const [filter, setFilter] = useState('pending');
  const [busyId, setBusyId] = useState('');
  const [downloadingId, setDownloadingId] = useState('');
  const [error, setError] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsAdmin(false);
      setMemoriesLoaded(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user?.id) {
      setIsAdmin(false);
      setAdminLoading(false);
      return undefined;
    }

    let active = true;
    setAdminLoading(true);
    isGalleryAdmin(session.user.id)
      .then((allowed) => {
        if (active) setIsAdmin(allowed);
      })
      .catch((accessError) => {
        if (active) setError(accessError.message);
      })
      .finally(() => {
        if (active) setAdminLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  const refreshMemories = useCallback(async () => {
    setError('');
    try {
      const entries = await listAdminMemories();
      setMemories(entries);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setMemoriesLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return undefined;
    refreshMemories();
    const interval = window.setInterval(refreshMemories, 15000);
    window.addEventListener('admin-gallery-refresh', refreshMemories);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('admin-gallery-refresh', refreshMemories);
    };
  }, [isAdmin, refreshMemories]);

  const filteredMemories = useMemo(
    () => memories.filter((memory) => memory.status === filter),
    [filter, memories],
  );
  const counts = useMemo(
    () => Object.fromEntries(filters.map((status) => [
      status,
      memories.filter((memory) => memory.status === status).length,
    ])),
    [memories],
  );

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError('');
    setError('');
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setLoginError(signInError.message);
      return;
    }
    setPassword('');
  }

  async function handleSignOut() {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
  }

  async function changeStatus(memory, status) {
    setBusyId(memory.id);
    setError('');
    try {
      await moveMemory(memory, status);
      await refreshMemories();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusyId('');
    }
  }

  async function deleteItem(memory) {
    if (!window.confirm('¿Eliminar este recuerdo de forma permanente?')) return;
    setBusyId(memory.id);
    setError('');
    try {
      await deleteMemory(memory);
      await refreshMemories();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusyId('');
    }
  }

  async function downloadImage(memory) {
    setDownloadingId(memory.id);
    setError('');
    try {
      const url = await getMemoryDownloadUrl(memory);
      const link = document.createElement('a');
      link.href = url;
      link.download = memory.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (downloadError) {
      setError(downloadError.message);
    } finally {
      setDownloadingId('');
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="admin-page">
        <a className="admin-back" href="/">← Volver a la invitación</a>
        <p className="eyebrow">Panel de Fernanda & Carlos</p>
        <h1>Administración</h1>
        <p className="setup-note">Configura Supabase para habilitar el acceso administrativo.</p>
      </main>
    );
  }

  if (authLoading || adminLoading) {
    return (
      <main className="admin-page">
        <LoaderCircle className="spin" /> Verificando acceso…
      </main>
    );
  }

  if (!session) {
    return (
      <main className="admin-page admin-login-page">
        <a className="admin-back" href="/">← Volver a la invitación</a>
        <div className="admin-login-card">
          <p className="eyebrow">Acceso privado</p>
          <h1>Administrar galería</h1>
          <p>Iniciá sesión con la cuenta autorizada de Supabase.</p>
          <form onSubmit={handleLogin}>
            <label>
              Correo electrónico
              <input
                autoComplete="username"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>
            <label>
              Contraseña
              <input
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>
            <button className="button button-dark" type="submit">Iniciar sesión</button>
            {loginError && <p className="form-message error" role="alert">{loginError}</p>}
          </form>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="admin-page admin-login-page">
        <div className="admin-login-card">
          <p className="eyebrow">Acceso restringido</p>
          <h1>Cuenta sin permisos</h1>
          <p>La cuenta {session.user.email} no está autorizada para administrar esta galería.</p>
          {error && <p className="form-message error" role="alert">{error}</p>}
          <button className="button button-dark" onClick={handleSignOut} type="button">
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-topbar">
        <a className="admin-back" href="/">← Volver a la invitación</a>
        <button className="button button-outline" onClick={handleSignOut} type="button">
          <LogOut size={16} /> Cerrar sesión
        </button>
      </div>
      <p className="eyebrow">Panel privado</p>
      <h1>Administrar galería</h1>
      <p className="admin-user">{session.user.email}</p>
      {error && <p className="form-message error" role="alert">{error}</p>}

      <section className="admin-section">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Galería de Fotos Boda</p>
            <h2>Publicaciones</h2>
          </div>
          <div className="admin-toolbar">
            <div className="admin-tabs">
              {filters.map((status) => (
                <button
                  className={filter === status ? 'active' : ''}
                  key={status}
                  onClick={() => setFilter(status)}
                  type="button"
                >
                  {filterLabels[status]} ({counts[status] ?? 0})
                </button>
              ))}
            </div>
            <button
              aria-label="Actualizar publicaciones"
              className="button button-outline admin-refresh"
              onClick={refreshMemories}
              type="button"
            >
              <RefreshCw size={16} /> Actualizar
            </button>
          </div>
        </div>
        {!memoriesLoaded ? (
          <p className="admin-empty"><LoaderCircle className="spin" /> Cargando publicaciones…</p>
        ) : filteredMemories.length === 0 ? (
          <p className="admin-empty">No hay publicaciones {filterLabels[filter].toLowerCase()}.</p>
        ) : (
          <div className="admin-memory-grid">
            {filteredMemories.map((memory) => (
              <article className="admin-memory" key={memory.id}>
                {memory.mediaType === 'video' ? (
                  <video controls preload="metadata" src={memory.url} />
                ) : (
                  <img alt={memory.name} loading="lazy" src={memory.url} />
                )}
                <div className="admin-memory-info">
                  <strong>{memory.contributor || 'Invitado'}</strong>
                  <small title={memory.name}>{memory.name}</small>
                  <small>{memory.status === 'approved' ? 'Aprobada' : filterLabels[memory.status]}</small>
                  <div className="admin-actions">
                    {memory.mediaType === 'image' && (
                      <button
                        aria-label="Descargar imagen"
                        disabled={downloadingId === memory.id}
                        onClick={() => downloadImage(memory)}
                        title="Descargar imagen"
                        type="button"
                      >
                        {downloadingId === memory.id
                          ? <LoaderCircle className="spin" size={17} />
                          : <Download size={17} />}
                      </button>
                    )}
                    {memory.status !== 'approved' && (
                      <button
                        aria-label="Aprobar publicación"
                        disabled={busyId === memory.id}
                        onClick={() => changeStatus(memory, 'approved')}
                        title="Aprobar y publicar"
                        type="button"
                      >
                        <Check size={17} />
                      </button>
                    )}
                    {memory.status !== 'rejected' && (
                      <button
                        aria-label="Rechazar publicación"
                        disabled={busyId === memory.id}
                        onClick={() => changeStatus(memory, 'rejected')}
                        title="Rechazar y ocultar"
                        type="button"
                      >
                        <X size={17} />
                      </button>
                    )}
                    <button
                      aria-label="Eliminar publicación"
                      className="delete-action"
                      disabled={busyId === memory.id}
                      onClick={() => deleteItem(memory)}
                      title="Eliminar permanentemente"
                      type="button"
                    >
                      {busyId === memory.id
                        ? <LoaderCircle className="spin" size={17} />
                        : <Trash2 size={17} />}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
