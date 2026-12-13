import {
  API_BASE,
  getToken,
  setToken,
  clearSession,
  request,
} from './client';
import { json, stubApi } from '@test/testUtils';

describe('api/client', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('exposes the API base', () => {
    expect(API_BASE).to.eq('/api');
  });

  it('stores and removes the token', () => {
    expect(getToken()).to.be.null;

    setToken('jwt');
    expect(getToken()).to.eq('jwt');

    setToken(null);
    expect(getToken()).to.be.null;
  });

  it('clears the whole session and emits auth-change', () => {
    setToken('jwt');
    localStorage.setItem('dyvylo_auth_status', 'authenticated');
    localStorage.setItem('dyvylo_user', '{"id":1}');

    cy.window().then((win) => {
      const dispatch = cy.spy(win, 'dispatchEvent');
      clearSession();

      expect(win.localStorage.getItem('dyvylo_token')).to.be.null;
      expect(win.localStorage.getItem('dyvylo_auth_status')).to.be.null;
      expect(win.localStorage.getItem('dyvylo_user')).to.be.null;
      expect(dispatch).to.have.been.called;
    });
  });

  it('performs a GET request and parses JSON', () => {
    const api = stubApi({ 'GET /api/test': json({ ok: true }) });

    cy.wrap(request('/test')).should('deep.eq', { ok: true });
    cy.wrap(api).should((stub) => {
      const [url, init] = stub.firstCall.args;
      expect(url).to.eq('/api/test');
      expect(init.method).to.eq('GET');
      expect(init.body).to.be.undefined;
      expect(init.headers['Content-Type']).to.eq('application/json');
      expect(init.headers.Authorization).to.be.undefined;
    });
  });

  it('adds the bearer token when a session exists', () => {
    setToken('jwt');
    const api = stubApi({ 'GET /api/test': json({ ok: true }) });

    cy.wrap(request('/test')).should('deep.eq', { ok: true });
    cy.wrap(api).should((stub) => {
      expect(stub.firstCall.args[1].headers.Authorization).to.eq('Bearer jwt');
    });
  });

  it('serialises the body and merges headers for writes', () => {
    const api = stubApi({ 'POST /api/test': json({ id: 1 }) });

    cy.wrap(
      request('/test', {
        method: 'POST',
        body: { name: 'nick' },
        headers: { 'X-Trace': 'abc' },
      })
    ).should('deep.eq', { id: 1 });

    cy.wrap(api).should((stub) => {
      const [, init] = stub.firstCall.args;
      expect(init.method).to.eq('POST');
      expect(init.body).to.eq('{"name":"nick"}');
      expect(init.headers['X-Trace']).to.eq('abc');
    });
  });

  it('returns null for 204 responses', () => {
    stubApi({ 'DELETE /api/test': json(undefined, 204) });

    cy.wrap(request('/test', { method: 'DELETE' })).should('be.null');
  });

  it('drops the session on 401 and throws', () => {
    setToken('jwt');
    localStorage.setItem('dyvylo_auth_status', 'authenticated');
    stubApi({ 'GET /api/test': json({ message: 'Токен прострочений' }, 401) });

    cy.wrap(request('/test').catch((error) => error)).then((error) => {
      expect(error.message).to.eq('Токен прострочений');
      expect(error.status).to.eq(401);
      expect(getToken()).to.be.null;
    });
  });

  it('exposes validation errors from the API', () => {
    stubApi({
      'POST /api/test': json(
        { message: 'Некоректні дані', errors: { email: 'Зайнята' } },
        422
      ),
    });

    cy.wrap(
      request('/test', { method: 'POST', body: {} }).catch((error) => error)
    ).then((error) => {
      expect(error.message).to.eq('Некоректні дані');
      expect(error.errors).to.deep.eq({ email: 'Зайнята' });
    });
  });

  it('falls back to a default message for non-JSON errors', () => {
    stubApi({
      'GET /api/test': () => new Response('oops', { status: 500 }),
    });

    cy.wrap(request('/test').catch((error) => error)).then((error) => {
      expect(error.message).to.eq('Помилка запиту (500)');
      expect(error.status).to.eq(500);
    });
  });

  it('propagates network failures', () => {
    stubApi({ 'GET /api/test': () => ({ __networkError: true }) });

    cy.wrap(request('/test').catch((error) => error)).then((error) => {
      expect(error).to.be.instanceOf(TypeError);
    });
  });
});
