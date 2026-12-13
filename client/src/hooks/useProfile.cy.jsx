import { useProfile } from './useProfile';
import { json, stubApi } from '@test/testUtils';

function Harness() {
  const state = useProfile();

  return (
    <div>
      <span data-testid="name">{state.profile?.name || 'none'}</span>
      <span data-testid="loading">{String(state.loading)}</span>
      <span data-testid="error">{state.error || 'none'}</span>
      <button
        data-testid="update"
        onClick={() => state.update({ name: 'neo' }).catch(() => {})}
      >
        update
      </button>
      <button
        data-testid="password"
        onClick={() =>
          state
            .updatePassword({ currentPassword: 'old', newPassword: 'new' })
            .catch(() => {})
        }
      >
        password
      </button>
      <button data-testid="reload" onClick={() => state.reload()}>
        reload
      </button>
    </div>
  );
}

describe('useProfile hook', () => {
  it('loads the profile', () => {
    stubApi({ 'GET /api/profile': json({ id: 1, name: 'nick' }) });
    cy.mount(<Harness />);

    cy.get('[data-testid="name"]').should('have.text', 'nick');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
    cy.get('[data-testid="error"]').should('have.text', 'none');
  });

  it('exposes load errors', () => {
    stubApi({
      'GET /api/profile': json({ message: 'Профіль недоступний' }, 500),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="error"]').should('have.text', 'Профіль недоступний');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('updates the profile', () => {
    stubApi({
      'GET /api/profile': json({ id: 1, name: 'nick' }),
      'PATCH /api/profile': json({ id: 1, name: 'neo' }),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="update"]').click();
    cy.get('[data-testid="name"]').should('have.text', 'neo');
    cy.get('[data-testid="error"]').should('have.text', 'none');
  });

  it('exposes update errors', () => {
    stubApi({
      'GET /api/profile': json({ id: 1, name: 'nick' }),
      'PATCH /api/profile': json({ message: 'Нік зайнятий' }, 409),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="update"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'Нік зайнятий');
  });

  it('changes the password', () => {
    stubApi({
      'GET /api/profile': json({ id: 1, name: 'nick' }),
      'PUT /api/profile/password': json({ ok: true }),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="password"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'none');
  });

  it('exposes password change errors', () => {
    stubApi({
      'GET /api/profile': json({ id: 1, name: 'nick' }),
      'PUT /api/profile/password': json({ message: 'Невірний пароль' }, 400),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="password"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'Невірний пароль');
  });

  it('reloads on demand', () => {
    const api = stubApi({ 'GET /api/profile': json({ id: 1, name: 'nick' }) });
    cy.mount(<Harness />);

    cy.get('[data-testid="reload"]').click();
    cy.wrap(api).its('callCount').should('eq', 2);
  });
});
