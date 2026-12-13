import {
  fetchBookmarks,
  addBookmark,
  removeBookmark,
  clearBookmarks,
} from './bookmarks';
import { json, stubApi } from '@test/testUtils';

describe('api/bookmarks', () => {
  it('loads the bookmark list', () => {
    const api = stubApi({ 'GET /api/bookmarks': json([{ id: 'dune' }]) });

    cy.wrap(fetchBookmarks()).should('deep.eq', [{ id: 'dune' }]);
    cy.wrap(api).its('firstCall.args.0').should('eq', '/api/bookmarks');
  });

  it('adds a bookmark by id string', () => {
    const api = stubApi({ 'POST /api/bookmarks': json({ id: 'dune' }) });

    cy.wrap(addBookmark('dune')).should('deep.eq', { id: 'dune' });
    cy.wrap(api).should((stub) => {
      const [url, init] = stub.firstCall.args;
      expect(url).to.eq('/api/bookmarks');
      expect(init.method).to.eq('POST');
      expect(init.body).to.eq('{"id":"dune"}');
    });
  });

  it('adds a bookmark by object', () => {
    const api = stubApi({ 'POST /api/bookmarks': json({ id: 'akira' }) });

    cy.wrap(addBookmark({ id: 'akira', title: 'Akira' })).should('deep.eq', {
      id: 'akira',
    });
    cy.wrap(api).its('firstCall.args.1.body').should('eq', '{"id":"akira"}');
  });

  it('removes a bookmark and encodes the id', () => {
    const api = stubApi({ 'DELETE /api/bookmarks/a%20b': json(undefined, 204) });

    cy.wrap(removeBookmark('a b')).should('be.null');
    cy.wrap(api).should((stub) => {
      const [url, init] = stub.firstCall.args;
      expect(url).to.eq('/api/bookmarks/a%20b');
      expect(init.method).to.eq('DELETE');
    });
  });

  it('clears the whole list', () => {
    const api = stubApi({ 'DELETE /api/bookmarks': json(undefined, 204) });

    cy.wrap(clearBookmarks()).should('be.null');
    cy.wrap(api).should((stub) => {
      expect(stub.firstCall.args[1].method).to.eq('DELETE');
    });
  });
});
