import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { SCENES } from '../data/scenes';
import { SceneBackdrop } from './SceneBackdrop';
import { Modal } from './Modal';
import { Moment } from './Moment';
import { galleryScene, normalizeScene, sceneSrc } from '../lib/scene';
import { BACKGROUND_ACCEPT, prepareUpload, uploadBackgroundPhoto } from '../lib/background';
import { useT } from '../i18n/useT';
import type { TKey } from '../i18n/translations';
import type { CardScene } from '../types';

/**
 * The scene gallery: everything behind the card, never on it. The default tile
 * clears the scene and leaves the house night sky, so a card can always go back
 * to exactly how it looked before.
 */
export function SceneGallery({
  open,
  value,
  onPick,
  onClear,
  onClose,
}: {
  open: boolean;
  value: CardScene | null;
  onPick: (scene: CardScene) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const t = useT();

  return (
    <Modal open={open} onClose={onClose} title={t('scene.galleryTitle')} wide>
      <p className="bg-modal__hint">{t('scene.showHint')}</p>
      <ul className="scene-grid">
        <li>
          <button
            type="button"
            className={`scene-tile ${!value ? 'is-selected' : ''}`}
            aria-pressed={!value}
            onClick={onClear}
          >
            <span className="scene-tile__swatch scene-tile__swatch--house" aria-hidden="true" />
            <span className="scene-tile__name">{t('scene.keep')}</span>
            <span className="scene-tile__mood">{t('scene.keepNote')}</span>
          </button>
        </li>
        {SCENES.map((scene) => {
          const active = value?.kind === 'scene' && value.id === scene.id;
          return (
            <li key={scene.id}>
              <button
                type="button"
                className={`scene-tile ${active ? 'is-selected' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  const picked = galleryScene(scene.id);
                  if (picked) onPick(picked);
                }}
              >
                <span className="scene-tile__swatch" aria-hidden="true">
                  <SceneBackdrop scene={{ kind: 'scene', id: scene.id, fit: 'cover', focusX: 50, focusY: 50, zoom: 1 }} />
                </span>
                <span className="scene-tile__name">{scene.name}</span>
                <span className="scene-tile__mood">{scene.mood}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="fine-print bg-modal__count">
        {t('scene.count', { n: SCENES.length })}
      </p>
    </Modal>
  );
}

/* ------------------------------------------------------------------ upload */

export function SceneUpload({
  open,
  value,
  onApply,
  onRemove,
  onClose,
}: {
  open: boolean;
  value: CardScene | null;
  onApply: (scene: CardScene) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const existing = value?.kind === 'upload' ? value : null;
  const [draft, setDraft] = useState<CardScene | null>(existing);
  const [pending, setPending] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(existing ? sceneSrc(existing) : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TKey | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; focusX: number; focusY: number } | null>(null);
  const localUrl = useRef<string | null>(null);

  /* Reopening the sheet always starts from the card's current background. */
  useEffect(() => {
    if (!open) return undefined;
    setDraft(existing);
    setPreview(existing ? sceneSrc(existing) : null);
    setPending(null);
    setError(null);
    setBusy(false);
    return () => {
      if (localUrl.current) {
        URL.revokeObjectURL(localUrl.current);
        localUrl.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const take = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const result = await prepareUpload(file);
    if ('error' in result) {
      setError(
        result.error === 'type'
          ? 'bg.errType'
          : result.error === 'size'
            ? 'bg.errSize'
            : result.error === 'small'
              ? 'bg.errSmall'
              : 'bg.errDecode',
      );
      return;
    }
    if (localUrl.current) URL.revokeObjectURL(localUrl.current);
    localUrl.current = result.url;
    setPreview(result.url);
    setPending(result.blob);
    setDraft({
      kind: 'upload',
      id: existing?.id ?? 'pending',
      fit: draft?.fit ?? 'cover',
      focusX: draft?.focusX ?? 50,
      focusY: draft?.focusY ?? 50,
      zoom: draft?.zoom ?? 1,
    });
  };

  const apply = async () => {
    if (!draft) return;
    setError(null);
    if (!pending) {
      /* Adjusting an existing photo: the position is the only change. */
      if (existing) onApply({ ...draft, id: existing.id });
      onClose();
      return;
    }
    setBusy(true);
    try {
      const key = await uploadBackgroundPhoto(pending);
      if (!key) {
        setError('bg.errUpload');
        return;
      }
      onApply({ ...draft, kind: 'upload', id: key });
      onClose();
    } catch {
      setError('bg.errUpload');
    } finally {
      setBusy(false);
    }
  };

  const stageStyle = (): CSSProperties | undefined => {
    if (!draft || !preview) return undefined;
    return {
      backgroundImage: `url("${preview}")`,
      backgroundPosition: `${draft.focusX}% ${draft.focusY}%`,
      backgroundSize: draft.fit === 'contain' ? 'contain' : 'cover',
      '--scene-zoom': draft.zoom,
    } as CSSProperties;
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draft) return;
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, focusX: draft.focusX, focusY: draft.focusY };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    const box = stageRef.current;
    if (!start || !box || !draft) return;
    const rect = box.getBoundingClientRect();
    const focus = (value: number, delta: number, size: number) =>
      Math.min(100, Math.max(0, value - (delta / size) * 100));
    setDraft({
      ...draft,
      focusX: focus(start.focusX, event.clientX - start.x, rect.width),
      focusY: focus(start.focusY, event.clientY - start.y, rect.height),
    });
  };

  const endDrag = () => {
    drag.current = null;
  };

  const picture = preview;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('scene.upload')}
      footer={
        picture ? (
          <div className="bg-upload__actions">
            <button type="button" className="button button--ghost" onClick={() => document.getElementById('scene-file')?.click()}>
              {t('bg.replace')}
            </button>
            <button type="button" className="button button--primary" onClick={() => void apply()} disabled={busy}>
              {busy ? t('bg.uploading') : t('bg.use')}
            </button>
          </div>
        ) : undefined
      }
    >
      <input
        id="scene-file"
        type="file"
        accept={BACKGROUND_ACCEPT}
        className="sr-only"
        onChange={(event) => {
          void take(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <p className="bg-modal__hint">{t('scene.showHint')}</p>
      {picture && draft ? (
        <div className="bg-editor">
          <div
            ref={stageRef}
            className="bg-editor__stage scene-editor__stage"
            style={stageStyle()}
            role="img"
            aria-label={t('scene.upload')}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
          >
            <span className="bg-editor__photo scene-editor__photo" style={stageStyle()} />
            <span className="bg-editor__grip" aria-hidden="true">
              ✥
            </span>
            <span className="scene-editor__frame" aria-hidden="true" />
          </div>
          <p className="bg-editor__hint">{t('bg.position')}</p>

          <div className="bg-editor__row">
            <div className="segmented" role="group" aria-label={t('bg.fitCover')}>
              {(['cover', 'contain'] as const).map((fit) => (
                <button
                  key={fit}
                  type="button"
                  className={`segmented__item ${draft.fit === fit ? 'is-selected' : ''}`}
                  aria-pressed={draft.fit === fit}
                  onClick={() => setDraft({ ...draft, fit })}
                >
                  {fit === 'cover' ? t('bg.fitCover') : t('bg.fitContain')}
                </button>
              ))}
            </div>
          </div>

          <label className="bg-editor__range">
            <span>
              {t('bg.zoom')} · {draft.zoom.toFixed(1)}×
            </span>
            <input
              type="range"
              min={1}
              max={2.2}
              step={0.05}
              value={draft.zoom}
              onChange={(event) => setDraft({ ...draft, zoom: Number(event.target.value) })}
            />
          </label>
          <p className="fine-print">{t('bg.privacy')}</p>
        </div>
      ) : (
        <div className="bg-drop">
          <span className="bg-drop__glyph" aria-hidden="true">
            <Moment name="image" size="1.6em" />
          </span>
          <p className="bg-drop__title">{t('scene.uploadNote')}</p>
          <button
            type="button"
            className="button button--primary button--lg"
            onClick={() => document.getElementById('scene-file')?.click()}
          >
            {t('bg.chooseFile')}
          </button>
          <p className="fine-print">{t('bg.errType')} · 6 MB</p>
        </div>
      )}
      {error ? (
        <p className="field__error" role="alert">
          {t(error)}
        </p>
      ) : null}
      {value ? (
        <button type="button" className="link-button bg-upload__remove" onClick={onRemove}>
          {t('common.remove')}
        </button>
      ) : null}
    </Modal>
  );
}

/** Small inline preview used by the storybook and the reveal. */
export function SceneThumb({ scene }: { scene: CardScene | null }) {
  const normalized = normalizeScene(scene);
  if (!normalized) return null;
  return <SceneBackdrop scene={normalized} className="scene-backdrop--thumb" />;
}
