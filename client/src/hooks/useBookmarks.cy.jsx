import { useBookmarks } from './useBookmarks';
import { json, stubApi } from '@test/testUtils';

function Harness({ enabled = true, item = { id: 'dune', title: 'Dune' } }) {
  const state = useBookmarks({ enabled });

  return (
    <div>
      <span data-testid="count">{state.bookmarks.length}</span>
      <span data-testid="loading">{String(state.loading)}</span>
      <span data-testid="error">{state.error || 'none'}</span>
      <span data-testid="marked">{String(state.isBookmarked('dune'))}</span>
      <button data-testid="add" onClick={() => state.add(item).catch(() => {})}>
        add
      </button>
      <button
        data-testid="remove"
        onClick={() => state.remove('dune').catch(() => {})}
      >
        remove
      </button>
      <button data-testid="clear" onClick={() => state.clear().catch(() => {})}>
        clear
      </button>
      <button data-testid="reload" onClick={() => state.reload()}>
        reload
      </button>
    </div>
  );
}

describe('useBookmarks hook', () => {
  it('skips loading when disabled', () => {
    const api = stubApi({});
    cy.mount(<Harness enabled={false} />);

    cy.get('[data-testid="count"]').should('have.text', '0');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
    cy.wrap(api).its('callCount').should('eq', 0);
  });

  it('loads bookmarks', () => {
    stubApi({
      'GET /api/bookmarks': json([
        { id: 'dune', title: 'Dune' },
        { id: 'akira', title: 'Akira' },
      ]),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="count"]').should('have.text', '2');
    cy.get('[data-testid="marked"]').should('have.text', 'true');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('normalises a malformed list', () => {
    stubApi({ 'GET /api/bookmarks': json({ items: [] }) });
    cy.mount(<Harness />);

    cy.get('[data-testid="count"]').should('have.text', '0');
  });

  it('exposes load errors', () => {
    stubApi({
      'GET /api/bookmarks': json({ message: 'Закладки недоступні' }, 500),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="error"]').should('have.text', 'Закладки недоступні');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('adds a bookmark once even if the API returns a duplicate', () => {
    stubApi({
      'GET /api/bookmarks': json([]),
      'POST /api/bookmarks': json({ id: 'dune', title: 'Dune' }),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="add"]').click();
    cy.get('[data-testid="count"]').should('have.text', '1');
    cy.get('[data-testid="marked"]').should('have.text', 'true');

    cy.get('[data-testid="add"]').click();
    cy.get('[data-testid="count"]').should('have.text', '1');
  });

  it('exposes add errors', () => {
    stubApi({
      'GET /api/bookmarks': json([]),
      'POST /api/bookmarks': json({ message: 'Не вдалося додати' }, 500),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="add"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'Не вдалося додати');
  });

  it('removes a bookmark', () => {
    stubApi({
      'GET /api/bookmarks': json([{ id: 'dune', title: 'Dune' }]),
      'DELETE /api/bookmarks/dune': json(undefined, 204),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="remove"]').click();
    cy.get('[data-testid="count"]').should('have.text', '0');
    cy.get('[data-testid="marked"]').should('have.text', 'false');
  });

  it('exposes remove errors', () => {
    stubApi({
      'GET /api/bookmarks': json([{ id: 'dune', title: 'Dune' }]),
      'DELETE /api/bookmarks/dune': json({ message: 'Не вдалося видалити' }, 500),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="remove"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'Не вдалося видалити');
    cy.get('[data-testid="count"]').should('have.text', '1');
  });

  it('clears the list', () => {
    stubApi({
      'GET /api/bookmarks': json([{ id: 'dune', title: 'Dune' }]),
      'DELETE /api/bookmarks': json(undefined, 204),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="clear"]').click();
    cy.get('[data-testid="count"]').should('have.text', '0');
  });

  it('exposes clear errors', () => {
    stubApi({
      'GET /api/bookmarks': json([{ id: 'dune', title: 'Dune' }]),
      'DELETE /api/bookmarks': json({ message: 'Не вдалося очистити' }, 500),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="clear"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'Не вдалося очистити');
  });

  it('reloads on demand', () => {
    const api = stubApi({ 'GET /api/bookmarks': json([]) });
    cy.mount(<Harness />);

    cy.get('[data-testid="reload"]').click();
    cy.wrap(api).its('callCount').should('eq', 2);
  });
});
