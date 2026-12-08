import { AppRoutes } from './AppRoutes';
import { json, mountWithRouter, seedAuth, stubApi } from '@test/testUtils';

const titles = [
  {
    id: 'dune',
    title: 'Dune: Part Two',
    titleUk: 'Дюна',
    year: 2024,
    studio: 'Legendary',
    quality: '4K',
    rating: 8.7,
    poster: '/dune.jpg',
    type: 'movies',
  },
];

const baseRoutes = {
  'GET /api/titles': json({ items: titles, total: 1 }),
  'GET /api/mirrors': json([{ id: 'm1', name: 'HDRezka', ping: '10 ms' }]),
};

describe('<AppRoutes /> component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the home page on /', () => {
    stubApi(baseRoutes);
    mountWithRouter(<AppRoutes />, { route: '/' });

    cy.get('[data-testid="home-page"]').should('exist');
    cy.get('[data-testid="site-header"]').should('exist');
    cy.get('[data-testid="site-footer"]').should('exist');
  });

  it('renders the catalog on /catalog', () => {
    stubApi(baseRoutes);
    mountWithRouter(<AppRoutes />, { route: '/catalog' });

    cy.get('[data-testid="catalog-page"]').should('exist');
  });

  it('renders the title page on /title/:id', () => {
    stubApi({
      ...baseRoutes,
      'GET /api/titles/dune': json({ ...titles[0], episodes: [] }),
    });
    mountWithRouter(<AppRoutes />, { route: '/title/dune' });

    cy.get('[data-testid="title-page"]').should('exist');
  });

  it('renders the not-found page for unknown routes', () => {
    stubApi(baseRoutes);
    mountWithRouter(<AppRoutes />, { route: '/unknown' });

    cy.get('[data-testid="not-found-page"]').should('exist');
  });

  it('redirects guests from /profile to /auth', () => {
    stubApi(baseRoutes);
    mountWithRouter(<AppRoutes />, { route: '/profile' });

    cy.get('[data-testid="auth-page"]').should('exist');
  });

  it('renders the profile for authenticated users', () => {
    const user = seedAuth();
    stubApi({
      ...baseRoutes,
      'GET /api/auth/me': json({ user }),
      'GET /api/profile': json({
        id: 1,
        name: 'nick',
        email: 'nick@dyvylo.net',
        stats: { watchedHours: 1, uptimePercent: 99.9 },
      }),
      'GET /api/bookmarks': json([]),
    });
    mountWithRouter(<AppRoutes />, { route: '/profile' });

    cy.get('[data-testid="profile-page"]').should('exist');
  });
});
