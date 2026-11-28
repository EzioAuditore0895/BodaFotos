import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const links = [
  ['Nuestra historia', '#historia'],
  ['El evento', '#evento'],
  ['Galería', '#galeria'],
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="site-header">
      <a className="brand" href="#inicio" aria-label="Fernanda y Carlos, inicio">
        <span className="brand-mark">F <i>&</i> C</span>
        <span className="brand-caption">19 · 12 · 26</span>
      </a>
      <button
        className="menu-toggle"
        type="button"
        aria-label={isOpen ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <X size={23} /> : <Menu size={23} />}
      </button>
      <nav className={`main-nav ${isOpen ? 'is-open' : ''}`} aria-label="Navegación principal">
        {links.map(([label, href]) => (
          <a href={href} key={href} onClick={() => setIsOpen(false)}>
            {label}
          </a>
        ))}
      </nav>
    </header>
  );
}
