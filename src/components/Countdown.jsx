import useCountdown from '../hooks/useCountdown.js';

export default function Countdown() {
  const timeLeft = useCountdown();

  return (
    <div className="countdown" aria-label="Cuenta regresiva para la boda">
      {Object.entries(timeLeft).map(([label, value]) => (
        <div className="countdown-unit" key={label}>
          <span>{String(value).padStart(2, '0')}</span>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}
