import { useEffect, useState } from 'react';

const weddingDate = new Date('2026-12-19T11:30:00-03:00').getTime();

function getTimeLeft() {
  const distance = Math.max(0, weddingDate - Date.now());
  return {
    días: Math.floor(distance / (1000 * 60 * 60 * 24)),
    horas: Math.floor((distance / (1000 * 60 * 60)) % 24),
    minutos: Math.floor((distance / (1000 * 60)) % 60),
    segundos: Math.floor((distance / 1000) % 60),
  };
}

export default function useCountdown() {
  const [timeLeft, setTimeLeft] = useState(getTimeLeft);

  useEffect(() => {
    const timer = window.setInterval(() => setTimeLeft(getTimeLeft()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return timeLeft;
}
