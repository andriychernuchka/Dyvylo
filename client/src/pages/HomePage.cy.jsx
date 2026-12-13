import { HomePage } from './HomePage';
import {
  LocationProbe,
  json,
  mountWithRouter,
  seedAuth,
  stubApi,
} from '@test/testUtils';

const titles = [
  {
    id: 'blade-runner-2049',
    title: 'Blade Runner 2049',
    titleUk: 'Той, що біжить по лезу 2049',
    synopsis: 'Офіцер К шукає зниклого Ріка Декарда.',
    year: 2017,
    studio: 'Warner Bros.',
    bitrate: '38.4 Mbps',
    rating: 8,
    poster: '/br.jpg',
    backdrop: '/br-bg.jpg',
    type: 'movies',
  },
  {
    id: 'dragon',
    title: 'House of the Dragon',
    titleUk: 'Дім Дракона',
    year: 2022,
    studio: 'HBO',
    rating: 8.4,
    poster: '/dragon.jpg',
    type: 'series',
  },
  {
    id: 'akira',
    title: 'Akira',
    titleUk: 'Акіра',
    year: 1988,
    studio: 'TMS',
    rating: 8.2,
    poster: '/akira.jpg',
    type: 'anime',
  },
];

const progress = [
  {
    titleId: 'dragon',
    episodeId: 'ep-1',
    percent: 40,
    episode: {
      id: 'ep-1',
      num: 'S01E01',
      title: 'Спадкоємці',
      duration: '58 хв',
      desc: 'Початок династії.',
    },
    title: titles[1],
  },
  {
    titleId: 'blade-runner-2049',
    percent: 0,
    title: titles[0],
  },
];

const guestRoutes = (items = titles) => ({
  'GET /api/titles': json({ items, total: items.length }),
});

describe('<HomePage /> page', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the loading state', () => {
    stubApi({ 'GET /api/titles': () => new Promise(() => {}) });
    mountWithRouter(<HomePage />);

    cy.contains('Завантаження каталогу з сервера...').should('exist');
  });

  it('shows an API error', () => {
    stubApi({ 'GET /api/titles': json({ message: 'Каталог недоступний' }, 500) });
    mountWithRouter(<HomePage />);

    cy.get('[role="alert"]').should('have.text', 'Каталог недоступний');
  });

  it('shows the empty catalog state', () => {
    stubApi(guestRoutes([]));
    mountWithRouter(<HomePage />);

    cy.contains('Каталог порожній. Додайте тайтли через API.').should('exist');
  });

  it('renders the hero, sections and guest continue-watching notice', () => {
    stubApi(guestRoutes());
    mountWithRouter(<HomePage />);

    cy.get('[data-testid="home-page"]').should('exist');
    cy.get('[data-testid="hero-spotlight"]').should('contain.text', 'Blade Runner 2049');
    cy.contains('Продовжити перегляд').should('exist');
    cy.contains('Популярні кіберпанк-серіали').should('exist');
    cy.contains('Культове кіберпанк-аніме').should('exist');
    cy.contains('Кінопрем’єри 4K HDR').should('exist');
    cy.contains('Увійдіть, щоб бачити збережений прогрес перегляду.').should('exist');
    cy.contains('Увійти →').should('exist');
    cy.contains('House of the Dragon').should('exist');
    cy.contains('Akira').should('exist');
  });

  it('falls back to the first title when the default hero is missing', () => {
    stubApi(guestRoutes(titles.slice(1)));
    mountWithRouter(<HomePage />);

    cy.get('[data-testid="hero-spotlight"]').should('contain.text', 'House of the Dragon');
  });

  it('sends guests to the auth page when they try to bookmark', () => {
    stubApi(guestRoutes());
    mountWithRouter(
      <>
        <HomePage />
        <LocationProbe />
      </>
    );

    cy.contains('button', '+ В обране').click();
    cy.get('[data-testid="location"]').should('have.text', '/auth');
  });

  it('renders continue-watching cards for authenticated users', () => {
    const user = seedAuth();
    stubApi({
      ...guestRoutes(),
      'GET /api/auth/me': json({ user }),
      'GET /api/bookmarks': json([titles[0]]),
      'GET /api/player/progress': json(progress),
    });
    mountWithRouter(<HomePage />);

    cy.contains('Всі збережені →').should('exist');
    cy.get('[data-testid="hero-spotlight"]').should('contain.text', '✓ В обраному');
    cy.contains('S01E01').should('exist');
    cy.contains('ФІЛЬМ').should('exist');
  });

  it('removes and adds the hero bookmark for authenticated users', () => {
    const user = seedAuth();
    const api = stubApi({
      ...guestRoutes(),
      'GET /api/auth/me': json({ user }),
      'GET /api/bookmarks': json([titles[0]]),
      'GET /api/player/progress': json([]),
      'DELETE /api/bookmarks/blade-runner-2049': json(undefined, 204),
      'POST /api/bookmarks': json(titles[0]),
    });
    mountWithRouter(<HomePage />);

    cy.contains('button', '✓ В обраному').click();
    cy.contains('button', '+ В обране').should('exist');
    cy.wrap(api).should((stub) => {
      expect(
        stub.args.some(
          ([url, init]) =>
            String(url).includes('/api/bookmarks/blade-runner-2049') &&
            init.method === 'DELETE'
        )
      ).to.be.true;
    });

    cy.contains('button', '+ В обране').click();
    cy.contains('button', '✓ В обраному').should('exist');
    cy.wrap(api).should((stub) => {
      expect(
        stub.args.some(
          ([url, init]) =>
            String(url).includes('/api/bookmarks') &&
            init.method === 'POST'
        )
      ).to.be.true;
    });
  });

  it('keeps the page usable when adding a bookmark fails', () => {
    const user = seedAuth();
    stubApi({
      ...guestRoutes(),
      'GET /api/auth/me': json({ user }),
      'GET /api/bookmarks': json([]),
      'GET /api/player/progress': json([]),
      'POST /api/bookmarks': json({ message: 'Не вдалося' }, 500),
    });
    mountWithRouter(<HomePage />);

    cy.contains('button', '+ В обране').click();
    cy.contains('button', '+ В обране').should('exist');
    cy.get('[data-testid="home-page"]').should('exist');
  });

  it('shows the continue-watching loading state', () => {
    const user = seedAuth();
    stubApi({
      ...guestRoutes(),
      'GET /api/auth/me': json({ user }),
      'GET /api/bookmarks': json([]),
      'GET /api/player/progress': () => new Promise(() => {}),
    });
    mountWithRouter(<HomePage />);

    cy.contains('Завантаження прогресу...').should('exist');
  });

  it('shows a continue-watching error', () => {
    const user = seedAuth();
    stubApi({
      ...guestRoutes(),
      'GET /api/auth/me': json({ user }),
      'GET /api/bookmarks': json([]),
      'GET /api/player/progress': json({ message: 'Помилка прогресу' }, 500),
    });
    mountWithRouter(<HomePage />);

    cy.get('[role="alert"]').should('have.text', 'Помилка прогресу');
  });

  it('shows an empty continue-watching state', () => {
    const user = seedAuth();
    stubApi({
      ...guestRoutes(),
      'GET /api/auth/me': json({ user }),
      'GET /api/bookmarks': json([]),
      'GET /api/player/progress': json([]),
    });
    mountWithRouter(<HomePage />);

    cy.contains('Ви ще нічого не дивилися.').should('exist');
  });
});
