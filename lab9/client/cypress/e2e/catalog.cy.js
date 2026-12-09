describe('Каталог релізів (e2e)', () => {
  it('завантажує всі тайтли з API', () => {
    cy.visit('/catalog');

    cy.get('[data-testid="catalog-page"]').should('be.visible');
    cy.contains('Каталог релізів');
    cy.contains('Знайдено записів:').should('contain', '8');
    cy.get('[data-testid="media-card"]').should('have.length', 8);

    cy.get('[data-testid="media-card"]')
      .first()
      .should('contain', 'Blade Runner 2049');
  });

  it('фільтрує за типом і синхронізує тип з URL', () => {
    cy.visit('/catalog');

    cy.get('[data-testid="media-card"]').should('have.length', 8);

    cy.contains('button', 'Аніме').click();
    cy.location('search').should('eq', '?type=anime');
    cy.get('[data-testid="media-card"]').should('have.length', 4);

    cy.contains('button', 'Фільми 4K').click();
    cy.location('search').should('eq', '?type=movies');
    cy.get('[data-testid="media-card"]').should('have.length', 2);

    cy.contains('button', 'Серіали').click();
    cy.location('search').should('eq', '?type=series');
    cy.get('[data-testid="media-card"]').should('have.length', 2);

    cy.contains('button', 'Всі релізи').click();
    cy.location('search').should('eq', '');
    cy.get('[data-testid="media-card"]').should('have.length', 8);
  });

  it('відкриває каталог одразу з фільтром із URL', () => {
    cy.visit('/catalog?type=series');

    cy.get('[data-testid="media-card"]').should('have.length', 2);
    cy.contains('Altered Carbon');
    cy.contains('Psycho-Pass');
    cy.contains('Знайдено записів:').should('contain', '2');
  });

  it('шукає тайтли з debounce і показує порожній стан', () => {
    cy.visit('/catalog');
    cy.get('[data-testid="media-card"]').should('have.length', 8);

    cy.get('input[placeholder*="Швидкий пошук"]').type('Akira');

    cy.get('[data-testid="media-card"]').should('have.length', 1);
    cy.get('[data-testid="media-card"]').should('contain', 'Akira (1988)');

    cy.get('input[placeholder*="Швидкий пошук"]').clear().type('zzzz-no-match');

    cy.contains('За вашим запитом нічого не знайдено');
    cy.get('[data-testid="media-card"]').should('have.length', 0);
  });

  it('сортує каталог за рейтингом і за роком', () => {
    cy.visit('/catalog');

    cy.get('[data-testid="media-card"]')
      .first()
      .should('contain', 'Blade Runner 2049');

    cy.contains('button', 'Рік').click();

    cy.get('[data-testid="media-card"]')
      .first()
      .should('contain', 'Cyberpunk: Edgerunners');

    cy.contains('button', 'Рейтинг').click();

    cy.get('[data-testid="media-card"]')
      .first()
      .should('contain', 'Blade Runner 2049');
  });

  it('переходить з картки каталогу на сторінку тайтла', () => {
    cy.visit('/catalog');

    cy.get('[data-testid="media-card"]').contains('Akira (1988)').click();

    cy.location('pathname').should('eq', '/title/akira');
    cy.get('[data-testid="title-page"]').should('contain', 'Akira (1988)');
  });
});
