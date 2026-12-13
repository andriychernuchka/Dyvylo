import { AuthPage } from './AuthPage';
import { LocationProbe, json, mountWithRouter, stubApi } from '@test/testUtils';

const user = { id: 1, name: 'nick', email: 'nick@dyvylo.net' };

const fill = (label, value) => {
  cy.get('[data-testid="auth-form"]')
    .contains('label', label)
    .parent()
    .find('input')
    .clear()
    .type(value);
};

const submit = () => {
  cy.get('[data-testid="auth-form"] button[type="submit"]').click();
};

describe('<AuthPage /> page', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the login tab by default', () => {
    stubApi({});
    mountWithRouter(<AuthPage />);

    cy.get('[data-testid="auth-page"]').should('exist');
    cy.contains('Вхід у термінал').should('exist');
    cy.contains('Авторизація користувача платформи ДИВИЛО').should('exist');
    cy.contains('button', 'Увійти в термінал').should('exist');
  });

  it('switches to the registration tab', () => {
    stubApi({});
    mountWithRouter(<AuthPage />);

    cy.contains('button', 'Реєстрація').click();

    cy.contains('Реєстрація вузла').should('exist');
    cy.contains('label', 'Нік').should('exist');
    cy.contains('button', 'Зареєструвати вузол').should('exist');
  });

  it('logs in and navigates to the profile by default', () => {
    stubApi({ 'POST /api/auth/login': json({ token: 'jwt', user }) });
    mountWithRouter(
      <>
        <AuthPage />
        <LocationProbe />
      </>
    );

    fill('Електронна пошта', 'nick@dyvylo.net');
    fill('Пароль', 'secret123');
    submit();

    cy.get('[data-testid="location"]').should('have.text', '/profile');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('dyvylo_token')).to.eq('jwt');
    });
  });

  it('returns to the route the guard redirected from', () => {
    stubApi({ 'POST /api/auth/login': json({ token: 'jwt', user }) });
    mountWithRouter(
      <>
        <AuthPage />
        <LocationProbe />
      </>,
      { route: { pathname: '/auth', state: { from: { pathname: '/catalog' } } } }
    );

    fill('Електронна пошта', 'nick@dyvylo.net');
    fill('Пароль', 'secret123');
    submit();

    cy.get('[data-testid="location"]').should('have.text', '/catalog');
  });

  it('shows the login error and the loading label', () => {
    stubApi({
      'POST /api/auth/login': json({ message: 'Невірний пароль' }, 401),
    });
    mountWithRouter(<AuthPage />);

    fill('Електронна пошта', 'nick@dyvylo.net');
    fill('Пароль', 'wrong');
    submit();

    cy.get('[role="alert"]').should('have.text', 'Невірний пароль');
  });

  it('shows the connecting state while the request is in flight', () => {
    stubApi({ 'POST /api/auth/login': () => new Promise(() => {}) });
    mountWithRouter(<AuthPage />);

    fill('Електронна пошта', 'nick@dyvylo.net');
    fill('Пароль', 'secret123');
    submit();

    cy.contains('button', "З'єднання...").should('be.disabled');
  });

  it('registers a new user', () => {
    stubApi({ 'POST /api/auth/register': json({ token: 'jwt', user }) });
    mountWithRouter(
      <>
        <AuthPage />
        <LocationProbe />
      </>
    );

    cy.contains('button', 'Реєстрація').click();
    fill('Нік', 'nick');
    fill('Електронна пошта', 'nick@dyvylo.net');
    fill('Пароль', 'secret123');
    submit();

    cy.get('[data-testid="location"]').should('have.text', '/profile');
  });

  it('shows the registration error', () => {
    stubApi({
      'POST /api/auth/register': json({ message: 'Пошта вже зайнята' }, 409),
    });
    mountWithRouter(<AuthPage />);

    cy.contains('button', 'Реєстрація').click();
    fill('Нік', 'nick');
    fill('Електронна пошта', 'nick@dyvylo.net');
    fill('Пароль', 'secret123');
    submit();

    cy.get('[role="alert"]').should('have.text', 'Пошта вже зайнята');
  });

  it('walks through the forgot-password flow', () => {
    stubApi({
      'POST /api/auth/forgot-password': json({ resetToken: 'tok-123' }),
      'POST /api/auth/reset-password': json({ ok: true }),
    });
    mountWithRouter(<AuthPage />);

    cy.contains('button', 'Забули пароль?').click();
    cy.get('[data-testid="modal-container"]').should('exist');
    cy.contains('Відновлення пароля').should('exist');

    cy.get('[data-testid="modal-container"] input[type="email"]').type(
      'nick@dyvylo.net'
    );
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.contains('Новий пароль').should('exist');
    cy.contains('tok-123').should('exist');

    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(0)
      .type('newpass1');
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(1)
      .type('newpass1');
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.contains('Пароль для nick@dyvylo.net успішно змінено.').should('exist');
    cy.contains('button', 'До входу').click();

    cy.get('[data-testid="modal-container"]').should('not.exist');
    cy.get('[role="status"]').should(
      'have.text',
      'Пароль змінено. Тепер увійдіть із новим паролем.'
    );
  });

  it('rejects mismatched passwords in the reset step', () => {
    stubApi({
      'POST /api/auth/forgot-password': json({ resetToken: 'tok-123' }),
    });
    mountWithRouter(<AuthPage />);

    cy.contains('button', 'Забули пароль?').click();
    cy.get('[data-testid="modal-container"] input[type="email"]').type(
      'nick@dyvylo.net'
    );
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(0)
      .type('newpass1');
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(1)
      .type('different');
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.get('[data-testid="modal-container"] [role="alert"]').should(
      'have.text',
      'Пароль і підтвердження не збігаються'
    );
  });

  it('shows an error when the reset token cannot be created', () => {
    stubApi({
      'POST /api/auth/forgot-password': json(
        { message: 'Немає такого акаунта' },
        404
      ),
    });
    mountWithRouter(<AuthPage />);

    cy.contains('button', 'Забули пароль?').click();
    cy.get('[data-testid="modal-container"] input[type="email"]').type(
      'ghost@dyvylo.net'
    );
    cy.get('[data-testid="modal-container"] button[type="submit"]').click();

    cy.get('[data-testid="modal-container"] [role="alert"]').should(
      'have.text',
      'Немає такого акаунта'
    );
  });

  it('closes the forgot-password modal with cancel', () => {
    stubApi({});
    mountWithRouter(<AuthPage />);

    cy.contains('button', 'Забули пароль?').click();
    cy.get('[data-testid="modal-container"]').should('exist');

    cy.contains('button', 'Скасувати').click();
    cy.get('[data-testid="modal-container"]').should('not.exist');
  });
});
