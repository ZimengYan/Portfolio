(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const P = window.PROFILE;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lang = 'en';
  try { lang = localStorage.getItem('lang') || 'en'; } catch {}
  if (!I18N[lang]) lang = 'en';
  let filter = 'All';
  const t = (k) => I18N[lang][k];

  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const external = (text, href) => {
    const a = make('a', '', text);
    a.href = href; a.target = '_blank'; a.rel = 'noopener';
    return a;
  };
  const fillThumb = (el, n) => {
    el.replaceChildren();
    if (n.image) {
      const img = make('img'); img.src = n.image; img.alt = ''; el.append(img);
    }
    el.hidden = !n.image; // sense foto amb drets: no es mostra cap requadre
  };

  // Sis estils diferents de diari
  const paperOf = (n) => (Number(n.id.slice(1)) - 1) % 6;

  /* ---------- Noticies ---------- */
  const monthYear = (n) => new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date(n.year, n.month - 1, 1));

  function renderStories() {
    const box = $('#stories');
    box.replaceChildren();
    NEWS.filter((n) => filter === 'All' || n.category === filter).forEach((n) => {
      const card = make('article', 'story p' + paperOf(n) + ' ' + n.category.toLowerCase());
      const top = make('div', 'top');
      top.append(make('span', 'tag', t(n.category)), make('time', '', monthYear(n)));
      // el titol porta a l'original; si la noticia te text propi (body), obre la fitxa
      const title = external(n.title[lang], n.url); title.className = 'title';
      if (n.body && n.body[lang]) title.addEventListener('click', (ev) => { ev.preventDefault(); openArticle(n, card); });
      const thumb = make('div', 'thumb'); fillThumb(thumb, n);
      const info = make('div', 'info');
      info.append(make('span', '', n.source));
      const read = external(t('readArticle') + ' →', n.url); read.className = 'read';
      card.append(top, title, thumb, info, read);
      box.append(card);
    });
  }

  const article = $('#article');
  let current = null, origin = null;

  function fillArticle(n) {
    $('.a-kicker', article).textContent = t(n.category);
    $('.a-title', article).textContent = n.title[lang];
    $('.a-meta', article).textContent = `${P.name} · ${n.source} · ${monthYear(n)}`;
    fillThumb($('.a-photo', article), n);
    const k = paperOf(n);
    article.className = 'article p' + k + ' ' + n.category.toLowerCase();
    // text de la noticia en l'idioma triat; cada linia en blanc separa paragrafs
    const body = (n.body && n.body[lang]) || n.summary[lang] || '';
    $('.a-text', article).replaceChildren(...(body || t('noText')).split(/\n\s*\n/).map((x) => make('p', body ? '' : 'pending', x)));
    $('.a-link', article).href = n.url;
  }

  // El titol "viatja" des de la seva posicio al diari fins al lloc que li toca al requadre digital.
  function openArticle(n, story) {
    current = n; origin = story;
    fillArticle(n);
    const from = $('.title', story).getBoundingClientRect();
    const fromSize = parseFloat(getComputedStyle($('.title', story)).fontSize);
    article.showModal();
    article.scrollTop = 0;
    if (reduced) return;
    const title = $('.a-title', article);
    const to = title.getBoundingClientRect();
    const scale = fromSize / parseFloat(getComputedStyle(title).fontSize);
    title.animate(
      [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${scale})` }, { transform: 'none' }],
      { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
  }

  /* ---------- Trajectoria ---------- */
  function renderAbout() {
    const root = $('#about');
    root.replaceChildren();
    const block = (title, node, cls = '') => {
      const d = make('div', 'block ' + cls);
      d.append(make('h2', '', title), node);
      return d;
    };
    const timeline = (items, dates) => {
      const ul = make('ul', 'timeline');
      items.forEach((text, i) => {
        const [a, b] = dates[i];
        const li = make('li');
        li.append(make('time', '', b === undefined ? a : `${a} – ${b || t('present')}`), make('span', '', text));
        ul.append(li);
      });
      return ul;
    };
    const list = (items) => {
      const ul = make('ul');
      items.forEach((x) => ul.append(typeof x === 'string' ? make('li', '', x) : x));
      return ul;
    };
    const langs = list(t('langs').map(([name, level]) => {
      const li = make('li'); li.append(make('strong', '', name), ' — ' + level); return li;
    }));
    // apartat de contacte al final de la trajectoria
    const mail = make('a', '', P.email); mail.href = 'mailto:' + P.email;
    const row = (label, link) => { const li = make('li'); li.append(make('span', '', label), link); return li; };
    const contacts = list([
      row(t('fEmail'), mail),
      row('LinkedIn', external(P.linkedin.replace(/^https:\/\/(www\.)?/, ''), P.linkedin))
    ]);
    contacts.className = 'direct';

    root.append(
      block(t('experience'), timeline(t('jobs'), JOB_DATES)),
      block(t('education'), timeline(t('studies'), STUDY_DATES)),
      block(t('languages'), langs),
      block(t('skills'), list(t('skillList'))),
      block(t('contactTitle'), contacts, 'wide')
    );
  }

  /* ---------- Idiomes ---------- */
  function setLang(l) {
    lang = l;
    try { localStorage.setItem('lang', l); } catch {}
    document.documentElement.lang = l;
    $$('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
    $$('.langs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === l));
    $$('.close').forEach((b) => b.setAttribute('aria-label', t('close')));
    renderStories();
    renderAbout();
    introText.textContent = t('aboutText');
    tagline.textContent = t('tagline');
    clearErrors();
    if (article.open && current) fillArticle(current);
    layoutHero();
  }

  /* ---------- Portada: el nom i el text es mouen cap a l'esquerra ---------- */
  const hero = $('.hero'), big = $('.big-name'), slot = $('.name-slot'), panel = $('.panel'), stage = $('.stage');
  const intro = $('.intro'), introText = $('.intro-text'), tagline = $('.panel .tagline'), main = $('main');
  const wide = matchMedia('(min-width:901px) and (min-height:560px) and (prefers-reduced-motion:no-preference)');
  // posicio d'un element dins la portada, sense tenir en compte les transformacions
  const pos = (el) => {
    let x = 0, y = 0;
    for (let e = el; e && e !== stage; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return { x, y: y - (panel.contains(el) ? panel.scrollTop : 0) };
  };
  const clamp = (v) => Math.min(1, Math.max(0, v));

  function layoutHero() {
    const animated = wide.matches;
    document.documentElement.classList.toggle('animated', animated);
    if (!animated) {
      [document.body, big, panel, main, intro, introText, tagline].forEach((x) => x.removeAttribute('style'));
      $('.mini').classList.toggle('on', hero.getBoundingClientRect().bottom < 60);
      return;
    }
    $('.mini').classList.remove('on');
    const distance = hero.offsetHeight;
    const raw = clamp(scrollY / distance);
    const p = clamp(raw / 0.7);
    const news = clamp((raw - 0.72) / 0.28);
    const e = p * p * (3 - 2 * p);

    const from = pos(big), to = pos(slot);
    const end = slot.offsetWidth / big.offsetWidth;
    const dx = to.x + slot.offsetWidth / 2 - from.x; // el nom ja esta centrat amb translate -50%
    const dy = to.y + slot.offsetHeight / 2 - (from.y + big.offsetHeight / 2);
    big.style.transform = `translate(${dx * e}px, ${dy * e}px) scale(${1 + (end - 1) * e})`;
    big.style.visibility = p === 1 ? 'hidden' : 'visible';
    slot.style.visibility = p === 1 ? 'visible' : 'hidden';

    // el "Sobre mi" es mou sencer cap al lloc del resum i s'hi fon
    const a = pos(introText), b = pos(tagline);
    const tx = b.x + tagline.offsetWidth / 2 - (a.x + introText.offsetWidth / 2);
    const ty = b.y + tagline.offsetHeight / 2 - (a.y + introText.offsetHeight / 2);
    introText.style.transform = `translate(${tx * e}px, ${ty * e}px) scale(${1 + (tagline.offsetWidth / introText.offsetWidth - 1) * e})`;
    introText.style.opacity = clamp(1 - p * 1.8);
    tagline.style.opacity = clamp((p - 0.55) / 0.45);
    $('.btn', intro).style.opacity = clamp(1 - p * 3);
    $('.btn', intro).style.visibility = p < 0.3 ? 'visible' : 'hidden';
    intro.style.pointerEvents = p < 0.3 ? 'auto' : 'none';

    const show = clamp((p - 0.6) * 2.5);
    $$('.panel > :not(.tagline):not(.name-slot)').forEach((x) => { x.style.opacity = show; });
    panel.style.visibility = p > 0 ? 'visible' : 'hidden';
    panel.style.background = `color-mix(in srgb, var(--plum-2) ${e * 100}%, transparent)`;
    panel.style.pointerEvents = p > 0.9 ? 'auto' : 'none';

    // les noticies apareixen ja a dalt de tot: no queda cap espai buit
    // Mentre dura la transicio les noticies estan fixes (CSS), sense moure-les amb JS a cada scroll.
    // Quan acaba tornen al flux de la pagina exactament al mateix lloc.
    main.classList.toggle('held', scrollY < distance - 0.5);
    document.body.style.minHeight = `${distance + main.offsetHeight}px`;
    main.style.opacity = news;
    main.style.visibility = news > 0 ? 'visible' : 'hidden';
    main.style.pointerEvents = news > 0.9 ? 'auto' : 'none';
    $('.scroll-hint').style.opacity = clamp(1 - p * 4);
  }
  addEventListener('scroll', layoutHero, { passive: true });
  addEventListener('resize', layoutHero);

  /* ---------- Formulari de contacte ---------- */
  const contact = $('#contact'), form = $('form', contact), status = $('.status', form);
  function clearErrors() {
    $$('small', form).forEach((s) => { s.textContent = ''; });
    $$('input, textarea', form).forEach((i) => i.removeAttribute('aria-invalid'));
    status.textContent = '';
  }
  function validate() {
    clearErrors();
    const label = { name: 'fName', email: 'fEmail', message: 'fMessage' };
    let first = null;
    Object.entries(label).forEach(([field, key]) => {
      const input = form.elements[field];
      let error = '';
      if (!input.value.trim()) error = t('missing') + t(key);
      else if (field === 'email' && !input.checkValidity()) error = t('badEmail');
      if (!error) return;
      input.setAttribute('aria-invalid', 'true');
      $('small', input.parentElement).textContent = error;
      first = first || input;
    });
    if (first) first.focus();
    return !first;
  }
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const v = (n) => form.elements[n].value.trim();
    if (v('_honey')) return; // parany per a robots
    const button = $('button[type=submit]', form);
    button.disabled = true; button.textContent = t('sending');
    const subject = v('company') ? `${v('name')} - ${v('company')}` : v('name');
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${P.email}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        // el camp "email" fa de Reply-To: respondre el correu va directe al remitent
        body: JSON.stringify({ name: v('name'), email: v('email'), message: v('message'), _subject: subject, _template: 'box' })
      });
      const data = await res.json();
      if (!res.ok || String(data.success) !== 'true') throw new Error(data.message);
      form.reset();
      status.textContent = t('sent');
    } catch {
      const a = make('a', '', P.email);
      a.href = `mailto:${P.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(v('message'))}`;
      status.replaceChildren(t('failed'), a);
    } finally {
      button.disabled = false; button.textContent = t('send');
    }
  });

  /* ---------- Inici ---------- */
  $$('[data-name]').forEach((e) => { e.textContent = P.name; });
  $('.photo').src = P.photo;
  $('.mini-photo').src = P.photo;
  $('.photo').alt = P.name;
  function showContact(open) {
    contact.hidden = !open;
    $('#news').hidden = open;
    $('#about').hidden = open;
  }
  $$('[data-contact]').forEach((b) => b.addEventListener('click', () => {
    clearErrors();
    showContact(true);
    scrollTo({ top: contact.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    if (wide.matches) scrollTo({ top: hero.offsetHeight, behavior: 'instant' });
    layoutHero();
    form.elements.name.focus({ preventScroll: true });
  }));
  $$('a[href="#news"], a[href="#about"]').forEach((a) => a.addEventListener('click', (ev) => {
    showContact(false);
    if (!wide.matches) return;
    ev.preventDefault();
    layoutHero();
    const section = $(a.getAttribute('href'));
    scrollTo({ top: hero.offsetHeight + (section.id === 'about' ? section.offsetTop : 0), behavior: 'smooth' });
  }));
  $$('dialog').forEach((d) => {
    $('.close', d).addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  });
  article.addEventListener('close', () => { if (origin && origin.isConnected) $('.title', origin).focus({ preventScroll: true }); });
  $$('.langs button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    $$('.filters button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    renderStories();
    layoutHero();
  }));
  setLang(lang);
  document.fonts.ready.then(layoutHero);
})();
