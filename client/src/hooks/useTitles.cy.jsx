import { useTitles } from './useTitles';
import { json, stubApi } from '@test/testUtils';

function Harness(props = {}) {
  const state = useTitles(props);

  return (
    <div>
      <span data-testid="count">{state.items.length}</span>
      <span data-testid="total">{state.total}</span>
      <span data-testid="page">{state.page}</span>
      <span data-testid="loading">{String(state.loading)}</span>
      <span data-testid="error">{state.error || 'none'}</span>
      <button data-testid="reload" onClick={() => state.reload()}>
        reload
      </button>
    </div>
  );
}

describe('useTitles hook', () => {
  it('loads titles with the default filters', () => {
    const api = stubApi({
      'GET /api/titles': json({
        items: [{ id: 'dune' }, { id: 'akira' }],
        total: 2,
        page: 1,
      }),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="count"]').should('have.text', '2');
    cy.get('[data-testid="total"]').should('have.text', '2');
    cy.get('[data-testid="page"]').should('have.text', '1');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
    cy.get('[data-testid="error"]').should('have.text', 'none');

    cy.wrap(api).should((stub) => {
      const url = String(stub.firstCall.args[0]);
      expect(url).to.include('limit=100');
      expect(url).to.include('sort=rating');
      expect(url).to.include('order=desc');
    });
  });

  it('normalises a malformed payload', () => {
    stubApi({ 'GET /api/titles': json({ items: null, total: null }) });
    cy.mount(<Harness />);

    cy.get('[data-testid="count"]').should('have.text', '0');
    cy.get('[data-testid="total"]').should('have.text', '0');
    cy.get('[data-testid="page"]').should('have.text', '1');
  });

  it('exposes API errors', () => {
    stubApi({ 'GET /api/titles': json({ message: 'Каталог впав' }, 500) });
    cy.mount(<Harness />);

    cy.get('[data-testid="error"]').should('have.text', 'Каталог впав');
    cy.get('[data-testid="count"]').should('have.text', '0');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('reloads on demand', () => {
    const api = stubApi({
      'GET /api/titles': json({ items: [], total: 0, page: 1 }),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="reload"]').click();
    cy.wrap(api).its('callCount').should('eq', 2);
  });
});
