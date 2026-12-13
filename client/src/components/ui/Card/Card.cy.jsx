import { Card, CardHeader, CardBody, CardFooter } from './Card';

describe('<Card /> component', () => {
  it('renders children', () => {
    cy.mount(<Card>Контент картки</Card>);

    cy.contains('Контент картки').should('exist');
  });

  it('applies hoverable, clickable and custom classes', () => {
    cy.mount(
      <Card hoverable clickable className="custom">
        Hover
      </Card>
    );

    cy.contains('Hover')
      .invoke('attr', 'class')
      .should('match', /hoverable/)
      .and('match', /clickable/)
      .and('match', /custom/);
  });

  it('does not add modifier classes when flags are false', () => {
    cy.mount(<Card>Plain</Card>);

    cy.contains('Plain')
      .invoke('attr', 'class')
      .should('not.match', /hoverable/)
      .and('not.match', /clickable/);
  });

  it('calls onClick', () => {
    const onClick = cy.stub().as('onClick');
    cy.mount(<Card onClick={onClick}>Clickable</Card>);

    cy.contains('Clickable').click();
    cy.get('@onClick').should('have.been.calledOnce');
  });

  it('renders the header, body and footer slots', () => {
    cy.mount(
      <Card>
        <CardHeader>Заголовок</CardHeader>
        <CardBody>Тіло</CardBody>
        <CardFooter>Футер</CardFooter>
      </Card>
    );

    cy.contains('Заголовок').should('exist');
    cy.contains('Тіло').should('exist');
    cy.contains('Футер').should('exist');
  });
});
