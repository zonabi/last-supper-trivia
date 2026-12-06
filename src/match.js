// Answer matching: aliases, ordinal words ("First Corinthians"), and small typos.
// Same rules as the solo game in public/index.html.

export function norm(s) {
  s = String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/^(the|st|saint|king|book of|gospel of|letter to the|epistle to the|a|an) /, "");
  s = s.replace(/^(first|1st|i) /, "1 ").replace(/^(second|2nd|ii) /, "2 ").replace(/^(third|3rd|iii) /, "3 ");
  return s.replace(/^the /, "");
}

function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

const keysOf = (ans) => [norm(ans[0]), ...ans[2].map(norm)];
const digit = (s) => (s.match(/\d/) || [""])[0];

// Returns the matching answer entry [name, tier, aliases] or null.
export function match(prompt, guess) {
  const g = norm(guess);
  if (!g) return null;
  for (const ans of prompt.a) if (keysOf(ans).includes(g)) return ans;
  let best = null, bd = 9;
  for (const ans of prompt.a) {
    for (const k of keysOf(ans)) {
      if (digit(k) !== digit(g)) continue; // 1 John is not 2 John
      const limit = k.length >= 8 ? 2 : k.length >= 5 ? 1 : 0;
      const d = lev(g, k);
      if (d <= limit && d < bd) { bd = d; best = ans; }
    }
  }
  return best;
}
