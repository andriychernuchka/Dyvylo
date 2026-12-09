import { NotFoundPage } from './NotFoundPage';
import { mountWithRouter } from '@test/testUtils';

describe('<NotFoundPage /> page', () => {
  it('renders the 404 status and the requested path', () => {
    mountWithRouter(<NotFoundPage />, { route: '/missing-page' });

    cy.get('[data-testid="not-found-page"]').should('exist');
    cy.contains('ПОМИЛКА 404').should('exist');
    cy.contains('Такої сторінки не існує').should('exist');
    cy.contains('/missing-page').should('exist');
  });

  it('links back home and to the catalog', () => {
    mountWithRouter(<NotFoundPage />, { route: '/nope' });

    cy.get('a[href="/"]').should('contain.text', 'На головну');
    cy.get('a[href="/catalog"]').should('contain.text', 'До каталогу');
  });
});
