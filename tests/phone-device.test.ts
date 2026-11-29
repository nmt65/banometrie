import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame } from '../src/engine';
import {
  dailyInvites,
  markInviteRead,
  markInviteReply,
  nextNotification,
  renderPhoneDevice,
  renderRideOffer,
  unreadInvites,
} from '../src/phone-device';

const game = () => createGame({
  nickname: 'Alex', grade: 'VII', goal: 'reserve', skin: '#d6a078', hair: '#4d3428',
  shirt: 'original', style: 0, accessory: 'none',
});

describe('telefonul personal din joc', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
  });

  it('generează aceleași 1–2 invitații pentru aceeași zi', () => {
    const state = game();
    expect(dailyInvites(state)).toEqual(dailyInvites(state));
    expect(dailyInvites(state).length).toBeGreaterThanOrEqual(1);
    expect(dailyInvites(state).length).toBeLessThanOrEqual(2);
  });

  it('izolează citirea și răspunsul în aventura curentă', () => {
    const state = game();
    const invite = dailyInvites(state)[0];
    expect(nextNotification(state, 'aventura-a')?.id).toBe(invite.id);
    markInviteRead('aventura-a', invite.id);
    expect(unreadInvites(state, 'aventura-a')).not.toContainEqual(invite);
    expect(unreadInvites(state, 'aventura-b')).toContainEqual(invite);
    markInviteReply('aventura-a', invite.id, 'later');
    expect(renderPhoneDevice(state, 'messages', 'aventura-a', invite.id)).toContain('Poate mai târziu');
  });

  it('expune acțiunile de integrare fără a cheltui bani la randare', () => {
    const state = game();
    const before = state.balance;
    const phone = renderPhoneDevice(state, 'shop', 'aventura');
    const rides = renderRideOffer(state, 'cinema');
    expect(phone).toContain('data-action="online-review"');
    expect(phone).toContain('data-product="ebook"');
    expect(rides).toContain('data-action="ride-confirm"');
    expect(rides).toContain('data-provider="bolt"');
    expect(state.balance).toBe(before);
  });

  it('păstrează deciziile de cursă în carcasa telefonului', () => {
    const state = game();
    state.balance = state.needs + state.reserve + 5_000;
    const offer = renderRideOffer(state, 'cinema');
    const phone = renderPhoneDevice(state, 'rides', 'aventura', '', offer);
    expect(phone).toContain('class="phone-device phone-device--rides phone-device--decision"');
    expect(phone).toContain('phone-device__content--decision');
    expect(phone).toContain('data-action="ride-confirm"');
    expect(phone).toContain('Confirmă Bolt, cost');
    expect(phone).toContain('data-action="phone-app" data-app="rides"');
    expect(phone.match(/data-action="close"/g)).toBeNull();
  });
});
