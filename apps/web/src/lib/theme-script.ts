/** Inline script — runs before paint to avoid theme flash. */
export const themeInitScript = `(function(){try{var k='shop-os-theme';var s=localStorage.getItem(k);var t=s||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;
