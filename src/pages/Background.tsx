import { useEffect, useMemo, useState } from 'react';
import { CardCover } from '../components/CardCover';
import { CardStickers } from '../components/CardStickers';
import { MagiLine } from '../components/Sparkles';
import { Mascot } from '../components/Mascot';
import { SceneBackdrop } from '../components/SceneBackdrop';
import { SceneUpload } from '../components/SceneStudio';
import { SCENE_GROUPS, type SceneGroup } from '../data/scenes';
import { backgroundTemplates, cardSceneFromTemplate } from '../data/backgroundTemplates';
import { themeOf } from '../data/themes';
import { useT } from '../i18n/useT';
import type { TKey } from '../i18n/translations';
import { backgroundTemplateName } from '../lib/scene';
import { navigate } from '../lib/share';
import { saveDraft, useMagic } from '../lib/store';
import { sceneSrc } from '../lib/scene';
import type { CardScene, SharePayload } from '../types';

/**
 * CHOOSE YOUR BACKGROUND — a page of its own, reached from the storybook.
 *
 * It is deliberately separate from the card design gallery: this page decides
 * the room around the card, never the card itself. Every sample is large enough
 * to judge, the chosen one is marked, and a live card sits on the selection so
 * the sender sees exactly the scene they are choosing.
 */
export function BackgroundPage() {
  const { draft } = useMagic();
  const t = useT();
  const [scene, setScene] = useState<CardScene | null>(draft?.selectedBackgroundTemplateId ?? null);
  const [group, setGroup] = useState<SceneGroup | 'all'>('all');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [notice, setNotice] = useState('');

  /* A different card starts from that card's own background. */
  useEffect(() => {
    setScene(draft?.selectedBackgroundTemplateId ?? null);
  }, [draft?.id]);

  const preview = useMemo<SharePayload | null>(() => {
    if (!draft) return null;
    return {
      v: 1,
      id: draft.id,
      o: draft.occasion ?? 'justbecause',
      t: draft.theme,
      r: draft.recipient || '—',
      s: draft.sender,
      m: draft.message,
      l: draft.language,
      st: draft.soundtrack,
      k: draft.stickers,
      c: Date.now(),
      ds: draft.selectedCardTemplateId,
      bg: draft.background,
      sc: scene,
    };
  }, [draft, scene]);

  const choose = (next: CardScene | null) => {
    setScene(next);
    if (draft) saveDraft({ ...draft, selectedBackgroundTemplateId: next });
    setNotice(next ? t('bgPage.saved') : t('bgPage.cleared'));
  };

  const leave = (chapter: number) => {
    /* The choice goes into the draft first, and the storybook opens that draft:
       an `edit` parameter would reload the saved card and drop this choice. */
    if (draft) saveDraft({ ...draft, selectedBackgroundTemplateId: scene });
    navigate(`/create?ch=${chapter}`);
  };

  if (!draft) {
    return (
      <div className="page bg-page bg-page--empty">
        <Mascot size={140} />
        <h1>{t('bgPage.title')}</h1>
        <p>{t('bgPage.needCard')}</p>
        <a className="button button--primary button--lg" href="#/create">
          {t('create.next')}
        </a>
      </div>
    );
  }

  /* One query, one collection: the gallery never mixes card templates in. */
  const visibleBackgrounds =
    group === 'all' ? backgroundTemplates : backgroundTemplates.filter((item) => item.group === group);
  const chosenName = backgroundTemplateName(scene);
  const totalBackgrounds = backgroundTemplates.length;

  return (
    <div className="page bg-page">
      <header className="bg-page__head">
        <p className="bg-page__kicker">{t('bgPage.kicker')}</p>
        <h1>{t('bgPage.title')}</h1>
        <MagiLine text={t('bgPage.magi')} />
        <p className="bg-page__hint">{t('bgPage.hint')}</p>
      </header>

      <div className="bg-page__layout">
        <section className="bg-page__gallery" aria-labelledby="bg-page-gallery">
          <div className="bg-page__bar">
            <h2 id="bg-page-gallery">{t('bgPage.gallery')}</h2>
            <span className="fine-print">{t('scene.count', { n: totalBackgrounds })}</span>
          </div>

          <div className="filter-row bg-page__filters" role="group" aria-label={t('bgPage.gallery')}>
            <button
              type="button"
              className={`filter ${group === 'all' ? 'is-selected' : ''}`}
              aria-pressed={group === 'all'}
              onClick={() => setGroup('all')}
            >
              {t('bgPage.all')}
            </button>
            {SCENE_GROUPS.map((item) => (
              <button
                key={item}
                type="button"
                className={`filter ${group === item ? 'is-selected' : ''}`}
                aria-pressed={group === item}
                onClick={() => setGroup(item)}
              >
                {t(`sceneGroup.${item}` as TKey)}
              </button>
            ))}
          </div>

          <ul className="bg-page__grid">
            <li>
              <button
                type="button"
                className={`bg-sample bg-sample--house ${!scene ? 'is-selected' : ''}`}
                aria-pressed={!scene}
                data-background-default="true"
                onClick={() => choose(null)}
              >
                <span className="bg-sample__art">
                  <SceneBackdrop scene={null} />
                </span>
                <span className="bg-sample__label">
                  <strong>{t('scene.keep')}</strong>
                  <small>{t('scene.keepNote')}</small>
                </span>
                {!scene ? <span className="bg-sample__check">✓</span> : null}
              </button>
            </li>

            {visibleBackgrounds.map((item) => {
              const templateScene = cardSceneFromTemplate(item);
              const active = scene?.kind === templateScene.kind && scene.id === templateScene.id;
              return (
                <li key={item.backgroundTemplateId}>
                  <button
                    type="button"
                    className={`bg-sample ${active ? 'is-selected' : ''}`}
                    aria-pressed={active}
                    {...(templateScene.kind === 'photo'
                      ? { 'data-background-template': item.backgroundTemplateId }
                      : { 'data-scene-template': item.backgroundTemplateId })}
                    onClick={() => choose(templateScene)}
                  >
                    <span className="bg-sample__art">
                      <SceneBackdrop scene={templateScene} />
                    </span>
                    <span className="bg-sample__label">
                      <strong>{item.name}</strong>
                      <small>{item.kind === 'photo' ? t('bgPage.photoNote') : item.mood}</small>
                    </span>
                    {active ? <span className="bg-sample__check">✓</span> : null}
                  </button>
                </li>
              );
            })}

            <li>
              <button
                type="button"
                className={`bg-sample bg-sample--upload ${scene?.kind === 'upload' ? 'is-selected' : ''}`}
                aria-pressed={scene?.kind === 'upload'}
                onClick={() => setUploadOpen(true)}
              >
                <span className="bg-sample__art bg-sample__art--upload">
                  {scene?.kind === 'upload' ? (
                    <SceneBackdrop scene={scene} />
                  ) : (
                    <span className="bg-sample__plus" aria-hidden="true">
                      ＋
                    </span>
                  )}
                </span>
                <span className="bg-sample__label">
                  <strong>{t('bgPage.upload')}</strong>
                  <small>{t('bgPage.uploadNote')}</small>
                </span>
                {scene?.kind === 'upload' ? <span className="bg-sample__check">✓</span> : null}
              </button>
            </li>
          </ul>
        </section>

        <aside className="bg-page__aside" aria-label={t('bgPage.preview')}>
          <div className="bg-page__stage">
            <SceneBackdrop scene={scene} />
            {preview ? (
              <div className="bg-page__card">
                <span
                  className="bg-page__card-paper"
                  style={{ background: themeOf(draft.theme).bg[1] }}
                >
                  <CardCover payload={preview} size="sm" />
                </span>
                <CardStickers stickers={draft.stickers} />
              </div>
            ) : null}
          </div>

          <div className="bg-page__chosen">
            <strong>{t('bgPage.preview')}</strong>
            <span>{chosenName ?? (scene?.kind === 'upload' ? t('bgPage.yourPhoto') : t('scene.keep'))}</span>
            <p className="fine-print">{t('bgPage.separate')}</p>
            {scene?.kind === 'upload' ? (
              <button type="button" className="mini-button" onClick={() => setUploadOpen(true)}>
                {t('bgPage.adjust')}
              </button>
            ) : null}
          </div>

          <p className="bg-page__notice" role="status" aria-live="polite">
            {notice}
          </p>

          <div className="bg-page__nav">
            <button type="button" className="button button--ghost" onClick={() => leave(4)}>
              ← {t('bgPage.back')}
            </button>
            <button type="button" className="button button--primary" onClick={() => leave(5)}>
              {t('bgPage.continue')} →
            </button>
          </div>
        </aside>
      </div>

      <SceneUpload
        open={uploadOpen}
        value={scene}
        onApply={(picked) => {
          choose(picked);
          setUploadOpen(false);
        }}
        onRemove={() => {
          choose(null);
          setUploadOpen(false);
        }}
        onClose={() => setUploadOpen(false)}
      />
    </div>
  );
}

/** The small thumbnail the storybook shows for the current background. */
export function BackgroundThumb({ scene }: { scene: CardScene | null }) {
  const src = sceneSrc(scene);
  if (!scene || (!src && scene.kind === 'upload')) return null;
  return <SceneBackdrop scene={scene} className="scene-backdrop--thumb" />;
}
