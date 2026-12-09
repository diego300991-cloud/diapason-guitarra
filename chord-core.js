/* Generación pura de progresiones de acordes. Compatible con navegador y Node. */
(function (root, factory) {
  "use strict";

  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.DiapasonChords = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const FLAT_NAME = { 1: "Db", 3: "Eb", 6: "Gb", 8: "Ab", 10: "Bb" };
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
  const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
  const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

  const QUALITY_SUFFIX = {
    major: "",
    minor: "m",
    diminished: "dim",
    augmented: "aug",
    major7: "maj7",
    dominant7: "7",
    minor7: "m7",
    halfdiminished7: "m7b5",
    diminished7: "dim7",
    minorMajor7: "m(maj7)",
  };

  const QUALITY_RELATIVE_PCS = {
    major: [0, 4, 7],
    minor: [0, 3, 7],
    diminished: [0, 3, 6],
    augmented: [0, 4, 8],
    major7: [0, 4, 7, 11],
    dominant7: [0, 4, 7, 10],
    minor7: [0, 3, 7, 10],
    halfdiminished7: [0, 3, 6, 10],
    diminished7: [0, 3, 6, 9],
    minorMajor7: [0, 3, 7, 11],
  };

  const QUALITY_BY_RELATIVE_PCS = {};
  Object.keys(QUALITY_RELATIVE_PCS).forEach((quality) => {
    QUALITY_BY_RELATIVE_PCS[QUALITY_RELATIVE_PCS[quality].slice().sort((a, b) => a - b).join(",")] = quality;
  });

  const TEMPLATES = {
    major: {
      pop: [0, 4, 5, 3],
      rock: [0, 3, 4, 4],
      jazz: [1, 4, 0, 5, 1, 4, 0, 0],
      cinematic: [5, 3, 0, 4],
    },
    minor: {
      pop: [0, 5, 2, 6],
      rock: [0, 3, 4, 4],
      jazz: [1, 4, 0, 4, 1, 4, 0, 0],
      cinematic: [0, 5, 2, 6],
    },
  };

  function mod12(value) {
    return ((value % 12) + 12) % 12;
  }

  function pcName(pc, preferFlat) {
    const value = mod12(pc);
    return preferFlat !== false && FLAT_NAME[value] ? FLAT_NAME[value] : NOTE_NAMES[value];
  }

  function intervalAt(intervals, index) {
    const len = intervals.length;
    const wraps = Math.floor(index / len);
    const local = ((index % len) + len) % len;
    return intervals[local] + 12 * wraps;
  }

  function keyMode(scaleId, intervals) {
    const id = String(scaleId || "");
    if (/minor|aeolian|dorian|phrygian|locrian|blues|melodic-minor|harmonic-minor/.test(id)) return "minor";
    if (id === "pent-minor") return "minor";
    if (intervals && intervals.indexOf(3) !== -1 && intervals.indexOf(4) === -1) return "minor";
    return "major";
  }

  function effectiveIntervals(intervals, mode) {
    if (intervals && intervals.length === 7) return intervals.slice();
    return (mode === "minor" ? MINOR_SCALE : MAJOR_SCALE).slice();
  }

  function diatonicChord(rootPc, intervals, degree, seventh) {
    const count = seventh ? 4 : 3;
    const len = intervals.length;
    const chordRootPc = mod12(rootPc + intervalAt(intervals, degree));
    const pcs = [];
    for (let k = 0; k < count; k++) {
      pcs.push(mod12(rootPc + intervalAt(intervals, degree + 2 * k)));
    }

    const relative = pcs.map((pc) => mod12(pc - chordRootPc)).sort((a, b) => a - b);
    const quality = QUALITY_BY_RELATIVE_PCS[relative.join(",")] || (relative[1] === 3 ? "minor" : "major");
    const suffix = QUALITY_SUFFIX[quality] || "";
    const symbol = pcName(chordRootPc) + suffix;

    let roman = ROMAN[((degree % len) + len) % len];
    const minorish = quality === "minor" || quality === "diminished" || quality === "minor7" || quality === "halfdiminished7" || quality === "diminished7" || quality === "minorMajor7";
    if (minorish) roman = roman.toLowerCase();
    if (quality === "diminished" || quality === "diminished7") roman += "°";
    if (quality === "halfdiminished7") roman += "ø";
    if (seventh) {
      if (quality === "major7") roman += "maj7";
      else if (quality === "dominant7") roman += "7";
      else if (quality === "minor7") roman += "7";
      else if (quality === "halfdiminished7") roman += "7";
      else if (quality === "diminished7") roman += "7";
      else if (quality === "minorMajor7") roman += "maj7";
    }

    return {
      rootPc: chordRootPc,
      pcs,
      symbol,
      roman,
      quality,
      degree: ((degree % len) + len) % len,
      seventh: Boolean(seventh),
      durationBars: 1,
    };
  }

  function independentChord(chordRootPc, quality, roman, degree) {
    const relativePcs = QUALITY_RELATIVE_PCS[quality];
    const pcs = relativePcs.map((interval) => mod12(chordRootPc + interval));
    return {
      rootPc: mod12(chordRootPc),
      pcs,
      symbol: pcName(chordRootPc) + (QUALITY_SUFFIX[quality] || ""),
      roman,
      quality,
      degree,
      seventh: relativePcs.length === 4,
      durationBars: 1,
    };
  }

  function bluesProgression(rootPc, mode, seventh) {
    const minor = mode === "minor";
    const tonicQuality = seventh ? (minor ? "minor7" : "dominant7") : minor ? "minor" : "major";
    const subdominantQuality = seventh ? (minor ? "minor7" : "dominant7") : minor ? "minor" : "major";
    const dominantQuality = seventh ? "dominant7" : "major";
    const tonicRoman = minor ? "i" : "I";
    const subdominantRoman = minor ? "iv" : "IV";
    const dominantRoman = minor ? "V" : "V";
    const chordRoots = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
    const romanLabels = [
      tonicRoman,
      tonicRoman,
      tonicRoman,
      tonicRoman,
      subdominantRoman,
      subdominantRoman,
      tonicRoman,
      tonicRoman,
      dominantRoman,
      subdominantRoman,
      tonicRoman,
      dominantRoman,
    ];

    return chordRoots.map((transpose, index) => {
      const isSubdominant = index === 4 || index === 5 || index === 9;
      const isDominant = index === 8 || index === 11;
      const quality = isDominant ? dominantQuality : isSubdominant ? subdominantQuality : tonicQuality;
      return independentChord(rootPc + transpose, quality, romanLabels[index], index % 7);
    });
  }

  function generateProgression(options) {
    const opts = options || {};
    const rootPc = mod12(Number(opts.rootPc) || 0);
    const style = ["pop", "rock", "blues", "jazz", "cinematic"].indexOf(opts.style) !== -1 ? opts.style : "pop";
    const seventh = Boolean(opts.seventh);
    const mode = keyMode(opts.scaleId, opts.intervals);
    const intervals = effectiveIntervals(opts.intervals, mode);

    if (style === "blues") return bluesProgression(rootPc, mode, seventh);

    const requested = Number(opts.length);
    const length = Math.max(1, Math.min(32, Number.isFinite(requested) ? Math.floor(requested) : 4));
    const templates = TEMPLATES[mode];
    const template = templates[style] || templates.pop;

    return Array.from({ length }, (_, index) => diatonicChord(rootPc, intervals, template[index % template.length], seventh));
  }

  function chordVoicing(chord, baseMidi) {
    const pcs = chord.pcs && chord.pcs.length ? chord.pcs : QUALITY_RELATIVE_PCS.major;
    const start = typeof baseMidi === "number" ? baseMidi : 48;
    const first = start + mod12(chord.rootPc);
    const voicing = [first];

    for (let i = 1; i < pcs.length; i++) {
      let candidate = voicing[i - 1] + 1;
      while (mod12(candidate) !== mod12(pcs[i])) candidate++;
      voicing.push(candidate);
    }
    return voicing;
  }

  return {
    generateProgression,
    chordVoicing,
    pcName,
    keyMode,
  };
});
