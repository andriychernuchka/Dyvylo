import { HeroSpotlight } from './HeroSpotlight';
import { mountWithRouter } from '@test/testUtils';

const release = {
  id: 'blade-runner-2049',
  title: 'Blade Runner 2049',
  titleUk: 'Той, що біжить по лезу 2049',
  synopsis: 'Офіцер К шукає зниклого Ріка Декарда.',
  year: 2017,
  studio: 'Warner Bros.',
  bitrate: '38.4 Mbps',
  rating: 8.0,
  poster: '/poster.jpg',
  backdrop: '/backdrop.jpg',
};

describe('<HeroSpotlight /> component', () => {
  it('renders nothing without a release', () => {
    mountWithRouter(<HeroSpotlight release={null} />);

    cy.get('[data-testid="hero-spotlight"]').should('not.exist');
  });

  it('renders the release details and navigation links', () => {
    mountWithRouter(<HeroSpotlight release={release} />);

    cy.get('[data-testid="hero-spotlight"]').should('exist');
    cy.contains('Blade Runner 2049').should('exist');
    cy.contains('Той, що біжить по лезу 2049').should('exist');
    cy.contains('Офіцер К шукає зниклого Ріка Декарда.').should('exist');
    cy.contains('2017').should('exist');
    cy.contains('Warner Bros.').should('exist');
    cy.contains('38.4 Mbps').should('exist');
    cy.contains('★ 8').should('exist');

    cy.get('a[href="/player/blade-runner-2049"]').should('exist');
    cy.get('a[href="/title/blade-runner-2049"]').should('exist');
  });

  it('falls back to the poster when there is no backdrop', () => {
    mountWithRouter(
      <HeroSpotlight release={{ ...release, backdrop: undefined }} />
    );

    cy.get('img').should('have.attr', 'src', '/poster.jpg');
  });

  it('toggles the local bookmark state', () => {
    mountWithRouter(<HeroSpotlight release={release} />);

    cy.contains('button', '+ В обране').click();
    cy.contains('button', '✓ В обраному').should('exist');

    cy.contains('button', '✓ В обраному').click();
    cy.contains('button', '+ В обране').should('exist');
  });

  it('honours the controlled bookmark state', () => {
    mountWithRouter(<HeroSpotlight release={release} isBookmarked />);

    cy.contains('button', '✓ В обраному').should('exist');
  });

  it('delegates bookmark clicks to the parent when a handler is given', () => {
    const onToggleBookmark = cy.stub().as('onToggleBookmark');
    mountWithRouter(
      <HeroSpotlight
        release={release}
        isBookmarked={false}
        onToggleBookmark={onToggleBookmark}
      />
    );

    cy.contains('button', '+ В обране').click();
    cy.get('@onToggleBookmark').should('have.been.calledOnce');
    cy.contains('button', '+ В обране').should('exist');
  });
});
