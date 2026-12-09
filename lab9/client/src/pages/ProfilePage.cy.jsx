import { ProfilePage } from './ProfilePage';
import { json, mountWithRouter, seedAuth, stubApi } from '@test/testUtils';

const profile = {
  id: 1,
  name: 'nick',
  email: 'nick@dyvylo.net',
  createdAt: '2024-01-01',
  stats: { watchedHours: 12, uptimePercent: 99.9 },
};

const bookmarks = [
  {
    id: 'dune',
    title: 'Dune: Part Two',
    titleUk: 'Дюна: Частина друга',
    year: 2024,
    studio: 'Legendary',
    quality: '4K HDR',
    rating: 8.7,
    poster: '/dune.jpg',
  },
];

const authedRoutes = (overrides = {}) => {
  const user = seedAuth();
  return {
    'GET /api/auth/me': json({ user }),
    'GET /api/profile': json(profile),
    'GET /api/bookmarks': json(bookmarks),
    ...overrides,
  };
};

const openEdit = () => cy.contains('button', 'Редагувати профіль').click();
const openPassword = () => cy.contains('button', 'Змінити пароль').click();

describe('<ProfilePage /> page', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows the loading placeholders', () => {
    stubApi(
      authedRoutes({
        'GET /api/profile': () => new Promise(() => {}),
        'GET /api/bookmarks': () => new Promise(() => {}),
      })
    );
    mountWithRouter(<ProfilePage />);

    cy.get('[data-testid="profile-page"]').should('exist');
    cy.contains('…').should('exist');
    cy.contains('Завантаження закладок...').should('exist');
  });

  it('renders the profile stats and bookmarks', () => {
    stubApi(authedRoutes());
    mountWithRouter(<ProfilePage />);

    cy.contains('@nick').should('exist');
    cy.contains('nick@dyvylo.net').should('exist');
    cy.contains('12 год').should('exist');
    cy.contains('99.9%').should('exist');
    cy.contains('1 тайтли').should('exist');
    cy.contains('Dune: Part Two').should('exist');
    cy.contains('button', 'Видалити із закладок').should('exist');
  });

  it('renders the empty bookmarks state and disables clearing', () => {
    stubApi(authedRoutes({ 'GET /api/bookmarks': json([]) }));
    mountWithRouter(<ProfilePage />);

    cy.contains('У вас ще немає закладок.').should('exist');
    cy.contains('button', 'Очистити список').should('be.disabled');
  });

  it('shows profile and bookmark errors', () => {
    stubApi(
      authedRoutes({
        'GET /api/profile': json({ message: 'Профіль недоступний' }, 500),
        'GET /api/bookmarks': json({ message: 'Закладки недоступні' }, 500),
      })
    );
    mountWithRouter(<ProfilePage />);

    cy.get('[role="alert"]').should('have.length.at.least', 2);
    cy.contains('Профіль недоступний').should('exist');
    cy.contains('Закладки недоступні').should('exist');
  });

  it('updates the profile and stores the new user', () => {
    const updated = { ...profile, name: 'neo', email: 'neo@dyvylo.net' };
    stubApi(authedRoutes({ 'PATCH /api/profile': json(updated) }));
    mountWithRouter(<ProfilePage />);

    openEdit();
    cy.get('[data-testid="modal-container"]').should('exist');
    cy.get('[data-testid="modal-container"]')
      .contains('label', 'Нік')
      .parent()
      .find('input')
      .should('have.value', 'nick')
      .clear()
      .type('neo');
    cy.get('[data-testid="modal-container"]')
      .contains('label', 'Електронна пошта')
      .parent()
      .find('input')
      .clear()
      .type('neo@dyvylo.net');
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.get('[data-testid="modal-container"]').should('not.exist');
    cy.get('[role="status"]').should('have.text', 'Профіль оновлено');
    cy.window().then((win) => {
      expect(JSON.parse(win.localStorage.getItem('dyvylo_user')).name).to.eq('neo');
    });
  });

  it('shows an error when the profile update fails', () => {
    stubApi(
      authedRoutes({
        'PATCH /api/profile': json({ message: 'Нік зайнятий' }, 409),
      })
    );
    mountWithRouter(<ProfilePage />);

    openEdit();
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.get('[data-testid="modal-container"] [role="alert"]').should(
      'have.text',
      'Нік зайнятий'
    );
  });

  it('rejects mismatched new passwords', () => {
    stubApi(authedRoutes());
    mountWithRouter(<ProfilePage />);

    openPassword();
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(0)
      .type('oldpass');
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(1)
      .type('newpass1');
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(2)
      .type('different');
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.get('[data-testid="modal-container"] [role="alert"]').should(
      'have.text',
      'Новий пароль і підтвердження не збігаються'
    );
  });

  it('changes the password', () => {
    stubApi(authedRoutes({ 'PUT /api/profile/password': json({ ok: true }) }));
    mountWithRouter(<ProfilePage />);

    openPassword();
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(0)
      .type('oldpass');
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(1)
      .type('newpass1');
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(2)
      .type('newpass1');
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.get('[data-testid="modal-container"]').should('not.exist');
    cy.get('[role="status"]').should('have.text', 'Пароль змінено');
  });

  it('shows an error when the password change fails', () => {
    stubApi(
      authedRoutes({
        'PUT /api/profile/password': json({ message: 'Невірний пароль' }, 400),
      })
    );
    mountWithRouter(<ProfilePage />);

    openPassword();
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(0)
      .type('oldpass');
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(1)
      .type('newpass1');
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(2)
      .type('newpass1');
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.get('[data-testid="modal-container"] [role="alert"]').should(
      'have.text',
      'Невірний пароль'
    );
  });

  it('removes a single bookmark', () => {
    const api = stubApi(
      authedRoutes({ 'DELETE /api/bookmarks/dune': json(undefined, 204) })
    );
    mountWithRouter(<ProfilePage />);

    cy.contains('button', 'Видалити із закладок').click();
    cy.contains('У вас ще немає закладок.').should('exist');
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

  it('clears the whole bookmark list', () => {
    stubApi(authedRoutes({ 'DELETE /api/bookmarks': json(undefined, 204) }));
    mountWithRouter(<ProfilePage />);

    cy.contains('button', 'Очистити список').click();
    cy.contains('У вас ще немає закладок.').should('exist');
  });

  it('shows a bookmark removal error', () => {
    stubApi(
      authedRoutes({
        'DELETE /api/bookmarks/dune': json({ message: 'Не вдалося видалити' }, 500),
      })
    );
    mountWithRouter(<ProfilePage />);

    cy.contains('button', 'Видалити із закладок').click();
    cy.contains('Не вдалося видалити').should('exist');
  });

  it('falls back to the authenticated user in the edit form', () => {
    const user = seedAuth({ id: 1, name: 'authNick', email: 'auth@dyvylo.net' });
    stubApi({
      'GET /api/auth/me': json({ user }),
      'GET /api/profile': json({ message: 'Немає профілю' }, 500),
      'GET /api/bookmarks': json([]),
    });
    mountWithRouter(<ProfilePage />);

    openEdit();
    cy.get('[data-testid="modal-container"]')
      .contains('label', 'Нік')
      .parent()
      .find('input')
      .should('have.value', 'authNick');
  });
});
