import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { Check, LoaderCircle, LogOut, Trash2, X } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase.js';
import {
  getMemoryUrl,
  removeMemory,
  setMemoryStatus,
  watchAdminMemories,
  watchRsvps,
} from '../services/wedding.js';

export default function AdminPanel() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [memories, setMemories] = useState([]);
  const [rsvps, setRsvps] = useState([]);
  const [memoriesLoaded, setMemoriesLoaded] = useState(false);
  const [rsvpsLoaded, setRsvpsLoaded] = useState(false);
  const [filter, setFilter] = useState('pending');
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    const stopMemories = watchAdminMemories(
      async (entries) => {
        try {
          const withUrls = await Promise.all(
            entries.map(async (entry) => {
              if (!['approved', 'pending'].includes(entry.status)) return { ...entry, url: '' };
              return { ...entry, url: await getMemoryUrl(entry.storagePath) };
            }),
          );
          if (active) {
            setMemories(withUrls);
            setMemoriesLoaded(true);
          }
        } catch (loadError) {
          if (active) {
            setError(loadError.message);
            setMemoriesLoaded(true);
          }
        }
      },
      (snapshotError) => {
        if (active) {
          setError(snapshotError.message);
          setMemoriesLoaded(true);
        }
      },
    );
    const stopRsvps = watchRsvps(
      (entries) => {
        if (active) {
          setRsvps(entries);
          setRsvpsLoaded(true);
        }
      },
      (snapshotError) => {
        if (active) {
          setError(snapshotError.message);
          setRsvpsLoaded(true);
        }
      },
    );
    return () => {
      active = false;
      stopMemories();
      stopRsvps();
    };
  }, [user]);

  const filteredMemories = useMemo(
    () => memories.filter((memory) => memory.status === filter),
    [filter, memories],
  );

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (loginIssue) {
      setLoginError(loginIssue.message);
    }
  }

  async function changeStatus(memory, status) {
    setBusyId(memory.id);
    setError('');
    try {
      await setMemoryStatus(memory, status);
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
      await removeMemory(memory);
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusyId('');
    }
  }

  if (!isFirebaseConfigured) {
    return (
      <main className="admin-page">
        <a className="admin-back" href="/">← Volver a la invitación</a>
        <p className="eyebrow">Panel de Fernanda & Carlos</p>
        <h1>Administración</h1>
        <p className="setup-note">Configura Firebase para habilitar el acceso administrativo.</p>
      </main>
    );
  }

  if (authLoading) {
    return <main className="admin-page"><LoaderCircle className="spin" /> Verificando sesión…</main>;
  }

  if (!user) {
    return (
      <main className="admin-page admin-login-page">
        <a className="admin-back" href="/">← Volver a la invitación</a>
        <div className="admin-login-card">
          <p className="eyebrow">Acceso privado</p>
          <h1>Bienvenidos</h1>
          <p>Ingresá con la cuenta administrativa de la pareja.</p>
          <form onSubmit={handleLogin}>
            <label>
              Correo electrónico
              <input autoComplete="username" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
            </label>
            <label>
              Contraseña
              <input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
            </label>
            <button className="button button-dark" type="submit">Iniciar sesión</button>
            {loginError && <p className="form-message error" role="alert">{loginError}</p>}
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-topbar">
        <a className="admin-back" href="/">← Volver a la invitación</a>
        <button className="button button-outline" onClick={() => signOut(auth)} type="button">
          <LogOut size={16} /> Cerrar sesión
        </button>
      </div>
      <p className="eyebrow">Panel de Fernanda & Carlos</p>
      <h1>Administración</h1>
      <p className="admin-user">{user.email}</p>
      {error && <p className="form-message error" role="alert">{error}</p>}

      <section className="admin-section">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Galería</p>
            <h2>Recuerdos recibidos</h2>
          </div>
          <div className="admin-tabs">
            {['pending', 'approved', 'rejected'].map((status) => (
              <button
                className={filter === status ? 'active' : ''}
                key={status}
                onClick={() => setFilter(status)}
                type="button"
              >
                {{ pending: 'Pendientes', approved: 'Aprobados', rejected: 'Rechazados' }[status]}
              </button>
            ))}
          </div>
        </div>
        {!memoriesLoaded ? (
          <p className="admin-empty">Cargando publicaciones…</p>
        ) : filteredMemories.length === 0 ? (
          <p className="admin-empty">No hay publicaciones en esta categoría.</p>
        ) : (
          <div className="admin-memory-grid">
            {filteredMemories.map((memory) => (
              <article className="admin-memory" key={memory.id}>
                {memory.url ? memory.mediaType === 'video' ? (
                  <video controls preload="metadata" src={memory.url} />
                ) : (
                  <img alt={memory.fileName} src={memory.url} />
                ) : <div className="admin-media-unavailable">Archivo no disponible</div>}
                <div className="admin-memory-info">
                  <strong>{memory.contributor || 'Invitado'}</strong>
                  <small>{memory.fileName}</small>
                  <div className="admin-actions">
                    {memory.status !== 'approved' && (
                      <button
                        aria-label="Aprobar publicación"
                        disabled={busyId === memory.id}
                        onClick={() => changeStatus(memory, 'approved')}
                        title="Aprobar"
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
                        title="Rechazar"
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
                      title="Eliminar"
                      type="button"
                    >
                      {busyId === memory.id ? <LoaderCircle className="spin" size={17} /> : <Trash2 size={17} />}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-section">
        <p className="eyebrow">Confirmaciones</p>
        <h2>RSVP recibidos <span className="rsvp-count">{rsvps.length}</span></h2>
        {!rsvpsLoaded ? (
          <p className="admin-empty">Cargando confirmaciones…</p>
        ) : rsvps.length === 0 ? (
          <p className="admin-empty">Todavía no hay confirmaciones.</p>
        ) : (
          <div className="rsvp-table-wrap">
            <table className="rsvp-table">
              <thead>
                <tr><th>Invitado</th><th>Correo</th><th>Asistencia</th><th>Personas</th><th>Preferencias</th></tr>
              </thead>
              <tbody>
                {rsvps.map((rsvp) => (
                  <tr key={rsvp.id}>
                    <td>{rsvp.name}</td>
                    <td>{rsvp.email}</td>
                    <td>{rsvp.attending ? 'Sí' : 'No'}</td>
                    <td>{rsvp.guestCount}</td>
                    <td>{rsvp.dietary || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
