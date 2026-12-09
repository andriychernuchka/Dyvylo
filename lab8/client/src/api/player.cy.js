import {
  fetchProgress,
  fetchTitleProgress,
  saveProgress,
  deleteProgress,
  saveProgressBeacon,
} from './player';
import { json, stubApi } from '@test/testUtils';

describe('api/player', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads progress with the default limit', () => {
    const api = stubApi({ 'GET /api/player/progress': json([]) });

    cy.wrap(fetchProgress()).should('deep.eq', []);
    cy.wrap(api)
      .its('firstCall.args.0')
      .should('eq', '/api/player/progress?limit=20');
  });

  it('loads progress with a custom limit', () => {
    const api = stubApi({ 'GET /api/player/progress': json([]) });

    cy.wrap(fetchProgress(5)).should('deep.eq', []);
    cy.wrap(api)
      .its('firstCall.args.0')
      .should('eq', '/api/player/progress?limit=5');
  });

  it('loads title progress without an episode', () => {
    const api = stubApi({
      'GET /api/player/progress/dune': json({ positionSec: 10 }),
    });

    cy.wrap(fetchTitleProgress('dune')).should('deep.eq', { positionSec: 10 });
    cy.wrap(api)
      .its('firstCall.args.0')
      .should('eq', '/api/player/progress/dune');
  });

  it('loads title progress for an episode', () => {
    const api = stubApi({
      'GET /api/player/progress/dune': json({ positionSec: 10 }),
    });

    cy.wrap(fetchTitleProgress('dune', 'ep 1')).should('deep.eq', {
      positionSec: 10,
    });
    cy.wrap(api)
      .its('firstCall.args.0')
      .should('eq', '/api/player/progress/dune?episodeId=ep%201');
  });

  it('saves progress', () => {
    const api = stubApi({ 'PUT /api/player/progress': json({ ok: true }) });

    cy.wrap(saveProgress({ titleId: 'dune', positionSec: 10 })).should(
      'deep.eq',
      { ok: true }
    );
    cy.wrap(api).should((stub) => {
      expect(stub.firstCall.args[1].method).to.eq('PUT');
      expect(stub.firstCall.args[1].body).to.eq(
        '{"titleId":"dune","positionSec":10}'
      );
    });
  });

  it('deletes progress', () => {
    const api = stubApi({
      'DELETE /api/player/progress/dune': json(undefined, 204),
    });

    cy.wrap(deleteProgress('dune')).should('be.null');
    cy.wrap(api).should((stub) => {
      expect(stub.firstCall.args[0]).to.eq('/api/player/progress/dune');
      expect(stub.firstCall.args[1].method).to.eq('DELETE');
    });
  });

  it('skips the beacon without a token', () => {
    const api = stubApi({});

    cy.wrap(saveProgressBeacon({ titleId: 'dune' })).should('be.null');
    cy.wrap(api).its('callCount').should('eq', 0);
  });

  it('sends a keepalive beacon with the token', () => {
    localStorage.setItem('dyvylo_token', 'jwt');
    const api = stubApi({ 'PUT /api/player/progress': json({ ok: true }) });

    cy.wrap(saveProgressBeacon({ titleId: 'dune' })).should('have.property', 'ok');
    cy.wrap(api).should((stub) => {
      const [url, init] = stub.firstCall.args;
      expect(url).to.eq('/api/player/progress');
      expect(init.method).to.eq('PUT');
      expect(init.keepalive).to.be.true;
      expect(init.headers.Authorization).to.eq('Bearer jwt');
    });
  });

  it('swallows beacon network failures', () => {
    localStorage.setItem('dyvylo_token', 'jwt');
    stubApi({ 'PUT /api/player/progress': () => ({ __networkError: true }) });

    cy.wrap(saveProgressBeacon({ titleId: 'dune' })).should('be.null');
  });
});
