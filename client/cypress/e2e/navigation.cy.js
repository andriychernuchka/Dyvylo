describe('Навігація та сторінка 404 (e2e)', () => {
  it('показує 404 для невідомого маршруту', () => {
    cy.visit('/this/route/does-not-exist');

    cy.get('[data-testid="not-found-page"]').should('be.visible');
    cy.contains('ПОМИЛКА 404');
    cy.contains('Такої сторінки не існує');
    cy.get('[data-testid="not-found-page"]').should(
      'contain',
      '/this/route/does-not-exist',
    );

    cy.get('[data-testid="site-header"]').should('be.visible');
    cy.get('[data-testid="site-footer"]').should('be.visible');
  });

  it('повертає з 404 на головну та в каталог', () => {
    cy.visit('/missing-page');

    cy.contains('a', 'На головну').click();
    cy.location('pathname').should('eq', '/');
    cy.get('[data-testid="home-page"]').should('be.visible');

    cy.visit('/missing-page');
    cy.contains('a', 'До каталогу').click();
    cy.location('pathname').should('eq', '/catalog');
    cy.get('[data-testid="catalog-page"]').should('be.visible');
  });

  it('відкриває глибоке посилання після прямого завантаження', () => {
    cy.visit('/catalog?type=anime');

    cy.location('pathname').should('eq', '/catalog');
    cy.location('search').should('eq', '?type=anime');
    cy.get('[data-testid="media-card"]').should('have.length', 4);

    cy.reload();

    cy.get('[data-testid="media-card"]').should('have.length', 4);
  });

  it('використовує посилання у футері для фільтрації каталогу', () => {
    cy.visit('/');

    cy.get('[data-testid="site-footer"]')
      .contains('a', 'Фільми у 4K HDR')
      .click();

    cy.location('pathname').should('eq', '/catalog');
    cy.location('search').should('eq', '?type=movies');
    cy.get('[data-testid="media-card"]').should('have.length', 2);
  });

  it('підтримує навігацію кнопкою «назад» у браузері', () => {
    cy.visit('/');
    cy.get('[data-testid="site-header"]').contains('a', 'Каталог').click();
    cy.location('pathname').should('eq', '/catalog');

    cy.get('[data-testid="media-card"]').contains('Akira (1988)').click();
    cy.location('pathname').should('eq', '/title/akira');

    cy.go('back');

    cy.location('pathname').should('eq', '/catalog');
    cy.get('[data-testid="catalog-page"]').should('be.visible');
  });
});
