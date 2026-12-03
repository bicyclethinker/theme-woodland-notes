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
    hierarchy.push({ level, item });
  }

  const sidebar = window.matchMedia('(min-width: 56rem)');
  const updateLayout = () => { contents.open = sidebar.matches; };
  updateLayout();
  sidebar.addEventListener('change', updateLayout);
  contents.parentElement.classList.add('has-reading-toc');
  contents.hidden = false;
  list.addEventListener('click', (event) => {
    if (!sidebar.matches && event.target.closest('a')) contents.open = false;
  });

  // A copied URL can point to an ID that did not exist until the directory rendered.
  let fragment;
  try {
    fragment = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return;
  }
  generatedIds.get(fragment)?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

renderArticleContents();
