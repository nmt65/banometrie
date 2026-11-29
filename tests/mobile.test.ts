import { describe, expect, it } from 'vitest';
import { applyAction, createGame, type GameState, type Profile } from '../src/engine';
import * as mobile from '../src/mobile';

const profile: Profile = { nickname: 'Test', grade: 'V', goal: 'concert', skin: '#edbd93', hair: '#684638', shirt: 'original', style: 0, accessory: 'none' };

describe('meniurile compacte ale jocului', () => {
  it('păstrează pauza compactă și oferă revenirea directă la meniul principal', () => {
    const html = mobile.pauseMenu();

    expect((html.match(/<button/g) ?? [])).toHaveLength(4);
    expect(html).toContain('data-action="close"');
    expect(html).toContain('data-action="journal"');
    expect(html).toContain('data-action="settings"');
    expect(html).toContain('data-action="menu"');
    expect(html).not.toContain('data-action="missions"');
    expect(html).not.toContain('data-action="wallet"');
    expect(html).not.toContain('data-action="account"');
  });

  it('păstrează toate instrumentele personale în jurnal, grupate sub un singur nivel', () => {
    const journalMenu = (mobile as unknown as { journalMenu?: (state: GameState) => string }).journalMenu;
    expect(journalMenu).toBeTypeOf('function');
    if (!journalMenu) return;

    const html = journalMenu(createGame(profile));
    for (const action of ['wallet', 'transactions', 'wishlist', 'reports', 'progress']) {
      expect(html).toContain(`data-action="${action}"`);
    }
    expect(html).not.toContain('data-action="phone"');
    expect(html).not.toContain('data-action="account"');
    expect(html).not.toContain('data-action="settings"');
    expect(html).not.toContain('data-action="missions"');
  });

  it('separă misiunile necesare de activitatea opțională de acasă', () => {
    const started = applyAction(createGame(profile), { type: 'start' }).state;
    const html = mobile.missions(started);

    expect(html).toContain('Următorul pas');
    expect(html).toContain('Opțional, dacă vrei');
    expect(html).toContain('Nu blochează încheierea zilei');
    expect(html.indexOf('data-place="school"')).toBeLessThan(html.indexOf('data-place="home"'));
  });

  it('anunță explicit ziua nouă și primul pas obligatoriu', () => {
    const dayStart = (mobile as unknown as { dayStart?: (state: GameState) => string }).dayStart;
    expect(dayStart).toBeTypeOf('function');
    if (!dayStart) return;

    const started = applyAction(createGame(profile), { type: 'start' }).state;
    const nextDay = { ...started, day: 2 } as GameState;
    const html = dayStart(nextDay);

    expect(html).toContain('Marți · Ziua 2 din 5');
    expect(html).toContain('data-action="place" data-place="school"');
    expect(html).toContain('Încep la școală');
    expect(html).not.toContain('data-place="home"');
  });
});
