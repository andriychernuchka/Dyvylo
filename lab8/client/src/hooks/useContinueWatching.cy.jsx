import { useContinueWatching } from './useContinueWatching';
import { json, stubApi } from '@test/testUtils';

function Harness({ enabled = true, limit }) {
  const state = useContinueWatching(enabled, limit);

  return (
    <div>
      <span data-testid="count">{state.items.length}</span>
      <span data-testid="loading">{String(state.loading)}</span>
      <span data-testid="error">{state.error || 'none'}</span>
      <button data-testid="reload" onClick={() => state.reload()}>
        reload
      </button>
    </div>
  );
}

describe('useContinueWatching hook', () => {
  it('skips loading when disabled', () => {
    const api = stubApi({});
    cy.mount(<Harness enabled={false} />);

    cy.get('[data-testid="count"]').should('have.text', '0');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
    cy.wrap(api).its('callCount').should('eq', 0);
  });

  it('loads the progress feed', () => {
    stubApi({
      'GET /api/player/progress': json([{ titleId: 'dune' }, { titleId: 'akira' }]),
    });
    cy.mount(<Harness limit={2} />);

    cy.get('[data-testid="count"]').should('have.text', '2');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('exposes API errors', () => {
    stubApi({
      'GET /api/player/progress': json({ message: 'Прогрес недоступний' }, 500),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="error"]').should('have.text', 'Прогрес недоступний');
    cy.get('[data-testid="count"]').should('have.text', '0');
  });

  it('reloads on demand', () => {
    const api = stubApi({ 'GET /api/player/progress': json([]) });
    cy.mount(<Harness />);

    cy.get('[data-testid="reload"]').click();
    cy.wrap(api).its('callCount').should('eq', 2);
  });
});
