const cleanupEmails = [];

function makeUser(prefix = 'profile') {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    name: `${prefix}-${stamp.slice(-6)}`,
    email: `${prefix}-${stamp}@e2e.dyvylo.test`,
    password: 'e2e-pass-123',
  };
}

describe('Особистий кабінет (e2e)', () => {
  let user;
  let session;

  beforeEach(() => {
    user = makeUser();
    cleanupEmails.push(user.email);

    cy.registerTestUser(user).then((created) => {
      session = created;

      cy.apiRequest('POST', '/bookmarks', {
        token: session.token,
        body: { id: 'akira' },
      });
      cy.apiRequest('POST', '/bookmarks', {
        token: session.token,
        body: { id: 'blade-runner-2049' },
      });
    });
  });

  afterEach(() => {
    cleanupEmails.splice(0).forEach((email) => {
      cy.task('deleteE2eUser', email);
    });
  });

  it('показує профіль, статистику та закладки', () => {
    cy.visitWithSession('/profile', session);

    cy.get('[data-testid="profile-page"]')
      .should('be.visible')
      .and('contain', `@${user.name}`)
      .and('contain', user.email);

    cy.contains('Переглянуто');
    cy.contains('В обраному');
    cy.contains('Аптайм');
    cy.get('[data-testid="profile-page"]').should('contain', '2 тайтли');

    cy.get('[data-testid="media-card"]').should('have.length', 2);
    cy.get('[data-testid="media-card"]').should('contain', 'Akira (1988)');
    cy.get('[data-testid="media-card"]').should(
      'contain',
      'Blade Runner 2049',
    );
  });

  it('видаляє один тайтл і очищує весь список закладок', () => {
    cy.visitWithSession('/profile', session);

    cy.get('[data-testid="media-card"]').should('have.length', 2);

    cy.get('button[aria-label="Видалити Akira (1988) із закладок"]').click();

    cy.get('[data-testid="media-card"]').should('have.length', 1);
    cy.get('[data-testid="profile-page"]').should('contain', '1 тайтли');
    cy.get('[data-testid="media-card"]').should(
      'not.contain',
      'Akira (1988)',
    );

    cy.contains('button', 'Очистити список').click();

    cy.contains('У вас ще немає закладок.');
    cy.get('[data-testid="media-card"]').should('have.length', 0);
    cy.get('[data-testid="profile-page"]').should('contain', '0 тайтли');
  });

  it('редагує нік та електронну пошту', () => {
    const nextName = `renamed-${Date.now().toString().slice(-6)}`;
    const nextEmail = `renamed-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}@e2e.dyvylo.test`;
    cleanupEmails.push(nextEmail);

    cy.visitWithSession('/profile', session);

    cy.contains('button', 'Редагувати профіль').click();

    cy.get('[data-testid="modal-container"]')
      .should('be.visible')
      .and('contain', 'Редагування профілю');

    cy.get('[data-testid="modal-container"] input[type="text"]')
      .clear()
      .type(nextName);
    cy.get('[data-testid="modal-container"] input[type="email"]')
      .clear()
      .type(nextEmail);

    cy.get('[data-testid="modal-container"]')
      .contains('button', 'Зберегти')
      .click();

    cy.get('[data-testid="modal-container"]').should('not.exist');
    cy.get('[role="status"]').should('contain', 'Профіль оновлено');

    cy.get('[data-testid="profile-page"]')
      .should('contain', `@${nextName}`)
      .and('contain', nextEmail);
    cy.get('[data-testid="site-header"]').should('contain', `@${nextName}`);

    cy.reload();
    cy.get('[data-testid="profile-page"]').should('contain', `@${nextName}`);
  });

  it('змінює пароль і дозволяє повторно увійти з новим паролем', () => {
    const nextPassword = 'changed-e2e-pass-789';

    cy.visitWithSession('/profile', session);

    cy.get('[data-testid="profile-page"]')
      .contains('button', 'Змінити пароль')
      .click();

    cy.get('[data-testid="modal-container"]')
      .should('be.visible')
      .and('contain', 'Зміна пароля');

    const fillPasswords = (current, next, confirm) => {
      cy.get('[data-testid="modal-container"] input[type="password"]')
        .eq(0)
        .clear()
        .type(current);
      cy.get('[data-testid="modal-container"] input[type="password"]')
        .eq(1)
        .clear()
        .type(next);
      cy.get('[data-testid="modal-container"] input[type="password"]')
        .eq(2)
        .clear()
        .type(confirm);
    };

    fillPasswords('wrong-current', nextPassword, nextPassword);
    cy.get('[data-testid="modal-container"]')
      .contains('button', 'Змінити пароль')
      .click();

    cy.get('[data-testid="modal-container"] [role="alert"]')
      .should('be.visible')
      .and('contain', 'Поточний пароль невірний');

    fillPasswords(user.password, nextPassword, 'different-pass');
    cy.get('[data-testid="modal-container"]')
      .contains('button', 'Змінити пароль')
      .click();

    cy.get('[data-testid="modal-container"] [role="alert"]')
      .should('be.visible')
      .and('contain', 'Новий пароль і підтвердження не збігаються');

    fillPasswords(user.password, nextPassword, nextPassword);
    cy.get('[data-testid="modal-container"]')
      .contains('button', 'Змінити пароль')
      .click();

    cy.get('[data-testid="modal-container"]').should('not.exist');
    cy.get('[role="status"]').should('contain', 'Пароль змінено');

    cy.get('[data-testid="site-header"]').contains('button', 'Вийти').click();
    cy.get('[data-testid="site-header"]').should(
      'contain',
      'Вхід / Реєстрація',
    );

    cy.get('[data-testid="site-header"]')
      .contains('a', 'Вхід / Реєстрація')
      .click();

    cy.get('[data-testid="auth-form"] input[type="email"]').type(user.email);
    cy.get('[data-testid="auth-form"] input[type="password"]').type(nextPassword);
    cy.contains('button', 'Увійти в термінал').click();

    cy.location('pathname').should('eq', '/profile');
    cy.get('[data-testid="profile-page"]').should('contain', `@${user.name}`);
  });
});
