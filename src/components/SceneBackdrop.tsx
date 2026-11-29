import { sceneOf } from '../data/scenes';
import { scenePhotoStyle, sceneSrc } from '../lib/scene';
import type { CardScene } from '../types';

/**
 * The scene behind the folded card. It is a layer of its own: the card design
 * never reads from it, and changing it paints a different room without touching
 * a single pixel of the card.
 */
export function SceneBackdrop({ scene, className = '' }: { scene?: CardScene | null; className?: string }) {
  if (!scene) return null;

  if (sceneSrc(scene)) {
    return (
      <div className={`scene-backdrop scene-backdrop--photo ${className}`} aria-hidden="true">
        <span className="scene-backdrop__photo" style={scenePhotoStyle(scene)} />
        <span className="scene-backdrop__hush" />
      </div>
    );
  }

  const painted = sceneOf(scene.id);
  if (!painted) return null;
  return (
    <div className={`scene-backdrop ${className}`} aria-hidden="true" data-scene={painted.id}>
      <span className="scene-backdrop__wash" style={{ background: painted.bg }} />
      <span className={`scene-backdrop__pattern scene-pattern--${painted.overlay}`} />
      <span className="scene-backdrop__hush" />
    </div>
  );
}
