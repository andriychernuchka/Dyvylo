import { Route, Routes } from 'react-router-dom';
import { MainLayout } from './MainLayout';
import { json, mountWithRouter, stubApi } from '@test/testUtils';

describe('<MainLayout /> component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the header, outlet and footer', () => {
    stubApi({ '*': json({}) });
    mountWithRouter(
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<div data-testid="page-outlet">Page</div>} />
        </Route>
      </Routes>
    );

    cy.get('[data-testid="site-header"]').should('exist');
    cy.get('[data-testid="page-outlet"]').should('have.text', 'Page');
    cy.get('[data-testid="site-footer"]').should('exist');
  });
});
