import { Button } from './Button';

describe('<Button /> component', () => {
  it('renders a primary medium button by default', () => {
    cy.mount(<Button>Відкрити каталог</Button>);

    cy.get('button')
      .should('have.attr', 'type', 'button')
      .and('contain.text', 'Відкрити каталог')
      .invoke('attr', 'class')
      .should('match', /button/)
      .and('match', /primary/)
      .and('match', /md/);
  });

  it('applies variant, size and custom class', () => {
    cy.mount(
      <Button variant="danger" size="lg" className="wide">
        Видалити
      </Button>
    );

    cy.get('button')
      .invoke('attr', 'class')
      .should('match', /danger/)
      .and('match', /lg/)
      .and('match', /wide/);
  });

  it('falls back to primary/md for unknown variant and size', () => {
    cy.mount(
      <Button variant="nope" size="nope">
        Fallback
      </Button>
    );

    cy.get('button')
      .invoke('attr', 'class')
      .should('match', /primary/)
      .and('match', /md/);
  });

  it('calls onClick when pressed', () => {
    const onClick = cy.stub().as('onClick');
    cy.mount(<Button onClick={onClick}>Тисни</Button>);

    cy.get('button').click();
    cy.get('@onClick').should('have.been.calledOnce');
  });

  it('does not fire onClick while disabled', () => {
    const onClick = cy.stub().as('onClick');
    cy.mount(
      <Button disabled onClick={onClick}>
        Заблоковано
      </Button>
    );

    cy.get('button').should('be.disabled');
    cy.get('button').click({ force: true });
    cy.get('@onClick').should('not.have.been.called');
  });

  it('forwards the submit type and extra attributes', () => {
    cy.mount(
      <Button type="submit" aria-label="save">
        Зберегти
      </Button>
    );

    cy.get('button')
      .should('have.attr', 'type', 'submit')
      .and('have.attr', 'aria-label', 'save');
  });
});
