import { MediaCard } from './MediaCard';
import { mountWithRouter } from '@test/testUtils';

const item = {
  id: 'dune',
  title: 'Dune: Part Two',
  titleUk: 'Дюна: Частина друга',
  genre: 'Фантастика',
  year: 2024,
  studio: 'Legendary',
  quality: '4K HDR',
  rating: 8.7,
  poster: '/dune.jpg',
};

describe('<MediaCard /> component', () => {
  it('renders nothing without an item', () => {
    mountWithRouter(<MediaCard item={null} />);

    cy.get('[data-testid="media-card"]').should('not.exist');
  });

  it('renders the poster, badges and metadata', () => {
    mountWithRouter(<MediaCard item={item} />);

    cy.get('[data-testid="media-card"]')
      .should('have.attr', 'href', '/title/dune')
      .and('contain.text', 'Dune: Part Two')
      .and('contain.text', 'Дюна: Частина друга')
      .and('contain.text', '2024')
      .and('contain.text', 'Legendary');

    cy.contains('4K HDR').should('exist');
    cy.contains('★ 8.7').should('exist');
    cy.get('img').should('have.attr', 'src', '/dune.jpg');
    cy.get('img').should('have.attr', 'alt', 'Dune: Part Two');
  });

  it('falls back to the genre and the 4K quality label', () => {
    mountWithRouter(
      <MediaCard
        item={{ ...item, titleUk: undefined, quality: undefined }}
      />
    );

    cy.contains('Фантастика').should('exist');
    cy.contains('4K').should('exist');
  });

  it('renders a remove button that calls onRemove', () => {
    const onRemove = cy.stub().as('onRemove');
    mountWithRouter(<MediaCard item={item} onRemove={onRemove} />);

    cy.contains('button', 'Видалити із закладок').click();
    cy.get('@onRemove').should('have.been.calledOnce');
  });

  it('does not render the remove button without a handler', () => {
    mountWithRouter(<MediaCard item={item} />);

    cy.contains('button', 'Видалити із закладок').should('not.exist');
  });
});
