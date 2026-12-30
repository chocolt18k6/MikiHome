'use strict';
// Simulation runs in short steps regardless of how often the screen redraws.
// Focus uses elapsed wall time. Camera and appearance settle before skinning.
Apt.residentFrame = ({home, dress, snapshots, memories, hero, time, free, followRoom,
  camera, miki, audio, renderer}) => {
  const {life} = home;
  return (elapsed, {view, choices, season, debug}, measure) => {
    const dt = Math.min(.25, elapsed);
    home.focus.tick(Date.now(), elapsed, seconds => {
      home.advance(seconds);
      // A whole clothing change can happen while the window is minimised.
      if (life.hidden) dress(choices);
    });
    const steps = Math.max(1, Math.ceil(dt * 45));
    let travel = 0;
    for (let i = 0; i < steps; ++i) travel += home.advance(dt / steps);
    free.advance(dt);
    followRoom(dt);
    const cam = camera();
    dress(choices);
    snapshots.update(debug);
    memories.update(dt, {view:view(), cam, debug, frequency:choices.frequency, season});
    measure?.mark('life');
    const feet = miki.update(dt, travel, hero, cam);
    measure?.mark('character');
    audio.update(elapsed, hero, time.weather, cam);
    renderer.render(cam, hero, miki, feet);
    measure?.mark('render');
  };
};
