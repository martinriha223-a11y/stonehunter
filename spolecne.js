/* Funkce společné pro web i pro stránku Správa. */
window.S = (() => {
  const D = window.SLOVNIK;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cislo = (n, en) => en ? String(n) : String(n).replace('.', ',');

  // přeloží jeden výraz: kámen, zemi nebo slovo ze slovníku
  const vyraz = s => {
    const t = s.trim();
    return D.kameny[t]?.[0] || D.zeme[t] || D.slova[t] || t;
  };
  // přeloží jednoduchý popisek typu "Měď, Borovec - detail"
  const preloz = s => s.split(/(\s[-–]\s|,\s)/).map((c, i) => i % 2 ? c : vyraz(c)).join('');

  const kamen = (k, en) => ({
    nazev: en ? vyraz(k.nazev) : k.nazev,
    puvod: k.puvod ? (en ? vyraz(k.puvod) : k.puvod) : '',
    ct: k.ct ? cislo(k.ct, en) + ' ct' : ''
  });

  // názvy kamenů na fotce; u popisku "Verdelit, Indigolit, Afganistán" vrátí oba kameny
  const nazvy = f => {
    if (f.kameny) return f.kameny.map(k => k.nazev);
    const c = (f.popis || '').split(', ');
    let n = 1; while (n < c.length && D.kameny[c[n]]) n++;
    return c.slice(0, n).map(x => x.trim());
  };

  // text popisku jedné fotky: { nazev, detail }
  const popisek = (f, en) => {
    if (f.kameny?.length) {
      const ks = f.kameny.map(k => kamen(k, en));
      const stejne = ks.every(k => k.nazev === ks[0].nazev);
      return {
        nazev: stejne ? ks[0].nazev : ks.map(k => k.nazev).join(' + '),
        detail: ks.map(k => [k.puvod, k.ct].filter(Boolean).join(', ')).filter(Boolean).join(' + ')
      };
    }
    const t = en ? (f.popis_en || preloz(f.popis || '')) : (f.popis || '');
    if (f.sekce === 'mikro') {
      const c = t.split(', '), n = en && f.popis_en ? 1 : nazvy(f).length;
      return { nazev: c.slice(0, n).join(', '), detail: c.slice(n).join(', ') };
    }
    const zav = t.match(/^(.+?)\s*\((.+)\)$/);
    if (zav) return { nazev: zav[1], detail: zav[2] };
    return { nazev: t, detail: '' };
  };

  // barvy fotky: ručně zadaná, jinak podle názvu kamene
  const barvy = f => f.barva ? [f.barva] : [...new Set((f.kameny || []).map(k => D.kameny[k.nazev]?.[1]).filter(Boolean))];

  // původ pro filtr: země, "Česko" pro domácí naleziště, null pro neznámý
  const zeme = p => {
    if (!p || p.startsWith('od ')) return null;
    const z = p.replace(/\s*\(.*\)/, '');
    return D.zeme[z] ? z : 'Česko';
  };

  const zapis = o => 'window.OBSAH = ' + JSON.stringify(o).replace(/\},\{"id"/g, '},\n{"id"') + ';\n';
  const nacti = t => JSON.parse(t.replace(/^\uFEFF?\s*window\.OBSAH\s*=\s*/, '').replace(/;\s*$/, ''));

  return { esc, cislo, vyraz, preloz, nazvy, popisek, barvy, zeme, zapis, nacti };
})();
