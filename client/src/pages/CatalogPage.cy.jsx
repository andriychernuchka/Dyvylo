import { CatalogPage } from './CatalogPage';
import { LocationProbe, json, mountWithRouter, stubApi } from '@test/testUtils';

const items = [
  {
    id: 'dune',
    title: 'Dune: Part Two',
    titleUk: 'Дюна: Частина друга',
    year: 2024,
    studio: 'Legendary',
    quality: '4K HDR',
    rating: 8.7,
    poster: '/dune.jpg',
    type: 'movies',
  },
  {
    id: 'dragon',
    title: 'House of the Dragon',
    titleUk: 'Дім Дракона',
    year: 2022,
    studio: 'HBO',
    quality: '4K',
    rating: 8.4,
    poster: '/dragon.jpg',
    type: 'series',
  },
];

const catalogRoutes = {
  'GET /api/titles': json({ items, total: items.length }),
};

const fetchUrls = (stub) => stub.args.map(([url]) => String(url));

describe('<CatalogPage /> page', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the loading state', () => {
    stubApi({ 'GET /api/titles': () => new Promise(() => {}) });
    mountWithRouter(<CatalogPage />);

    cy.contains('Завантаження тайтлів...').should('exist');
  });

  it('shows an API error', () => {
    stubApi({ 'GET /api/titles': json({ message: 'Каталог впав' }, 500) });
    mountWithRouter(<CatalogPage />);

    cy.contains('Не вдалося завантажити каталог').should('exist');
    cy.get('[role="alert"]').should('have.text', 'Каталог впав');
  });

  it('shows the empty state', () => {
    stubApi({ 'GET /api/titles': json({ items: [], total: 0 }) });
    mountWithRouter(<CatalogPage />);

    cy.contains('За вашим запитом нічого не знайдено').should('exist');
  });

  it('renders the media grid and the total count', () => {
    stubApi(catalogRoutes);
    mountWithRouter(<CatalogPage />);

    cy.get('[data-testid="catalog-page"]').should('exist');
    cy.get('[data-testid="media-grid"]').children().should('have.length', 2);
    cy.contains('Dune: Part Two').should('exist');
    cy.contains('House of the Dragon').should('exist');
    cy.contains('Знайдено записів:').should('contain.text', '2');
  });

  it('reads the initial category from the URL', () => {
    const api = stubApi(catalogRoutes);
    mountWithRouter(<CatalogPage />, { route: '/catalog?type=series' });

    cy.contains('button', 'Серіали')
      .invoke('attr', 'class')
      .should('match', /activeChip/);
    cy.wrap(api).should((stub) => {
      expect(fetchUrls(stub).some((url) => url.includes('type=series'))).to.be.true;
    });
  });

  it('updates the URL and refetches when a category is picked', () => {
    const api = stubApi(catalogRoutes);
    mountWithRouter(
      <>
        <CatalogPage />
        <LocationProbe />
      </>,
      { route: '/catalog' }
    );

    cy.contains('button', 'Аніме').click();
    cy.get('[data-testid="location"]').should('have.text', '/catalog?type=anime');
    cy.wrap(api).should((stub) => {
      expect(fetchUrls(stub).some((url) => url.includes('type=anime'))).to.be.true;
    });
  });

  it('removes the type parameter when "all" is picked', () => {
    stubApi(catalogRoutes);
    mountWithRouter(
      <>
        <CatalogPage />
        <LocationProbe />
      </>,
      { route: '/catalog?type=movies' }
    );

    cy.contains('button', 'Всі релізи').click();
    cy.get('[data-testid="location"]').should('have.text', '/catalog');
  });

  it('sends a debounced search query to the API', () => {
    const api = stubApi(catalogRoutes);
    mountWithRouter(<CatalogPage />);

    cy.get('input[placeholder^="Швидкий пошук"]').type('dragon');
    cy.wait(400);
    cy.wrap(api).should((stub) => {
      expect(fetchUrls(stub).some((url) => url.includes('search=dragon'))).to.be.true;
    });
  });

  it('refetches when the sort order changes', () => {
    const api = stubApi(catalogRoutes);
    mountWithRouter(<CatalogPage />);

    cy.contains('button', 'Рік').click();
    cy.wrap(api).should((stub) => {
      expect(fetchUrls(stub).some((url) => url.includes('sort=year'))).to.be.true;
    });
  });
});
