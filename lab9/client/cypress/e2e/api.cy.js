const createdEmails = [];

function makeUser(prefix = 'api') {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    name: `${prefix}-${stamp.slice(-6)}`,
    email: `${prefix}-${stamp}@e2e.dyvylo.test`,
    password: 'e2e-pass-123',
  };
}

describe('API-контракт (e2e)', () => {
  afterEach(() => {
    createdEmails.splice(0).forEach((email) => {
      cy.task('deleteE2eUser', email);
    });
  });

  it('повідомляє health-check сервісу', () => {
    cy.apiRequest('GET', '/health').then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.deep.eq({
        status: 'ok',
        service: 'dyvylo-lab9-api',
      });
    });
  });

  it('віддає каталог з фільтрами, сортуванням і пошуком', () => {
    cy.apiRequest('GET', '/titles?limit=100').then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.total).to.eq(8);
      expect(response.body.items).to.have.length(8);
      expect(response.body.items[0].id).to.eq('blade-runner-2049');
    });

    cy.apiRequest('GET', '/titles?type=anime&sort=year&order=desc').then(
      (response) => {
        expect(response.status).to.eq(200);
        expect(response.body.total).to.eq(4);
        expect(response.body.items[0].id).to.eq('cyberpunk-edgerunners');
      },
    );

    cy.apiRequest('GET', '/titles?search=Ghost').then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.total).to.eq(1);
      expect(response.body.items[0].id).to.eq('ghost-in-the-shell');
    });
  });

  it('віддає 404 для невідомого тайтла', () => {
    cy.apiRequest('GET', '/titles/no-such-title').then((response) => {
      expect(response.status).to.eq(404);
      expect(response.body.message).to.contain('Тайтл не знайдено');
    });
  });

  it('захищає приватні ресурси від анонімних запитів', () => {
    cy.apiRequest('GET', '/bookmarks').then((response) => {
      expect(response.status).to.eq(401);
      expect(response.body.message).to.contain('Потрібна авторизація');
    });

    cy.apiRequest('PUT', '/player/progress', {
      body: { titleId: 'akira', positionSec: 10, durationSec: 7440 },
    }).then((response) => {
      expect(response.status).to.eq(401);
    });

    cy.apiRequest('GET', '/profile').then((response) => {
      expect(response.status).to.eq(401);
    });
  });

  it('проходить життєвий цикл користувача через API', () => {
    const user = makeUser('lifecycle');
    createdEmails.push(user.email);

    cy.apiRequest('POST', '/auth/register', { body: user }).then((response) => {
      expect(response.status).to.eq(201);
      expect(response.body.token).to.be.a('string');
      expect(response.body.user.email).to.eq(user.email);

      const token = response.body.token;

      cy.apiRequest('GET', '/auth/me', { token }).then((me) => {
        expect(me.status).to.eq(200);
        expect(me.body.user.email).to.eq(user.email);
      });

      cy.apiRequest('PATCH', '/profile', {
        token,
        body: { name: `${user.name}-updated` },
      }).then((profile) => {
        expect(profile.status).to.eq(200);
        expect(profile.body.name).to.eq(`${user.name}-updated`);
        expect(profile.body.stats.bookmarksCount).to.eq(0);
      });

      cy.apiRequest('POST', '/bookmarks', {
        token,
        body: { id: 'akira' },
      }).then((bookmark) => {
        expect(bookmark.status).to.eq(201);
        expect(bookmark.body.id).to.eq('akira');
      });

      cy.apiRequest('GET', '/bookmarks', { token }).then((bookmarks) => {
        expect(bookmarks.status).to.eq(200);
        expect(bookmarks.body).to.have.length(1);
      });

      cy.apiRequest('PUT', '/player/progress', {
        token,
        body: { titleId: 'akira', positionSec: 1800, durationSec: 7440 },
      }).then((progress) => {
        expect(progress.status).to.eq(200);
        expect(progress.body.positionSec).to.eq(1800);
        expect(progress.body.percent).to.be.within(20, 30);
      });

      cy.apiRequest('DELETE', '/bookmarks', { token }).then((cleared) => {
        expect(cleared.status).to.eq(204);
      });

      cy.apiRequest('GET', '/bookmarks', { token }).then((bookmarks) => {
        expect(bookmarks.body).to.deep.eq([]);
      });
    });
  });

  it('повертає помилки валідації для короткого пароля та невірного входу', () => {
    const user = makeUser('validation');
    createdEmails.push(user.email);

    cy.apiRequest('POST', '/auth/register', {
      body: { ...user, password: '123' },
    }).then((response) => {
      expect(response.status).to.eq(400);
      expect(response.body.message).to.contain('Пароль занадто короткий');
    });

    cy.apiRequest('POST', '/auth/register', { body: user }).then(() => {
      cy.apiRequest('POST', '/auth/login', {
        body: { email: user.email, password: 'wrong-password' },
      }).then((response) => {
        expect(response.status).to.eq(401);
        expect(response.body.message).to.contain(
          'Невірна електронна пошта або пароль',
        );
      });
    });
  });
});
