import { Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { json, mountWithRouter, seedAuth, stubApi } from '@test/testUtils';

function AuthProbe() {
  const location = useLocation();
  return (
    <div data-testid="auth-probe">
      {location.pathname}|{location.state?.from?.pathname || ''}
    </div>
  );
}

const routes = (
  <Routes>
    <Route
      path="/profile"
      element={
        <ProtectedRoute>
          <div data-testid="protected">SECRET</div>
        </ProtectedRoute>
      }
    />
    <Route path="/auth" element={<AuthProbe />} />
  </Routes>
);

describe('<ProtectedRoute /> component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects guests to the auth page and keeps the origin', () => {
    stubApi({});
    mountWithRouter(routes, { route: '/profile' });

    cy.get('[data-testid="protected"]').should('not.exist');
    cy.get('[data-testid="auth-probe"]').should('have.text', '/auth|/profile');
  });

  it('renders children for authenticated users', () => {
    const user = seedAuth();
    stubApi({ 'GET /api/auth/me': json({ user }) });
    mountWithRouter(routes, { route: '/profile' });

    cy.get('[data-testid="protected"]').should('have.text', 'SECRET');
  });
});
