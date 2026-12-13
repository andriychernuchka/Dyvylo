import { Badge } from './Badge';

describe('<Badge /> component', () => {
  it('renders children with the default variant', () => {
    cy.mount(<Badge>4K UHD</Badge>);

    cy.get('span')
      .should('have.text', '4K UHD')
      .invoke('attr', 'class')
      .should('match', /badge/)
      .and('match', /default/);
  });

  it('applies the requested variant, custom class and extra props', () => {
    cy.mount(
      <Badge variant="rating" className="extra" data-testid="rating-badge">
        ★ 9.4
      </Badge>
    );

    cy.get('[data-testid="rating-badge"]')
      .invoke('attr', 'class')
      .should('match', /rating/)
      .and('match', /extra/);
  });

  it('falls back to the default variant for an unknown value', () => {
    cy.mount(<Badge variant="does-not-exist">N/A</Badge>);

    cy.get('span').invoke('attr', 'class').should('match', /default/);
  });

  it('renders a live dot only when liveDot is set', () => {
    cy.mount(
      <Badge variant="live" liveDot>
        LIVE
      </Badge>
    );

    cy.get('span span').should('exist');
  });
});
