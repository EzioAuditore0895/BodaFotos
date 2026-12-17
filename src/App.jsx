import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Heart,
  MapPin,
  Music2,
  Sparkles,
} from "lucide-react";
import AdminPanel from "./components/AdminPanel.jsx";
import Countdown from "./components/Countdown.jsx";
import Gallery from "./components/Gallery.jsx";
import MemoryUpload from "./components/MemoryUpload.jsx";
import Navbar from "./components/Navbar.jsx";
import introPhoto from "./images/IMG_20261213_171340913_HDR.jpg";

const scheduleItems = [
  {
    time: "12:00 – 12:30",
    title: "La ceremonia",
    description: "El momento en que comienza nuestro para siempre.",
  },
  {
    time: "12:30 – 12:45",
    title: "Traslado e ingreso al salón",
  },
  {
    time: "12:45 – 13:00",
    title: "Entrada de los novios y brindis inicial",
  },
  {
    time: "13:00 – 13:50",
    title: "Recepción: sándwiches de miga y pernil",
  },
  {
    time: "13:50 – 14:50",
    title: "Plato principal",
  },
  {
    time: "14:50 – 15:20",
    title: 'Juego "¿Quién tiene a los novios?" y palabras de los invitados',
  },
  {
    time: "15:20 – 15:50",
    title: "Postre",
  },
  {
    time: "15:50 – 16:15",
    title: "Lanzamiento del ramo de novia",
  },
  {
    time: "16:15 – 16:45",
    title: "Piñata de hombres y piñata de mujeres",
  },
  {
    time: "16:45 – 17:10",
    title: "Corte de torta y masas dulces",
  },
  {
    time: "17:10 – 19:00",
    title: "Baile de los novios y baile general",
  },
  {
    time: "19:00",
    title: "Finalización del evento",
  },
];

function FlowerBranch({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={`flower-branch ${className}`}
      viewBox="0 0 170 260"
      fill="none"
    >
      <path
        d="M22 248C85 201 95 129 148 24M48 211C27 180 19 154 25 131C49 139 60 163 48 211ZM84 159C54 144 43 120 48 98C73 103 91 127 84 159ZM117 103C96 78 96 53 109 34C131 51 137 77 117 103ZM101 132C131 136 151 122 163 103C142 91 116 100 101 132ZM61 194C88 195 108 181 116 159C94 149 71 165 61 194Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M137 45C133 25 143 14 153 12C163 20 163 34 150 45C166 40 177 47 178 59C168 70 154 68 146 55"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SectionTitle({ eyebrow, title, subtitle }) {
  return (
    <div className="section-title">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
      <span aria-hidden="true" className="title-divider">
        <Heart size={13} />
      </span>
    </div>
  );
}

function HomePage() {
  const eventDate = new Date("2026-12-19T11:30:00-03:00");
  const mapsUrl =
    "https://www.google.com/maps/search/?api=1&query=Club+Social+y+Deportivo+Massalin+y+Celasco%2C+Calle+Caracas%2C+Rosario+de+Lerma";

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.12 },
    );
    document
      .querySelectorAll(".reveal")
      .forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Navbar />
      <main>
        <section className="hero" id="inicio">
          <div className="hero-image" />
          <div className="hero-tint" />
          <FlowerBranch className="hero-flower left" />
          <FlowerBranch className="hero-flower right" />
          <div className="hero-content">
            {/* <p className="hero-kicker">
              Con la bendición de Dios y de nuestros padres
            </p> */}
            <h1>
              Fernanda <span>&</span> Carlos
            </h1>
            <p className="hero-date">
              19 · 12 · 2026 <i /> Rosario de Lerma
            </p>
            <p className="hero-quote">
              “Sobre todo, vístanse de amor, que es el vínculo perfecto.”
            </p>
            {/* <a className="hero-cta" href="#evento">
              Nos casamos <ArrowDown size={16} />
            </a> */}
          </div>
          <span className="hero-side-note">
            UNA HISTORIA · UN NUEVO COMIENZO
          </span>
        </section>

        <section className="intro-section section-pad reveal" id="presentacion">
          <FlowerBranch className="intro-flower" />
          <div className="intro-copy">
            <p className="eyebrow">Fernanda & Carlos</p>
            <h2>El amor nos trajo hasta aquí.</h2>
            <p>
              Tenemos el honor de invitarte a celebrar el comienzo de esta nueva
              etapa. Nos hace mucha ilusión compartir un día tan especial con
              las personas que queremos.
            </p>
            <a className="text-link" href="#historia">
              Conocé nuestra historia <ArrowUpRight size={16} />
            </a>
          </div>
          <figure className="intro-photo">
            <img
              alt="Celebración de una boda al aire libre"
              loading="lazy"
              src={introPhoto}
            />
            <figcaption>
              Un día para recordar, toda una vida para compartir.
            </figcaption>
          </figure>
        </section>

        <section className="story-section section-pad" id="historia">
          <SectionTitle
            eyebrow="Un camino compartido"
            title="Nuestra historia"
            subtitle="Los momentos más simples se vuelven extraordinarios cuando se viven juntos."
          />
          <div className="story-timeline">
            <article className="story-moment reveal">
              <span className="story-number">I</span>
              <Heart className="story-heart" size={19} />
              <h3>El comienzo</h3>
              <p>
                Dos caminos se encontraron y, sin saberlo, empezaron a escribir
                una historia nueva.
              </p>
            </article>
            <article className="story-moment reveal">
              <span className="story-number">II</span>
              <Heart className="story-heart" size={19} />
              <h3>Un mismo hogar</h3>
              <p>
                Con cada risa, cada plan y cada abrazo, aprendimos que el amor
                también se construye.
              </p>
            </article>
            <article className="story-moment reveal">
              <span className="story-number">III</span>
              <Heart className="story-heart" size={19} />
              <h3>Para siempre</h3>
              <p>
                Hoy elegimos dar un paso más y celebrar junto a quienes hicieron
                especial el camino.
              </p>
            </article>
          </div>
        </section>

        {/* <section className="countdown-section section-pad reveal">
          <FlowerBranch className="countdown-flower left" />
          <FlowerBranch className="countdown-flower right" />
          <p className="eyebrow">Cada vez falta menos</p>
          <h2>La cuenta regresiva</h2>
          <Countdown />
          <p className="countdown-caption">para celebrar nuestro amor</p>
        </section> */}

        {/* <section className="event-section section-pad" id="evento">
          <SectionTitle
            eyebrow="Agendá la fecha"
            title="El gran día"
            subtitle="Nos encantaría compartir cada instante con vos."
          />
          <div className="event-cards">
            <article className="event-card reveal">
              <span className="event-icon">
                <CalendarDays size={21} />
              </span>
              <p className="eyebrow">Cuándo</p>
              <h3>Sábado</h3>
              <p className="event-date">19 de diciembre de 2026</p>
              <span className="event-detail">
                <Clock3 size={15} /> Ceremonia · 11:30 hs
              </span>
            </article>
            <article className="event-card event-card-featured reveal">
              <span className="event-icon">
                <MapPin size={21} />
              </span>
              <p className="eyebrow">Dónde</p>
              <h3>Rosario de Lerma</h3>
              <p className="event-date">
                Club Social y Deportivo
                <br />
                Massalin y Celasco
              </p>
              <span className="event-detail">Calle Caracas s/n</span>
              <a
                className="text-link"
                href={mapsUrl}
                rel="noreferrer"
                target="_blank"
              >
                Cómo llegar <ArrowUpRight size={15} />
              </a>
            </article>
            <article className="event-card reveal">
              <span className="event-icon">
                <Music2 size={21} />
              </span>
              <p className="eyebrow">Después</p>
              <h3>Celebración</h3>
              <p className="event-date">La fiesta comienza a las</p>
              <span className="event-detail">
                <Clock3 size={15} /> 13:00 hs
              </span>
            </article>
          </div>
        </section> */}

       {/*   <section className="schedule-section section-pad">
          <div className="schedule-photo">
            <img
              alt="Flores y detalles de una celebración especial"
              loading="lazy"
              src="https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=85"
            />
          </div>
         <div className="schedule-copy reveal">
            <p className="eyebrow">Un día para compartir</p>
            <h2>Momentos que nos esperan</h2>
            {scheduleItems.map((item) => (
              <div className="schedule-item" key={`${item.time}-${item.title}`}>
                <span>{item.time}</span>
                <div>
                  <h3>{item.title}</h3>
                  {item.description && <p>{item.description}</p>}
                </div>
              </div>
            ))}
            <p className="schedule-footnote">
              Horarios indicados en hora local.
            </p>
          </div> 
        </section>*/}

        <section className="gallery-section section-pad" id="galeria">
          <SectionTitle
            eyebrow="Un álbum hecho entre todos"
            title="Recuerdos que quedan"
            subtitle="Compartí tus fotos y videos favoritos para guardar cada momento."
          />
          <Gallery />
          <MemoryUpload />
        </section>
      </main>

      <footer className="site-footer">
        <FlowerBranch className="footer-flower" />
        <p>Gracias por acompañarnos</p>
        <a className="footer-names" href="#inicio">
          Fernanda <span>&</span> Carlos
        </a>
        <span className="footer-date">
          {eventDate.toLocaleDateString("es-AR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            timeZone: "America/Argentina/Buenos_Aires",
          })}
        </span>
        <div className="footer-bottom">
          <span>
            Hecho con <Heart size={12} /> amor
          </span>
          <a href="/admin">Acceso privado</a>
        </div>
      </footer>
    </>
  );
}

export default function App() {
  const [isAdmin, setIsAdmin] = useState(window.location.pathname === "/admin");

  useEffect(() => {
    function onPopState() {
      setIsAdmin(window.location.pathname === "/admin");
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return isAdmin ? <AdminPanel /> : <HomePage />;
}
