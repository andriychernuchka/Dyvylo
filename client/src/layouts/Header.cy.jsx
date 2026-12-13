import { Header } from './Header';
import { LocationProbe, json, mountWithRouter, seedAuth, stubApi } from '@test/testUtils';

describe('<Header /> component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the brand, navigation and auth link for guests', () => {
    stubApi({ '*': json({}) });
    mountWithRouter(<Header />, { route: '/' });

    cy.get('[data-testid="site-header"]').should('exist');
    cy.contains('ДИВИЛО').should('exist');
    cy.contains('Головна').should('exist');
    cy.contains('Каталог').should('exist');
    cy.contains('Вхід / Реєстрація').should('exist');
    cy.get('a[href="/auth"]').should('exist');
  });

  it('highlights the active route', () => {
    stubApi({ '*': json({}) });
    mountWithRouter(<Header />, { route: '/catalog' });

    cy.contains('a', 'Каталог')
      .invoke('attr', 'class')
      .should('match', /activeLink/);
    cy.contains('a', 'Головна')
      .invoke('attr', 'class')
      .should('not.match', /activeLink/);
  });

  it('shows the user and logout control when authenticated', () => {
    const user = seedAuth();
    stubApi({ 'GET /api/auth/me': json({ user }) });
    mountWithRouter(<Header />, { route: '/' });

    cy.contains('@nick').should('exist');
    cy.get('a[href="/profile"]').should('exist');
    cy.contains('button', 'Вийти').should('exist');
    cy.contains('Вхід / Реєстрація').should('not.exist');
  });

  it('falls back to the default avatar label', () => {
    seedAuth({ id: 2 });
    stubApi({ 'GET /api/auth/me': json({ user: { id: 2 } }) });
    mountWithRouter(<Header />, { route: '/' });

    cy.contains('@nick').should('exist');
  });

  it('logs out and shows the auth link again', () => {
    const user = seedAuth();
    stubApi({
      'GET /api/auth/me': json({ user }),
      'POST /api/auth/logout': json(undefined, 204),
    });
    mountWithRouter(<Header />, { route: '/' });

    cy.contains('button', 'Вийти').click();

    cy.contains('Вхід / Реєстрація').should('exist');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('dyvylo_token')).to.be.null;
    });
  });

  it('navigates home after logging out from the profile page', () => {
    const user = seedAuth();
    stubApi({
      'GET /api/auth/me': json({ user }),
      'POST /api/auth/logout': json(undefined, 204),
    });
    mountWithRouter(
      <>
        <Header />
        <LocationProbe />
      </>,
      { route: '/profile' }
    );

    cy.get('[data-testid="location"]').should('have.text', '/profile');
    cy.contains('button', 'Вийти').click();
    cy.get('[data-testid="location"]').should('have.text', '/');
  });
});
