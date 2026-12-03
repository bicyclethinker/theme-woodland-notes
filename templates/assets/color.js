document.documentElement.dataset.js = 'true';

try {
  const savedScheme = localStorage.getItem('woodland-color-scheme');
  if (savedScheme === 'dark' || savedScheme === 'light') {
    document.documentElement.dataset.colorScheme = savedScheme;
  }
} catch {
  // System color preference works when browser storage is unavailable.
}
