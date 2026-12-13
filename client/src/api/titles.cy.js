import { fetchTitles, fetchTitle, fetchEpisodes } from './titles';
import { json, stubApi } from '@test/testUtils';

describe('api/titles', () => {
  it('loads titles without a query string', () => {
    const api = stubApi({ 'GET /api/titles': json({ items: [] }) });

    cy.wrap(fetchTitles()).should('deep.eq', { items: [] });
    cy.wrap(api).its('firstCall.args.0').should('eq', '/api/titles');
  });

  it('builds a query string and skips empty values', () => {
    const api = stubApi({ 'GET /api/titles': json({ items: [] }) });

    cy.wrap(
      fetchTitles({
        search: 'dune',
        type: 'movies',
        sort: undefined,
        order: null,
        limit: '',
        page: 2,
      })
    ).should('deep.eq', { items: [] });

    cy.wrap(api)
      .its('firstCall.args.0')
      .should('eq', '/api/titles?search=dune&type=movies&page=2');
  });

  it('encodes the title id', () => {
    const api = stubApi({ 'GET /api/titles/dune%20two': json({ id: 'dune two' }) });

    cy.wrap(fetchTitle('dune two')).should('deep.eq', { id: 'dune two' });
    cy.wrap(api).its('firstCall.args.0').should('eq', '/api/titles/dune%20two');
  });

  it('loads the episode list', () => {
    const api = stubApi({
      'GET /api/titles/dune/episodes': json([{ id: 'ep-1' }]),
    });

    cy.wrap(fetchEpisodes('dune')).should('deep.eq', [{ id: 'ep-1' }]);
    cy.wrap(api)
      .its('firstCall.args.0')
      .should('eq', '/api/titles/dune/episodes');
  });
});
