/* Funciones puras del editor de riffs. Funciona en navegador y Node. */
(function (root, factory) {
  "use strict";

  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.DiapasonRiff = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function createNote(s, fret, overrides) {
    return Object.assign(
      {
        s,
        fret,
        velocity: 0.72,
        accent: false,
        legato: false,
        staccato: false,
      },
      overrides || {},
    );
  }

  function cloneNote(note) {
    return note ? Object.assign({}, note) : null;
  }

  function cloneRiff(riff) {
    return riff.map(cloneNote);
  }

  function repeatMotif(riff, motifLength) {
    const source = cloneRiff(riff);
    if (!source.length) return source;

    const requested = Number(motifLength);
    const length = clamp(Number.isFinite(requested) ? Math.floor(requested) : 1, 1, source.length);
    const motif = source.slice(0, length);

    return source.map((_, index) => cloneNote(motif[index % length]));
  }

  function playbackForNote(note, step) {
    const rawVelocity = typeof note.velocity === "number" && Number.isFinite(note.velocity) ? note.velocity : 0.72;
    const velocity = clamp(rawVelocity * (note.accent ? 1.25 : 1), 0, 1);
    let duration = step * 0.9;

    if (note.legato) duration = step * 1.05;
    if (note.staccato) duration = Math.min(step * 0.35, 0.12);

    return { duration, velocity };
  }

  return {
    clamp,
    createNote,
    cloneNote,
    cloneRiff,
    repeatMotif,
    playbackForNote,
  };
});
