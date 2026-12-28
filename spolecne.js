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

  // text v daném jazyce; když anglický chybí, ukáže se český
  const txt = (o, pole, en) => en && o[pole + '_en'] || o[pole] || '';

  // Sekce a texty webu. Platí, dokud je majitel ve Správě nezmění, potom jsou v data/obsah.js jako "web".
  // Sekce, které majitel sám přidá, mají navíc vlastni: true; schované mají skryta: true.
  const VYCHOZI = {
    sekce: [
      { id: 'brousene', nazev: 'Facetované kameny', nazev_en: 'Faceted stones', uvod: 'Broušené kameny s původem a hmotností v karátech, od nejnovějších.', uvod_en: 'Cut stones with their origin and weight in carats, newest first.', doma: 'Naposledy přidané', doma_en: 'Latest additions', vse: 'Všechny facetované kameny', vse_en: 'All faceted stones' },
      { id: 'mikro', nazev: 'Makro a mikro', nazev_en: 'Macro and micro', uvod: 'Mikro- a makrofotografie kamenů.', uvod_en: 'Micro and macro photographs of stones.', doma: 'Mikro- a makrofotografie', doma_en: 'Micro and macro photography', vse: 'Všechny fotografie', vse_en: 'All photographs' },
      { id: 'vyrobky', nazev: 'Výrobky', nazev_en: 'Creations', uvod: 'Koruny, masky, vejce a prsteny osázené broušenými kameny.', uvod_en: 'Crowns, masks, eggs and rings set with cut stones.', doma: 'Výrobky z kamenů', doma_en: 'Creations with stones', vse: 'Všechny výrobky', vse_en: 'All creations' },
      { id: 'nabrusy', nazev: 'Nábrusy', nazev_en: 'Polished sections', uvod: 'Nábrusy hornin se zlatem a sirníky a ostatní brusy.', uvod_en: 'Polished rock sections with gold and sulphides, and other cuts.', druha: 'Ostatní brusy', druha_en: 'Other cuts' },
      { id: 'sbirka', nazev: 'Sbírka', nazev_en: 'Collection', uvod: 'Sbírkové kameny.', uvod_en: 'Collector’s stones.' },
      { id: 'videa', nazev: 'Videa', nazev_en: 'Videos', uvod: 'Kameny v pohybu.', uvod_en: 'Stones in motion.', doma: 'Videa', doma_en: 'Videos', vse: 'Všechna videa', vse_en: 'All videos' },
      { id: 'sluzby', nazev: 'Služby a kontakt', nazev_en: 'Services & contact' }
    ],
    texty: { h1: 'Broušení a focení kamenů pro radost', h1_en: 'Stones cut and captured for joy', sluzby: 'Služby', sluzby_en: 'Services', kontakt: 'Kontakt', kontakt_en: 'Contact', napis: 'Máte dotaz ke kameni nebo ke službám? Napište mi.', napis_en: 'A question about a stone or a service? Write to me.', email: 'stonehunter@seznam.cz' },
    sluzby: [
      { nazev: 'Měření indexu lomu', nazev_en: 'Refractive index measurement', popis: 'Měření indexu lomu broušených a facetovaných kamenů.', popis_en: 'Measuring the refractive index of cut and faceted stones.', cena: 'Cena na dotaz', cena_en: 'Price on request' },
      { nazev: 'Ověřování pravosti diamantů', nazev_en: 'Diamond authentication', popis: 'Ověření na principu tepelné vodivosti kamenů.', popis_en: 'Testing based on the thermal conductivity of stones.', cena: 'Cena na dotaz', cena_en: 'Price on request' }
    ]
  };
  const web = o => o.web || structuredClone(VYCHOZI);

  const zapis = o => 'window.OBSAH = ' + JSON.stringify(o).replace(/\},\{"id"/g, '},\n{"id"') + ';\n';
  const nacti = t => JSON.parse(t.replace(/^\uFEFF?\s*window\.OBSAH\s*=\s*/, '').replace(/;\s*$/, ''));

  return { esc, cislo, vyraz, preloz, nazvy, popisek, barvy, zeme, txt, web, zapis, nacti };
})();
