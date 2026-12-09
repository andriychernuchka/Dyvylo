import * as authApi from './auth';
import { json, stubApi } from '@test/testUtils';

describe('api/auth', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('detects a complete stored session', () => {
    expect(authApi.isAuthenticated()).to.be.false;

    localStorage.setItem('dyvylo_token', 'jwt');
    expect(authApi.isAuthenticated()).to.be.false;

    localStorage.setItem('dyvylo_auth_status', 'authenticated');
    expect(authApi.isAuthenticated()).to.be.true;
  });

  it('reads the stored user and tolerates bad JSON', () => {
    expect(authApi.getStoredUser()).to.be.null;

    localStorage.setItem('dyvylo_user', '{"id":1,"name":"nick"}');
    expect(authApi.getStoredUser()).to.deep.eq({ id: 1, name: 'nick' });

    localStorage.setItem('dyvylo_user', '{broken');
    expect(authApi.getStoredUser()).to.be.null;
  });

  it('logs in, stores the session and emits auth-change', () => {
    stubApi({
      'POST /api/auth/login': json({
        token: 'jwt',
        user: { id: 1, name: 'nick' },
      }),
    });

    cy.window().then((win) => {
      const dispatch = cy.spy(win, 'dispatchEvent');
      cy.wrap(authApi.login({ email: 'nick@dyvylo.net', password: 'secret' }))
        .should('deep.include', { token: 'jwt' })
        .then(() => {
          expect(win.localStorage.getItem('dyvylo_token')).to.eq('jwt');
          expect(win.localStorage.getItem('dyvylo_auth_status')).to.eq(
            'authenticated'
          );
          expect(JSON.parse(win.localStorage.getItem('dyvylo_user')).name).to.eq(
            'nick'
          );
          expect(dispatch).to.have.been.called;
        });
    });
  });

  it('registers and stores the session', () => {
    stubApi({
      'POST /api/auth/register': json({
        token: 'jwt',
        user: { id: 2, name: 'neo' },
      }),
    });

    cy.wrap(
      authApi.register({ name: 'neo', email: 'neo@dyvylo.net', password: 'x' })
    ).should('deep.include', { token: 'jwt' });

    cy.window().then((win) => {
      expect(win.localStorage.getItem('dyvylo_token')).to.eq('jwt');
      expect(JSON.parse(win.localStorage.getItem('dyvylo_user')).name).to.eq('neo');
    });
  });

  it('refreshes the current user', () => {
    stubApi({
      'GET /api/auth/me': json({ user: { id: 1, name: 'fresh' } }),
    });

    cy.wrap(authApi.me()).should('deep.eq', { id: 1, name: 'fresh' });
    cy.window().then((win) => {
      expect(JSON.parse(win.localStorage.getItem('dyvylo_user')).name).to.eq(
        'fresh'
      );
    });
  });

  it('returns null when /me has no user', () => {
    stubApi({ 'GET /api/auth/me': json({}) });

    cy.wrap(authApi.me()).should('be.null');
  });

  it('requests password reset tokens', () => {
    const api = stubApi({
      'POST /api/auth/forgot-password': json({ resetToken: 'tok' }),
    });

    cy.wrap(authApi.forgotPassword('nick@dyvylo.net')).should('deep.eq', {
      resetToken: 'tok',
    });
    cy.wrap(api).should((stub) => {
      expect(stub.firstCall.args[1].body).to.eq('{"email":"nick@dyvylo.net"}');
    });
  });

  it('resets the password', () => {
    const api = stubApi({
      'POST /api/auth/reset-password': json({ ok: true }),
    });

    cy.wrap(authApi.resetPassword('tok', 'newpass')).should('deep.eq', {
      ok: true,
    });
    cy.wrap(api).should((stub) => {
      expect(stub.firstCall.args[1].body).to.eq(
        '{"token":"tok","newPassword":"newpass"}'
      );
    });
  });

  it('updates the stored user subset', () => {
    authApi.updateStoredUser(null);
    expect(localStorage.getItem('dyvylo_user')).to.be.null;

    authApi.updateStoredUser({
      id: 1,
      name: 'nick',
      email: 'nick@dyvylo.net',
      createdAt: '2024',
      token: 'should-not-be-stored',
    });

    expect(JSON.parse(localStorage.getItem('dyvylo_user'))).to.deep.eq({
      id: 1,
      name: 'nick',
      email: 'nick@dyvylo.net',
      createdAt: '2024',
    });
  });

  it('returns null from refreshSession without a token', () => {
    const api = stubApi({});

    cy.wrap(authApi.refreshSession()).should('be.null');
    cy.wrap(api).its('callCount').should('eq', 0);
  });

  it('validates a stored token on refresh', () => {
    localStorage.setItem('dyvylo_token', 'jwt');
    stubApi({ 'GET /api/auth/me': json({ user: { id: 1, name: 'nick' } }) });

    cy.wrap(authApi.refreshSession()).should('deep.eq', { id: 1, name: 'nick' });
  });

  it('clears an invalid token on refresh', () => {
    localStorage.setItem('dyvylo_token', 'jwt');
    localStorage.setItem('dyvylo_auth_status', 'authenticated');
    stubApi({ 'GET /api/auth/me': json({ message: 'expired' }, 401) });

    cy.wrap(authApi.refreshSession()).should('be.null');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('dyvylo_token')).to.be.null;
      expect(win.localStorage.getItem('dyvylo_auth_status')).to.be.null;
    });
  });

  it('logs out locally and notifies the server', () => {
    localStorage.setItem('dyvylo_token', 'jwt');
    localStorage.setItem('dyvylo_auth_status', 'authenticated');
    const api = stubApi({
      'POST /api/auth/logout': json(undefined, 204),
    });

    authApi.logout();

    cy.wrap(api).should((stub) => {
      expect(String(stub.firstCall.args[0])).to.eq('/api/auth/logout');
    });
    cy.window().then((win) => {
      expect(win.localStorage.getItem('dyvylo_token')).to.be.null;
    });
  });

  it('logs out without a request when there is no token', () => {
    const api = stubApi({});

    authApi.logout();

    cy.wrap(api).its('callCount').should('eq', 0);
  });
});
