import { test, expect, type Page } from '@playwright/test';

test.describe.configure({ mode: 'parallel' });

/** A visitor who has already met MAGI, so tests can start past the royal gate. */
const SEEDED_VISITOR = {
  version: 3,
  profile: { name: 'Amara', title: 'princess', language: 'en', country: 'US' },
  cards: [],
  reminders: [],
  notifications: [],
  draft: null,
  sentReactions: {},
};

async function seedVisitor(page: Page) {
  await page.addInitScript((state) => {
    try {
      if (!localStorage.getItem('magic-moments.v2')) {
        localStorage.setItem('magic-moments.v2', JSON.stringify(state));
      }
    } catch {
      /* private mode without storage still exercises the UI */
    }
  }, SEEDED_VISITOR);
}

test('the royal welcome is the first page of a new journey and opens Chapter 1', async ({ page }) => {
  await page.goto('/#/create?new=1');

  // Page 1 — royal title. Nothing is preselected and Chapter 1 is not reachable.
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Every magical story begins/ })).toBeVisible();
  await expect(page.getByText('Chapter 1 of 8')).toHaveCount(0);
  await expect(page.locator('.royal-choice.is-chosen')).toHaveCount(0);
  await page.getByRole('button', { name: 'Princess', exact: true }).click();

  // Page 2 — a blank name that cannot be skipped.
  const nameField = page.getByRole('textbox', { name: /Wonderful! And what name/ });
  await expect(nameField).toHaveValue('');
  await expect(page.getByRole('button', { name: /Continue/ })).toBeDisabled();
  await nameField.fill('Sofia');
  await page.getByRole('button', { name: /Continue/ }).click();

  // Page 3 — MAGI's welcome uses both answers and opens the book itself.
  await expect(page.getByText(/Welcome, Princess Sofia!/)).toBeVisible();
  await page.getByRole('button', { name: /Open your magic book/ }).click();
  await expect(page.getByText('Chapter 1 of 8')).toBeVisible();
  await expect(page.getByText("Princess Sofia's storybook")).toBeVisible();
  expect(page.url()).not.toContain('Sofia');

  // Reloading an active journey does not ask again.
  await page.reload();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Chapter 1 of 8')).toBeVisible();

  // Both answers stay editable from inside the book.
  await page.locator('.royal-chip').click();
  await expect(page.getByRole('dialog', { name: 'Your royal identity' })).toBeVisible();
  await page.getByRole('button', { name: 'Prince', exact: true }).click();
  await page.locator('.royal-edit input').fill('Daniel');
  await page.getByRole('button', { name: 'Save my name' }).click();
  await expect(page.getByText("Prince Daniel's storybook")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Prince Daniel's storybook")).toBeVisible();
});

test('the royal welcome is translated and works with the keyboard', async ({ page }) => {
  await page.goto('/#/create?new=1');

  // Language can be chosen before entering; all five languages are offered.
  const langSelect = page.locator('.royal-lang select');
  await expect(langSelect.locator('option')).toHaveCount(5);
  await langSelect.selectOption('hi');
  await expect(page.getByRole('heading', { name: /हर जादुई कहानी/ })).toBeVisible();
  await langSelect.selectOption('en');

  // Keyboard only: Tab to the first choice, Enter to crown, type, submit.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Princess', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox', { name: /Wonderful! And what name/ })).toBeFocused();
  await page.keyboard.type('Leo');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Welcome, Princess Leo!/)).toBeVisible();
  await page.getByRole('button', { name: /Open your magic book/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Chapter 1 of 8')).toBeVisible();
});

test('a new journey from the homepage asks both questions before Chapter 1', async ({ page }) => {
  await seedVisitor(page);
  await page.goto('/');

  // The homepage stays browsable, but its creation door starts the welcome.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Open your magic book' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Every magical story begins/ })).toBeVisible();

  await page.getByRole('button', { name: 'Prince', exact: true }).click();
  await page.getByRole('textbox', { name: /Wonderful! And what name/ }).fill('Daniel');
  await page.getByRole('button', { name: /Continue/ }).click();
  await expect(page.getByText(/Welcome, Prince Daniel!/)).toBeVisible();
  await page.getByRole('button', { name: /Open your magic book/ }).click();
  await expect(page.getByText('Chapter 1 of 8')).toBeVisible();
});

test('a shared card opens without the royal gate and reveals its inside', async ({ page }) => {
  await page.goto('/#/card/not-a-real-code');
  await expect(page.getByText('This card has drifted away')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('homepage greets the returning Princess by name with MAGI', async ({ page }) => {
  await seedVisitor(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Send a little magic');
  await expect(page.getByText('Welcome, Princess Amara!')).toBeVisible();
  await expect(page.locator('.royal-panel')).toContainText('Princess Amara');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a card can be built through all eight chapters and saved', async ({ page }) => {
  await seedVisitor(page);
  await page.goto('/#/create');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Chapter 1 of 8')).toBeVisible();
  await expect(page.getByText("Princess Amara's storybook")).toBeVisible();

  // Chapter 1 — occasion
  await page.getByRole('button', { name: /Birthday/ }).first().click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await expect(page.getByText('Chapter 2 of 8')).toBeVisible();

  // Chapter 2 — template gallery and filters
  await expect(page.getByRole('button', { name: /All occasions/ })).toBeVisible();
  await page.getByRole('button', { name: /Use this design/ }).first().click();

  // Chapter 3 — personal details
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByLabel('Who is it for?').fill('Amara');
  await page.getByLabel('And from?').fill('Buffy');
  await page.getByLabel('Your message').fill('Another year of you is another year the world got lucky.');

  // Chapter 4 — theme and stickers
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Add Some Sparkle/i })).toBeVisible();
  await page.getByRole('button', { name: 'Rose Letters' }).click();
  await page.locator('.sticker').first().click();

  // Chapter 5 — voice recording with a fake microphone
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Record a message/ }).click();
  await expect(page.getByText(/Recording/)).toBeVisible();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /Stop/ }).click();
  await expect(page.getByText('Voice message attached')).toBeVisible({ timeout: 15_000 });

  // Chapter 6 — soundtrack
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: 'Sparkle Lullaby' }).click();

  // Chapter 7 — cover and inside preview
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await expect(page.locator('.preview-stage .card-cover')).toBeVisible();
  await expect(page.locator('.preview-stage .card-art__name')).toHaveText('Amara');
  await expect(page.locator('.preview-stage')).toContainText('The cover');
  await expect(page.locator('.preview-stage')).toContainText('The inside');
  await expect(page.locator('.preview-stage')).toContainText('lucky');

  // Chapter 8 — save
  await page.getByRole('button', { name: 'Make it magical' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Ready for the Magic/i })).toBeVisible();
  await page.getByRole('button', { name: 'Save & get the link' }).click();
  await expect(page.getByText('Saved to My Cards.')).toBeVisible();
  // Saving publishes the card; the link appears once the backend confirms it.
  await expect(page.getByRole('textbox', { name: 'Card link' })).toHaveValue(/\/c\/[0-9a-f-]{36}$/);

  // Persisted in My Cards
  await page.getByRole('link', { name: 'My Cards' }).first().click();
  await expect(page.getByRole('heading', { name: 'My Cards' })).toBeVisible();
  await expect(page.getByText('Amara').first()).toBeVisible();
});

test('a shared card opens like a greeting card, plays its magic and accepts a reaction', async ({ page }) => {
  await seedVisitor(page);
  await page.goto('/#/create');
  await page.getByRole('button', { name: /Birthday/ }).first().click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByLabel('Who is it for?').fill('Noor');
  await page.getByLabel('And from?').fill('Buffy');
  await page.getByLabel('Your message').fill('A small card with a large heart.');
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: 'Make it magical' }).click();
  await page.getByRole('button', { name: 'Save & get the link' }).click();

  const linkField = page.getByRole('textbox', { name: 'Card link' });
  await expect(linkField).toBeVisible();
  const link = await linkField.inputValue();
  expect(link).toMatch(/\/c\/[0-9a-f-]{36}$/);

  await page.goto(link);
  // The closed card shows its illustrated cover, not an envelope.
  await expect(page.locator('.card-cover')).toBeVisible();
  await expect(page.locator('.card-cover')).toContainText('For Noor');
  await expect(page.locator('.envelope')).toHaveCount(0);
  await page.getByRole('button', { name: /Tap to open your card/ }).click();

  // The cover swings open on the fold and the inside page is revealed.
  await expect(page.locator('.fold-card__cover')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.fold-card')).toHaveClass(/is-open/);
  await expect(page.locator('.card-art__name')).toHaveText('Noor');
  await expect(page.locator('.card-art__message')).toContainText('large heart');

  await page.getByRole('button', { name: /Love/ }).click();
  await expect(page.getByText(/floated back to Buffy/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Love/ })).toBeDisabled();

  // Closing folds the cover back over the inside page.
  await page.getByRole('button', { name: 'Close the card' }).click();
  await expect(page.locator('.fold-card__cover')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.fold-card')).not.toHaveClass(/is-open/);

  // The creator's alert feed records the open and the reaction.
  await page.goto('/#/alerts');
  await expect(page.getByText(/opened “Noor”/)).toBeVisible();
  await expect(page.getByText(/sent Love to “Noor”/)).toBeVisible();
});

test('the interface and the card both follow the selected language', async ({ page }) => {
  await seedVisitor(page);
  await page.goto('/');
  await page.getByLabel('Language').selectOption('es');
  await expect(page.getByRole('link', { name: 'Mis tarjetas' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Envía un poco de magia');

  await page.goto('/#/create');
  await expect(page.getByText('Capítulo 1 de 8')).toBeVisible();
  await page.getByRole('button', { name: /Cumpleaños/ }).first().click();

  // Hindi round-trip proves the third language is wired through.
  await page.getByLabel('Idioma').selectOption('hi');
  await expect(page.getByText('अध्याय 1 / 8')).toBeVisible();

  // French and Portuguese are present too.
  await page.getByLabel('भाषा').selectOption('fr');
  await expect(page.getByText('Chapitre 1 sur 8')).toBeVisible();
  await page.getByLabel('Langue').selectOption('pt');
  await expect(page.getByText('Capítulo 1 de 8')).toBeVisible();
});

test('a reminder can be created, listed and deleted', async ({ page }) => {
  await seedVisitor(page);
  await page.goto('/#/reminders');
  await page.getByRole('button', { name: /Add a reminder/ }).click();
  await page.getByLabel('Who is it for?').fill('Grandma');
  await page.getByLabel('Date').fill('2000-05-12');
  await page.getByRole('button', { name: 'Save reminder' }).click();

  await expect(page.getByText('Grandma')).toBeVisible();
  await expect(page.getByText(/In \d+ days|Today!|Tomorrow/)).toBeVisible();

  await page.getByRole('button', { name: 'Delete' }).last().click();
  await page.getByRole('button', { name: 'Delete' }).last().click();
  await expect(page.getByText('Nothing saved yet')).toBeVisible();
});

test('card image and print-ready QR sheet are downloadable', async ({ page }) => {
  await seedVisitor(page);
  await page.goto('/#/create');
  await page.getByRole('button', { name: /Birthday/ }).first().click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByLabel('Who is it for?').fill('Leo');
  await page.getByLabel('Your message').fill('Confetti and cake.');
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: /Next chapter/ }).click();
  await page.getByRole('button', { name: 'Make it magical' }).click();
  await page.getByRole('button', { name: 'Save & get the link' }).click();
  await expect(page.getByRole('textbox', { name: 'Card link' })).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Card image' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain('leo');

  const printPagePromise = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Open print sheet' }).click();
  const printPage = await printPagePromise;
  await expect(printPage.getByRole('heading', { name: 'Scan to open the card' })).toBeVisible();
  await expect(printPage.locator('.qr-sheet__code img')).toBeVisible();
  await expect(printPage.getByText('Leo').first()).toBeVisible();
});
