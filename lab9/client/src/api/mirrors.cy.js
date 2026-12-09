import {
  fetchMirrors,
  fetchMirrorSelection,
  saveMirrorSelection,
} from './mirrors';
import { json, stubApi } from '@test/testUtils';

describe('api/mirrors', () => {
  it('loads the mirror list', () => {
    const api = stubApi({ 'GET /api/mirrors': json([{ id: 'm1' }]) });

    cy.wrap(fetchMirrors()).should('deep.eq', [{ id: 'm1' }]);
    cy.wrap(api).its('firstCall.args.0').should('eq', '/api/mirrors');
  });

  it('loads the saved selection and encodes the title id', () => {
    const api = stubApi({
      'GET /api/mirrors/dune%20two/selection': json({ mirrorId: 'm2' }),
    });

    cy.wrap(fetchMirrorSelection('dune two')).should('deep.eq', {
      mirrorId: 'm2',
    });
    cy.wrap(api)
      .its('firstCall.args.0')
      .should('eq', '/api/mirrors/dune%20two/selection');
  });

  it('saves the selection', () => {
    const api = stubApi({
      'PUT /api/mirrors/dune/selection': json({ ok: true }),
    });

    cy.wrap(saveMirrorSelection('dune', 'm2')).should('deep.eq', { ok: true });
    cy.wrap(api).should((stub) => {
      const [url, init] = stub.firstCall.args;
      expect(url).to.eq('/api/mirrors/dune/selection');
      expect(init.method).to.eq('PUT');
      expect(init.body).to.eq('{"mirrorId":"m2"}');
    });
  });
});
