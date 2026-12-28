/* Správa: nastavení webu. Sekce v nabídce, úvodní nadpis, služby a kontakt.
   Ukládá se do data/obsah.js jako "web"; výchozí podoba je ve spolecne.js. */
{
  const { esc, web } = window.S, V = window.VIDEO, $ = id => document.getElementById(id);
  const { uloz, pracuj, hlas, hladke, slug, obsah, bezi, rozepsane } = window.SPRAVA;
  let upravovana = null; // id sekce ve formuláři; null = nová
  const zmenene = new Set(); // formuláře s neuloženými změnami

  /* ---------- dvojice políček česky a anglicky ---------- */
  // [klíč, popis, povinné, víc řádků]
  const poleSekce = s => [
    ['nazev', 'Název v nabídce', true],
    ...(s?.id === 'sluzby' ? [] : [['uvod', 'Věta pod nadpisem', false, true]]),
    ...(s?.doma !== undefined ? [['doma', 'Nadpis na úvodní stránce', true], ['vse', 'Odkaz vedle něj', true]] : []),
    ...(s?.druha !== undefined ? [['druha', 'Nadpis druhé části stránky', true]] : [])
  ];
  const POLE_NADPIS = [['h1', 'Nadpis', true]];
  const POLE_KONTAKT = [['sluzby', 'Nadpis služeb', true], ['kontakt', 'Nadpis kontaktu', true], ['napis', 'Věta u kontaktu', false, true]];
  const POLE_SLUZBY = [['nazev', 'Název služby', true], ['popis', 'Popis', false, true], ['cena', 'Cena', false]];
  const jedno = (o, k, popis, dlouhe, kratke) => `<label>${popis}${dlouhe ? `<textarea data-k="${k}" rows="2">${esc(o[k])}</textarea>` : `<input data-k="${k}" value="${esc(o[k])}" autocomplete="off"${kratke ? ' maxlength="40"' : ''}>`}</label>`;
  const pary = (o, defs) => defs.map(([k, popis, , dlouhe]) => jedno(o, k, popis, dlouhe, k === 'nazev') + jedno(o, k + '_en', 'Anglicky', dlouhe, k === 'nazev')).join('');
  // přečte políčka do nového objektu; prázdná vynechá, u povinných se ozve
  const cti = (el, defs) => {
    const o = {};
    for (const [k, popis, povinne] of defs) for (const x of [k, k + '_en']) {
      const p = el.querySelector(`[data-k="${x}"]`), h = p.value.trim().replace(/\s+/g, ' ');
      if (h) o[x] = h; else if (povinne && x === k) { p.focus(); throw V.nase(`Doplňte políčko ${popis}.`); }
    }
    return o;
  };
  const prepis = (cil, zdroj, defs) => { for (const [k] of defs) for (const x of [k, k + '_en']) if (zdroj[x]) cil[x] = zdroj[x]; else if (x.endsWith('_en')) delete cil[x]; else cil[x] = ''; };

  /* ---------- ukládání ---------- */
  // zmena(web) upraví čerstvě načtené nastavení
  const zapis = async (zmena, zprava, potom, hotovo) => {
    $('nastaveni').inert = true;
    await pracuj(() => uloz(o => { const w = web(o); zmena(w, o); o.web = w; }, [], [], 'Web: ' + zprava), potom, hotovo);
    $('nastaveni').inert = false; kresliSekce();
  };
  const formular = (id, chyba, ulozit) => {
    $(id).addEventListener('input', () => zmenene.add(id));
    $(id).onsubmit = async e => {
      e.preventDefault(); if (bezi()) return;
      const ch = $(chyba); ch.textContent = '';
      try { await ulozit(); } catch (x) { if (!x.nase) throw x; ch.textContent = x.message; }
    };
  };

  /* ---------- sekce ---------- */
  const veSekci = (o, id) => { const s = id === 'nabrusy' ? ['nabrusy', 'ostatni'] : [id]; return [o.fotky.filter(f => s.includes(f.sekce)).length, o.videa.filter(v => s.includes(v.sekce)).length]; };
  const kresliSekce = () => {
    const w = web(obsah());
    $('sekce').innerHTML = w.sekce.map((s, i) => {
      const [f, v] = s.id === 'videa' ? [0, obsah().videa.length] : veSekci(obsah(), s.id), n = esc(s.nazev), id = esc(s.id);
      const stav = [s.skryta && '<strong>skrytá</strong>', f && `fotky: ${f}`, v && `videa: ${v}`, s.vlastni && !f && !v && 'prázdná, na webu se ukáže, až do ní něco přidáte'].filter(Boolean).join(' · ');
      return `<div class="radek"><div><b>${n}</b><small>${stav}</small></div><div class="akce">
        <button data-posun="${id}" data-o="-1" aria-label="${n}: posunout nahoru"${i ? '' : ' disabled'}>↑</button><button data-posun="${id}" data-o="1" aria-label="${n}: posunout dolů"${i < w.sekce.length - 1 ? '' : ' disabled'}>↓</button>
        <button data-uprav-s="${id}" aria-label="${n}: upravit">Upravit</button>${s.id === 'brousene' ? '' : `<button data-skryj="${id}" aria-label="${n}: ${s.skryta ? 'ukázat' : 'skrýt'}">${s.skryta ? 'Ukázat' : 'Skrýt'}</button>`}${s.vlastni ? `<button class="smazat" data-smaz-s="${id}" aria-label="${n}: smazat">Smazat</button>` : ''}</div></div>`;
    }).join('');
  };
  const zavriSekci = () => { $('f-sekce').hidden = true; zmenene.delete('f-sekce'); };
  const otevriSekci = id => {
    if (zmenene.has('f-sekce') && !confirm('Rozepsaná úprava sekce se zahodí. Pokračovat?')) return;
    const s = web(obsah()).sekce.find(x => x.id === id); upravovana = s ? id : null; zmenene.delete('f-sekce');
    $('sekce-nadpis').textContent = s ? 'Úprava sekce ' + s.nazev : 'Nová sekce'; $('sekce-pole').innerHTML = pary(s || {}, poleSekce(s)); $('sekce-chyba').textContent = ''; hlas('');
    $('f-sekce').hidden = false; $('f-sekce').scrollIntoView({ block: 'center' }); $('sekce-pole').querySelector('input').focus({ preventScroll: true });
  };
  // adresa sekce se tvoří z názvu a dál se nemění, ani když se sekce přejmenuje
  const novaAdresa = (w, nazev) => {
    const z = slug(nazev), obsazene = ['domu', 'ostatni', ...w.sekce.map(s => s.id)];
    if (z && !obsazene.includes(z)) return z;
    let i = 2; while (obsazene.includes(`${z || 'sekce'}-${i}`)) i++; return `${z || 'sekce'}-${i}`;
  };
  formular('f-sekce', 'sekce-chyba', async () => {
    const id = upravovana, w0 = web(obsah()), s0 = w0.sekce.find(s => s.id === id), defs = poleSekce(s0), n = cti($('sekce-pole'), defs);
    if (w0.sekce.some(s => s.id !== id && hladke(s.nazev) === hladke(n.nazev))) throw V.nase('Sekce s tímto názvem už je.');
    await zapis(w => {
      if (id) { const s = w.sekce.find(x => x.id === id); if (!s) throw V.nase('Tuhle sekci mezitím někdo smazal.'); prepis(s, n, defs); return; }
      if (w.sekce.some(s => hladke(s.nazev) === hladke(n.nazev))) return; // opakované uložení ji nezdvojí
      const s = { id: novaAdresa(w, n.nazev) }; prepis(s, n, defs); s.vlastni = true;
      const i = w.sekce.findIndex(x => x.id === 'sluzby'); w.sekce.splice(i === w.sekce.length - 1 ? i : w.sekce.length, 0, s); // kontakt zůstává poslední
    }, id ? 'úprava sekce ' + n.nazev : 'nová sekce ' + n.nazev, zavriSekci,
    id ? undefined : 'Sekce je přidaná. Vraťte se k fotkám a videím a u nových vyberte v políčku Kam patří tuto sekci.');
  });
  $('sekce').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || bezi()) return;
    const { posun, upravS, skryj, smazS, o: kam } = b.dataset, w0 = web(obsah()), n = w0.sekce.find(s => s.id === (posun || upravS || skryj || smazS))?.nazev;
    if (upravS) return otevriSekci(upravS);
    if (posun) return zapis(w => { const i = w.sekce.findIndex(s => s.id === posun), j = i + Number(kam); if (i >= 0 && w.sekce[j]) [w.sekce[i], w.sekce[j]] = [w.sekce[j], w.sekce[i]]; }, 'pořadí sekcí');
    if (skryj) {
      const skryt = !w0.sekce.find(s => s.id === skryj).skryta;
      if (skryt && !confirm(`Skrýt sekci ${n}? Návštěvníci ji na webu neuvidí. Fotky a videa zůstanou uložené a sekci můžete kdykoli znovu ukázat.`)) return;
      return zapis(w => { const s = w.sekce.find(x => x.id === skryj); if (!s) return; if (skryt) s.skryta = true; else delete s.skryta; }, (skryt ? 'skrytá sekce ' : 'znovu ukázaná sekce ') + n);
    }
    if (veSekci(obsah(), smazS).some(Boolean)) return hlas(`Sekce ${n} není prázdná. Nejdřív její fotky a videa smažte, nebo jim v úpravě změňte políčko Kam patří. Můžete ji také jen skrýt.`, 'chyba');
    if (confirm(`Opravdu smazat sekci ${n}?`)) zapis((w, o) => {
      if (veSekci(o, smazS).some(Boolean)) throw V.nase('Do sekce mezitím něco přibylo, proto zůstala.');
      w.sekce = w.sekce.filter(s => s.id !== smazS || !s.vlastni);
    }, 'smazaná sekce ' + n, () => { if (upravovana === smazS) zavriSekci(); });
  });
  $('nova-sekce').onclick = () => otevriSekci(null);
  $('sekce-zrus').onclick = zavriSekci;

  /* ---------- úvodní nadpis, služby a kontakt ---------- */
  const sluzba = s => `<fieldset class="sluzba"><div class="pole">${pary(s, POLE_SLUZBY)}</div><button type="button" class="odebrat">Odebrat službu</button></fieldset>`;
  formular('f-nadpis', 'nadpis-chyba', async () => {
    const n = cti($('nadpis-pole'), POLE_NADPIS);
    await zapis(w => prepis(w.texty, n, POLE_NADPIS), 'úvodní nadpis', () => zmenene.delete('f-nadpis'));
  });
  formular('f-kontakt', 'kontakt-chyba', async () => {
    const sluzby = [...$('sluzby-pole').children].map(el => cti(el, POLE_SLUZBY)), n = cti($('kontakt-pole'), POLE_KONTAKT), email = $('email').value.trim();
    if (!/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(email)) { $('email').focus(); throw V.nase('E-mail nevypadá správně. Zkontrolujte ho.'); }
    await zapis(w => { prepis(w.texty, n, POLE_KONTAKT); w.texty.email = email; w.sluzby = sluzby; }, 'služby a kontakt', () => zmenene.delete('f-kontakt'));
  });
  $('sluzby-pole').addEventListener('click', e => { if (e.target.matches('.odebrat')) { e.target.closest('.sluzba').remove(); zmenene.add('f-kontakt'); } });
  $('pridat-sluzbu').onclick = () => { $('sluzby-pole').insertAdjacentHTML('beforeend', sluzba({ cena: 'Cena na dotaz', cena_en: 'Price on request' })); zmenene.add('f-kontakt'); $('sluzby-pole').lastElementChild.querySelector('input').focus(); };

  /* ---------- přepínání mezi fotkami a nastavením ---------- */
  $('do-nastaveni').onclick = () => {
    if (bezi()) return;
    if (rozepsane()) return hlas('Nejdřív uložte nebo zahoďte rozepsané fotky a videa.', 'chyba');
    const w = web(obsah()); zmenene.clear(); $('f-sekce').hidden = true;
    $('nadpis-pole').innerHTML = pary(w.texty, POLE_NADPIS); $('kontakt-pole').innerHTML = pary(w.texty, POLE_KONTAKT); $('email').value = w.texty.email; $('sluzby-pole').innerHTML = w.sluzby.map(sluzba).join('');
    for (const i of ['nadpis-chyba', 'kontakt-chyba']) $(i).textContent = '';
    kresliSekce(); hlas(''); $('bezne').hidden = true; $('nastaveni').hidden = false; scrollTo(0, 0);
  };
  $('z-nastaveni').onclick = () => {
    if (bezi() || zmenene.size && !confirm('Máte neuložené změny. Opravdu odejít bez uložení?')) return;
    zmenene.clear(); hlas(''); $('nastaveni').hidden = true; $('bezne').hidden = false; scrollTo(0, 0);
  };
  window.addEventListener('beforeunload', e => { if (zmenene.size) e.preventDefault(); });
}
