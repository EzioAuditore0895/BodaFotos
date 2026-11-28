import { useState } from 'react';
import { Check, LoaderCircle } from 'lucide-react';
import { isFirebaseConfigured } from '../firebase.js';
import { submitRsvp } from '../services/wedding.js';

const initialForm = {
  name: '',
  email: '',
  attending: true,
  guestCount: 1,
  dietary: '',
};

export default function RsvpForm() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState({ kind: '', message: '' });
  const [isSending, setIsSending] = useState(false);

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSending(true);
    setStatus({ kind: '', message: '' });

    try {
      await submitRsvp({
        ...form,
        guestCount: Number(form.guestCount),
      });
      setForm(initialForm);
      setStatus({
        kind: 'success',
        message: '¡Gracias por confirmar! Recibimos tu respuesta.',
      });
    } catch (error) {
      setStatus({ kind: 'error', message: error.message });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="rsvp-layout">
      <div className="rsvp-note">
        <p className="eyebrow">Nos encantaría verte</p>
        <h3>¿Nos acompañás?</h3>
        <p>Tu respuesta nos ayuda a preparar cada detalle. ¡Gracias por ser parte!</p>
        <p className="rsvp-deadline">Por favor, confirma tu asistencia.</p>
        {!isFirebaseConfigured && (
          <p className="setup-note">
            El formulario estará disponible cuando se configure Firebase.
          </p>
        )}
      </div>
      <form className="rsvp-form" onSubmit={handleSubmit}>
        <label>
          Nombre y apellido
          <input
            autoComplete="name"
            maxLength="100"
            name="name"
            onChange={updateField}
            placeholder="Tu nombre"
            required
            value={form.name}
          />
        </label>
        <label>
          Correo electrónico
          <input
            autoComplete="email"
            maxLength="254"
            name="email"
            onChange={updateField}
            placeholder="tu@email.com"
            required
            type="email"
            value={form.email}
          />
        </label>
        <fieldset className="attendance-field">
          <legend>¿Vas a acompañarnos?</legend>
          <label className="radio-option">
            <input
              checked={form.attending}
              name="attending"
              onChange={() => setForm((current) => ({ ...current, attending: true }))}
              type="radio"
            />
            Sí, allí estaré
          </label>
          <label className="radio-option">
            <input
              checked={!form.attending}
              name="attending"
              onChange={() => setForm((current) => ({ ...current, attending: false }))}
              type="radio"
            />
            Esta vez no podré
          </label>
        </fieldset>
        <div className="form-row">
          <label>
            Cantidad de invitados
            <select
              name="guestCount"
              onChange={updateField}
              value={form.guestCount}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </label>
          <label>
            Alergias o preferencias
            <input
              maxLength="500"
              name="dietary"
              onChange={updateField}
              placeholder="Opcional"
              value={form.dietary}
            />
          </label>
        </div>
        <button className="button button-dark form-submit" disabled={isSending || !isFirebaseConfigured}>
          {isSending ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />}
          {isSending ? 'Enviando…' : 'Enviar confirmación'}
        </button>
        {status.message && (
          <p className={`form-message ${status.kind}`} role="status">
            {status.message}
          </p>
        )}
      </form>
    </div>
  );
}
