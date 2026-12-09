import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';

/**
 * Builds a JSON Response for the fetch stub.
 */
export const json = (body, status = 200) => {
  if (status === 204 || body === undefined) {
    return new Response(null, { status });
  }

  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
};

/**
 * Marker that makes the fetch stub reject like a broken connection.
 */
export const networkError = () => ({ __networkError: true });

/**
 * Replaces window.fetch with a deterministic router.
 *
 * routes keys look like "GET /api/titles" or "POST *".
 * A route value may be a Response or a function receiving the request info.
 */
export function stubApi(routes = {}) {
  return cy.stub(window, 'fetch').callsFake((input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || 'GET').toUpperCase();
    const path = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    const key = `${method} ${path}`;
    const route =
      routes[key] ??
      routes[`${method} *`] ??
      routes['*'] ??
      json({ message: `Unhandled ${key}` }, 404);
    const value =
      typeof route === 'function'
        ? route({ url, method, path, init })
        : route;

    if (value && value.__networkError) {
      return Promise.reject(new TypeError('Network error'));
    }

    // Responses are single-use: every request gets a fresh clone so the
    // same fixture can serve several hooks/components.
    return Promise.resolve(value instanceof Response ? value.clone() : value);
  });
}

/**
 * Mounts a component inside a MemoryRouter so Link/useNavigate work.
 */
export function mountWithRouter(ui, { route = '/' } = {}) {
  return cy.mount(<MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>);
}

/**
 * Renders the current pathname so navigation can be asserted.
 */
export function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location">{`${location.pathname}${location.search}`}</div>
  );
}

/**
 * Dispatches a real Escape keydown on the application document so native
 * window listeners (not only jQuery handlers) receive it.
 */
export function pressEscape() {
  cy.wait(50);
  cy.get('body').then(($body) => {
    const body = $body[0];
    const win = body.ownerDocument.defaultView;
    body.dispatchEvent(
      new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
  });
}

/**
 * Writes a valid authenticated session into localStorage.
 */
export function seedAuth(
  user = { id: 1, name: 'nick', email: 'nick@dyvylo.net' }
) {
  localStorage.setItem('dyvylo_token', 'test-token');
  localStorage.setItem('dyvylo_auth_status', 'authenticated');
  localStorage.setItem('dyvylo_user', JSON.stringify(user));
  return user;
}
