import { Route, Routes } from 'react-router-dom';
import { TitlePage } from './TitlePage';
import { json, mountWithRouter, seedAuth, stubApi } from '@test/testUtils';

const movie = {
  id: 'dune',
  title: 'Dune: Part Two',
  titleUk: 'Дюна: Частина друга',
  type: 'movies',
  quality: '4K HDR',
  rating: 8.7,
  year: 2024,
  studio: 'Legendary',
  bitrate: '38.4 Mbps',
  duration: '2:46',
  durationSec: 9960,
  creator: 'Denis Villeneuve',
  synopsis: 'Пол Атрейдес об’єднується з фременами.',
  poster: '/dune.jpg',
  backdrop: '/dune-bg.jpg',
};

const series = {
  ...movie,
  id: 'dragon',
  title: 'House of the Dragon',
  titleUk: 'Дім Дракона',
  type: 'series',
  durationSec: 0,
};

const episodes = [
  {
    id: 'ep-1',
    num: 'S01E01',
    title: 'Спадкоємці',
    duration: '58 хв',
    desc: 'Початок династії.',
    durationSec: 3480,
    progress: 0,
  },
  {
    id: 'ep-2',
    num: 'S01E02',
    title: 'Принц-розбишака',
    duration: '60 хв',
    desc: 'Друга серія.',
    durationSec: 3600,
    progress: 25,
  },
];

const mirrors = [
  { id: 'm1', name: 'HDRezka', ping: '10 ms' },
  { id: 'm2', name: 'UAKino', ping: '20 ms' },
];

const page = (
  <Routes>
    <Route path="/title/:id" element={<TitlePage />} />
  </Routes>
);

const guestRoutes = (title = movie) => ({
  'GET /api/titles/dune': json(title),
  'GET /api/titles/dragon': json(title),
  'GET /api/mirrors': json(mirrors),
});

const authRoutes = (overrides = {}) => {
  const user = seedAuth();
  return {
    ...guestRoutes(),
    'GET /api/auth/me': json({ user }),
    'GET /api/bookmarks': json([]),
    'GET /api/mirrors/dune/selection': json({ mirrorId: 'm2' }),
    'GET /api/player/progress/dune': json({ positionSec: 0 }),
    ...overrides,
  };
};

describe('<TitlePage /> page', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the loading state', () => {
    stubApi({ 'GET /api/titles/dune': () => new Promise(() => {}) });
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('Завантаження тайтла...').should('exist');
  });

  it('shows a 404 message', () => {
    stubApi({
      'GET /api/titles/dune': json({ message: 'Тайтл не знайдено' }, 404),
      'GET /api/mirrors': json(mirrors),
    });
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('Тайтл не знайдено').should('exist');
    cy.get('[role="alert"]').should('have.text', 'Тайтл не знайдено');
  });

  it('shows a generic loading error', () => {
    stubApi({
      'GET /api/titles/dune': json({ message: 'Сервер впав' }, 500),
      'GET /api/mirrors': json(mirrors),
    });
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('Помилка завантаження').should('exist');
    cy.get('[role="alert"]').should('have.text', 'Сервер впав');
  });

  it('shows an error when the API returns no title', () => {
    stubApi({
      'GET /api/titles/dune': json(null),
      'GET /api/mirrors': json(mirrors),
    });
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('Помилка завантаження').should('exist');
    cy.contains('Сервер не повернув дані тайтла').should('exist');
  });

  it('renders a movie without the episodes section', () => {
    stubApi(guestRoutes());
    mountWithRouter(page, { route: '/title/dune' });

    cy.get('[data-testid="title-page"]').should('exist');
    cy.contains('Dune: Part Two').should('exist');
    cy.contains('Дюна: Частина друга').should('exist');
    cy.contains('4K HDR').should('exist');
    cy.contains('★ 8.7').should('exist');
    cy.contains('38.4 Mbps').should('exist');
    cy.contains('2:46').should('exist');
    cy.contains('Denis Villeneuve').should('exist');
    cy.contains('Технічна специфікація').should('exist');
    cy.contains('Шлюз ретрансляції').should('exist');
    cy.contains('HDRezka').should('exist');
    cy.contains('UAKino').should('exist');
    cy.contains('Вибір зеркала збережеться після входу.').should('exist');
    cy.contains('Список епізодів сезону').should('not.exist');
  });

  it('renders the episodes for a series', () => {
    stubApi(guestRoutes({ ...series, episodes }));
    mountWithRouter(page, { route: '/title/dragon' });

    cy.contains('Список епізодів сезону').should('exist');
    cy.contains('S01E01').should('exist');
    cy.contains('Спадкоємці').should('exist');
    cy.contains('S01E02').should('exist');
    cy.get('a[href="/player/dragon?episode=ep-1"]').should('exist');
  });

  it('shows the empty episodes message', () => {
    stubApi(guestRoutes({ ...series, episodes: [] }));
    mountWithRouter(page, { route: '/title/dragon' });

    cy.contains('Для цього тайтла епізоди ще не додані.').should('exist');
  });

  it('opens the requested episode in the player', () => {
    stubApi(guestRoutes({ ...series, episodes }));
    mountWithRouter(page, { route: '/title/dragon?episode=ep-1' });

    cy.get('[data-testid="player-viewport"]').should(
      'contain.text',
      'House of the Dragon · S01E01'
    );
    cy.contains(/0:0\d \/ 58:00/).should('exist');
  });

  it('warns guests who try to bookmark', () => {
    stubApi(guestRoutes());
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('button', '+ Додати в обране').click();
    cy.get('[role="alert"]').should(
      'have.text',
      'Додавати в закладки можна тільки після реєстрації'
    );
  });

  it('adds a title to the bookmarks', () => {
    stubApi(
      authRoutes({
        'POST /api/bookmarks': json(movie),
      })
    );
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('button', '+ Додати в обране').click();
    cy.contains('button', '✓ Збережено в обраному').should('exist');
  });

  it('removes a bookmarked title', () => {
    const api = stubApi(
      authRoutes({
        'GET /api/bookmarks': json([movie]),
        'DELETE /api/bookmarks/dune': json(undefined, 204),
      })
    );
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('button', '✓ Збережено в обраному').click();
    cy.contains('button', '+ Додати в обране').should('exist');
    cy.wrap(api).should((stub) => {
      expect(
        stub.args.some(
          ([url, init]) =>
            String(url).includes('/api/bookmarks/dune') &&
            init.method === 'DELETE'
        )
      ).to.be.true;
    });
  });

  it('shows a bookmark error', () => {
    stubApi(
      authRoutes({
        'GET /api/bookmarks': json({ message: 'Закладки недоступні' }, 500),
      })
    );
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('Закладки недоступні').should('exist');
  });

  it('shows a mirrors error', () => {
    stubApi({
      ...guestRoutes(),
      'GET /api/mirrors': json({ message: 'Шлюзи недоступні' }, 500),
    });
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('Шлюзи недоступні').should('exist');
  });

  it('selects a mirror locally for guests', () => {
    stubApi(guestRoutes());
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('button', 'UAKino').click();
    cy.contains('button', 'UAKino')
      .invoke('attr', 'style')
      .should('include', 'accent');
  });

  it('persists the mirror selection for authenticated users', () => {
    const api = stubApi(
      authRoutes({
        'PUT /api/mirrors/dune/selection': json({ ok: true }),
      })
    );
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains('button', 'UAKino').click();
    cy.wrap(api).should((stub) => {
      expect(
        stub.args.some(
          ([url, init]) =>
            String(url).includes('/api/mirrors/dune/selection') &&
            init.method === 'PUT'
        )
      ).to.be.true;
    });
  });

  it('restores the saved progress and mirror selection', () => {
    stubApi(
      authRoutes({
        'GET /api/player/progress/dune': json({ positionSec: 60 }),
      })
    );
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains(/1:0\d \/ 2:46:00/).should('exist');
    cy.contains('button', 'UAKino')
      .invoke('attr', 'style')
      .should('include', 'accent');
  });

  it('ignores a failed progress request', () => {
    stubApi(
      authRoutes({
        'GET /api/player/progress/dune': json(
          { message: 'Немає прогресу' },
          500
        ),
      })
    );
    mountWithRouter(page, { route: '/title/dune' });

    cy.contains(/0:0\d \/ 2:46:00/).should('exist');
  });
});
