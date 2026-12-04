const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const schemeButton = document.querySelector('[data-scheme]');

function isDark() {
  const scheme = root.dataset.colorScheme;
  return scheme === 'dark' || (scheme === 'auto' && systemDark.matches);
}

function updateSchemeButton() {
  const dark = isDark();
  schemeButton?.setAttribute('aria-pressed', String(dark));
  schemeButton?.setAttribute('aria-label', dark ? '切换到浅色模式' : '切换到深色模式');
}

schemeButton?.addEventListener('click', () => {
  const scheme = isDark() ? 'light' : 'dark';
  root.dataset.colorScheme = scheme;
  try {
    localStorage.setItem('woodland-color-scheme', scheme);
  } catch {
    // The current page still reflects the selection.
  }
  updateSchemeButton();
});
systemDark.addEventListener('change', updateSchemeButton);
updateSchemeButton();

const header = document.querySelector('[data-header]');
const menuButton = header?.querySelector('[data-menu]');
const navigation = header?.querySelector('.primary-nav');
const accountMenu = header?.querySelector('[data-account]');
const accountTrigger = accountMenu?.querySelector('summary');
const mobile = matchMedia('(max-width: 780px)');
const categoryBrowser = document.querySelector('[data-category-browser]');
if (categoryBrowser) {
  const setCategoryLayout = () => { categoryBrowser.open = !mobile.matches; };
  setCategoryLayout();
  mobile.addEventListener('change', setCategoryLayout);
}

function setMenu(open) {
  menuButton?.setAttribute('aria-expanded', String(open));
  menuButton?.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  header?.toggleAttribute('data-open', open);
}

function setSubmenu(button, open) {
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? '收起子菜单' : '展开子菜单');
  button.closest('li').toggleAttribute('data-submenu-open', open);
}

const submenuButtons = Array.from(navigation?.querySelectorAll('[data-submenu]') ?? []);
function closeSubmenus() {
  submenuButtons.forEach((button) => setSubmenu(button, false));
}

menuButton?.addEventListener('click', () => {
  const open = !header.hasAttribute('data-open');
  setMenu(open);
  if (open) {
    if (accountMenu) accountMenu.open = false;
    navigation.querySelector('a')?.focus();
  } else closeSubmenus();
});
accountMenu?.addEventListener('toggle', () => {
  if (!accountMenu.open) return;
  setMenu(false);
  closeSubmenus();
});
accountMenu?.addEventListener('focusout', (event) => {
  if (!accountMenu.contains(event.relatedTarget)) accountMenu.open = false;
});
mobile.addEventListener('change', () => {
  setMenu(false);
  closeSubmenus();
});
submenuButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    setSubmenu(button, open);
    if (!open) {
      button.closest('li').querySelectorAll('[data-submenu]').forEach((child) => {
        if (child !== button) setSubmenu(child, false);
      });
    }
  });
});
document.addEventListener('pointerdown', (event) => {
  if (accountMenu?.open && !accountMenu.contains(event.target)) accountMenu.open = false;
  if (header?.contains(event.target)) return;
  setMenu(false);
  closeSubmenus();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (accountMenu?.open) {
    accountMenu.open = false;
    accountTrigger.focus();
    return;
  }
  const closestSubmenu = document.activeElement?.closest('[data-submenu-open]');
  if (closestSubmenu) {
    const button = closestSubmenu.querySelector(':scope > [data-submenu]');
    setSubmenu(button, false);
    button.focus();
  } else if (header?.hasAttribute('data-open')) {
    setMenu(false);
    closeSubmenus();
    menuButton.focus();
  } else {
    closeSubmenus();
  }
});

const currentPath = location.pathname.replace(/\/+$/, '');
navigation?.querySelectorAll('a[href]').forEach((link) => {
  const target = new URL(link.href, location.href);
  if (target.origin === location.origin && target.pathname.replace(/\/+$/, '') === currentPath && !target.hash) {
    link.setAttribute('aria-current', 'page');
  }
});

document.querySelector('[data-search]')?.addEventListener('click', () => {
  window.SearchWidget?.open();
});
