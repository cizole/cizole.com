// a box. it's packed. rooms unpack what they need through window.CIZOLE_DUST.data.
(() => {
  const label = 'please do not shake the box';
  const box = [
    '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',
  ];
  try {
    let h = 2166136261;
    for (const c of label) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const next = () => {
      h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) & 255;
    };
    const bytes = Uint8Array.from(atob(box.join('')), c => c.charCodeAt(0) ^ next());
    window.CIZOLE_DUST_DATA = JSON.parse(new TextDecoder().decode(bytes));
  } catch (err) { /* it stays packed. nothing upstairs needs it. */ }
})();
