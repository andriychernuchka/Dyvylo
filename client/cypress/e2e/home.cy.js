describe('Головна сторінка (e2e)', () => {
  it('рендерить hero-блок, добірки та телеметрію для гостя', () => {
    cy.visit('/');

    cy.get('[data-testid="home-page"]').should('be.visible');

    cy.get('[data-testid="hero-spotlight"]').within(() => {
      cy.get('h1').should('have.text', 'Blade Runner 2049');
      cy.contains('Той, хто біжить по лезу 2049');
      cy.contains('button', 'Дивитися зараз');
      cy.contains('a', 'Деталі та серії');
      cy.contains('button', '+ В обране');
    });

    cy.contains('Продовжити перегляд');
    cy.contains('Популярні кіберпанк-серіали');
    cy.contains('Культове кіберпанк-аніме');
    cy.contains('Кінопрем’єри 4K HDR');
    cy.contains('НЕ СХОВИЩЕ. КОМФОРТНИЙ СТРІМІНГ-ПОСЕРЕДНИК.');

    cy.contains('Увійдіть, щоб бачити збережений прогрес перегляду.');

    cy.get('[data-testid="telemetry-card"]')
      .should('be.visible')
      .and('contain', 'Телеметрія Edge-Вузла')
      .and('contain', 'ONLINE');

    cy.get('[data-testid="site-header"]').should('contain', 'Вхід / Реєстрація');
    cy.get('[data-testid="site-footer"]').should('be.visible');
  });

  it('веде з hero-блоку на сторінку тайтла', () => {
    cy.visit('/');

    cy.get('[data-testid="hero-spotlight"]')
      .contains('a', 'Деталі та серії')
      .click();

    cy.location('pathname').should('eq', '/title/blade-runner-2049');
    cy.get('[data-testid="title-page"]').should('contain', 'Blade Runner 2049');
  });

  it('веде з hero-блоку одразу в плеєр', () => {
    cy.visit('/');

    cy.get('[data-testid="hero-spotlight"]')
      .contains('button', 'Дивитися зараз')
      .click();

    cy.location('pathname').should('eq', '/player/blade-runner-2049');
    cy.get('[data-testid="player-viewport"]').should('be.visible');
  });

  it('відправляє гостя на авторизацію під час додавання в обране', () => {
    cy.visit('/');

    cy.get('[data-testid="hero-spotlight"]')
      .contains('button', '+ В обране')
      .click();

    cy.location('pathname').should('eq', '/auth');
    cy.contains('h2', 'Вхід у термінал');
  });

  it('навігує до каталогу через шапку сайту', () => {
    cy.visit('/');

    cy.get('[data-testid="site-header"]').contains('a', 'Каталог').click();

    cy.location('pathname').should('eq', '/catalog');
    cy.get('[data-testid="catalog-page"]').should('be.visible');
  });

  it('показує сесію користувача та «Продовжити перегляд»', () => {
    cy.loginTestUser('operator@dyvylo.net', 'demo').then((session) => {
      cy.visitWithSession('/', session);

      cy.get('[data-testid="site-header"]')
        .should('contain', '@nick')
        .and('contain', 'Вийти');

      cy.get('[data-testid="hero-spotlight"]')
        .contains('button', '✓ В обраному')
        .should('be.visible');

      cy.contains('Збережений прогрес на edge-вузлі');
      cy.contains('S01:E02');
      cy.contains('ФІЛЬМ');
      cy.get('[data-testid="episode-progress"]').should('have.length', 3);
    });
  });

  it('виходить із акаунта', () => {
    cy.loginTestUser('operator@dyvylo.net', 'demo').then((session) => {
      cy.visitWithSession('/', session);

      cy.get('[data-testid="site-header"]').contains('button', 'Вийти').click();

      cy.get('[data-testid="site-header"]').should('contain', 'Вхід / Реєстрація');
      cy.window().then((window) => {
        expect(window.localStorage.getItem('dyvylo_token')).to.be.null;
        expect(window.localStorage.getItem('dyvylo_user')).to.be.null;
      });
    });
  });
});
