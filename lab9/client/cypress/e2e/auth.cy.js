const createdEmails = [];

function makeUser(prefix = 'auth') {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    name: `${prefix}-${stamp.slice(-6)}`,
    email: `${prefix}-${stamp}@e2e.dyvylo.test`,
    password: 'e2e-pass-123',
  };
}

describe('Автентифікація та захищені маршрути (e2e)', () => {
  afterEach(() => {
    createdEmails.splice(0).forEach((email) => {
      cy.task('deleteE2eUser', email);
    });
  });

  it('перенаправляє гостя з /profile на сторінку входу', () => {
    cy.visit('/profile');

    cy.location('pathname').should('eq', '/auth');
    cy.contains('h2', 'Вхід у термінал');
    cy.get('[data-testid="auth-page"]').should('be.visible');
  });

  it('показує помилку для неправильних облікових даних', () => {
    cy.visit('/auth');

    cy.get('[data-testid="auth-form"] input[type="email"]').type(
      'operator@dyvylo.net',
    );
    cy.get('[data-testid="auth-form"] input[type="password"]').type('wrong-pass');
    cy.contains('button', 'Увійти в термінал').click();

    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain', 'Невірна електронна пошта або пароль');
    cy.location('pathname').should('eq', '/auth');
  });

  it('після входу повертає на сторінку, що була захищена', () => {
    cy.visit('/profile');

    cy.location('pathname').should('eq', '/auth');

    cy.get('[data-testid="auth-form"] input[type="email"]').type(
      'operator@dyvylo.net',
    );
    cy.get('[data-testid="auth-form"] input[type="password"]').type('demo');
    cy.contains('button', 'Увійти в термінал').click();

    cy.location('pathname').should('eq', '/profile');
    cy.get('[data-testid="profile-page"]').should('contain', '@nick');
    cy.get('[data-testid="site-header"]').should('contain', '@nick');
  });

  it('реєструє нового користувача через форму', () => {
    const user = makeUser('register');
    createdEmails.push(user.email);

    cy.visit('/auth');
    cy.get('[data-testid="auth-page"]')
      .contains('button', 'Реєстрація')
      .click();

    cy.contains('h2', 'Реєстрація вузла');

    cy.get('[data-testid="auth-form"]').within(() => {
      cy.get('input').eq(0).type(user.name);
      cy.get('input').eq(1).type(user.email);
      cy.get('input').eq(2).type(user.password);
    });

    cy.contains('button', 'Зареєструвати вузол').click();

    cy.location('pathname').should('eq', '/profile');
    cy.get('[data-testid="profile-page"]').should('contain', `@${user.name}`);
    cy.get('[data-testid="profile-page"]').should('contain', user.email);
    cy.get('[data-testid="site-header"]').should('contain', `@${user.name}`);
  });

  it('не дозволяє зареєструватися з наявною поштою', () => {
    const user = makeUser('duplicate');
    createdEmails.push(user.email);

    cy.registerTestUser(user);

    cy.visit('/auth');
    cy.get('[data-testid="auth-page"]')
      .contains('button', 'Реєстрація')
      .click();

    cy.get('[data-testid="auth-form"]').within(() => {
      cy.get('input').eq(0).type('duplicate-user');
      cy.get('input').eq(1).type(user.email);
      cy.get('input').eq(2).type(user.password);
    });

    cy.contains('button', 'Зареєструвати вузол').click();

    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain', 'Користувач з такою поштою вже існує');
    cy.location('pathname').should('eq', '/auth');
  });

  it('проходить повний сценарій відновлення пароля', () => {
    const user = makeUser('reset');
    const nextPassword = 'new-e2e-pass-456';
    createdEmails.push(user.email);

    cy.registerTestUser(user);

    cy.visit('/auth');
    cy.contains('button', 'Забули пароль?').click();

    cy.get('[data-testid="modal-container"]')
      .should('be.visible')
      .and('contain', 'Відновлення пароля');

    cy.get('[data-testid="modal-container"] input[type="email"]').type(user.email);
    cy.contains('button', 'Отримати токен').click();

    cy.get('[data-testid="modal-container"]').should(
      'contain',
      `Демо-токен для ${user.email}`,
    );

    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(0)
      .type(nextPassword);
    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(1)
      .type('mismatch-pass');

    cy.contains('button', 'Змінити пароль').click();

    cy.get('[data-testid="modal-container"] [role="alert"]')
      .should('be.visible')
      .and('contain', 'Пароль і підтвердження не збігаються');

    cy.get('[data-testid="modal-container"] input[type="password"]')
      .eq(1)
      .clear()
      .type(nextPassword);

    cy.contains('button', 'Змінити пароль').click();

    cy.get('[data-testid="modal-container"]').should(
      'contain',
      `Пароль для ${user.email} успішно змінено.`,
    );
    cy.contains('button', 'До входу').click();

    cy.get('[role="status"]').should(
      'contain',
      'Пароль змінено. Тепер увійдіть із новим паролем.',
    );
    cy.get('[data-testid="auth-form"] input[type="email"]').should(
      'have.value',
      user.email,
    );

    cy.get('[data-testid="auth-form"] input[type="password"]').type(nextPassword);
    cy.contains('button', 'Увійти в термінал').click();

    cy.location('pathname').should('eq', '/profile');
    cy.get('[data-testid="profile-page"]').should('contain', `@${user.name}`);
  });
});
