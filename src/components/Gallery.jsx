import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  LoaderCircle,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { isSupabaseConfigured } from '../supabase.js';
import { listMemories } from '../services/supabaseMemories.js';

export default function Gallery() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [items, setItems] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const displayItems = [...previews, ...items];
  const activeItem = displayItems[Math.min(activeIndex, displayItems.length - 1)];

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    let active = true;
    async function loadMemories() {
      setIsLoading(true);
      try {
        const memories = await listMemories();
        if (active) {
          setItems(memories);
          setError('');
        }
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadMemories();
    const interval = window.setInterval(loadMemories, 15000);
    function showPreviews(event) {
      setPreviews(event.detail);
      setActiveIndex(0);
    }
    function showUploaded(event) {
      const uploaded = event.detail;
      const uploadedIds = new Set(uploaded.map((item) => item.id));
      setItems((current) => [
        ...uploaded,
        ...current.filter((item) => !uploadedIds.has(item.id)),
      ]);
      setPreviews([]);
      setActiveIndex(0);
      loadMemories();
    }
    window.addEventListener('gallery-previews', showPreviews);
    window.addEventListener('gallery-uploaded', showUploaded);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('gallery-previews', showPreviews);
      window.removeEventListener('gallery-uploaded', showUploaded);
    };
  }, []);

  useEffect(() => {
    if (displayItems.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= displayItems.length) {
      setActiveIndex(displayItems.length - 1);
    }
  }, [activeIndex, displayItems.length]);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    function updateMotionPreference(event) {
      setPrefersReducedMotion(event.matches);
    }

    motionPreference.addEventListener('change', updateMotionPreference);
    return () => motionPreference.removeEventListener('change', updateMotionPreference);
  }, []);

  useEffect(() => {
    if (displayItems.length < 2 || isPaused || isHovered || prefersReducedMotion) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % displayItems.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [displayItems.length, isHovered, isPaused, prefersReducedMotion]);

  useEffect(() => {
    if (lightboxIndex < 0) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') setLightboxIndex(-1);
      if (event.key === 'ArrowRight') {
        setLightboxIndex((current) => (current + 1) % displayItems.length);
      }
      if (event.key === 'ArrowLeft') {
        setLightboxIndex((current) => (current - 1 + displayItems.length) % displayItems.length);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [displayItems.length, lightboxIndex]);

  function showPrevious() {
    setActiveIndex((current) => (current - 1 + displayItems.length) % displayItems.length);
  }

  function showNext() {
    setActiveIndex((current) => (current + 1) % displayItems.length);
  }

  function showLightboxPrevious(event) {
    event.stopPropagation();
    setLightboxIndex((current) => (current - 1 + displayItems.length) % displayItems.length);
  }

  function showLightboxNext(event) {
    event.stopPropagation();
    setLightboxIndex((current) => (current + 1) % displayItems.length);
  }

  return (
    <>
      {!isSupabaseConfigured ? (
        <div className="gallery-empty">
          <Camera size={28} />
          <p>Cuando configuremos Supabase, acá aparecerán los recuerdos compartidos.</p>
        </div>
      ) : isLoading && displayItems.length === 0 ? (
        <div className="gallery-empty"><LoaderCircle className="spin" size={26} /><p>Cargando recuerdos…</p></div>
      ) : error && displayItems.length === 0 ? (
        <p className="gallery-error" role="alert">{error}</p>
      ) : displayItems.length === 0 ? (
        <div className="gallery-empty">
          <Camera size={28} />
          <p>Aún no hay recuerdos publicados. ¡Sé de los primeros en compartir uno!</p>
        </div>
      ) : (
        <>
          {error && <p className="gallery-error" role="alert">{error}</p>}
          <div
            aria-label="Carrusel de recuerdos"
            className="gallery-carousel"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <div className="carousel-stage">
              {activeItem.mediaType === 'video' ? (
                <video
                  key={activeItem.id}
                  className="carousel-main-media"
                  controls
                  preload="metadata"
                  src={activeItem.url}
                />
              ) : (
                <button
                  aria-label="Ampliar foto"
                  className="carousel-media-button"
                  onClick={() => setLightboxIndex(activeIndex)}
                  type="button"
                >
                  <img
                    key={activeItem.id}
                    alt={`Recuerdo compartido por ${activeItem.contributor || activeItem.name || 'un invitado'}`}
                    className="carousel-main-media"
                    src={activeItem.url}
                  />
                </button>
              )}
              {displayItems.length > 1 && (
                <>
                  <button
                    aria-label={isPaused ? 'Reproducir carrusel' : 'Pausar carrusel'}
                    className="carousel-toggle"
                    onClick={() => setIsPaused((paused) => !paused)}
                    type="button"
                  >
                    {isPaused ? <Play size={17} /> : <Pause size={17} />}
                  </button>
                  <button
                    aria-label="Foto anterior"
                    className="carousel-arrow previous"
                    onClick={showPrevious}
                    type="button"
                  >
                    <ArrowLeft size={22} />
                  </button>
                  <button
                    aria-label="Foto siguiente"
                    className="carousel-arrow next"
                    onClick={showNext}
                    type="button"
                  >
                    <ArrowRight size={22} />
                  </button>
                </>
              )}
              {activeItem.id.startsWith('preview-') && (
                <span className="carousel-status">Lista para subir</span>
              )}
            </div>
            <div className="carousel-meta">
              <span>{activeItem.contributor || activeItem.name || 'Un recuerdo para compartir'}</span>
              <span>{activeIndex + 1} / {displayItems.length}</span>
            </div>
            {displayItems.length > 1 && (
              <div aria-label="Elegir foto" className="carousel-thumbnails">
                {displayItems.map((item, index) => (
                  <button
                    aria-current={index === activeIndex ? 'true' : undefined}
                    aria-label={`Mostrar foto ${index + 1}: ${item.name || item.contributor || 'recuerdo'}`}
                    className={`carousel-thumbnail ${index === activeIndex ? 'active' : ''}`}
                    key={item.id}
                    onClick={() => setActiveIndex(index)}
                    type="button"
                  >
                    {item.mediaType === 'video' ? (
                      <video muted preload="metadata" src={item.url} />
                    ) : (
                      <img alt="" loading="lazy" src={item.url} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
      {lightboxIndex >= 0 && displayItems[lightboxIndex] && (
        <div
          className="lightbox"
          onClick={() => setLightboxIndex(-1)}
          role="presentation"
        >
          <button
            aria-label="Cerrar vista ampliada"
            className="lightbox-close"
            onClick={() => setLightboxIndex(-1)}
            type="button"
          >
            <X size={24} />
          </button>
          <button
            aria-label="Recuerdo anterior"
            className="lightbox-arrow previous"
            onClick={showLightboxPrevious}
            type="button"
          >
            <ArrowLeft size={22} />
          </button>
          {displayItems[lightboxIndex].mediaType === 'video' ? (
            <video
              autoPlay
              className="lightbox-media"
              controls
              onClick={(event) => event.stopPropagation()}
              src={displayItems[lightboxIndex].url}
            />
          ) : (
            <img
              alt={`Recuerdo compartido por ${displayItems[lightboxIndex].contributor || displayItems[lightboxIndex].name || 'un invitado'}`}
              className="lightbox-media"
              onClick={(event) => event.stopPropagation()}
              src={displayItems[lightboxIndex].url}
            />
          )}
          <button
            aria-label="Recuerdo siguiente"
            className="lightbox-arrow next"
            onClick={showLightboxNext}
            type="button"
          >
            <ArrowRight size={22} />
          </button>
        </div>
      )}
    </>
  );
}
