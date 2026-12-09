import { Modal } from './Modal';
import { pressEscape } from '@test/testUtils';

describe('<Modal /> component', () => {
  it('renders nothing while closed', () => {
    cy.mount(
      <Modal isOpen={false} onClose={() => {}} title="Closed">
        Hidden body
      </Modal>
    );

    cy.get('[data-testid="modal-container"]').should('not.exist');
  });

  it('renders the title, body and close control while open', () => {
    cy.mount(
      <Modal isOpen onClose={() => {}} title="Редагування">
        <p>Вміст модалки</p>
      </Modal>
    );

    cy.get('[data-testid="modal-container"]').should('be.visible');
    cy.contains('Редагування').should('be.visible');
    cy.contains('Вміст модалки').should('be.visible');
    cy.get('[data-testid="modal-close"]').should('have.attr', 'aria-label', 'Закрити');
  });

  it('closes on the close button', () => {
    const onClose = cy.stub().as('onClose');
    cy.mount(
      <Modal isOpen onClose={onClose} title="Close">
        Body
      </Modal>
    );

    cy.get('[data-testid="modal-close"]').click();
    cy.get('@onClose').should('have.been.calledOnce');
  });

  it('closes on backdrop click but not on container click', () => {
    const onClose = cy.stub().as('onClose');
    cy.mount(
      <Modal isOpen onClose={onClose} title="Backdrop">
        <button type="button" data-testid="inner">
          Inner
        </button>
      </Modal>
    );

    cy.get('[data-testid="inner"]').click();
    cy.get('@onClose').should('not.have.been.called');

    cy.get('[data-testid="modal-backdrop"]').click({ force: true });
    cy.get('@onClose').should('have.been.calledOnce');
  });

  it('closes on Escape while open and removes the listener on unmount', () => {
    const onClose = cy.stub().as('onClose');
    cy.mount(
      <Modal isOpen onClose={onClose} title="Escape">
        Body
      </Modal>
    );

    pressEscape();
    cy.get('@onClose').should('have.been.calledOnce');

    cy.mount(<div data-testid="after-unmount" />);
    pressEscape();
    cy.get('@onClose').should('have.been.calledOnce');
  });

  it('ignores Escape while closed', () => {
    const onClose = cy.stub().as('onClose');
    cy.mount(
      <Modal isOpen={false} onClose={onClose} title="Closed">
        Body
      </Modal>
    );

    pressEscape();
    cy.get('@onClose').should('not.have.been.called');
  });

  it('works without an onClose callback', () => {
    cy.mount(
      <Modal isOpen title="No handler">
        Body
      </Modal>
    );

    cy.get('[data-testid="modal-close"]').click();
    pressEscape();
    cy.get('[data-testid="modal-container"]').should('exist');
  });
});
