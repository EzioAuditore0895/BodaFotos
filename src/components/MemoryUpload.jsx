import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  LoaderCircle,
  UploadCloud,
  X,
} from 'lucide-react';
import { isSupabaseConfigured } from '../supabase.js';
import {
  MAX_FILES,
  uploadMemories,
  validateMemoryFile,
} from '../services/supabaseMemories.js';

const WeddingSuccessAnimation = lazy(() => import('./WeddingSuccessAnimation.jsx'));
const UploadProgressAnimation = lazy(() => import('./UploadProgressAnimation.jsx'));

export default function MemoryUpload() {
  const [selected, setSelected] = useState([]);
  const [contributor, setContributor] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [progress, setProgress] = useState(0);
  const [activeFile, setActiveFile] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef(null);
  const successCloseRef = useRef(null);
  const objectUrls = useRef(new Set());

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('gallery-previews', {
      detail: selected.map(({ file, preview }, index) => ({
        id: `preview-${file.name}-${file.lastModified}-${index}`,
        name: file.name,
        url: preview,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        contributor: contributor.trim(),
      })),
    }));
  }, [contributor, selected]);

  useEffect(() => () => {
    objectUrls.current.forEach((preview) => URL.revokeObjectURL(preview));
    objectUrls.current.clear();
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    successCloseRef.current?.focus();

    function closeOnEscape(event) {
      if (event.key === 'Escape') setNotice('');
    }

    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [notice]);

  function selectFiles(event) {
    const files = Array.from(event.target.files ?? []);
    setError('');
    setNotice('');
    const remaining = Math.max(0, MAX_FILES - selected.length);
    const accepted = [];

    if (files.length > remaining) {
      setError(`Podés cargar hasta ${MAX_FILES} archivos por vez.`);
    }

    for (const file of files.slice(0, remaining)) {
      const validationMessage = validateMemoryFile(file);
      if (validationMessage) {
        setError(`${file.name}: ${validationMessage}`);
        continue;
      }
      const preview = URL.createObjectURL(file);
      objectUrls.current.add(preview);
      accepted.push({ file, preview });
    }
    setSelected((current) => [...current, ...accepted]);
    event.target.value = '';
  }

  function removeFile(index) {
    setSelected((current) => {
      const next = [...current];
      const [removed] = next.splice(index, 1);
      URL.revokeObjectURL(removed.preview);
      objectUrls.current.delete(removed.preview);
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (selected.length === 0) {
      setError('Primero elegí al menos una foto o un video.');
      return;
    }

    setError('');
    setNotice('');
    setIsUploading(true);
    setProgress(0);

    try {
      const uploaded = await uploadMemories(
        selected.map((item) => item.file),
        contributor,
        (value, fileName) => {
          setProgress(value);
          setActiveFile(fileName);
        },
      );
      window.dispatchEvent(new CustomEvent('admin-gallery-refresh'));
      window.dispatchEvent(new CustomEvent('gallery-refresh'));
      selected.forEach((item) => {
        URL.revokeObjectURL(item.preview);
        objectUrls.current.delete(item.preview);
      });
      setSelected([]);
      if (inputRef.current) inputRef.current.value = '';
      setNotice(
        uploaded.length === 1
          ? 'Tu recuerdo ya está publicado en la galería.'
          : `Tus ${uploaded.length} recuerdos ya están publicados en la galería.`,
      );
      setContributor('');
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setIsUploading(false);
      setActiveFile('');
    }
  }

  return (
    <form className="upload-card" onSubmit={handleSubmit}>
      <div className="upload-heading">
        <span className="upload-icon"><ImagePlus size={23} /></span>
        <div>
          <h3>Compartí tus recuerdos</h3>
          <p>Las fotos y videos que captures también cuentan nuestra historia.</p>
        </div>
      </div>
      <label className="upload-name">
        Tu nombre <span>(opcional)</span>
        <input
          maxLength="80"
          onChange={(event) => setContributor(event.target.value)}
          placeholder="¿Quién comparte este recuerdo?"
          value={contributor}
        />
      </label>
      <input
        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
        aria-label="Seleccionar fotos y videos"
        className="visually-hidden"
        multiple
        onChange={selectFiles}
        ref={inputRef}
        type="file"
      />
      <button
        className="upload-dropzone"
        disabled={!isSupabaseConfigured || isUploading || selected.length >= MAX_FILES}
        onClick={() => inputRef.current?.click()}
        type="button"
      >
        <UploadCloud size={25} />
        <span><strong>Elegí tus archivos</strong> o tocá para buscar</span>
        <small>JPG, PNG, WebP · MP4, MOV, WebM · Máximo 5 archivos</small>
      </button>
      {!isSupabaseConfigured && (
        <p className="setup-note">
          La carga de recuerdos estará disponible cuando se configure Supabase.
        </p>
      )}
      {selected.length > 0 && (
        <div className="preview-list">
          {selected.map(({ file, preview }, index) => (
            <div className="preview-item" key={`${file.name}-${file.lastModified}-${index}`}>
              {file.type.startsWith('video/') ? (
                <video aria-label={`Vista previa de ${file.name}`} muted src={preview} />
              ) : (
                <img alt={`Vista previa de ${file.name}`} src={preview} />
              )}
              <span title={file.name}>{file.name}</span>
              <button
                aria-label={`Quitar ${file.name}`}
                disabled={isUploading}
                onClick={() => removeFile(index)}
                type="button"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
      {isUploading && (
        <div className="progress-wrap">
          <div className="upload-progress-content">
            <Suspense fallback={<span className="upload-progress-animation" />}>
              <UploadProgressAnimation />
            </Suspense>
            <div className="upload-progress-details">
              <div className="progress-label">
                <span>{activeFile ? `Subiendo ${activeFile}` : 'Guardando…'}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <progress max="100" value={progress} />
            </div>
          </div>
        </div>
      )}
      <button
        className="button button-dark upload-submit"
        disabled={isUploading || !isSupabaseConfigured || selected.length === 0}
      >
        {isUploading ? <LoaderCircle className="spin" size={17} /> : <UploadCloud size={17} />}
        {isUploading ? 'Subiendo recuerdos…' : 'Compartir recuerdos'}
      </button>
      {error && <p className="form-message error" role="alert">{error}</p>}
      {notice && (
        <div
          className="upload-success-backdrop"
          onClick={() => setNotice('')}
          role="presentation"
        >
          <section
            aria-labelledby="upload-success-title"
            aria-modal="true"
            className="upload-success-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <Suspense fallback={<span className="upload-success-animation" />}>
              <WeddingSuccessAnimation />
            </Suspense>
            <h3 id="upload-success-title">¡Carga exitosa!</h3>
            <p>{notice}</p>
            <button
              className="button button-dark"
              onClick={() => setNotice('')}
              ref={successCloseRef}
              type="button"
            >
              Perfecto
            </button>
          </section>
        </div>
      )}
    </form>
  );
}
