function renderArticleContents() {
  const contents = document.querySelector('[data-reading-toc]');
  const list = contents?.querySelector('[data-reading-toc-links]');
  const article = document.querySelector('[data-reading-content]');
  if (!list || !article) return;

  const sections = Array.from(article.querySelectorAll('h1, h2, h3, h4, h5, h6'))
    .map((heading) => [heading, heading.textContent.trim().replace(/\s+/g, ' ')])
    .filter(([, label]) => label);
  if (!sections.length) return;

  const headings = new Set(sections.map(([heading]) => heading));
  const reservedIds = new Set();
  const claimedIds = new Set();
  document.querySelectorAll('[id], a[name]').forEach((element) => {
    if (element.id) {
      reservedIds.add(element.id);
      if (!headings.has(element)) claimedIds.add(element.id);
    }
    if (element.matches('a[name]') && element.name) {
      reservedIds.add(element.name);
      claimedIds.add(element.name);
    }
  });

  const generatedIds = new Map();
  const hierarchy = [];
  const entries = [];
  for (const [heading, label] of sections) {
    if (!heading.id.trim() || claimedIds.has(heading.id)) {
      const slug = label.normalize().toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '');
      const base = slug ? `section-${slug}` : 'section';
      let id = base;
      let suffix = 1;
      while (reservedIds.has(id)) {
        suffix += 1;
        id = `${base}-${suffix}`;
      }
      heading.id = id;
      reservedIds.add(id);
      generatedIds.set(id, heading);
    }
    claimedIds.add(heading.id);
    if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;

    const level = Number(heading.localName.slice(1));
    while (hierarchy.length && hierarchy.at(-1).level >= level) hierarchy.pop();
    const parent = hierarchy.at(-1);
    if (parent && !parent.children) {
      parent.children = parent.item.appendChild(document.createElement('ol'));
    }
    const item = (parent?.children ?? list).appendChild(document.createElement('li'));
    const link = item.appendChild(document.createElement('a'));
    link.href = `#${encodeURIComponent(heading.id)}`;
    link.textContent = label;
    entries.push({ heading, link });
    hierarchy.push({ level, item });
  }

  const sidebar = window.matchMedia('(min-width: 56rem)');
  const updateLayout = () => { contents.open = sidebar.matches; };
  updateLayout();
  sidebar.addEventListener('change', updateLayout);
  contents.parentElement.classList.add('has-reading-toc');
  contents.hidden = false;
  followArticleContents(contents, article, entries);
  list.addEventListener('click', (event) => {
    if (!sidebar.matches && event.target.closest('a')) contents.open = false;
  });

  // A copied URL can point to an ID that did not exist until the directory rendered.
  let fragment;
  try {
    fragment = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    fragment = '';
  }
  generatedIds.get(fragment)?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function followArticleContents(contents, article, entries) {
  const viewport = contents.querySelector('nav');
  let active = -1;
  let frame = 0;

  const revealCurrent = () => {
    if (!contents.open || active < 0 || contents.matches(':hover, :focus-within')) return;
    const bounds = viewport.getBoundingClientRect();
    const link = entries[active].link.getBoundingClientRect();
    const padding = 8;
    // Scroll only the directory, never the document or its ancestors.
    if (link.top < bounds.top + padding) {
      viewport.scrollTop += link.top - bounds.top - padding;
    } else if (link.bottom > bounds.bottom - padding) {
      viewport.scrollTop += link.bottom - bounds.bottom + padding;
    }
  };

  const update = () => {
    frame = 0;
    // The heading remains current throughout its body, including long sections
    // where no heading is visible. Binary search also handles fast scrolls.
    const line = parseFloat(getComputedStyle(entries[0].heading).scrollMarginBlockStart) || 24;
    let low = 0;
    let high = entries.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (entries[middle].heading.getBoundingClientRect().top <= line + 1) low = middle + 1;
      else high = middle;
    }
    let next = Math.max(0, low - 1);
    // Short final sections may never reach the reading line at the page end.
    if (window.scrollY > 0 && article.getBoundingClientRect().bottom <= window.innerHeight &&
        entries.at(-1).heading.getBoundingClientRect().top < window.innerHeight) {
      next = entries.length - 1;
    }
    if (next !== active) {
      if (active >= 0) entries[active].link.removeAttribute('aria-current');
      active = next;
      entries[active].link.setAttribute('aria-current', 'location');
    }
    revealCurrent();
  };
  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', schedule);
  contents.addEventListener('toggle', schedule);
  contents.addEventListener('pointerleave', schedule);
  contents.addEventListener('focusout', schedule);
  // Image loads, fonts and expanding content can move the headings after load.
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(article);
  article.addEventListener('load', schedule, true);
  document.fonts?.ready.then(schedule);
  schedule();
}

renderArticleContents();
