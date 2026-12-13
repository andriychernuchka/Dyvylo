import './e2eCommands';

// The app pulls posters from TMDB and fonts from Google. Those requests are
// unrelated to the scenarios under test, so they are answered locally to keep
// the suite fast and independent from the network.
beforeEach(() => {
  cy.intercept('https://image.tmdb.org/**', {
    statusCode: 200,
    headers: { 'content-type': 'image/png' },
    body: '',
  });

  cy.intercept('https://fonts.googleapis.com/**', {
    statusCode: 200,
    headers: { 'content-type': 'text/css' },
    body: '',
  });

  cy.intercept('https://fonts.gstatic.com/**', {
    statusCode: 200,
    headers: { 'content-type': 'font/woff2' },
    body: '',
  });
});
