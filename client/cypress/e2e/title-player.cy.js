const createdEmails = [];

function makeUser(prefix = 'title') {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    name: `${prefix}-${stamp.slice(-6)}`,
    email: `${prefix}-${stamp}@e2e.dyvylo.test`,
    password: 'e2e-pass-123',
  };
}

function trackUser(user) {
  createdEmails.push(user.email);
  return user;
}

describe('Сторінка тайтла та плеєр (e2e)', () => {
  afterEach(() => {
    createdEmails.splice(0).forEach((email) => {
      cy.task('deleteE2eUser', email);
    });
  });

  it('показує метадані, епізоди та шлюзи ретрансляції', () => {
    cy.visit('/title/cyberpunk-edgerunners');

    cy.get('[data-testid="title-page"]').should('be.visible');
    cy.get('[data-testid="title-page"] h1').should(
      'have.text',
      'Cyberpunk: Edgerunners',
    );
    cy.contains('Кіберпанк: Ті, що біжать по краю');
    cy.contains('Технічна специфікація');
    cy.contains('Шлюз ретрансляції');

    cy.contains('Список епізодів сезону');
    cy.get(
      '[data-testid="title-page"] a[href*="/player/cyberpunk-edgerunners?episode="]',
    ).should('have.length', 4);

    cy.contains('button', 'HDRezka Cyber Edge #01');
    cy.contains('button', 'UAKino Neural Mesh #02');
    cy.contains('button', 'Eneyida Quantum CDN #03');

    cy.get('[data-testid="telemetry-card"]').should(
      'contain',
      'HDRezka Cyber Edge #01',
    );

    cy.contains('button', 'UAKino Neural Mesh #02').click();
    cy.get('[data-testid="telemetry-card"]')
      .should('contain', 'UAKino Neural Mesh #02')
      .and('contain', '22 ms');

    cy.contains('Вибір зеркала збережеться після входу.');
  });

  it('відкриває вибраний епізод у плеєрі та керує відтворенням', () => {
    cy.visit('/title/cyberpunk-edgerunners');

    cy.get(
      '[data-testid="title-page"] a[href="/player/cyberpunk-edgerunners?episode=ep-2"]',
    ).click();

    cy.location('pathname').should('eq', '/player/cyberpunk-edgerunners');
    cy.location('search').should('eq', '?episode=ep-2');

    cy.get('[data-testid="player-viewport"]')
      .should('be.visible')
      .and('contain', 'Cyberpunk: Edgerunners · S01:E02');

    cy.get('[data-testid="player-viewport"] button[title="Пауза"]').click();
    cy.get('[data-testid="player-viewport"] button[title="Відтворити"]').should(
      'exist',
    );

    cy.get('[data-testid="player-viewport"]').should('contain', '/ 25:12');

    cy.get('[data-testid="player-scrubber"]').click('center');

    cy.get('[data-testid="player-progress"]').then((element) => {
      const width = Number.parseFloat(element[0].style.width);
      expect(width).to.be.within(45, 55);
    });

    cy.get('[data-testid="player-viewport"]')
      .find('button[title="Відтворити"]')
      .click();
    cy.get('[data-testid="player-viewport"] button[title="Пауза"]').should(
      'exist',
    );
  });

  it('не показує блок епізодів для повнометражного фільму', () => {
    cy.visit('/title/blade-runner-2049');

    cy.get('[data-testid="title-page"]').should(
      'contain',
      'Blade Runner 2049',
    );
    cy.contains('Список епізодів сезону').should('not.exist');
  });

  it('просить авторизуватися перед додаванням у закладки', () => {
    cy.visit('/title/akira');

    cy.contains('button', '+ Додати в обране').click();

    cy.get('[role="alert"]')
      .should('be.visible')
      .and('contain', 'Додавати в закладки можна тільки після реєстрації');
  });

  it('додає та видаляє тайтл із закладок авторизованого користувача', () => {
    const user = trackUser(makeUser('bookmark'));

    cy.registerTestUser(user).then((session) => {
      cy.visitWithSession('/title/akira', session);

      cy.contains('button', '+ Додати в обране').click();
      cy.contains('button', '✓ Збережено в обраному').should('be.visible');

      cy.apiRequest('GET', '/bookmarks', { token: session.token }).then(
        (response) => {
          expect(response.status).to.eq(200);
          expect(response.body).to.have.length(1);
          expect(response.body[0].id).to.eq('akira');
        },
      );

      cy.reload();
      cy.contains('button', '✓ Збережено в обраному').should('be.visible');

      cy.contains('button', '✓ Збережено в обраному').click();
      cy.contains('button', '+ Додати в обране').should('be.visible');
    });
  });

  it('зберігає позицію перегляду через API прогресу', () => {
    const user = trackUser(makeUser('progress'));

    cy.registerTestUser(user).then((session) => {
      cy.intercept('PUT', '/api/player/progress').as('saveProgress');

      cy.visitWithSession('/player/akira', session);

      cy.get('[data-testid="player-viewport"]')
        .should('be.visible')
        .and('contain', '/ 2:04:00');

      cy.get('[data-testid="player-scrubber"]').click('center');

      cy.wait('@saveProgress').its('response.statusCode').should('eq', 200);

      cy.apiRequest('GET', '/player/progress/akira', {
        token: session.token,
      }).then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body.titleId).to.eq('akira');
        expect(response.body.positionSec).to.be.within(3200, 4300);
      });

      cy.get('[data-testid="player-viewport"] button[title="Пауза"]').click();
    });
  });

  it('зберігає вибраний шлюз після перезавантаження сторінки', () => {
    const user = trackUser(makeUser('mirror'));

    cy.registerTestUser(user).then((session) => {
      cy.intercept(
        'PUT',
        '/api/mirrors/blade-runner-2049/selection',
      ).as('saveMirror');

      cy.visitWithSession('/title/blade-runner-2049', session);

      cy.contains('button', 'Eneyida Quantum CDN #03').click();
      cy.wait('@saveMirror').its('response.statusCode').should('eq', 200);

      cy.reload();

      cy.get('[data-testid="telemetry-card"]').should(
        'contain',
        'Eneyida Quantum CDN #03',
      );
    });
  });

  it('показує сторінку помилки для невідомого тайтла', () => {
    cy.visit('/title/no-such-title');

    cy.contains('Тайтл не знайдено');
    cy.get('[role="alert"]').should('contain', 'Тайтл не знайдено');

    cy.contains('a', 'Повернутися до каталогу').click();
    cy.location('pathname').should('eq', '/catalog');
  });
});
