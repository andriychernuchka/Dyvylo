import { Input } from './Input';

describe('<Input /> component', () => {
  it('derives the input id from the label and links them', () => {
    cy.mount(<Input label="Електронна пошта" />);

    cy.get('label').should('have.text', 'Електронна пошта');
    cy.get('input').should('have.attr', 'id', 'електронна-пошта');
    cy.get('label').should('have.attr', 'for', 'електронна-пошта');
  });

  it('prefers an explicit id', () => {
    cy.mount(<Input id="email-field" label="Email" />);

    cy.get('input').should('have.attr', 'id', 'email-field');
    cy.get('label').should('have.attr', 'for', 'email-field');
  });

  it('renders without a label', () => {
    cy.mount(<Input placeholder="Без підпису" />);

    cy.get('label').should('not.exist');
    cy.get('input').should('not.have.attr', 'id');
  });

  it('renders the icon and the error message', () => {
    cy.mount(
      <Input
        label="Пошук"
        icon={<span data-testid="search-icon">*</span>}
        error="Поле обовʼязкове"
      />
    );

    cy.get('[data-testid="search-icon"]').should('exist');
    cy.contains('Поле обовʼязкове').should('exist');
    cy.get('input').invoke('attr', 'class').should('match', /withIcon/);
  });

  it('forwards native props and change events', () => {
    const onChange = cy.stub().as('onChange');
    cy.mount(
      <Input
        type="password"
        placeholder="••••"
        value="secret"
        onChange={onChange}
        required
      />
    );

    cy.get('input')
      .should('have.attr', 'type', 'password')
      .and('have.attr', 'placeholder', '••••')
      .and('have.value', 'secret')
      .and('have.attr', 'required');

    cy.get('input').type('x');
    cy.get('@onChange').should('have.been.called');
  });

  it('adds the error class to the wrapper', () => {
    cy.mount(<Input label="Поле" error="Помилка" />);

    cy.get('label')
      .parent()
      .invoke('attr', 'class')
      .should('match', /hasError/);
  });
});
