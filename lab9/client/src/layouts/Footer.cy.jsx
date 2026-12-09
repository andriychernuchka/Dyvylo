import { Footer } from './Footer';
import { mountWithRouter } from '@test/testUtils';

describe('<Footer /> component', () => {
  it('renders the brand, navigation and telemetry', () => {
    mountWithRouter(<Footer />);

    cy.get('[data-testid="site-footer"]').should('exist');
    cy.contains('ДИВИЛО.').should('exist');
    cy.contains('Навігація').should('exist');
    cy.contains('Студії озвучки').should('exist');
    cy.contains('Шлюз та профіль').should('exist');
    cy.contains('КИЇВ #1 ACTIVE').should('exist');
    cy.contains('ПІНГ: 18.2 MS').should('exist');
  });

  it('links to the catalog, auth and profile routes', () => {
    mountWithRouter(<Footer />);

    cy.get('a[href="/catalog"]').should('have.length.at.least', 1);
    cy.get('a[href="/catalog?type=movies"]').should('exist');
    cy.get('a[href="/catalog?type=series"]').should('exist');
    cy.get('a[href="/catalog?type=anime"]').should('exist');
    cy.get('a[href="/auth"]').should('exist');
    cy.get('a[href="/profile"]').should('exist');
  });

  it('links to the GitHub repository in a new tab', () => {
    mountWithRouter(<Footer />);

    cy.get('a[href*="github.com"]')
      .should('have.attr', 'target', '_blank')
      .and('have.attr', 'rel', 'noreferrer');
  });
});
