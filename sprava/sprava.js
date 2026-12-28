/* Správa: přidávání, úpravy a mazání fotek a videí.
   Každé uložení je jeden zápis do úložiště GitHub, takže se dá vrátit zpět. */
{
  const { esc, cislo, popisek, web, zapis, nacti } = window.S;
  const D = window.SLOVNIK, V = window.VIDEO, H = window.HESLO, $ = id => document.getElementById(id);
  // kam jde fotku nebo video zařadit: [označení, název]; názvy a vlastní sekce spravuje Nastavení webu
  const sekce = () => web(O).sekce.filter(s => s.id !== 'videa' && s.id !== 'sluzby').flatMap(s => { const h = s.skryta ? ' (skrytá)' : ''; return [[s.id, s.nazev + h], ...(s.druha ? [['ostatni', s.druha + h]] : [])]; });
  const jmenoSekce = id => sekce().find(s => s[0] === id)?.[1] || '';
  const repo = 'martinriha223-a11y/stonehunter'; // kam se ukládá; heslo majitele je přístupový klíč k tomuto úložišti
  // zápisy jsou veřejné, proto bez skutečného e-mailu
  const AUTOR = { name: 'Stonehunter', email: '373955376+martinriha223-a11y@users.noreply.github.com' };
  let O = window.OBSAH, klic = '', nove = [], kolik = 30, bezi = false;
  const MISTO = 950e6; // celý web smí mít na GitHub Pages nejvýš 1 GB
  const nahledy = {}; // náhledy právě přidaných fotek, než se objeví na webu

  /* ---------- GitHub ---------- */
  const gh = async (cesta, metoda = 'GET', data) => {
    const r = await fetch(`https://api.github.com/repos/${repo}${cesta}`, {
      method: metoda, cache: 'no-store', body: data && JSON.stringify(data),
      headers: { Authorization: 'Bearer ' + klic, Accept: 'application/vnd.github+json' }
    });
    if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status), { status: r.status });
    return r.json();
  };
  // větší soubor se nahrává přes XHR, protože umí hlásit průběh
  const nahrajBlob = async (blob, prubeh) => {
    const telo = { content: await naB64(blob), encoding: 'base64' };
    if (blob.size < 3e6) return (await gh('/git/blobs', 'POST', telo)).sha;
    return new Promise((ok, ko) => {
      const x = new XMLHttpRequest(); x.open('POST', `https://api.github.com/repos/${repo}/git/blobs`);
      x.setRequestHeader('Authorization', 'Bearer ' + klic); x.setRequestHeader('Accept', 'application/vnd.github+json');
      x.upload.onprogress = e => prubeh(Math.round(e.loaded / e.total * 100));
      x.onerror = () => ko(new TypeError('spojení'));
      x.onload = () => x.status < 300 ? ok(JSON.parse(x.responseText).sha) : ko(Object.assign(new Error('GitHub ' + x.status), { status: x.status }));
      x.send(JSON.stringify(telo));
    });
  };
  const zB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const naB64 = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = ko; r.readAsDataURL(blob); });

  const stavUloziste = async () => {
    const vetev = (await gh('')).default_branch;
    const hlava = (await gh(`/git/ref/heads/${vetev}`)).object.sha;
    const strom = (await gh(`/git/commits/${hlava}`)).tree.sha;
    const obsah = nacti(zB64((await gh(`/contents/data/obsah.js?ref=${hlava}`)).content));
    return { vetev, hlava, strom, obsah };
  };

  // zmena(obsah) upraví čerstvě načtená data; soubory = [{ cesta, blob }], smazat = [cesta]
  const uloz = async (zmena, soubory, smazat, zprava) => {
    const bloby = [], noveB = soubory.reduce((a, s) => a + s.blob.size, 0);
    if (noveB > 5e6) {
      const { strom } = await stavUloziste(), t = await gh(`/git/trees/${strom}?recursive=1`);
      if (t.tree.reduce((a, x) => a + (x.size || 0), noveB) > MISTO) throw V.nase('Na webu už není dost místa. Smažte nějaké starší video, nebo nové nahrajte na YouTube a vložte odkaz.');
    }
    for (const [i, s] of soubory.entries()) {
      const kde = `Nahrávám ${i + 1} z ${soubory.length}…`; hlas(kde);
      bloby.push({ path: s.cesta, mode: '100644', type: 'blob', sha: await nahrajBlob(s.blob, p => hlas(`${kde} ${p} %`)) });
    }
    for (let pokus = 0; ; pokus++) {
      const u = await stavUloziste();
      zmena(u.obsah);
      const tree = [...bloby, ...smazat.map(path => ({ path, mode: '100644', type: 'blob', sha: null })),
        { path: 'data/obsah.js', mode: '100644', type: 'blob', content: zapis(u.obsah) }];
      const strom = await gh('/git/trees', 'POST', { base_tree: u.strom, tree });
      const zap = await gh('/git/commits', 'POST', { message: zprava, tree: strom.sha, parents: [u.hlava], author: AUTOR });
      try { await gh(`/git/refs/heads/${u.vetev}`, 'PATCH', { sha: zap.sha }); O = u.obsah; return; }
      catch (e) { if (e.status !== 422 || pokus > 1) throw e; } // někdo uložil mezitím: načíst znovu
    }
  };

  const chybou = e => e.nase ? e.message : e.status === 401 ? 'Heslo neplatí. Zkontrolujte ho, nebo požádejte správce webu o nové.'
    : e.status === 403 || e.status === 404 ? 'Tohle heslo nemá právo měnit web. Požádejte správce webu o nové.'
    : e instanceof TypeError ? 'Nepodařilo se připojit. Zkontrolujte internet a zkuste to znovu.' : 'Uložení se nepovedlo (' + e.message + '). Zkuste to prosím znovu.';
  const lista = () => { $('lista').hidden = !nove.length && !$('stav').textContent; };
  const hlas = (t, tr = '') => { $('stav').textContent = t; $('stav').className = tr; lista(); };
  // během přípravy a ukládání nejde nic odeslat; při ukládání jsou zamčená i políčka
  const zamkni = (ano, ipole) => {
    bezi = ano; $('soubory').disabled = $('film').disabled = ano; $('nove').inert = !!(ano && ipole);
    document.querySelectorAll('#prace button:not(#prerusit)').forEach(b => { b.disabled = ano; });
  };

  /* ---------- fotky ---------- */
  // max platí pro delší stranu; kratsi zaručí ostrý náhled i u panoramat, která se na webu ořezávají do čtverce
  const zmensi = async (bmp, max, kratsi = 0) => {
    const del = Math.max(bmp.width, bmp.height), m = Math.min(1, 1920 / del, Math.max(max / del, kratsi / Math.min(bmp.width, bmp.height))), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * m)); c.height = Math.max(1, Math.round(bmp.height * m));
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
    const udelej = (typ, q) => new Promise(ok => c.toBlob(ok, typ, q));
    let b = await udelej('image/webp', .84);
    if (b?.type !== 'image/webp') b = await udelej('image/jpeg', .86); // starší Safari
    return b;
  };
  const hladke = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const slug = s => hladke(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const dnes = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`; };
  const velke = s => s && s[0].toUpperCase() + s.slice(1);

  /* ---------- formulář ---------- */
  const volba = (a, akt) => a.map(([v, n]) => `<option value="${v}"${v === akt ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const odebrat = p => `<button type="button" class="odebrat" data-odeber="${esc(p.klic)}">${p.uprava || p.puvodni ? 'Neupravovat' : 'Odebrat'}</button>`;
  const pole = (p, f) => {
    const i = esc(p.klic), ks = f.kameny?.length ? f.kameny : [{}], dva = ks.length > 1;
    let h = `<label class="cela">Kam patří<select data-p="sekce" id="s-${i}">${volba(sekce(), f.sekce)}</select></label>`;
    if (f.sekce === 'brousene') {
      ks.forEach((x, n) => {
        h += `<label class="cela">Název kamene${dva ? ` (${n + 1}. kámen)` : ''}<input data-p="nazev" data-n="${n}" id="n-${i}-${n}" list="dl-kameny" autocomplete="off" value="${esc(x.nazev)}" placeholder="např. Citrín"></label>
        <label>Původ<input data-p="puvod" data-n="${n}" id="p-${i}-${n}" list="dl-puvod" autocomplete="off" value="${esc(x.puvod)}" placeholder="např. Brazílie"></label>
        <label>Karáty<input data-p="ct" data-n="${n}" id="c-${i}-${n}" inputmode="decimal" autocomplete="off" value="${esc(cislo(x.ct ?? ''))}" placeholder="např. 12,5"></label>`;
      });
      h += `<label>Rok<input data-p="rok" id="r-${i}" inputmode="numeric" value="${esc(f.rok ?? new Date().getFullYear())}"></label>
      <label>Barva<select data-p="barva" id="b-${i}">${volba([['', 'Podle názvu'], ...Object.entries(D.barvy).map(([a, b]) => [a, b[0]])], f.barva || '')}</select></label>`;
    } else {
      h += `<label class="cela">Popisek<textarea data-p="popis" id="t-${i}" rows="2" placeholder="např. Elbait, Pakistán">${esc(f.popis)}</textarea></label>
      <label class="cela">Anglicky (nemusíte vyplnit)<textarea data-p="popis_en" id="e-${i}" rows="2">${esc(f.popis_en)}</textarea></label>`;
    }
    return `<div class="pole">${h}<p class="napoveda cela" role="status"></p><p class="chyba cela" role="alert"></p></div>`;
  };
  const poleVidea = p => {
    const i = esc(p.klic), f = p.f;
    const vlastni = p.film || f.soubor;
    return `${vlastni ? `<div><img src="${esc(p.nahled)}" alt=""></div>` : ''}<div class="pole${vlastni ? '' : ' siroke'}">
      ${vlastni ? '' : `<label class="cela">Odkaz na video z YouTube<input data-p="odkaz" id="o-${i}" value="${esc(p.odkaz)}" placeholder="https://youtu.be/…" autocomplete="off"></label>`}
      <label class="cela">Název videa<input data-p="vnazev" id="vn-${i}" value="${esc(f.nazev)}" autocomplete="off"></label>
      <label>Kam patří<select data-p="vsekce" id="vs-${i}">${volba(sekce(), f.sekce)}</select></label>
      <label>Anglicky (nemusíte)<input data-p="vnazev_en" id="ve-${i}" value="${esc(f.nazev_en)}" autocomplete="off"></label>
      <p class="chyba cela" role="alert"></p><div class="cela">${odebrat(p)}</div></div>`;
  };

  const precti = (el, f) => {
    const v = (n, i) => el.querySelector(`[data-p="${n}"]${i === undefined ? '' : `[data-n="${i}"]`}`)?.value.trim() ?? '';
    const o = { id: f.id, sekce: v('sekce'), foto: f.foto };
    if (el.querySelector('[data-p="nazev"]')) {
      const rok = Number(v('rok'));
      if (!Number.isInteger(rok) || rok < 1950 || rok > 2100) throw Error('Rok napište čtyřmi číslicemi, třeba 2027.');
      o.rok = rok; o.kameny = [];
      el.querySelectorAll('[data-p="nazev"]').forEach((x, n) => {
        const ct = v('ct', n).replace(',', '.').replace(/\s*ct$/i, '');
        if (!x.value.trim()) throw Error('Doplňte název kamene.');
        if (ct && !(Number(ct) > 0)) throw Error('Karáty napište jen číslem, třeba 12,5.');
        const k = { nazev: velke(x.value.trim()), puvod: v('puvod', n) };
        if (ct) k.ct = Number(ct);
        o.kameny.push(k);
      });
      if (v('barva')) o.barva = v('barva');
    } else {
      o.popis = v('popis'); if (!o.popis) throw Error('Doplňte popisek.');
      if (v('popis_en')) o.popis_en = v('popis_en');
    }
    return o;
  };

  // upozorní na kámen nebo původ, který web ještě nezná (často jen překlep)
  const napovez = el => {
    const h = el.querySelector('.napoveda'); if (!h) return;
    const znamy = new Set([...Object.keys(D.zeme), ...O.fotky.flatMap(f => (f.kameny || []).map(k => k.puvod))]), t = [];
    el.querySelectorAll('[data-p="nazev"]').forEach(x => { const v = velke(x.value.trim()); if (v && !D.kameny[v]) t.push(`Kámen „${v}“ web ještě nezná. Zkontrolujte překlep a vyberte barvu.`); });
    el.querySelectorAll('[data-p="puvod"]').forEach(x => { const v = x.value.trim(); if (v && !znamy.has(v)) t.push(`Původ „${v}“ web ještě nezná. Zařadí ho mezi česká naleziště.`); });
    h.textContent = t.join(' ');
  };

  const kresliNove = () => {
    $('nove').innerHTML = nove.map(p => `<div class="polozka" data-k="${esc(p.klic)}">${p.video ? poleVidea(p) : `<div><img src="${esc(p.nahled)}" alt="">${odebrat(p)}</div>${pole(p, p.f)}`}</div>`).join('');
    $('ulozeni').hidden = !nove.length; lista();
    document.querySelectorAll('#nove .polozka').forEach(napovez);
  };
  // uloží rozepsané hodnoty přesně tak, jak jsou, aby se při překreslení neztratily
  const zapamatuj = () => document.querySelectorAll('#nove .polozka').forEach(el => {
    const p = nove.find(x => x.klic === el.dataset.k), v = n => el.querySelector(`[data-p="${n}"]`)?.value;
    if (!p) return;
    if (p.video) { p.odkaz = v('odkaz'); p.f.nazev = v('vnazev'); p.f.nazev_en = v('vnazev_en'); p.f.sekce = v('vsekce'); return; }
    if (v('nazev') !== undefined) {
      p.f.kameny = [...el.querySelectorAll('[data-p="nazev"]')].map((x, n) => { const q = a => el.querySelector(`[data-p="${a}"][data-n="${n}"]`).value; return { nazev: x.value, puvod: q('puvod'), ct: q('ct') }; });
      p.f.rok = v('rok'); p.f.barva = v('barva');
    } else { p.f.popis = v('popis'); p.f.popis_en = v('popis_en'); }
  });

  const pridejSoubory = async files => {
    if (bezi) return;
    zapamatuj(); zamkni(true);
    const spatne = [], potize = [], pridane = [], posledni = nove.filter(p => !p.video && !p.uprava).at(-1)?.f;
    for (const [i, s] of files.entries()) {
      if (s.type.startsWith('video/') || /\.(mp4|mov|m4v|avi|mkv|webm|3gp|mts|m2ts|wmv|mpe?g)$/i.test(s.name)) {
        const kolikate = files.length > 1 ? ` ${i + 1} z ${files.length}` : '';
        hlas(`Připravuji video${kolikate}…`);
        try {
          const { film, mala } = await V.priprav(s, p => { $('prerusit').hidden = false; hlas(`Zmenšuji video${kolikate}: ${p} %. Nechte tuto stránku otevřenou.`); });
          pridane.push({ klic: 'n' + Date.now() + '-' + i, video: true, film, mala, nahled: URL.createObjectURL(mala), f: { sekce: 'brousene' } });
        } catch (e) { console.warn(e); potize.push(`Video „${s.name}“ ${e.nase ? e.message : 'se nepodařilo otevřít. Nahrajte ho na YouTube a vložte odkaz'}.`); }
        $('prerusit').hidden = true; continue;
      }
      hlas(`Připravuji fotku ${i + 1} z ${files.length}…`);
      try {
        const bmp = await createImageBitmap(s, { imageOrientation: 'from-image' });
        const velka = await zmensi(bmp, 1920), mala = await zmensi(bmp, 700, 525); bmp.close();
        pridane.push({ klic: 'n' + Date.now() + '-' + i, velka, mala, nahled: URL.createObjectURL(mala), f: { sekce: posledni?.sekce || 'brousene', rok: posledni?.rok } });
      } catch { spatne.push(s.name); }
    }
    zapamatuj(); nove.push(...pridane); zamkni(false); kresliNove();
    if (spatne.length) potize.push(`Tyto soubory se nepodařilo otevřít: ${spatne.join(', ')}. Uložte je jako JPG a zkuste to znovu.`);
    hlas(potize.join(' '), potize.length ? 'chyba' : '');
    if (pridane.length) document.querySelector(`[data-k="${pridane[0].klic}"]`).scrollIntoView({ block: 'start' });
  };

  const idVidea = u => {
    const s = (u || '').trim();
    if (/^[\w-]{11}$/.test(s)) return s;
    return s.match(/^(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/)?.[1] || null;
  };

  // neexistující video pozná podle náhradního obrázku širokého 120 bodů; bez spojení se neblokuje
  const jeNaYouTube = id => new Promise(ok => {
    const i = new Image(); setTimeout(() => ok(true), 6000);
    i.onload = () => ok(i.naturalWidth > 120); i.onerror = () => ok(true);
    i.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  });

  const pracuj = async (prace, potom, hotovo = 'Uloženo. Na webu se změna objeví během několika minut.') => {
    if (bezi) return;
    zamkni(true, true); hlas('Ukládám…');
    try { await prace(); potom?.(); hlas(hotovo, 'ok'); }
    catch (e) { console.error(e); hlas(chybou(e), 'chyba'); }
    zamkni(false); kresliSeznam();
  };

  const ulozNove = async () => {
    if (bezi) return;
    const overit = [];
    const hotove = [], videa = [], soubory = [], stareVideo = new Map(), starsi = new Map();
    let ok = true;
    document.querySelectorAll('#nove .polozka').forEach(el => {
      const p = nove.find(x => x.klic === el.dataset.k), ch = el.querySelector('.chyba'); ch.textContent = '';
      try {
        if (p.film || p.f.soubor) {
          const v = n => el.querySelector(`[data-p="${n}"]`).value.trim();
          if (!v('vnazev')) throw Error('Doplňte název videa.');
          p.id ||= p.puvodni || [slug(v('vnazev')) || 'video', dnes(), crypto.getRandomValues(new Uint32Array(1))[0].toString(36)].join('-');
          const o = { id: p.id, sekce: v('vsekce'), nazev: v('vnazev') }; if (v('vnazev_en')) o.nazev_en = v('vnazev_en');
          o.soubor = p.f.soubor || p.id + '.mp4';
          if (p.puvodni) { stareVideo.set(p.puvodni, o); return; }
          soubory.push({ cesta: 'video/' + o.soubor, blob: p.film }, { cesta: `foto/video/${o.id}.jpg`, blob: p.mala });
          nahledy[o.id] = p.nahled; videa.push(o);
          return;
        }
        if (p.video) {
          const v = n => el.querySelector(`[data-p="${n}"]`).value.trim(), id = idVidea(v('odkaz'));
          if (!id) throw Error('Odkaz nevypadá jako video z YouTube.');
          if (!v('vnazev')) throw Error('Doplňte název videa.');
          if (id !== p.puvodni && [...O.videa, ...videa].some(x => x.id === id)) throw Error('Tohle video už tu je.');
          if (id !== p.puvodni) overit.push({ id, ch });
          const o = { id, sekce: v('vsekce'), nazev: v('vnazev') }; if (v('vnazev_en')) o.nazev_en = v('vnazev_en');
          if (p.puvodni) stareVideo.set(p.puvodni, o); else videa.push(o);
          return;
        }
        const o = precti(el, p.f);
        if (p.uprava) { starsi.set(o.id, o); return; }
        // označení dostane fotka jen jednou, opakované uložení ji proto nezdvojí
        p.id ||= [slug(popisek(o).nazev) || 'foto', dnes(), crypto.getRandomValues(new Uint32Array(1))[0].toString(36)].join('-');
        o.id = p.id; o.foto = p.id + (p.velka.type === 'image/webp' ? '.webp' : '.jpg');
        soubory.push({ cesta: 'foto/velke/' + o.foto, blob: p.velka }, { cesta: 'foto/nahled/' + o.foto, blob: p.mala });
        nahledy[o.id] = p.nahled;
        hotove.push(o);
      } catch (e) { ch.textContent = e.message; if (ok) ch.scrollIntoView({ block: 'center' }); ok = false; }
    });
    zapamatuj();
    if (ok && overit.length) {
      zamkni(true, true); hlas('Ověřuji odkaz na YouTube…');
      for (const x of overit) if (!await jeNaYouTube(x.id)) { x.ch.textContent = 'Takové video na YouTube není. Zkontrolujte odkaz.'; if (ok) x.ch.scrollIntoView({ block: 'center' }); ok = false; }
      zamkni(false);
    }
    if (!ok) return hlas('Opravte prosím označené položky.', 'chyba');
    const nova = new Set([...hotove, ...videa].map(x => x.id));
    const popis = [hotove.length && `nové fotky ${hotove.length}`, videa.length && `nová videa ${videa.length}`, (starsi.size + stareVideo.size) && 'úprava'].filter(Boolean).join(', ');
    await pracuj(() => uloz(o => {
      const jsou = new Set(['ostatni', ...web(o).sekce.map(s => s.id)]);
      if ([...hotove, ...videa, ...starsi.values(), ...stareVideo.values()].some(x => !jsou.has(x.sekce))) throw V.nase('Vybranou sekci mezitím někdo smazal. Obnovte stránku a vyberte jinou.');
      o.fotky = [...hotove, ...o.fotky.filter(f => !nova.has(f.id)).map(f => starsi.get(f.id) || f)];
      o.videa = [...videa, ...o.videa.filter(v => !nova.has(v.id)).map(v => stareVideo.get(v.id) || v)];
    }, soubory, [], 'Web: ' + popis), () => { nove = []; kresliNove(); });
  };

  /* ---------- seznam ---------- */
  const kresliSeznam = () => {
    const slova = hladke($('hledat').value).split(/\s+/).filter(Boolean);
    const vse = [...O.fotky.map(f => { const p = popisek(f); return { typ: 'f', id: f.id, b: p.nazev, s: [p.detail, f.rok, jmenoSekce(f.sekce)].filter(Boolean).join(' · '), img: nahledy[f.id] || '../foto/nahled/' + f.foto }; }),
      ...O.videa.map(v => ({ typ: 'v', id: v.id, b: v.nazev, s: ['Video', jmenoSekce(v.sekce)].filter(Boolean).join(' · '), yt: !v.soubor, img: nahledy[v.id] || `../foto/video/${v.id}.jpg` }))]
      .filter(x => slova.every(w => hladke(x.b + ' ' + x.s).includes(w)));
    $('seznam').innerHTML = vse.slice(0, kolik).map(x => `<div class="radek"><img src="${esc(x.img)}"${x.yt ? ` data-yt="${esc(x.id)}"` : ''} alt="" loading="lazy"><div><b>${esc(x.b)}</b><small>${esc(x.s)}</small></div><div class="akce"><button data-uprav="${esc(x.id)}" data-typ="${x.typ}">Upravit</button><button class="smazat" data-smaz="${esc(x.id)}" data-typ="${x.typ}">Smazat</button></div></div>`).join('') || '<p>Nic takového tu není.</p>';
    $('dalsi').hidden = vse.length <= kolik;
  };

  /* ---------- ovládání ---------- */
  const doPrace = spravce => {
    $('nastav-heslo').hidden = !spravce;
    $('prihlaseni').hidden = true; $('prace').hidden = false;
    $('dl-kameny').innerHTML = Object.keys(D.kameny).map(k => `<option value="${esc(k)}">`).join('');
    $('dl-puvod').innerHTML = [...new Set([...O.fotky.flatMap(f => (f.kameny || []).map(k => k.puvod)), ...Object.keys(D.zeme)])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'cs')).map(k => `<option value="${esc(k)}">`).join('');
    kresliSeznam();
  };
  const naPrihlaseni = t => { $('prihlaseni').hidden = false; $('prace').hidden = true; $('prihl-chyba').textContent = t || ''; };

  const klicZHesla = async heslo => {
    if (!window.crypto?.subtle) throw V.nase('Otevřete Správu přes zabezpečenou adresu, která začíná https://.');
    const r = await fetch(`https://api.github.com/repos/${repo}/contents/sprava/heslo.json`, { cache: 'no-store', headers: { Accept: 'application/vnd.github.raw+json' } });
    if (r.status === 404) throw V.nase('Heslo pro majitele ještě není nastavené. Správce se nejdřív přihlásí kódem z GitHubu, který začíná github_pat_, a heslo pak nastaví dole na stránce.');
    if (!r.ok) throw V.nase('Přihlášení se teď nepovedlo. Zkuste to prosím za chvíli.');
    const k = await H.odemkni(await r.text(), heslo);
    if (!k) throw V.nase('Heslo nesouhlasí. Pozor na velká a malá písmena.');
    return k;
  };
  // nastavení hesla vidí jen ten, kdo se přihlásil přímo klíčem z GitHubu
  $('f-heslo').onsubmit = async e => {
    e.preventDefault();
    const a = $('heslo1').value.trim(), ch = $('heslo-chyba'); ch.textContent = '';
    if (a.length < 12) { ch.textContent = 'Heslo musí mít aspoň 12 znaků.'; return; }
    if (a !== $('heslo2').value.trim()) { ch.textContent = 'Hesla se neshodují.'; return; }
    await pracuj(async () => {
      const text = await H.zamkni(klic, a);
      await uloz(() => {}, [{ cesta: 'sprava/heslo.json', blob: new Blob([text], { type: 'application/json' }) }], [], 'Správa: heslo majitele');
    }, () => { $('f-heslo').reset(); }, 'Heslo je nastavené. Odhlaste se a vyzkoušejte ho.');
  };
  $('f-prihl').onsubmit = async e => {
    e.preventDefault();
    const zadane = $('klic').value.trim(), b = $('f-prihl').querySelector('button');
    $('prihl-chyba').textContent = ''; b.disabled = true; b.textContent = 'Ověřuji…';
    try {
      const spravce = H.jeKlic(zadane);
      klic = spravce ? zadane : await klicZHesla(zadane);
      O = (await stavUloziste()).obsah; localStorage.setItem('sprava', JSON.stringify({ klic, spravce })); $('klic').value = ''; doPrace(spravce);
    } catch (x) { naPrihlaseni(chybou(x)); }
    b.disabled = false; b.textContent = 'Přihlásit';
  };
  $('odhlasit').onclick = () => { if (confirm('Opravdu odhlásit? Příště bude potřeba znovu zadat heslo.')) { localStorage.removeItem('sprava'); location.reload(); } };
  $('znovu').onclick = () => location.reload();
  $('prerusit').onclick = V.prerus;
  $('soubory').onchange = $('film').onchange = async e => { const s = [...e.target.files]; e.target.value = ''; if (s.length) await pridejSoubory(s); };
  $('pridat-video').onclick = () => {
    zapamatuj(); nove.push({ klic: 'v' + Date.now(), video: true, odkaz: '', f: { sekce: 'brousene' } });
    kresliNove(); hlas(''); $('nove').lastElementChild.scrollIntoView({ block: 'center' });
  };
  $('zahodit').onclick = () => { if (confirm('Opravdu zahodit všechny rozepsané položky?')) { nove = []; kresliNove(); hlas(''); } };
  $('ulozit').onclick = ulozNove;
  $('hledat').oninput = () => { kolik = 30; kresliSeznam(); };
  $('dalsi').onclick = () => { kolik += 60; kresliSeznam(); };
  $('nove').addEventListener('change', e => {
    if (e.target.dataset.p !== 'sekce') return;
    const p = nove.find(x => x.klic === e.target.closest('.polozka').dataset.k);
    zapamatuj(); p.f.sekce = e.target.value; kresliNove();
  });
  $('nove').addEventListener('click', e => {
    const k = e.target.dataset.odeber; if (!k) return;
    zapamatuj(); nove = nove.filter(p => p.klic !== k); hlas(''); kresliNove();
  });
  $('nove').addEventListener('focusout', e => { const el = e.target.closest('.polozka'); if (el) napovez(el); });
  $('seznam').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || bezi) return;
    const video = b.dataset.typ === 'v', id = b.dataset.uprav || b.dataset.smaz, x = (video ? O.videa : O.fotky).find(q => q.id === id), k = 'u-' + id;
    if (b.dataset.uprav) {
      if (!nove.some(p => p.klic === k)) {
        zapamatuj();
        nove.push(video ? { klic: k, video: true, puvodni: id, odkaz: 'https://youtu.be/' + id, nahled: nahledy[id] || `../foto/video/${id}.jpg`, f: { ...x } } : { klic: k, uprava: true, nahled: nahledy[id] || '../foto/nahled/' + x.foto, f: structuredClone(x) });
        kresliNove(); hlas('');
      }
      [...$('nove').children].find(q => q.dataset.k === k).scrollIntoView({ block: 'center' });
    } else if (confirm(`Opravdu smazat z webu: ${video ? x.nazev : Object.values(popisek(x)).filter(Boolean).join(', ')}?`)) {
      zapamatuj();
      pracuj(() => uloz(o => { if (video) o.videa = o.videa.filter(v => v.id !== id); else o.fotky = o.fotky.filter(f => f.id !== id); }, [],
        video ? (x.soubor ? ['video/' + x.soubor, `foto/video/${id}.jpg`] : []) : ['foto/velke/' + x.foto, 'foto/nahled/' + x.foto], 'Web: smazáno ' + id), () => { nove = nove.filter(p => p.klic !== k); kresliNove(); });
    }
  });
  window.SPRAVA = { uloz, pracuj, hlas, hladke, slug, obsah: () => O, bezi: () => bezi, rozepsane: () => nove.length };

  // video přidané přes Správu nemá náhled u nás, vezme se z YouTube
  document.addEventListener('error', e => {
    const id = e.target.dataset?.yt;
    if (id) { delete e.target.dataset.yt; e.target.src = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`; }
  }, true);
  window.addEventListener('beforeunload', e => { if (nove.length) e.preventDefault(); });

  // prohlížeč si stránku chvíli pamatuje; když je na webu novější, načte se sama
  const jeStara = async () => {
    try {
      const v = t => t.match(/sprava\.js\?v=([\w-]+)/)?.[1], tady = v(document.documentElement.innerHTML);
      const nova = v(await (await fetch('index.html', { cache: 'no-store' })).text());
      if (!nova || nova === tady || new URLSearchParams(location.search).get('v') === nova) return false;
      location.replace('index.html?v=' + nova); return true;
    } catch { return false; }
  };
  (async () => {
    if (await jeStara()) return;
    let u = null; try { u = JSON.parse(localStorage.getItem('sprava')); } catch {}
    if (!u) return naPrihlaseni();
    klic = u.klic;
    try { O = (await stavUloziste()).obsah; doPrace(u.spravce); }
    catch (e) { if ([401, 403, 404].includes(e.status)) naPrihlaseni(chybou(e)); else $('spojeni').hidden = false; }
  })();
}
