import { TelemetryCard } from './TelemetryCard';

describe('<TelemetryCard /> component', () => {
  it('renders the default telemetry values', () => {
    cy.mount(<TelemetryCard />);

    cy.get('[data-testid="telemetry-card"]').should('exist');
    cy.contains('Телеметрія Edge-Вузла').should('exist');
    cy.contains('ONLINE').should('exist');
    cy.contains('UA-KYIV-MIRROR-01').should('exist');
    cy.contains('38.4 Mbps').should('exist');
    cy.contains('18.2 ms').should('exist');
    cy.contains('45.0 s · 59.94fps').should('exist');
  });

  it('renders custom telemetry values', () => {
    cy.mount(
      <TelemetryCard
        node="UA-LVIV-02"
        bitrate="20 Mbps"
        latency="9 ms"
        buffer="12 s"
        fps="60"
      />
    );

    cy.contains('UA-LVIV-02').should('exist');
    cy.contains('20 Mbps').should('exist');
    cy.contains('9 ms').should('exist');
    cy.contains('12 s · 60fps').should('exist');
  });
});
