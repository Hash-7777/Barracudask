// One list of names this repository never uses: other products and the
// tools behind the work. Read by no-names.mjs and the commit-msg hook.
// Written as patterns so the list itself reads as a rule, not a mention.
export const BARRED = [
  /hash\s*cort\s*x/i, /hash\s*cerebrum/i, /hash\s*notch/i, /hash\s*meter/i,
  /hash\s*lmg/i, /hash\s*reef/i, /hash\s*mrv/i, /hash_ui/i,
  /vibe[\s-]*cod/i, /\bclaude\s+code\b/i, /\bcopilot\b/i, /\bcursor\s+ai\b/i,
  /generated with/i, /co-authored-by/i,
];
