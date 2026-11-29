import { useEffect } from 'react';
import { Mascot } from '../components/Mascot';
import { Moment } from '../components/Moment';
import { REACTION_MOMENT } from '../data/moments';
import { REACTIONS, type MagicNotification } from '../types';
import { syncRemoteCards } from '../lib/api';
import {
  clearNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  useMagic,
} from '../lib/store';
import { navigate } from '../lib/share';
import { useT } from '../i18n/useT';

function relativeTime(notification: MagicNotification, t: ReturnType<typeof useT>): string {
  const delta = Date.now() - notification.at;
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1) return t('notif.justNow');
  if (minutes < 60) return t('notif.minAgo', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('notif.hourAgo', { n: hours });
  return t('notif.dayAgo', { n: Math.floor(hours / 24) });
}

export function NotificationsPage() {
  const t = useT();
  const { notifications } = useMagic();
  const unread = notifications.filter((notification) => !notification.read).length;

  useEffect(() => {
    void syncRemoteCards();
  }, []);

  return (
    <div className="page alerts-page">
      <header className="page__head">
        <div>
          <p className="eyebrow">{t('app.brand')}</p>
          <h1>{t('notif.title')}</h1>
          {unread > 0 ? <p className="page__lead">{t('notif.unreadCount', { n: unread })}</p> : null}
        </div>
        <div className="page__head-actions">
          <button
            type="button"
            className="button button--ghost"
            onClick={markAllNotificationsRead}
            disabled={unread === 0}
          >
            {t('notif.markAll')}
          </button>
          <button
            type="button"
            className="button button--ghost"
            onClick={clearNotifications}
            disabled={notifications.length === 0}
          >
            {t('notif.clear')}
          </button>
        </div>
      </header>

      {notifications.length === 0 ? (
        <div className="empty">
          <Mascot size={140} decorative />
          <h2>{t('notif.empty')}</h2>
          <p>{t('notif.emptyBody')}</p>
        </div>
      ) : (
        <ul className="alerts">
          {notifications.map((notification) => {
            const who = notification.who || t('notif.someone');
            const text =
              notification.kind === 'opened'
                ? t('notif.opened', { who, card: notification.cardTitle })
                : t('notif.reacted', {
                    who,
                    card: notification.cardTitle,
                    reaction: notification.reaction
                      ? t(`reaction.${notification.reaction}`)
                      : t('reaction.sparkle'),
                  });
            return (
              <li key={notification.id} className={`alert ${notification.read ? '' : 'is-unread'}`}>
                <span className="alert__glyph" aria-hidden="true">
                  {notification.kind === 'opened' ? (
                    <Moment name="letter" size="1em" />
                  ) : notification.reaction ? (
                    <Moment name={REACTION_MOMENT[notification.reaction]} size="1em" />
                  ) : (
                    <Moment name="sparkle" size="1em" />
                  )}
                </span>
                <div className="alert__body">
                  <p>{text}</p>
                  <small>{relativeTime(notification, t)}</small>
                </div>
                <button
                  type="button"
                  className="mini-button"
                  onClick={() => {
                    markNotificationRead(notification.id);
                    navigate(`/v/${notification.cardId}`);
                  }}
                >
                  {t('notif.openCard')}
                </button>
                {!notification.read ? <span className="alert__dot" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ul>
      )}

      <p className="fine-print">{t('notif.emptyBody')}</p>
      <ul className="sr-only">
        {REACTIONS.map((reaction) => (
          <li key={reaction}>{t(`reaction.${reaction}`)}</li>
        ))}
      </ul>
    </div>
  );
}
