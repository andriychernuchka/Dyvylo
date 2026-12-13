import { useMirrors } from './useMirrors';
import { json, stubApi } from '@test/testUtils';

const mirrors = [
  { id: 'm1', name: 'HDRezka', ping: '10 ms' },
  { id: 'm2', name: 'UAKino', ping: '20 ms' },
];

function Harness({ titleId, canPersist = false }) {
  const state = useMirrors(titleId, canPersist);

  return (
    <div>
      <span data-testid="count">{state.mirrors.length}</span>
      <span data-testid="selected">{state.selectedMirrorId || 'none'}</span>
      <span data-testid="selectedName">{state.selectedMirror?.name || 'none'}</span>
      <span data-testid="loading">{String(state.loading)}</span>
      <span data-testid="error">{state.error || 'none'}</span>
      <button data-testid="pick" onClick={() => state.selectMirror('m2')}>
        pick
      </button>
    </div>
  );
}

describe('useMirrors hook', () => {
  it('selects the first mirror by default', () => {
    stubApi({ 'GET /api/mirrors': json(mirrors) });
    cy.mount(<Harness />);

    cy.get('[data-testid="count"]').should('have.text', '2');
    cy.get('[data-testid="selected"]').should('have.text', 'm1');
    cy.get('[data-testid="selectedName"]').should('have.text', 'HDRezka');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('restores a persisted selection', () => {
    stubApi({
      'GET /api/mirrors': json(mirrors),
      'GET /api/mirrors/dune/selection': json({ mirrorId: 'm2' }),
    });
    cy.mount(<Harness titleId="dune" canPersist />);

    cy.get('[data-testid="selected"]').should('have.text', 'm2');
    cy.get('[data-testid="selectedName"]').should('have.text', 'UAKino');
  });

  it('falls back to the first mirror when the selection fails', () => {
    stubApi({
      'GET /api/mirrors': json(mirrors),
      'GET /api/mirrors/dune/selection': json({ message: 'Немає' }, 500),
    });
    cy.mount(<Harness titleId="dune" canPersist />);

    cy.get('[data-testid="selected"]').should('have.text', 'm1');
    cy.get('[data-testid="error"]').should('have.text', 'none');
  });

  it('exposes mirror loading errors', () => {
    stubApi({
      'GET /api/mirrors': json({ message: 'Шлюзи недоступні' }, 500),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="count"]').should('have.text', '0');
    cy.get('[data-testid="error"]').should('have.text', 'Шлюзи недоступні');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('changes the local selection without persisting for guests', () => {
    const api = stubApi({ 'GET /api/mirrors': json(mirrors) });
    cy.mount(<Harness />);

    cy.get('[data-testid="pick"]').click();
    cy.get('[data-testid="selected"]').should('have.text', 'm2');
    cy.wrap(api).its('callCount').should('eq', 1);
  });

  it('persists the selection for authenticated users', () => {
    const api = stubApi({
      'GET /api/mirrors': json(mirrors),
      'GET /api/mirrors/dune/selection': json({ mirrorId: 'm1' }),
      'PUT /api/mirrors/dune/selection': json({ ok: true }),
    });
    cy.mount(<Harness titleId="dune" canPersist />);

    cy.get('[data-testid="pick"]').click();
    cy.get('[data-testid="selected"]').should('have.text', 'm2');
    cy.wrap(api).should((stub) => {
      expect(
        stub.args.some(
          ([url, init]) =>
            String(url).includes('/api/mirrors/dune/selection') &&
            init.method === 'PUT'
        )
      ).to.be.true;
    });
  });

  it('exposes selection save errors', () => {
    stubApi({
      'GET /api/mirrors': json(mirrors),
      'GET /api/mirrors/dune/selection': json({ mirrorId: 'm1' }),
      'PUT /api/mirrors/dune/selection': json(
        { message: 'Не вдалося зберегти' },
        500
      ),
    });
    cy.mount(<Harness titleId="dune" canPersist />);

    cy.get('[data-testid="pick"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'Не вдалося зберегти');
    cy.get('[data-testid="selected"]').should('have.text', 'm2');
  });

  it('falls back to the first mirror when the saved id is unknown', () => {
    stubApi({
      'GET /api/mirrors': json(mirrors),
      'GET /api/mirrors/dune/selection': json({ mirrorId: 'missing' }),
    });
    cy.mount(<Harness titleId="dune" canPersist />);

    cy.get('[data-testid="selected"]').should('have.text', 'missing');
    cy.get('[data-testid="selectedName"]').should('have.text', 'HDRezka');
  });
});
