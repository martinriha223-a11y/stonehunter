{
  const { esc, vyraz, nazvy, popisek, barvy, zeme } = window.S;
  const D = window.SLOVNIK, O = window.OBSAH, $ = id => document.getElementById(id);
  const EMAIL = 'stonehunter@seznam.cz';

  const T = {
    cs: {
      nav: { brousene: 'Facetované kameny', mikro: 'Makro a mikro', vyrobky: 'Výrobky', nabrusy: 'Nábrusy', sbirka: 'Sbírka', videa: 'Videa', sluzby: 'Služby a kontakt' },
      h1: 'Broušení a focení kamenů pro radost',
      uvod: {
        brousene: 'Broušené kameny s původem a hmotností v karátech, od nejnovějších.',
        mikro: 'Mikro- a makrofotografie kamenů.', vyrobky: 'Koruny, masky, vejce a prsteny osázené broušenými kameny.',
        nabrusy: 'Nábrusy hornin se zlatem a sirníky a ostatní brusy.', sbirka: 'Sbírkové kameny.', videa: 'Kameny v pohybu.' },
      nejnovejsi: 'Naposledy přidané', vsechny: 'Všechny facetované kameny', vyrobkyH: 'Výrobky z kamenů', vyrobkyV: 'Všechny výrobky',
      mikroH: 'Mikro- a makrofotografie', mikroV: 'Všechny fotografie', videaV: 'Všechna videa', ostatni: 'Ostatní brusy',
      vse: 'Vše', kamen: 'Kámen', puvod: 'Původ', rok: 'Rok', razeni: 'Řazení', nejnov: 'Nejnovější', nejstar: 'Nejstarší', nejtez: 'Nejtěžší', nejleh: 'Nejlehčí',
      cesko: 'Česko', neznamy: 'Původ neuveden', zrus: 'Zrušit filtry', nic: 'Takový kámen tu zatím není.',
      foto: n => n === 1 ? '1 fotka' : n > 1 && n < 5 ? n + ' fotky' : n + ' fotek',
      sluzby: 'Služby', kontakt: 'Kontakt', napis: 'Máte dotaz ke kameni nebo ke službám? Napište mi.', cena: 'Cena na dotaz',
      s1: 'Měření indexu lomu', s1p: 'Měření indexu lomu broušených a facetovaných kamenů.', s2: 'Ověřování pravosti diamantů', s2p: 'Ověření na principu tepelné vodivosti kamenů.',
      prehraj: 'Přehrát video', ytb: 'Videa z YouTube se načtou až po kliknutí.', sprava: 'Správa webu', jazyk: 'English', zpet: 'Předchozí', dal: 'Další', zavri: 'Zavřít'
    },
    en: {
      nav: { brousene: 'Faceted stones', mikro: 'Macro and micro', vyrobky: 'Creations', nabrusy: 'Polished sections', sbirka: 'Collection', videa: 'Videos', sluzby: 'Services & contact' },
      h1: 'Stones cut and captured for joy',
      uvod: {
        brousene: 'Cut stones with their origin and weight in carats, newest first.',
        mikro: 'Micro and macro photographs of stones.', vyrobky: 'Crowns, masks, eggs and rings set with cut stones.',
        nabrusy: 'Polished rock sections with gold and sulphides, and other cuts.', sbirka: 'Collector’s stones.', videa: 'Stones in motion.' },
      nejnovejsi: 'Latest additions', vsechny: 'All faceted stones', vyrobkyH: 'Creations with stones', vyrobkyV: 'All creations',
      mikroH: 'Micro and macro photography', mikroV: 'All photographs', videaV: 'All videos', ostatni: 'Other cuts',
      vse: 'All', kamen: 'Stone', puvod: 'Origin', rok: 'Year', razeni: 'Sort by', nejnov: 'Newest', nejstar: 'Oldest', nejtez: 'Heaviest', nejleh: 'Lightest',
      cesko: 'Czechia', neznamy: 'Origin not stated', zrus: 'Clear filters', nic: 'No such stone here yet.',
      foto: n => n === 1 ? '1 photo' : n + ' photos',
      sluzby: 'Services', kontakt: 'Contact', napis: 'A question about a stone or a service? Write to me.', cena: 'Price on request',
      s1: 'Refractive index measurement', s1p: 'Measuring the refractive index of cut and faceted stones.', s2: 'Diamond authentication', s2p: 'Testing based on the thermal conductivity of stones.',
      prehraj: 'Play video', ytb: 'YouTube videos load only after you click.', sprava: 'Manage site', jazyk: 'Česky', zpet: 'Previous', dal: 'Next', zavri: 'Close'
    }
  };

  let jazyk = 'cs';
  try { jazyk = localStorage.getItem('jazyk') || 'cs'; } catch {}
  let t = T[jazyk], en = jazyk === 'en';
  const prazdny = () => ({ barva: '', kamen: '', puvod: '', rok: '', razeni: 'nejnov' });
  let filtr = prazdny(), stranka = null, seznam = [], otevrenoOdsud = false;

  // text v obou jazycích zabírá stejné místo, rozvržení se proto přepnutím nepohne
  const dvoji = f => `<span class="dvoji" data-druhy="${esc(f(T[en ? 'cs' : 'en'], !en))}"><span>${esc(f(t, en))}</span></span>`;

  const zSekce = (...s) => O.fotky.filter(f => s.includes(f.sekce));
  // novější rok dřív; uvnitř roku pořadí v datech (nové se přidávají na začátek)
  const brousene = () => zSekce('brousene').sort((a, b) => (b.rok || 0) - (a.rok || 0));
  const vaha = f => Math.max(0, ...(f.kameny || []).map(k => k.ct || 0));
  const alt = f => { const p = popisek(f, en); return [p.nazev, p.detail].filter(Boolean).join(', '); };

  const karta = (f, str) => {
    const p = popisek(f, en);
    return `<a class="karta" href="#/${str}/${encodeURIComponent(f.id)}"><span class="ram"><img src="foto/nahled/${esc(f.foto)}" alt="${esc(alt(f))}" loading="lazy" decoding="async"></span><b>${esc(p.nazev)}</b>${p.detail ? `<small>${esc(p.detail)}</small>` : ''}</a>`;
  };
  const mriz = (fs, str, tr = '') => `<div class="mriz ${tr}">${fs.map(f => karta(f, str)).join('')}</div>`;
  const video = v => `<div class="video"><button class="okno" data-video="${esc(v.id)}"${v.soubor ? ` data-soubor="${esc(v.soubor)}"` : ''} aria-label="${esc(t.prehraj + ': ' + (en && v.nazev_en || v.nazev))}"><img src="foto/video/${esc(v.id)}.jpg"${v.soubor ? '' : ` data-yt="${esc(v.id)}"`} alt="" loading="lazy"><svg viewBox="0 0 72 72"><path fill="#1a191ce0" d="M22 0h28l22 22v28L50 72H22L0 50V22z"/><path fill="#8fd8dc" d="M28 21v30l25-15z"/></svg></button><b>${esc(en && v.nazev_en || v.nazev)}</b>${v.nazev === T.cs.nav[v.sekce] ? '' : `<small>${esc(t.nav[v.sekce] || '')}</small>`}</div>`;

  const sluzby = () => `<section class="pas deska"><div class="dva"><div><h2>${t.sluzby}</h2><ul class="sluzby"><li><h3>${t.s1}</h3><p>${t.s1p}</p><strong>${t.cena}</strong></li><li><h3>${t.s2}</h3><p>${t.s2p}</p><strong>${t.cena}</strong></li></ul></div><div><h2>${t.kontakt}</h2><p class="uvodnik">${t.napis}</p><a class="mail" href="mailto:${EMAIL}">${EMAIL}</a></div></div></section>`;

  const domu = () => {
    const dila = ['koruna-svatovaclavska', 'fab-vejce-1-a', 'maska', 'maska-kameny', 'koruna-kralovska'].map(id => O.fotky.find(f => f.id === id)).filter(Boolean);
    const mik = ['paraiba-afganistan-20240201-1', 'elbait-pakistan-20240201-2', 'opal-mexico', 'med-meritko-2a', 'topaz-muskovit-pakistan-20240201', 'elbait-afganistan-20240201-4', 'borovec-malachit-druza-1', 'apatit-maroko-20240201'].map(id => O.fotky.find(f => f.id === id)).filter(Boolean);
    return `<section class="uvod"><div class="spektrum"><h1>${dvoji(x => x.h1)}</h1>${Object.entries(D.barvy).map(([k, b]) => `<a href="#/brousene?barva=${k}"><img src="foto/uvod/${k}.jpg" alt=""><span>${b[en ? 1 : 0]}</span></a>`).join('')}</div></section>
    <section class="pas deska"><div class="radek"><h2>${t.nejnovejsi}</h2><a class="vic" href="#/brousene">${t.vsechny}</a></div>${mriz(brousene().slice(0, 8), 'brousene', 'ctyri')}</section>
    <section class="pas"><div class="radek"><h2>${t.vyrobkyH}</h2><a class="vic" href="#/vyrobky">${t.vyrobkyV}</a></div><div class="dilo">${dila.map(f => karta(f, 'vyrobky').replace(/<small>.*<\/small>/, '')).join('')}</div></section>
    <section class="pas deska"><div class="radek"><h2>${t.mikroH}</h2><a class="vic" href="#/mikro">${t.mikroV}</a></div>${mriz(mik, 'mikro', 'vysoka ctyri')}</section>
    <section class="pas"><div class="radek"><h2>${t.nav.videa}</h2><a class="vic" href="#/videa">${t.videaV}</a></div><div class="videa">${O.videa.filter(v => !/^Video/.test(v.nazev)).slice(0, 3).map(video).join('')}</div></section>${sluzby()}`;
  };

  const moznosti = (arr, akt, popis = x => x) => `<option value="">${t.vse}</option>` + arr.map(x => `<option value="${esc(x)}"${String(x) === String(akt) ? ' selected' : ''}>${esc(popis(x))}</option>`).join('');
  const razeno = (a, p) => [...new Set(a)].sort((x, y) => p(x).localeCompare(p(y), jazyk));
  const puvodPopis = z => z === 'Česko' ? t.cesko : z === '?' ? t.neznamy : en ? vyraz(z) : z;

  const filtry = (vse, plne) => {
    const v = (id, popis, obsah) => `<label>${popis}<select id="f-${id}" data-f="${id}">${obsah}</select></label>`;
    const kam = razeno(vse.flatMap(nazvy), x => en ? vyraz(x) : x);
    let h = '';
    if (plne) h += `<div class="barvy">${Object.entries(D.barvy).map(([k, b]) => `<button data-barva="${k}" aria-pressed="${filtr.barva === k}"><i style="--b:${b[2]}"></i>${dvoji((x, e) => b[e ? 1 : 0])}</button>`).join('')}</div>`;
    h += '<div class="vybery">' + v('kamen', t.kamen, moznosti(kam, filtr.kamen, x => en ? vyraz(x) : x));
    if (plne) {
      h += v('puvod', t.puvod, moznosti(razeno(vse.flatMap(f => f.kameny.map(k => zeme(k.puvod) || '?')), puvodPopis), filtr.puvod, puvodPopis));
      h += v('rok', t.rok, moznosti([...new Set(vse.map(f => f.rok))].sort((a, b) => b - a), filtr.rok));
      h += v('razeni', t.razeni, ['nejnov', 'nejstar', 'nejtez', 'nejleh'].map(r => `<option value="${r}"${filtr.razeni === r ? ' selected' : ''}>${t[r]}</option>`).join(''));
    }
    return `<div class="filtry">${h}</div></div><p class="pocet" id="pocet" aria-live="polite"></p>`;
  };

  const vyber = () => {
    let fs = stranka === 'brousene' ? brousene() : zSekce('mikro');
    // kámen, původ i barva se musí sejít u téhož kamene na fotce
    fs = fs.filter(f => (!filtr.rok || String(f.rok) === filtr.rok) && (!filtr.barva || barvy(f).includes(filtr.barva)) &&
      (f.kameny ? f.kameny.some(k => (!filtr.kamen || k.nazev === filtr.kamen) && (!filtr.puvod || (zeme(k.puvod) || '?') === filtr.puvod)) : !filtr.kamen || nazvy(f).includes(filtr.kamen)));
    if (filtr.razeni === 'nejstar') fs.reverse();
    if (filtr.razeni === 'nejtez') fs.sort((a, b) => vaha(b) - vaha(a));
    if (filtr.razeni === 'nejleh') fs.sort((a, b) => vaha(a) - vaha(b));
    return fs;
  };
  // filtry drží adresa, takže je zachová i tlačítko Zpět
  const dotaz = f => { const q = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && !(k === 'razeni' && v === 'nejnov'))).toString(); return q ? '?' + q : ''; };
  const zmena = () => { history.replaceState(null, '', '#/' + stranka + dotaz(filtr)); obnov(); };
  const obnov = () => {
    seznam = vyber();
    const akt = filtr.barva || filtr.kamen || filtr.puvod || filtr.rok;
    $('pocet').innerHTML = `<span>${t.foto(seznam.length)}</span>${akt ? `<button id="zrus">${t.zrus}</button>` : ''}`;
    $('vysledek').innerHTML = seznam.length ? mriz(seznam, stranka, stranka === 'mikro' ? 'vysoka' : '') : `<p>${t.nic}</p>`;
    document.querySelectorAll('[data-barva]').forEach(b => b.setAttribute('aria-pressed', b.dataset.barva === filtr.barva));
    document.querySelectorAll('[data-f]').forEach(s => { s.value = filtr[s.dataset.f]; });
  };

  const vykresli = str => {
    const hl = `<div class="hlavicka"><h1>${t.nav[str] || ''}</h1><p class="uvodnik">${t.uvod[str] || ''}</p></div>`;
    let h;
    if (str === 'brousene' || str === 'mikro') h = `<section class="pas">${hl}${filtry(str === 'mikro' ? zSekce('mikro') : brousene(), str === 'brousene')}<div id="vysledek"></div></section>`;
    else if (str === 'vyrobky') { seznam = zSekce('vyrobky'); h = `<section class="pas">${hl}${mriz(seznam, str, 'velka')}</section>`; }
    else if (str === 'nabrusy') { seznam = zSekce('nabrusy', 'ostatni'); h = `<section class="pas">${hl}${mriz(zSekce('nabrusy'), str, 'velka')}<h2 class="mezi">${t.ostatni}</h2>${mriz(zSekce('ostatni'), str, 'velka')}</section>`; }
    else if (str === 'sbirka') { seznam = zSekce('sbirka'); h = `<section class="pas">${hl}${mriz(seznam, str, 'velka')}</section>`; }
    else if (str === 'videa') h = `<section class="pas">${hl}<div class="videa">${O.videa.map(video).join('')}</div><p class="uvodnik">${t.ytb}</p></section>`;
    else if (str === 'sluzby') h = sluzby().replace('<h2>', '<h1>').replace('</h2>', '</h1>').replace('pas deska', 'pas samostatne');
    else h = domu();
    $('obsah').innerHTML = h;
    if ($('vysledek')) obnov();
  };

  const kostra = () => {
    document.documentElement.lang = jazyk;
    $('nav').innerHTML = Object.keys(t.nav).map(k => `<a href="#/${k}"${k === stranka ? ' aria-current="page"' : ''}>${dvoji(x => x.nav[k])}</a>`).join('');
    $('jazyk').innerHTML = dvoji(x => x.jazyk); $('jazyk').lang = en ? 'cs' : 'en';
    $('pata').innerHTML = `<span>Stonehunter</span><a href="mailto:${EMAIL}">${EMAIL}</a><a href="sprava/index.html?v=20261226-5">${t.sprava}</a>`;
    for (const [id, k] of [['d-zpet', 'zpet'], ['d-dal', 'dal'], ['d-zavri', 'zavri']]) $(id).setAttribute('aria-label', t[k]);
    document.title = stranka !== 'domu' && t.nav[stranka] ? t.nav[stranka] + ' – Stonehunter' : 'Stonehunter';
  };

  const ukaz = id => {
    let i = seznam.findIndex(f => f.id === id);
    if (i < 0) { const f = O.fotky.find(x => x.id === id); if (!f) return zavriDetail(); seznam = [f]; i = 0; }
    const f = seznam[i], p = popisek(f, en);
    $('d-foto').src = 'foto/velke/' + f.foto; $('d-foto').alt = alt(f);
    $('d-nazev').textContent = p.nazev; $('d-detail').textContent = [p.detail, f.rok].filter(Boolean).join(' · ');
    $('d-zpet').hidden = i === 0; $('d-dal').hidden = i === seznam.length - 1;
    if (!$('detail').open) $('detail').showModal();
    if (seznam[i + 1]) new Image().src = 'foto/velke/' + seznam[i + 1].foto;
  };
  const zavriDetail = () => { if ($('detail').open) $('detail').close(); };
  const aktId = () => decodeURIComponent(location.hash.split('?')[0].split('/')[2] || '');
  const posun = o => { const i = seznam.findIndex(f => f.id === aktId()) + o; if (seznam[i]) location.replace(`#/${stranka}/${encodeURIComponent(seznam[i].id)}`); };
  const odejdi = () => { if (!aktId()) return zavriDetail(); if (otevrenoOdsud) history.back(); else location.replace('#/' + stranka + dotaz(filtr)); };

  const zavriMenu = () => { $('nav').classList.remove('on'); $('menu').setAttribute('aria-expanded', 'false'); };
  const cesta = () => {
    const [c, q] = location.hash.replace(/^#\/?/, '').split('?');
    const [s, id] = c.split('/');
    const str = t.nav[s] ? s : 'domu', nova = str !== stranka;
    if (location.hash && !location.hash.startsWith('#/')) return;
    const chce = prazdny();
    for (const [k, v] of new URLSearchParams(q || '')) if (k in chce) chce[k] = v;
    if (nova || (!id && dotaz(chce) !== dotaz(filtr))) {
      filtr = chce;
      stranka = str; kostra(); vykresli(str); window.scrollTo(0, 0);
      zavriMenu();
    }
    if (id) ukaz(decodeURIComponent(id)); else { zavriDetail(); otevrenoOdsud = false; }
  };

  // nově přidané video nemá náhled u nás, vezme se z YouTube
  document.addEventListener('error', e => {
    const id = e.target.dataset?.yt;
    if (id) { delete e.target.dataset.yt; e.target.src = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`; }
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-barva]'), v = e.target.closest('[data-video]');
    if (e.target.closest('a.karta')) otevrenoOdsud = true;
    const odkaz = e.target.closest('#nav a, .znacka');
    if (odkaz) { zavriMenu(); if (odkaz.getAttribute('href') === (location.hash || '#/')) window.scrollTo(0, 0); }
    if (b) { filtr.barva = filtr.barva === b.dataset.barva ? '' : b.dataset.barva; zmena(); }
    if (e.target.id === 'zrus') { filtr = { ...prazdny(), razeni: filtr.razeni }; zmena(); }
    if (v) { const d = document.createElement('div'); d.className = 'okno'; d.innerHTML = v.dataset.soubor ? `<video src="video/${encodeURIComponent(v.dataset.soubor)}" controls autoplay playsinline></video>` : `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.dataset.video)}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`; v.replaceWith(d); }
  });
  document.addEventListener('change', e => { if (e.target.dataset.f) { filtr[e.target.dataset.f] = e.target.value; zmena(); } });
  $('menu').onclick = () => $('menu').setAttribute('aria-expanded', $('nav').classList.toggle('on'));
  $('jazyk').onclick = () => {
    jazyk = en ? 'cs' : 'en'; t = T[jazyk]; en = jazyk === 'en';
    try { localStorage.setItem('jazyk', jazyk); } catch {}
    kostra(); vykresli(stranka);
  };
  document.querySelector('.preskoc').onclick = e => { e.preventDefault(); $('obsah').focus(); };
  $('d-zpet').onclick = () => posun(-1); $('d-dal').onclick = () => posun(1); $('d-zavri').onclick = odejdi;
  $('detail').addEventListener('cancel', e => { e.preventDefault(); odejdi(); });
  $('detail').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') posun(-1); if (e.key === 'ArrowRight') posun(1); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zavriMenu(); });
  let x0 = null;
  $('detail').addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  $('detail').addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) posun(d < 0 ? 1 : -1); x0 = null; });
  window.addEventListener('hashchange', cesta);
  cesta();
}
