import { App } from './App';
import { json, stubApi } from '@test/testUtils';

describe('<App /> root component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('boots the application shell at the root route', () => {
    stubApi({
      'GET /api/titles': json({ items: [], total: 0 }),
    });

    cy.window().then((win) => {
      win.history.pushState({}, '', '/');
    });
    cy.mount(<App />);

    cy.get('[data-testid="site-header"]').should('exist');
    cy.contains('Каталог порожній. Додайте тайтли через API.').should('exist');
    cy.get('[data-testid="site-footer"]').should('exist');
  });
});
