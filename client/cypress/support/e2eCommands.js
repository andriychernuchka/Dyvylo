const E2E_EMAIL_DOMAIN = '@e2e.dyvylo.test';

/**
 * Returns a unique account for a single e2e test.
 * The dedicated domain is also used by the cleanup task in cypress.config.js.
 */
Cypress.Commands.add('testUser', (prefix = 'flow') => {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    name: `${prefix}-${stamp.slice(-6)}`,
    email: `${prefix}-${stamp}${E2E_EMAIL_DOMAIN}`,
    password: 'e2e-pass-123',
  };
});

Cypress.Commands.add('registerTestUser', (user) => {
  return cy
    .request({
      method: 'POST',
      url: '/api/auth/register',
      body: user,
    })
    .then((response) => {
      expect(response.status).to.eq(201);
      return response.body;
    });
});

Cypress.Commands.add('loginTestUser', (email, password) => {
  return cy
    .request({
      method: 'POST',
      url: '/api/auth/login',
      body: { email, password },
    })
    .then((response) => {
      expect(response.status).to.eq(200);
      return response.body;
    });
});

/**
 * Opens the app with an already authenticated session.
 * `session` is the { token, user } object returned by the auth API.
 */
Cypress.Commands.add('visitWithSession', (path, session) => {
  cy.visit(path, {
    onBeforeLoad(window) {
      if (session) {
        window.localStorage.setItem('dyvylo_token', session.token);
        window.localStorage.setItem('dyvylo_auth_status', 'authenticated');
        window.localStorage.setItem(
          'dyvylo_user',
          JSON.stringify(session.user),
        );
      } else {
        window.localStorage.clear();
      }
    },
  });
});

Cypress.Commands.add('apiRequest', (method, path, { body, token } = {}) => {
  return cy.request({
    method,
    url: `/api${path}`,
    body,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    failOnStatusCode: false,
  });
});
