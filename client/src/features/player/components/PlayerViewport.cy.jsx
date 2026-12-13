import { PlayerViewport } from './PlayerViewport';

describe('<PlayerViewport /> component', () => {
  it('renders the default player chrome', () => {
    cy.mount(<PlayerViewport />);

    cy.get('[data-testid="player-viewport"]').should('exist');
    cy.contains('Blade Runner 2049').should('exist');
    cy.contains('4K UHD').should('exist');
    cy.contains('0:00 / 0:00').should('exist');
    cy.get('img').should('have.attr', 'alt', 'Blade Runner 2049');
    cy.get('img').invoke('attr', 'src').should('include', 'image.tmdb.org');
    cy.get('button[title="Пауза"]').should('exist');
  });

  it('renders custom title, quality, backdrop and timecodes', () => {
    cy.mount(
      <PlayerViewport
        title="Dune"
        quality="1080p"
        backdrop="/dune.jpg"
        durationSec={3725}
        initialPositionSec={65}
      />
    );

    cy.contains('Dune').should('exist');
    cy.contains('1080p').should('exist');
    cy.get('img').should('have.attr', 'src', '/dune.jpg');
    cy.contains('1:05 / 1:02:05').should('exist');
  });

  it('pauses playback and saves the current position', () => {
    const onSaveProgress = cy.stub().as('onSaveProgress');
    cy.mount(
      <PlayerViewport
        titleId="dune"
        durationSec={100}
        onSaveProgress={onSaveProgress}
      />
    );

    cy.get('button[title="Пауза"]').click();

    cy.get('button[title="Відтворити"]').should('exist');
    cy.get('@onSaveProgress').should('have.been.calledWithMatch', {
      titleId: 'dune',
      episodeId: null,
      positionSec: 0,
      durationSec: 100,
      completed: false,
    });
  });

  it('resumes playback after pausing', () => {
    cy.mount(<PlayerViewport durationSec={100} />);

    cy.get('button[title="Пауза"]').click();
    cy.get('button[title="Відтворити"]').click();
    cy.get('button[title="Пауза"]').should('exist');
  });

  it('advances the position while playing and stops at the end', () => {
    const onSaveProgress = cy.stub().as('onSaveProgress');
    cy.mount(
      <PlayerViewport
        titleId="dune"
        durationSec={2}
        onSaveProgress={onSaveProgress}
      />
    );

    cy.wait(1200);
    cy.contains('0:01 / 0:02').should('exist');

    cy.wait(1200);
    cy.get('button[title="Відтворити"]').should('exist');
    cy.get('@onSaveProgress').should(
      'have.been.calledWithMatch',
      { positionSec: 2, completed: true }
    );
  });

  it('restarts from zero when resumed after the end', () => {
    cy.mount(<PlayerViewport durationSec={2} initialPositionSec={2} />);

    cy.get('button[title="Відтворити"]').click();
    cy.contains('0:00 / 0:02').should('exist');
  });

  it('toggles mute and updates the volume', () => {
    cy.mount(<PlayerViewport durationSec={100} />);

    cy.get('button[title="Вимкнути звук"]').click();
    cy.get('button[title="Увімкнути звук"]').should('exist');

    cy.get('button[title="Увімкнути звук"]').click();
    cy.get('button[title="Вимкнути звук"]').should('exist');

    cy.get('input[type="range"]').invoke('val', '30').trigger('input');
    cy.get('input[type="range"]').should('have.value', '30');
    cy.get('button[title="Вимкнути звук"]').should('exist');
  });

  it('seeks when the scrubber is clicked', () => {
    const onSaveProgress = cy.stub().as('onSaveProgress');
    cy.mount(
      <PlayerViewport
        titleId="dune"
        durationSec={100}
        onSaveProgress={onSaveProgress}
      />
    );

    cy.get('[data-testid="player-scrubber"]').click('center');

    cy.get('@onSaveProgress').then((stub) => {
      const payload = stub.firstCall.args[0];
      expect(payload.positionSec).to.be.closeTo(50, 2);
    });
    cy.get('[data-testid="player-progress"]')
      .invoke('attr', 'style')
      .should('match', /width/);
  });

  it('ignores scrubber clicks when the duration is unknown', () => {
    const onSaveProgress = cy.stub().as('onSaveProgress');
    cy.mount(
      <PlayerViewport titleId="dune" onSaveProgress={onSaveProgress} />
    );

    cy.get('[data-testid="player-scrubber"]').click('center');
    cy.get('@onSaveProgress').should('not.have.been.called');
  });

  it('persists progress every ten seconds of playback', () => {
    const onSaveProgress = cy.stub().as('onSaveProgress');
    cy.mount(
      <PlayerViewport
        titleId="dune"
        durationSec={100}
        onSaveProgress={onSaveProgress}
      />
    );

    cy.wait(10100);
    cy.get('@onSaveProgress').should('have.been.called');
  });

  it('saves with keepalive on pagehide once playback is dirty', () => {
    const onSaveProgress = cy.stub().as('onSaveProgress');
    cy.mount(
      <PlayerViewport
        titleId="dune"
        durationSec={100}
        onSaveProgress={onSaveProgress}
      />
    );

    cy.wait(1200);
    cy.window().trigger('pagehide');

    cy.get('@onSaveProgress').should(
      'have.been.calledWithMatch',
      {},
      { keepalive: true }
    );
  });

  it('saves with keepalive when unmounted after playback', () => {
    const onSaveProgress = cy.stub().as('onSaveProgress');
    cy.mount(
      <PlayerViewport
        titleId="dune"
        durationSec={100}
        onSaveProgress={onSaveProgress}
      />
    );

    cy.wait(1200);
    cy.mount(<div data-testid="unmounted" />);

    cy.get('[data-testid="unmounted"]').should('exist');
    cy.get('@onSaveProgress').should(
      'have.been.calledWithMatch',
      {},
      { keepalive: true }
    );
  });

  it('does not save when there is no title or handler', () => {
    cy.mount(<PlayerViewport durationSec={100} />);

    cy.wait(1200);
    cy.get('[data-testid="player-viewport"]').should('exist');
  });
});
