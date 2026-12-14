// Small key-value store over localStorage, with fallbacks for sandboxes and Node.
const Store = (() => {
  const mem = {};
  const pick = () => {
    if (typeof window === 'undefined') return null;
    for (const s of ['localStorage', 'sessionStorage']) { try { const st = window[s]; st.setItem('_pt', '1'); st.removeItem('_pt'); return st; } catch {} }
    return null;
  };
  const st = pick();
  return {
    get(k, d) { try { const v = st ? st.getItem(k) : mem[k]; return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { const s = JSON.stringify(v); mem[k] = s; try { st && st.setItem(k, s); } catch {} },
    del(k) { delete mem[k]; try { st && st.removeItem(k); } catch {} },
  };
})();

// Deterministic random numbers from a string seed (used for demo data).
function hashStr(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { let s = (typeof seed === 'string' ? hashStr(seed) : seed) % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

if (typeof module === 'object') module.exports = { Store, hashStr, seeded };
