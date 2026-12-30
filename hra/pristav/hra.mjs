import * as R from './pravidla.mjs?v=vlna1-20261221';
import { solve, choices, vectors } from './pohyb.mjs';
import { createScene } from './scena.mjs?v=etapa4-pristav-3d-1';
import { icon } from './ikony.mjs';

const levels = ['easy', 'medium', 'hard'];
const day = p => MestoCas.day(new Date(), p.rodic?.miesto || null);
const conf = s => [kodRozhrania(s.nastavenia), MestoPredmety.settings(s).rocnik].join('/');
function el(tag, cls = '', text) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
function label(img, text) {
  const row = el('span', 'pt-label');
  row.append(icon(img), el('span', '', text));
  return row;
}
export async function open(read, write) {
  const config = conf(read()),
    code = kodRozhrania(read().nastavenia),
    t = k => PortText.get(code, k);
  const state = () => read().priebeh.pristav3d || R.fresh();
  let h = state(),
    scene = null,
    busy = false,
    closed = false,
    selected = -1,
    hint = null,
    drag = null;
  const dialog = el('dialog', 'port-game'),
    pop = el('dialog', 'pt-dialog');
  dialog.lang = pop.lang = code;
  dialog.setAttribute('aria-label', t('port'));
  const header = el('header', 'pt-top'),
    name = el('div', 'pt-name'),
    progress = el('strong', 'pt-progress'),
    goal = el('p', 'pt-goal'),
    host = el('div', 'pt-world'),
    side = el('section', 'pt-side'),
    metrics = el('div', 'pt-metrics'),
    note = el('p', 'pt-note'),
    commands = el('div', 'pt-tools');
  note.setAttribute('aria-live', 'polite');
  progress.setAttribute('aria-live', 'polite');
  function button(key, handler, caption = t(key), img = key) {
    const btn = el('button', 'pt-btn');
    btn.type = 'button';
    btn.dataset.pt = key;
    btn.append(label(img, caption));
    btn.onclick = handler;
    return btn;
  }
  function close() {
    if (closed) return;
    closed = true;
    scene?.dispose();
    scene = null;
    pop.close();
    pop.remove();
    dialog.close();
    dialog.remove();
    document.dispatchEvent(new CustomEvent('mesto:pristav', { detail: false }));
  }
  const exit = button('close', close),
    logButton = button('log', ledger),
    helpButton = button('help', help);
  const controls = {
    send: button('send', () => go(find('exit'))),
    turn: button('turn', () => go(find('turn'))),
    undo: button('undo', () => back(false)),
    reset: button('reset', () => back(true)),
    hint: button('hint', () => {
      const m = solve(h.round.board).path?.[0];
      if (m) select(m.i, m);
    }),
    dispatch: button('dispatch', ask),
  };
  name.append(icon('ship'), el('strong', '', t('title')));
  header.append(name, helpButton, logButton, exit);
  commands.append(...Object.values(controls));
  side.append(metrics, note, commands);
  dialog.append(header, goal, host, progress, side);
  document.body.append(dialog, pop);
  dialog.oncancel = e => {
    e.preventDefault();
    close();
  };
  dialog.showModal();
  lock(false);
  document.dispatchEvent(new CustomEvent('mesto:pristav', { detail: true }));
  function lock(value) {
    busy = value;
    if (value) drag = null;
    host.inert = value;
    commands.inert = value;
    logButton.disabled = helpButton.disabled = value;
    dialog.dataset.busy = String(value);
  }
  function modal(key, items, buttons, cancel = null) {
    if (pop.open) pop.close();
    const body = el('div', 'pt-scroll'),
      footer = el('div', 'pt-footer');
    body.append(el('h2', '', t(key)), ...items);
    footer.append(...buttons);
    pop.replaceChildren(body, footer);
    pop.setAttribute('aria-label', t(key));
    pop.oncancel = e => {
      if (cancel) {
        e.preventDefault();
        cancel();
      }
    };
    pop.showModal();
    body.scrollTop = 0;
    return body;
  }
  function error() {
    if (closed) return;
    lock(false);
    modal('error', [], [button('close', close)], close);
  }
  async function commit(change) {
    const rev = h.rev;
    let ok;
    try {
      ok = await write(s => (conf(s) === config ? R.update(s, rev, change) : null));
    } catch (err) {
      console.error(err);
      error();
      return false;
    }
    if (closed) return false;
    h = state();
    if (!ok || h.rev !== rev + 1) {
      error();
      return false;
    }
    return true;
  }
  function remaining() {
    const left = R.quota(h, day(read().priebeh));
    return left ? t('left') + ' · ' + left : t('practice');
  }
  function receipt() {
    const result = h.receipt;
    if (!result) {
      choose();
      return;
    }
    const summary = el('div', 'pt-stats'),
      items = [summary];
    summary.append(
      label('ship', t('loaded') + ' ' + result.loaded),
      label('log', t('moves') + ' ' + result.moves)
    );
    if (result.anchor) summary.append(label('anchor', t('anchor')));
    const award = el('div', 'pt-award');
    award.append(label('coin', result.award ? '+' + result.award : t('practice')));
    items.push(award);
    if (result.award)
      items.push(el('p', '', t('base') + ' ' + result.base + ' · ' + t('extra') + ' +' + result.bonus));
    if (R.thresholds.includes(h.count))
      items.push(
        label('ship', t('rank' + (R.rank(h.count) - 1)) + ' · ' + t('ship' + (R.rank(h.count) - 1)))
      );
    if (result.award) items.push(el('p', '', remaining()));
    modal(
      'success',
      items,
      [
        button('next', () => (h.count < 3 ? begin(0) : choose())),
        button('log', ledger),
        button('home', close),
      ],
      close
    );
  }
  function choose() {
    const cards = el('div', 'pt-list'),
      paid = R.quota(h, day(read().priebeh)) > 0;
    levels.forEach((key, i) => {
      const b = button(key, () => begin(i), t(key), 'ship');
      const bonus = R.lines(read().priebeh).filter(Boolean).length * 5;
      b.append(
        el('small', '', i ? '6 × 6' : '5 × 5'),
        label('coin', paid ? '+' + (R.bases[i] + bonus) : '0')
      );
      cards.append(b);
    });
    modal('choose', [el('p', '', remaining()), cards], [button('log', ledger), button('home', close)], close);
  }
  function help() {
    const ok = () => pop.close();
    modal(
      'help',
      ['goal', 'select', 'move', 'clear', 'reverse', 'turnTip', 'rule', 'anchorRule'].map((key, i) =>
        label(['ship', 'send', 'hint', 'send', 'undo', 'turn', 'dispatch', 'anchor'][i], t(key))
      ),
      [button('ok', ok)],
      ok
    );
  }
  function ledger() {
    const stats = el('div', 'pt-stats'),
      list = el('div', 'pt-list'),
      sum = h.cargo.reduce((a, b) => a + b, 0);
    stats.append(
      label('ship', t('ships') + ' ' + h.count),
      label('log', t('cargo') + ' ' + sum),
      label('anchor', t('anchor') + ' ' + h.anchors)
    );
    h.cargo.forEach((qty, i) =>
      stats.append(label(i === 4 ? 'ship' : 'F' + (i + 1), i === 4 ? t('crates') + ' ' + qty : String(qty)))
    );
    for (let i = 0; i < 5; i++) {
      const allowed = i < R.rank(h.count);
      const b = button(
        'ship' + i,
        async () => {
          list.inert = true;
          if (!(await commit(s => R.chooseShip(s, i)))) return;
          if (h.round) buildScene();
          ledger();
        },
        t('ship' + i),
        allowed ? 'ship' : 'lock'
      );
      b.disabled = !allowed;
      b.setAttribute('aria-pressed', String(allowed && h.ship === i));
      b.append(el('small', '', R.thresholds[i] + ' · ' + t('rank' + i)));
      list.append(b);
    }
    const dismiss = () => {
      pop.close();
      if (!h.round) h.receipt ? receipt() : choose();
    };
    modal('log', [stats, list], [button('ok', dismiss)], dismiss);
  }
  async function begin(level) {
    if (busy || closed) return;
    lock(true);
    pop.close();
    const id = crypto.randomUUID?.() || Date.now() + '-' + Math.random(),
      seed = crypto.getRandomValues(new Uint32Array(1))[0];
    try {
      if (await commit(s => R.start(s, level, id, seed))) buildScene();
    } catch (e) {
      console.error(e);
      error();
    }
  }
  function buildScene() {
    scene?.dispose();
    scene = null;
    try {
      const cas = MestoCas.here();
      const season =
        (typeof MestoCas.theme === 'function' ? MestoCas.theme(read().priebeh?.ozdoby, cas.season) : null) ||
        'leto';
      scene = createScene(host, h.round, h.ship, R.lines(read().priebeh), cas.night, season);
      host.dataset.phase = 'ready';
      host.dataset.season = season;
      host.dataset.ship = String(h.ship);
      select(-1);
      lock(false);
    } catch (e) {
      console.error(e);
      error();
    }
  }
  function find(kind) {
    return choices(h.round.board, selected).find(m => m.kind === kind);
  }
  function tally(loaded) {
    progress.textContent = t('loaded') + ' ' + loaded + ' / ' + h.round.initial.trucks.length;
  }
  function select(index, advice = null) {
    const r = h.round;
    selected = index;
    hint = advice;
    scene.show(r.board, r.loaded, index, hint);
    tally(r.loaded.length);
    const moves = choices(r.board, index),
      send = find('exit'),
      turn = find('turn');
    controls.send.disabled = !send;
    controls.send.hidden = !!turn && !send;
    controls.turn.hidden = !turn;
    controls.undo.disabled = controls.reset.disabled = !r.history.length;
    controls.dispatch.disabled = r.helped;
    controls.turn.classList.toggle('pt-accent', hint?.kind === 'turn');
    controls.send.classList.toggle('pt-accent', hint?.kind === 'exit');
    metrics.replaceChildren(
      el('strong', '', r.tutorial >= 0 ? t('tutorial') + ' ' + (r.tutorial + 1) + '/3' : t(levels[r.level])),
      el('span', '', t('moves') + ' ' + r.moves)
    );
    if (!r.helped) metrics.append(label('anchor', '≤ ' + (r.min + (r.level ? 3 : 2))));
    goal.textContent = t('goal');
    note.textContent = t(
      index === -1
        ? 'select'
        : !moves.length
          ? 'blocked'
          : hint?.kind === 'turn'
            ? 'turnTip'
            : hint?.kind === 'move'
              ? hint.by < 0
                ? 'reverse'
                : 'move'
              : send
                ? 'clear'
                : turn
                  ? 'turnTip'
                  : 'move'
    );
    if (!R.quota(h, day(read().priebeh))) goal.textContent = t('practice') + ' · ' + t('goal');
  }
  async function back(reset) {
    if (busy) return;
    lock(true);
    try {
      if (await commit(s => R.undo(s.round, reset))) {
        select(-1);
        lock(false);
      }
    } catch (e) {
      console.error(e);
      error();
    }
  }
  async function complete() {
    const id = h.round.id;
    if (!(await commit((s, p) => R.finish(p, s, id, day(p))))) return;
    if (metrics.children[1]) metrics.children[1].textContent = t('moves') + ' ' + h.receipt.moves;
    note.textContent = t('go');
    controls.undo.disabled = controls.reset.disabled = true;
    sfx('shipHorn');
    if (scene) await scene.depart();
    if (!closed) {
      lock(false);
      receipt();
    }
  }
  const sfx = id => {
    try { document.dispatchEvent(new CustomEvent('mesto:zvuk', { detail: id })); } catch {}
  };
  async function animateLast() {
    const r = h.round,
      last = r.history.at(-1),
      loaded = r.loaded.slice(0, last.count);
    let b = last.before;
    note.textContent = t(
      last.actions.some(a => a.kind === 'exit')
        ? 'loading'
        : last.actions[0].kind === 'turn'
          ? 'turnTip'
          : 'move'
    );
    for (const action of last.actions) {
      sfx(action.kind === 'exit' ? 'crane' : action.kind === 'turn' ? 'turntable' : 'truck');
      b = await scene.animate(b, loaded, action);
      if (closed) return;
      tally(loaded.length);
    }
    if (!r.board.trucks.some(Boolean)) {
      await complete();
      return;
    }
    select(-1);
    lock(false);
  }
  async function go(action) {
    if (busy || !action) return;
    lock(true);
    try {
      if (await commit(s => R.play(s.round, action))) await animateLast();
    } catch (e) {
      console.error(e);
      error();
    }
  }
  host.onpointerdown = e => {
    if (!scene || busy || drag || !e.isPrimary || e.button !== 0 || !h.round) return;
    const rect = host.getBoundingClientRect();
    const hit = scene.hit(e.clientX - rect.left, e.clientY - rect.top, h.round.board, selected, hint);
    host.setPointerCapture(e.pointerId);
    drag = { ...hit, x: e.clientX, y: e.clientY, id: e.pointerId };
    if (!hit.move && (hit.i !== selected || hint)) select(hit.i);
  };
  function dragTarget(e) {
    const { x, y, sx, sy, i } = drag,
      t = h.round.board.trucks[i];
    if (!t) return null;
    const [dx, dy] = vectors[t.d],
      along = ((e.clientX - x) * dx) / sx + ((e.clientY - y) * dy) / sy;
    const moves = choices(h.round.board, i);
    const exit = moves.find(m => m.kind === 'exit');
    if (exit && along >= Math.abs(exit.x - t.x) + Math.abs(exit.y - t.y) - 0.5) return exit;
    return moves.find(m => m.by === Math.round(along));
  }
  host.onpointermove = e => {
    if (!drag || drag.id !== e.pointerId || drag.move || drag.i < 0 || busy) return;
    const m = dragTarget(e);
    if (m !== null && m !== undefined && drag.last !== m.by + m.kind) {
      drag.last = m.by + m.kind;
      scene.show(h.round.board, h.round.loaded, selected, m);
    }
  };
  host.onpointerup = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const m = drag.move || dragTarget(e),
      wasDrag = drag.last;
    drag = null;
    if (m) go(m);
    else if (wasDrag) select(selected);
  };
  host.onlostpointercapture = host.onpointercancel = () => {
    if (drag) {
      drag = null;
      if (!busy) select(selected);
    }
  };
  host.addEventListener('touchstart', e => {
    if (drag && e.cancelable) e.preventDefault();
  }, { passive: false });
  host.addEventListener('touchmove', e => {
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  async function ask() {
    if (busy || h.round.helped) return;
    lock(true);
    try {
      const data = await import('../js/garaz-kos.mjs?v=vlna-a-20261230-1');
      const bank = await data.prepareUpgradeCatalogue(MestoPredmety.settings(read()));
      if (closed) return;
      const item = MestoGarazUpravy.resumeOrPick(read(), bank, 'pristav');
      if (!item) throw Error('catalogue');
      const q = item.q,
        selectedAnswers = new Set(),
        answers = el('div', 'pt-options'),
        feedback = el('div', 'pt-feedback'),
        count = el('strong', 'pt-count'),
        submit = button('submit', grade);
      let graded = false;
      const dismiss = () => {
        globalThis.MestoHlas?.stop();
        pop.close();
        lock(false);
      };
      const closeQuestion = button('close', dismiss);
      for (const value of q.kind === 'chyba' ? q.tokens : q.options) {
        const val = q.kind === 'chyba' ? MestoTypyOtazok.strip(value) : value;
        const b = el('button', 'pt-btn', value);
        b.type = 'button';
        b.dataset.value = val;
        b.onclick = () => {
          if (graded) return;
          if (selectedAnswers.has(val)) selectedAnswers.delete(val);
          else {
            if (q.required === 1 || q.kind === 'chyba') selectedAnswers.clear();
            if (selectedAnswers.size < q.required) selectedAnswers.add(val);
          }
          refresh();
        };
        answers.append(b);
      }
      function refresh() {
        count.textContent =
          q.required > 1 ? t('answer') + ' · ' + selectedAnswers.size + ' / ' + q.required : '';
        for (const b of answers.children)
          b.setAttribute('aria-pressed', String(selectedAnswers.has(b.dataset.value)));
        submit.disabled = !selectedAnswers.size;
      }
      refresh();
      const promptEl = el('p', 'pt-prompt', q.prompt);
      const promptNode = globalThis.MestoHlas?.attach
        ? globalThis.MestoHlas.attach(promptEl, q.prompt, q.sourceLang || item.lang, item.lang, item.subject, q.options)
        : promptEl;
      const diag = globalThis.MestoDiagramy?.create?.(item.id, q.prompt, item.subject) || null;
      modal(
        'dispatch',
        [el('small', '', t('rule')), promptNode, ...(diag ? [diag] : []), count, answers, feedback],
        [submit, closeQuestion],
        dismiss
      );
      answers.inert = true;
      if (!await MestoHistoria.observe(item, item.token, 'pristav', item, answers)) {
        dismiss();
        throw Error('stale');
      }
      answers.inert = false;
      async function grade() {
        if (graded || submit.disabled) return;
        globalThis.MestoHlas?.stop();
        const credit = MestoOdpovede.grade(
          q,
          q.kind === 'chyba' ? [...selectedAnswers][0] : [...selectedAnswers]
        );
        if (credit == null) return;
        graded = true;
        submit.disabled = closeQuestion.disabled = true;
        answers.inert = true;
        pop.oncancel = e => e.preventDefault();
        const ok = await commit((s, p, latest) => {
          if (!MestoGarazUpravy.stillAllowed(latest, item)) return false;
          if (s.round.helped || s.lastToken === item.token || p.otvoreneMini?.pristav?.token !== item.token) return false;
          delete p.otvoreneMini.pristav;
          if (credit === 1 && !R.play(s.round, null, true)) return false;
          s.lastToken = item.token;
          const previous = p.tovarneOtazky?.recent || {};
          p.tovarneOtazky = {
            lastSubject: item.subject,
            recent: {
              ...previous,
              [item.subject]: [item.id, ...(previous[item.subject] || []).filter(k => k !== item.id)].slice(
                0,
                8
              ),
            },
          };
          FactoryWorkshop.recordAnswer(p, item, credit, 'port');
          return true;
        });
        if (!ok || closed) return;
        MestoOdpovede.sound(credit);
        if (credit === 1) {
          pop.close();
          await animateLast();
          return;
        }
        const whyEl = el('p', '', q.why);
        const whyNode = q.why && globalThis.MestoHlas?.attachExplanation
          ? globalThis.MestoHlas.attachExplanation(whyEl, q.why, q.sourceLang || item.lang, item.lang)
          : whyEl;
        feedback.append(
          el('strong', '', t(credit ? 'partial' : 'wrongAnswer')),
          ...MestoOdpovede.solution(q, item.lang).split('\n').map(line => el('p', '', line)),
          whyNode
        );
        if (credit === 0.5) MestoOdpovede.practice(feedback, q, item.lang, bank.grade);
        closeQuestion.disabled = false;
        pop.oncancel = e => {
          e.preventDefault();
          dismiss();
        };
        submit.replaceWith(
          button('retry', () => {
            dismiss();
            ask();
          })
        );
        feedback.scrollIntoView({ block: 'nearest' });
      }
    } catch {
      note.textContent = t('questionUnavailable');
      lock(false);
    }
  }
  try {
    if (h.round) {
      if (h.round.board.trucks.some(Boolean)) buildScene();
      else {
        lock(true);
        await complete();
      }
    } else if (h.receipt) receipt();
    else if (h.count < 3) await begin(0);
    else choose();
  } catch (e) {
    console.error(e);
    error();
  }
}
