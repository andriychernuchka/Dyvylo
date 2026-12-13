import { useAuth } from './useAuth';
import { json, seedAuth, stubApi } from '@test/testUtils';

function Harness() {
  const auth = useAuth();

  return (
    <div>
      <span data-testid="authenticated">{String(auth.isAuthenticated)}</span>
      <span data-testid="user">{auth.user?.name || 'none'}</span>
      <span data-testid="loading">{String(auth.loading)}</span>
      <span data-testid="error">{auth.error || 'none'}</span>
      <button
        data-testid="login"
        onClick={() =>
          auth.login({ email: 'nick@dyvylo.net', password: 'secret' }).catch(() => {})
        }
      >
        login
      </button>
      <button
        data-testid="register"
        onClick={() =>
          auth
            .register({ name: 'nick', email: 'nick@dyvylo.net', password: 'secret' })
            .catch(() => {})
        }
      >
        register
      </button>
      <button data-testid="logout" onClick={auth.logout}>
        logout
      </button>
    </div>
  );
}

describe('useAuth hook', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts as a guest without a stored session', () => {
    stubApi({});
    cy.mount(<Harness />);

    cy.get('[data-testid="authenticated"]').should('have.text', 'false');
    cy.get('[data-testid="user"]').should('have.text', 'none');
    cy.get('[data-testid="error"]').should('have.text', 'none');
  });

  it('logs in and stores the session', () => {
    stubApi({
      'POST /api/auth/login': json({
        token: 'jwt',
        user: { id: 1, name: 'nick' },
      }),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="login"]').click();
    cy.get('[data-testid="authenticated"]').should('have.text', 'true');
    cy.get('[data-testid="user"]').should('have.text', 'nick');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('dyvylo_token')).to.eq('jwt');
    });
  });

  it('exposes login errors', () => {
    stubApi({
      'POST /api/auth/login': json({ message: 'Невірний пароль' }, 401),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="login"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'Невірний пароль');
    cy.get('[data-testid="authenticated"]').should('have.text', 'false');
    cy.get('[data-testid="loading"]').should('have.text', 'false');
  });

  it('registers and stores the session', () => {
    stubApi({
      'POST /api/auth/register': json({
        token: 'jwt',
        user: { id: 2, name: 'neo' },
      }),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="register"]').click();
    cy.get('[data-testid="authenticated"]').should('have.text', 'true');
    cy.get('[data-testid="user"]').should('have.text', 'neo');
  });

  it('exposes registration errors', () => {
    stubApi({
      'POST /api/auth/register': json({ message: 'Пошта зайнята' }, 409),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="register"]').click();
    cy.get('[data-testid="error"]').should('have.text', 'Пошта зайнята');
  });

  it('logs out and clears the session', () => {
    seedAuth({ id: 1, name: 'nick' });
    stubApi({
      'GET /api/auth/me': json({ user: { id: 1, name: 'nick' } }),
      'POST /api/auth/logout': json(undefined, 204),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="user"]').should('have.text', 'nick');
    cy.get('[data-testid="logout"]').click();
    cy.get('[data-testid="authenticated"]').should('have.text', 'false');
    cy.get('[data-testid="user"]').should('have.text', 'none');
  });

  it('reacts to auth-change events from other tabs', () => {
    stubApi({});
    cy.mount(<Harness />);

    cy.get('[data-testid="authenticated"]').should('have.text', 'false');
    cy.window().then((win) => {
      win.localStorage.setItem('dyvylo_token', 'jwt');
      win.localStorage.setItem('dyvylo_auth_status', 'authenticated');
      win.localStorage.setItem(
        'dyvylo_user',
        JSON.stringify({ id: 1, name: 'synced' })
      );
      win.dispatchEvent(new win.Event('auth-change'));
    });

    cy.get('[data-testid="authenticated"]').should('have.text', 'true');
    cy.get('[data-testid="user"]').should('have.text', 'synced');
  });

  it('refreshes a stored session on mount', () => {
    seedAuth({ id: 1, name: 'old' });
    stubApi({
      'GET /api/auth/me': json({ user: { id: 1, name: 'fresh' } }),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="user"]').should('have.text', 'fresh');
    cy.get('[data-testid="authenticated"]').should('have.text', 'true');
  });

  it('clears an invalid stored session on mount', () => {
    seedAuth({ id: 1, name: 'old' });
    stubApi({
      'GET /api/auth/me': json({ message: 'Токен прострочений' }, 401),
    });
    cy.mount(<Harness />);

    cy.get('[data-testid="authenticated"]').should('have.text', 'false');
    cy.get('[data-testid="user"]').should('have.text', 'none');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('dyvylo_token')).to.be.null;
    });
  });
});
