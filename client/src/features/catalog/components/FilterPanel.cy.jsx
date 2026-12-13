import React from 'react';
import { FilterPanel } from './FilterPanel';

const baseProps = {
  query: '',
  activeType: 'all',
  sortBy: 'rating',
  totalCount: 42,
};

describe('<FilterPanel /> component', () => {
  it('renders the search field, categories and total count', () => {
    cy.mount(<FilterPanel {...baseProps} />);

    cy.get('[data-testid="filter-panel"]').should('exist');
    cy.get('input[placeholder^="Швидкий пошук"]').should('exist');
    cy.contains('Знайдено записів:').should('contain.text', '42');
    cy.contains('Всі релізи').should('exist');
    cy.contains('Серіали').should('exist');
    cy.contains('Аніме').should('exist');
    cy.contains('Фільми 4K').should('exist');
  });

  it('reports query changes', () => {
    const onQueryChange = cy.stub().as('onQueryChange');

    function ControlledFilter() {
      const [query, setQuery] = React.useState('');
      return (
        <FilterPanel
          {...baseProps}
          query={query}
          onQueryChange={(value) => {
            setQuery(value);
            onQueryChange(value);
          }}
        />
      );
    }

    cy.mount(<ControlledFilter />);

    cy.get('input[placeholder^="Швидкий пошук"]').type('dragon');
    cy.get('@onQueryChange').should('have.been.calledWith', 'dragon');
    cy.get('input[placeholder^="Швидкий пошук"]').should('have.value', 'dragon');
  });

  it('reports category changes', () => {
    const onTypeChange = cy.stub().as('onTypeChange');
    cy.mount(<FilterPanel {...baseProps} onTypeChange={onTypeChange} />);

    cy.contains('button', 'Серіали').click();
    cy.get('@onTypeChange').should('have.been.calledWith', 'series');

    cy.contains('button', 'Аніме').click();
    cy.get('@onTypeChange').should('have.been.calledWith', 'anime');
  });

  it('marks the active category', () => {
    cy.mount(<FilterPanel {...baseProps} activeType="anime" />);

    cy.contains('button', 'Аніме')
      .invoke('attr', 'class')
      .should('match', /activeChip/);
    cy.contains('button', 'Серіали')
      .invoke('attr', 'class')
      .should('not.match', /activeChip/);
  });

  it('reports sorting changes and highlights the active sort', () => {
    const onSortChange = cy.stub().as('onSortChange');
    cy.mount(
      <FilterPanel {...baseProps} sortBy="year" onSortChange={onSortChange} />
    );

    cy.contains('button', 'Рік')
      .invoke('attr', 'class')
      .should('match', /primary/);
    cy.contains('button', 'Рейтинг')
      .invoke('attr', 'class')
      .should('match', /outline/);

    cy.contains('button', 'Рейтинг').click();
    cy.get('@onSortChange').should('have.been.calledWith', 'rating');

    cy.contains('button', 'Рік').click();
    cy.get('@onSortChange').should('have.been.calledWith', 'year');
  });

  it('is safe without callbacks', () => {
    cy.mount(
      <FilterPanel
        query=""
        activeType="all"
        sortBy="rating"
        totalCount={0}
      />
    );

    cy.contains('button', 'Серіали').click();
    cy.contains('button', 'Рейтинг').click();
    cy.get('input[placeholder^="Швидкий пошук"]').type('a');
  });
});
