import { describe, expect, it } from 'vitest';
import { mealOptions, previewBusiness, renderBusiness, renderPhone, renderShopping, type ExperienceState } from '../src/experiences';

const state = (overrides: Partial<ExperienceState> = {}): ExperienceState => ({
  day: 1,
  cart: { day: 1, choices: {} },
  phoneDecisions: [],
  businessRuns: [],
  ...overrides,
});

describe('experiențele financiare', () => {
  it('oferă două alegeri comparabile pentru fiecare categorie', () => {
    expect(mealOptions).toHaveLength(6);
    expect(new Set(mealOptions.map((item) => item.category))).toEqual(new Set(['main', 'drink', 'snack']));
    const html = renderShopping(state());
    expect((html.match(/data-action="cart-choose"/g) ?? [])).toHaveLength(6);
    expect(html).toContain('data-choice="main-budget"');
    expect(html).toContain('cart-checkout" disabled');
  });

  it('activează plata numai când toate cele trei categorii sunt alese', () => {
    const html = renderShopping(state({ cart: { day: 1, choices: { main: 'main-budget', drink: 'drink-budget', snack: 'snack-budget' } } }));
    expect(html).toContain('Coșul de azi · 3/3 categorii');
    expect(html).toContain('<strong>24 lei</strong>');
    expect(html).toContain('data-action="cart-checkout" >');
  });

  it('prezintă toate scenariile telefonului fără date personale', () => {
    const html = renderPhone(state());
    expect(html).toContain('data-scenario="flash-sale"');
    expect(html).toContain('data-scenario="subscription"');
    expect(html).toContain('data-scenario="otp"');
    expect(html).toContain('data-choice="confirm-subscription" data-confirm="true"');
    expect(html).not.toMatch(/telefon real|adresă|nume real/i);
  });

  it('cererea și profitul afacerii sunt deterministe', () => {
    expect(previewBusiness(5, 500)).toEqual(expect.objectContaining({ sold: 5, leftovers: 0, materialCost: 1500, revenue: 2500, profit: 1000 }));
    expect(previewBusiness(5, 700)).toEqual(expect.objectContaining({ sold: 3, leftovers: 2, profit: 600 }));
    expect(previewBusiness(5, 900)).toEqual(expect.objectContaining({ sold: 1, leftovers: 4, profit: -600 }));
    const html = renderBusiness(state());
    expect((html.match(/data-action="business-run"/g) ?? [])).toHaveLength(9);
  });

  it('grupează planurile după cantitate fără să schimbe cele nouă alegeri', () => {
    const html = renderBusiness(state());
    expect((html.match(/class="business-plan-group"/g) ?? [])).toHaveLength(3);
    expect(html).toContain('id="business-plan-1"');
    expect(html).toContain('id="business-plan-3"');
    expect(html).toContain('id="business-plan-5"');
    expect(html).toContain('data-action="business-run" data-quantity="5" data-unit-price="900"');
  });

  it('diferențiază venitul, materialele și profitul unei rulări salvate', () => {
    const html = renderBusiness(state({ businessRuns: [{ id: 'business:1', day: 1, quantity: 3, unitPrice: 700, materialUnitCost: 300, demand: 3, sold: 3, revenue: 2100, cost: 900, profit: 1200, leftovers: 0 }] }));
    expect(html).toContain('Venit <strong>21 lei</strong>');
    expect(html).toContain('Materiale <strong>−9 lei</strong>');
    expect(html).toContain('Profit <strong>12 lei</strong>');
    expect(html).not.toContain('data-action="business-run"');
  });

  it('explică pierderea materialelor pentru produsele rămase', () => {
    const html = renderBusiness(state({ businessRuns: [{ id: 'business:1', day: 1, quantity: 5, unitPrice: 900, materialUnitCost: 300, demand: 1, sold: 1, revenue: 900, cost: 1500, profit: -600, leftovers: 4 }] }));
    expect(html).toContain('Ai rămas cu 4 brățări');
    expect(html).toContain('Materialele pentru ele au costat 12 lei');
    expect(html).toContain('Profit = 9 lei venit − 15 lei materiale = <strong>-6 lei</strong>');
  });
});
