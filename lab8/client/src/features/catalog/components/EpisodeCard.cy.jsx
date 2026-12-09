import { EpisodeCard } from './EpisodeCard';
import { mountWithRouter } from '@test/testUtils';

const episode = {
  id: 'ep-1',
  num: 'S01E01',
  title: 'Пробудження',
  duration: '52 хв',
  desc: 'Перший епізод сезону.',
  progress: 40,
};

describe('<EpisodeCard /> component', () => {
  it('links to the player with the episode query', () => {
    mountWithRouter(<EpisodeCard episode={episode} mediaId="house" />);

    cy.get('a').should('have.attr', 'href', '/player/house?episode=ep-1');
  });

  it('omits the query when the episode has no id and uses the default media id', () => {
    mountWithRouter(<EpisodeCard episode={{ ...episode, id: '' }} />);

    cy.get('a').should('have.attr', 'href', '/player/house-of-the-dragon');
  });

  it('renders the episode metadata and progress bar', () => {
    mountWithRouter(<EpisodeCard episode={episode} mediaId="house" />);

    cy.contains('S01E01').should('exist');
    cy.contains('Пробудження').should('exist');
    cy.contains('52 хв').should('exist');
    cy.contains('Перший епізод сезону.').should('exist');

    cy.get('img').should('have.attr', 'alt', 'Пробудження');
    cy.get('img').invoke('attr', 'src').should('include', 'static.tvmaze.com');
  });

  it('uses a custom thumbnail', () => {
    mountWithRouter(
      <EpisodeCard episode={episode} mediaId="house" thumb="/custom.jpg" />
    );

    cy.get('img').should('have.attr', 'src', '/custom.jpg');
  });

  it('hides the progress bar when progress is zero', () => {
    mountWithRouter(
      <EpisodeCard episode={{ ...episode, progress: 0 }} mediaId="house" />
    );

    cy.get('[data-testid="episode-progress"]').should('not.exist');
  });
});
