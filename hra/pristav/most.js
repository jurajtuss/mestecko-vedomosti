'use strict';
const PortGame = (() => {
  let read,
    write,
    opening = false;
  function bind(r, w) {
    read = r;
    write = w;
  }
  function available() {
    return read?.()?.priebeh?.vystavba?.land?.some(a => a.id === 'pristav' && a.progress === 12);
  }
  async function open() {
    if (opening || !available() || document.querySelector('.port-game')) return;
    opening = true;
    try {
      const game = await import('./hra.mjs?v=etapa4-pristav-3d-1');
      if (available()) await game.open(read, write);
    } catch (error) {
      console.error(error);
      alert(PortText.get(kodRozhrania(read().nastavenia), 'error'));
    } finally {
      opening = false;
    }
  }
  return { bind, available, open };
})();
