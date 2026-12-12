'use strict';
// Inline 24x24 stroke icons (currentColor). Shared by the widget and the settings page
// (copied there by tools/sync-icons.js). Works in Node (module.exports) and the browser (window.RD_ICONS).
(function (root) {
  var ICONS = {
    umido: '<path d="M12 7c-1.5-1-5-1.2-6.5 1.5S5 15 7 18s3 3 5 2c2 1 3 1 5-2s2.5-6.5 1-9.5S13.5 6 12 7z"/><path d="M12 7c0-2 1-3.5 3-4"/>',
    plastica: '<path d="M10 2h4v3l1.5 2.5V20a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V7.5L10 5V2z"/><path d="M8.5 12h7"/>',
    carta: '<path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M14 2v5h5M8 13h8M8 17h6"/>',
    vetro: '<path d="M9.5 2h5v4c0 1.5 2 2.5 2 5v9a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-9c0-2.5 2-3.5 2-5V2z"/><path d="M7.5 14h9"/>',
    indifferenziato: '<path d="M4 7h16M10 3h4M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M10 11v6M14 11v6"/>',
    verde: '<path d="M20 4C9 4 4 9 4 15a5 5 0 0 0 5 5c6 0 11-5 11-16z"/><path d="M4 20c3-6 7-9 11-11"/>',
    pannolini: '<path d="M8 3L3 7l3 3 2-1v12h8V9l2 1 3-3-5-4a4 4 0 0 1-8 0z"/>',
    custom: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    none: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  };
  function svg(key, extra) {
    var inner = ICONS[key] || ICONS.custom;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + inner + '</svg>';
  }
  var api = { ICONS: ICONS, svg: svg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RD_ICONS = api;
}(typeof window !== 'undefined' ? window : this));
