import { useMemo, useState, type FormEvent } from 'react';
import { MagiLine } from '../components/Sparkles';
import { ConfirmDialog } from '../components/Modal';
import { COUNTRIES, countryHolidays, countryName, daysUntil, userTimezone } from '../data/holidays';
import { Moment } from '../components/Moment';
import { OCCASION_META } from '../data/templates';
import { OCCASIONS, type OccasionId, type Reminder } from '../types';
import { deleteReminder, saveReminder, setProfile, uid, useMagic } from '../lib/store';
import { formatMonthDay, useT } from '../i18n/useT';
import type { TKey } from '../i18n/translations';

const LEAD_OPTIONS: Array<1 | 3 | 7 | 14> = [1, 3, 7, 14];

interface FormState {
  id: string | null;
  person: string;
  occasion: OccasionId;
  date: string;
  leadDays: 1 | 3 | 7 | 14;
  country: string;
}

export function RemindersPage() {
  const t = useT();
  const { reminders, profile } = useMagic();
  const [form, setForm] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<Reminder | null>(null);
  const [error, setError] = useState('');

  const sorted = useMemo(
    () =>
      [...reminders]
        .map((reminder) => ({ reminder, days: daysUntil(reminder.date) }))
        .sort((a, b) => a.days - b.days),
    [reminders],
  );

  const suggestions = useMemo(() => {
    const year = new Date().getFullYear();
    return countryHolidays(profile.country, year).map((holiday) => {
      const months = holiday.date.split('-');
      return {
        ...holiday,
        label: t(`create.occasion.${holiday.occasion}`),
        holidayKey: `holiday.${holiday.key}` as TKey,
        formatted: formatMonthDay(holiday.date, profile.language),
        months,
      };
    });
  }, [profile.country, profile.language, t]);

  const startNew = (preset?: { occasion: OccasionId; date: string }) => {
    setError('');
    setForm({
      id: null,
      person: '',
      occasion: preset?.occasion ?? 'birthday',
      date: preset?.date ?? '',
      leadDays: 7,
      country: profile.country,
    });
  };

  const startEdit = (reminder: Reminder) => {
    setError('');
    setForm({
      id: reminder.id,
      person: reminder.person,
      occasion: reminder.occasion,
      date: reminder.date,
      leadDays: reminder.leadDays,
      country: reminder.country,
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (!form.person.trim() || !form.date) {
      setError(t('create.required'));
      return;
    }
    const existing = reminders.find((r) => r.id === form.id);
    saveReminder({
      id: form.id ?? uid(),
      person: form.person.trim(),
      occasion: form.occasion,
      date: form.date,
      leadDays: form.leadDays,
      country: form.country,
      createdAt: existing?.createdAt ?? Date.now(),
    });
    if (form.country !== profile.country) setProfile({ country: form.country });
    setForm(null);
  };

  return (
    <div className="page reminders-page">
      <header className="page__head">
        <div>
          <p className="eyebrow">{t('app.brand')}</p>
          <h1>{t('rem.title')}</h1>
          <p className="page__lead">{t('rem.intro')}</p>
        </div>
        <button type="button" className="button button--primary" onClick={() => startNew()}>
          + {t('rem.add')}
        </button>
      </header>

      <MagiLine text={t('rem.holidayNote')} compact />

      <div className="reminder-layout">
        <section className="reminder-list" aria-label={t('rem.upcoming')}>
          <h2>{t('rem.upcoming')}</h2>
          {sorted.length === 0 ? (
            <p className="empty-inline">{t('rem.empty')}</p>
          ) : (
            <ul>
              {sorted.map(({ reminder, days }) => (
                <li className="reminder" key={reminder.id}>
                  <span className="reminder__glyph" aria-hidden="true">
                    <Moment name={OCCASION_META[reminder.occasion].moment} size="1em" />
                  </span>
                  <div className="reminder__body">
                    <p className="reminder__person">{reminder.person}</p>
                    <p className="reminder__meta">
                      {t(`create.occasion.${reminder.occasion}`)} · {formatMonthDay(reminder.date, profile.language)} ·{' '}
                      {t('rem.leadDays', { n: reminder.leadDays })}
                    </p>
                  </div>
                  <span className={`reminder__days ${days <= reminder.leadDays ? 'is-soon' : ''}`}>
                    {days === 0 ? t('rem.today') : days === 1 ? t('rem.tomorrow') : t('rem.inDays', { n: days })}
                  </span>
                  <div className="reminder__actions">
                    <a className="mini-button" href={`#/create?occasion=${reminder.occasion}`}>
                      {t('rem.findTemplates')}
                    </a>
                    <button type="button" className="mini-button" onClick={() => startEdit(reminder)}>
                      {t('rem.edit')}
                    </button>
                    <button type="button" className="mini-button mini-button--danger" onClick={() => setDeleting(reminder)}>
                      {t('rem.delete')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="fine-print">{t('rem.private')}</p>
          <p className="fine-print">{t('rem.timezone', { tz: userTimezone() })}</p>
        </section>

        <aside className="holiday-panel">
          <h2>{t('rem.country')}</h2>
          <label className="field">
            <select
              value={profile.country}
              onChange={(event) => setProfile({ country: event.target.value })}
              aria-label={t('rem.country')}
            >
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {countryName(country.code, profile.language)}
                </option>
              ))}
            </select>
          </label>
          <ul className="holiday-list">
            {suggestions.map((suggestion, index) => (
              <li key={`${suggestion.key}-${index}`}>
                <div>
                  <p>{suggestion.label}</p>
                  <small>{suggestion.formatted}</small>
                </div>
                <button
                  type="button"
                  className="mini-button"
                  onClick={() => startNew({ occasion: suggestion.occasion, date: suggestion.date })}
                >
                  + {t('rem.add')}
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {form ? (
        <section className="reminder-form" aria-label={form.id ? t('rem.edit') : t('rem.add')}>
          <h2>{form.id ? t('rem.edit') : t('rem.add')}</h2>
          <form onSubmit={submit}>
            <div className="form-grid">
              <label className="field">
                <span>{t('rem.person')}</span>
                <input
                  type="text"
                  value={form.person}
                  onChange={(event) => setForm({ ...form, person: event.target.value })}
                  placeholder={t('rem.personPlaceholder')}
                  maxLength={60}
                  required
                />
              </label>

              <label className="field">
                <span>{t('rem.occasion')}</span>
                <select
                  value={form.occasion}
                  onChange={(event) => setForm({ ...form, occasion: event.target.value as OccasionId })}
                >
                  {OCCASIONS.map((occasion) => (
                    <option key={occasion} value={occasion}>
                      {t(`create.occasion.${occasion}`)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>{t('rem.date')}</span>
                <input
                  type="date"
                  value={form.date ? `2000-${form.date}` : ''}
                  onChange={(event) => setForm({ ...form, date: event.target.value.slice(5) })}
                  required
                />
              </label>

              <label className="field">
                <span>{t('rem.lead')}</span>
                <select
                  value={form.leadDays}
                  onChange={(event) => setForm({ ...form, leadDays: Number(event.target.value) as 1 | 3 | 7 | 14 })}
                >
                  {LEAD_OPTIONS.map((days) => (
                    <option key={days} value={days}>
                      {t('rem.leadDays', { n: days })}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>{t('rem.country')}</span>
                <select value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })}>
                  {COUNTRIES.map((country) => (
                    <option key={country.code} value={country.code}>
                      {countryName(country.code, profile.language)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {error ? <p className="field__error">{error}</p> : null}

            <div className="form-actions">
              <button type="button" className="button button--ghost" onClick={() => setForm(null)}>
                {t('rem.cancel')}
              </button>
              <button type="submit" className="button button--primary">
                {t('rem.save')}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('rem.delete')}
        message={deleting ? `${deleting.person} · ${formatMonthDay(deleting.date, profile.language)}` : ''}
        confirmLabel={t('rem.delete')}
        cancelLabel={t('rem.cancel')}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteReminder(deleting.id);
          setDeleting(null);
        }}
      />
    </div>
  );
}
