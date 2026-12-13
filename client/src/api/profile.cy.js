import { fetchProfile, updateProfile, changePassword } from './profile';
import { json, stubApi } from '@test/testUtils';

describe('api/profile', () => {
  it('loads the profile', () => {
    const api = stubApi({ 'GET /api/profile': json({ id: 1, name: 'nick' }) });

    cy.wrap(fetchProfile()).should('deep.eq', { id: 1, name: 'nick' });
    cy.wrap(api).its('firstCall.args.0').should('eq', '/api/profile');
  });

  it('patches the profile', () => {
    const api = stubApi({
      'PATCH /api/profile': json({ id: 1, name: 'neo' }),
    });

    cy.wrap(updateProfile({ name: 'neo' })).should('deep.eq', {
      id: 1,
      name: 'neo',
    });
    cy.wrap(api).should((stub) => {
      const [url, init] = stub.firstCall.args;
      expect(url).to.eq('/api/profile');
      expect(init.method).to.eq('PATCH');
      expect(init.body).to.eq('{"name":"neo"}');
    });
  });

  it('changes the password', () => {
    const api = stubApi({ 'PUT /api/profile/password': json({ ok: true }) });

    cy.wrap(
      changePassword({ currentPassword: 'old', newPassword: 'new' })
    ).should('deep.eq', { ok: true });
    cy.wrap(api).should((stub) => {
      expect(stub.firstCall.args[0]).to.eq('/api/profile/password');
      expect(stub.firstCall.args[1].method).to.eq('PUT');
      expect(stub.firstCall.args[1].body).to.eq(
        '{"currentPassword":"old","newPassword":"new"}'
      );
    });
  });
});
