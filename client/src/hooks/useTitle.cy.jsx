import { useTitle } from './useTitle';
import { json, stubApi } from '@test/testUtils';

function Harness({ id }) {
  const state = useTitle(id);

  return (
    <div>
      <span data-testid="title">{state.title?.title || 'none'}</span>
      <span data-testid="episodes">{state.episodes.length}</span>
      <span data-testid="loading">{String(state.loading)}</span>
      <span data-testid="error">{state.error?.message || 'none'}</span>
      <button data-testid="reload" onClick={() => state.reload()}>
        reload
      </button>
    </div>
  );
}

describe('useTitle hook', () => {
  it('does nothing without an id', () => {
    const api = stubApi({});
    cy.mount(<Harness id={undefined} />);

    cy.get('[data-testid="loading"]').should('have.text', 'false');
    cy.get('[data-testid="title"]').should('have.text', 'none');
    cy.wrap(api).its('callCount').should('eq', 0);
  });

  it('loads a title and its episodes', () => {
    stubApi({
      'GET /api/titles/dune': json({
        id: 'dune',
        title: 'Dune',
        episodes: [{ id: 'ep-1' }, { id: 'ep-2' }],
      }),
    });
    cy.mount(<Harness id="dune" />);

    cy.get('[data-testid="title"]').should('have.text', 'Dune');
    cy.get('[data-testid="episodes"]').should('have.text', '2');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('defaults the episode list when it is missing', () => {
    stubApi({
      'GET /api/titles/dune': json({ id: 'dune', title: 'Dune' }),
    });
    cy.mount(<Harness id="dune" />);

    cy.get('[data-testid="episodes"]').should('have.text', '0');
  });

  it('exposes API errors and clears the title', () => {
    stubApi({
      'GET /api/titles/dune': json({ message: 'Тайтл не знайдено' }, 404),
    });
    cy.mount(<Harness id="dune" />);

    cy.get('[data-testid="error"]').should('have.text', 'Тайтл не знайдено');
    cy.get('[data-testid="title"]').should('have.text', 'none');
    cy.get('[data-testid="episodes"]').should('have.text', '0');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('reloads on demand', () => {
    const api = stubApi({
      'GET /api/titles/dune': json({ id: 'dune', title: 'Dune' }),
    });
    cy.mount(<Harness id="dune" />);

    cy.get('[data-testid="reload"]').click();
    cy.wrap(api).its('callCount').should('eq', 2);
  });
});
