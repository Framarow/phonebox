const { test, expect } = require('@playwright/test');

test.use({ timezoneId: 'America/New_York' });

test('a one-day agenda ends at local midnight when clocks spring forward', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-03-09T01:00:00Z')); // Sunday 21:00 after the change
  await page.addInitScript(() => {
    const config = JSON.stringify({
      night: { enabled: false }, rules: [], shortcuts: [],
      pages: [{ id: 'agenda-test', title: 'Agenda', widgets: [
        { id: 'agenda', type: 'agenda', x: 0, y: 0, w: 12, h: 6, options: { days: 1 } },
      ] }],
    });
    localStorage.setItem('cfg', config);
    localStorage.setItem('pb-demo-config', config);
  });
  await page.goto('/panel/');
  const agenda = page.locator('[data-id="agenda-test"] .w-agenda');
  await expect(agenda).toBeVisible();
  await page.evaluate(async () => {
    const { D, emit } = await import('/panel/main.js');
    const event = (title, start) => ({
      title, start: Date.parse(start), end: Date.parse(start) + 30 * 60_000, calendar: 'Work',
    });
    D.calendar = { updated: Date.now(), events: [
      event('Late Sunday', '2026-03-09T03:00:00Z'),
      event('Early Monday', '2026-03-09T04:30:00Z'),
    ] };
    emit('calendar');
  });

  await expect(agenda).toContainText('Late Sunday');
  await expect(agenda).not.toContainText('Early Monday');
});

test.describe('where the clocks change at midnight', () => {
  test.use({ timezoneId: 'America/Santiago' });

  test('a one-day agenda ends at midnight on the day whose own midnight was skipped', async ({ page }) => {
    // Sunday 6 September 2026 starts at 01:00 in Santiago; it is 21:00 that Sunday, and the window ends at Monday 00:00
    await page.clock.setFixedTime(new Date('2026-09-07T00:00:00Z'));
    await page.addInitScript(() => {
      const config = JSON.stringify({
        night: { enabled: false }, rules: [], shortcuts: [],
        pages: [{ id: 'agenda-test', title: 'Agenda', widgets: [
          { id: 'agenda', type: 'agenda', x: 0, y: 0, w: 12, h: 6, options: { days: 1 } },
        ] }],
      });
      localStorage.setItem('cfg', config);
      localStorage.setItem('pb-demo-config', config);
    });
    await page.goto('/panel/');
    const agenda = page.locator('[data-id="agenda-test"] .w-agenda');
    await expect(agenda).toBeVisible();
    await page.evaluate(async () => {
      const { D, emit } = await import('/panel/main.js');
      const event = (title, start) => ({
        title, start: Date.parse(start), end: Date.parse(start) + 30 * 60_000, calendar: 'Work',
      });
      D.calendar = { updated: Date.now(), events: [
        event('Late Sunday', '2026-09-07T02:00:00Z'),
        event('Early Monday', '2026-09-07T03:30:00Z'),
      ] };
      emit('calendar');
    });

    await expect(agenda).toContainText('Late Sunday');
    await expect(agenda).not.toContainText('Early Monday');
  });
});


for (const compact of [false, true]) {
  for (const showCountdown of [undefined, false]) {
    const mode = compact ? 'compact' : 'full';
    test('Agenda ' + mode + ' countdown ' + (showCountdown === false ? 'can be hidden' : 'is on by default'), async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-03-10T19:00:00Z'));
      await page.addInitScript(({ compact, showCountdown }) => {
        const height = compact ? 1 : 6;
        const options = { showCountdown };
        const config = JSON.stringify({
          night: { enabled: false }, rules: [], shortcuts: [],
          display: { language: 'en', hour12: false },
          pages: [{ id: 'agenda-countdown', title: 'Agenda', widgets: [
            { id: 'agenda', type: 'agenda', x: 0, y: 0, w: 6, h: height, options },
            { id: 'stack', type: 'stack', x: 6, y: 0, w: 6, h: height, options: {
              widgets: [{ id: 'stack-agenda', type: 'agenda', options }],
            } },
          ] }],
        });
        localStorage.setItem('cfg', config);
        localStorage.setItem('pb-demo-config', config);
      }, { compact, showCountdown });
      await page.goto('/panel/');
      const cards = page.locator('[data-id="agenda-countdown"] .w-agenda');
      await expect(cards).toHaveCount(2);
      await page.evaluate(async () => {
        const { D, emit } = await import('/panel/main.js');
        const now = Date.now();
        D.calendar = { updated: now, events: [
          { title: 'Test event', start: now + 3_600_000, end: now + 7_200_000, calendar: 'Demo', color: '#60a5fa' },
        ] };
        emit('calendar');
      });

      for (const card of await cards.all()) {
        await expect(card).toContainText('Test event');
        await expect(card).toContainText('16:00');
        if (showCountdown === false) {
          if (compact) await expect(card.locator('.ag-big-s')).toHaveText('Today · 16:00');
          else await expect(card.locator('.ag-when')).toBeEmpty();
        } else {
          await expect(card.locator(compact ? '.ag-big-s' : '.ag-when')).toContainText(/\bin 1 h/i);
        }
      }
    });
  }
}
