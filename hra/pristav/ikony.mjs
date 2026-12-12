const shapes = {
  close:
    '<circle cx="16" cy="16" r="13" fill="#e88164"/><path stroke="white" stroke-width="3" d="M11 11l10 10M11 21l10-10"/>',
  help: '<circle cx="16" cy="16" r="13" fill="#75cbda"/><path stroke-width="3" d="M11 12c0-7 11-7 11 0 0 4-6 3-6 7m0 4v.5"/>',
  undo: '<path fill="#7ed2dc" d="M13 4 2 14l11 9v-6c8 0 12 3 15 10q3-17-15-17z"/>',
  reset: '<path stroke-width="4" d="M25 10a11 11 0 1 0 1 10"/><path fill="#ffb535" d="m27 3-11 10 12 1z"/>',
  hint: '<path fill="#ffe054" d="M12 23C10 17 6 17 6 11a10 10 0 0 1 20 0c0 6-4 6-6 12z"/><path d="M12 26h8m-7 3h6m-3-7v-8l-3-3m3 3 3-3"/>',
  dispatch:
    '<circle cx="16" cy="15" r="10" fill="#ffcf90"/><path fill="#6cc6cf" d="M5 11Q16-7 27 11zM5 30c1-8 21-8 22 0z"/><path d="M4 17C0-3 32-3 28 17l-3 4h-7M13 14v1m6-1v1"/><path stroke-width="5" d="M5 14v5m22-5v5"/>',
  log: '<path fill="#49a89c" d="M6 3h21v26H6z"/><path d="M4 8h5M4 16h5M4 24h5"/><g stroke="#fff9cd"><circle cx="17.5" cy="11" r="2.5"/><path d="M17.5 14v9M12 18q5 10 11 0m-9-2h7"/></g>',
  send: '<path fill="#ffdd70" d="m2 12 27-9-7 26-7-10-6 5 1-7z"/><path d="M15 19 29 3 10 17"/>',
  anchor:
    '<g stroke="#dd8614" stroke-width="3.3"><circle cx="16" cy="6" r="4" fill="#ffe292"/><path d="M16 11v17M9 14h14M4 19q12 19 24 0M3 23l1-5 5 2m20 3-1-5-5 2"/></g>',
  coin: '<circle cx="16" cy="16" r="13" fill="#ffca40" stroke="#b97616"/><path fill="#ad6703" stroke="none" d="m16 7 4 6 5 3-5 3-4 6-4-6-5-3 5-3z"/>',
  home: '<path fill="#ffefc2" d="M6 14h20v15H6z"/><path fill="#ef754e" d="M2 14 16 2l14 12-4 2-10-9-10 9z"/><path fill="#40938b" d="M13 19h6v10h-6z"/>',
  lock: '<path stroke-width="3" d="M9 16V9a7 7 0 0 1 14 0v7"/><rect x="5" y="13" width="22" height="16" rx="3" fill="#ffcc5a"/><path d="M16 19v4"/>',
  ok: '<circle cx="16" cy="16" r="13" fill="#7dcc8d"/><path stroke-width="3" d="m9 16 5 5 9-10"/>',
};
export function icon(name) {
  const el = document.createElement('span');
  el.setAttribute('aria-hidden', 'true');
  el.className = 'pt-icon';
  const svg = shapes[name] || shapes[{ turn: 'reset', retry: 'reset', submit: 'ok', next: 'send' }[name]];
  if (svg)
    el.innerHTML =
      '<svg viewBox="0 0 32 32" stroke="#234555" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2" fill="none">' +
      svg +
      '</svg>';
  else el.classList.add('fw-picture', 'fw-pic-' + (name.startsWith('F') ? name : 'pristav'));
  return el;
}
