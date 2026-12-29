// Deterministically refresh all 63 hra/garaz-kos/cells/*/*.json from authoritative JS sources.
// Preserves 100% of existing IDs, order, proofs, levels, and sportPrompt fields; validates via openCatalogue.
// Usage: node tools/qa/obnov-garaz-kos.mjs [--write]
import {runtime, read, config} from '../../tests/vlna1-runtime.mjs';
import {LOCALES} from '../../hra/garaz-kos/grade-proof.mjs';
import {openCatalogue} from '../../hra/garaz-kos/catalogue.mjs';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const hash = v => createHash('sha256').update(v).digest('hex');
const folder = 'hra/garaz-kos/';
const index = JSON.parse(read(folder + 'index.json'));
const write = process.argv.includes('--write');
const {run} = runtime();
const {regularPool} = run('MestoPredmety');
const {pool, view} = run('MestoUcivo');
const {numbers: formatNumbers} = run('MestoPrekladUloh');
const translate = run(`(id,word,l,g)=>{
 if(l==='sk'||l==='en')return word;
 const raw=ucivoPodlaId[id]?.[word]?.[jazykovyStlpec[l]];
 if(raw)return raw;
 if(/^(?:[0-9,.\u00a0 ]+(?: A| g| °C| W| J| m\\/s| km\\/s| kg\\/m³)?|H₂O|HO₂|H₂O₂|OH|NaCl|KCl|NaOH|HCl|CO₂|CO|C₂O|O₂|I = [VR] [×÷] [RV])$/.test(word))return MestoPrekladUloh.numbers(word,l);
 return null;
}`);

const allSubjects = ['slovencina', 'anglictina', 'logika', 'prirodoveda', 'fyzika', 'chemia'];
const stats = {cells: 0, total: 0, refreshed: 0, changed: 0, missing: []};
const changedBySource = {};

for (const l of LOCALES) {
  for (const g of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const key = l + '/' + g;
    const entry = index.cells[key];
    const path = folder + entry.path;
    const data = JSON.parse(read(path));
    const oldIds = data.items.map(r => r.id);

    // Build authoritative map id -> question object for this locale & grade across all levels 1..9
    const live = new Map();
    for (const subject of allSubjects) {
      for (let level = 1; level <= 9; level++) {
        const cfg = config(l, g, level, 6, 6);
        let list = [];
        try { list = regularPool(subject, {uroven: level}, cfg) || []; } catch {}
        for (const q of list) {
          if (q && q.idOtazky && !live.has(q.idOtazky)) live.set(q.idOtazky, q);
        }
        let ulist = [];
        try { ulist = pool(subject, level, level, cfg) || []; } catch {}
        for (const q of ulist) {
          if (q && q.idOtazky && !live.has(q.idOtazky)) live.set(q.idOtazky, q);
        }
      }
    }

    let cellChanged = false;
    for (const row of data.items) {
      stats.total++;
      // Some cell rows use sourceId === id; ucivo rows have synthesized answers from ucivo.js
      const q = live.get(row.id);
      if (!q) {
        stats.missing.push(`${key}:${row.id}:${row.source}`);
        continue;
      }
      stats.refreshed++;
      let nextPrompt, nextOptions, nextAnswers, nextWhy;
      if (row.localizationSource === 'hra/lang/spolocne-ucivo.js') {
        const v = view(q, l);
        const tr = t => translate(row.id, t, l, g);
        nextPrompt = tr(v.prompt);
        nextOptions = v.options.map(tr);
        nextAnswers = v.answers.map(tr);
        nextWhy = tr(v.why);
        if (![nextPrompt, nextWhy, ...nextOptions, ...nextAnswers].every(Boolean)) continue;
      } else {
        const v = view(q, l);
        if (!v || !v.prompt || !Array.isArray(v.options) || !Array.isArray(v.answers)) continue;
        // Skip rows where fallback locale was returned instead of target locale
        if (v.sourceLang && v.sourceLang !== l) continue;
        nextPrompt = v.prompt;
        nextOptions = v.options;
        nextAnswers = v.answers;
        nextWhy = v.why;
      }
      // Preserve exact structural invariants (same format/count/answers in options)
      if (nextOptions.length !== row.options.length || nextAnswers.length !== row.answers.length) continue;
      if (!nextAnswers.every(a => nextOptions.includes(a))) continue;
      if (
        nextPrompt !== row.prompt ||
        nextWhy !== row.why ||
        JSON.stringify(nextOptions) !== JSON.stringify(row.options) ||
        JSON.stringify(nextAnswers) !== JSON.stringify(row.answers)
      ) {
        row.prompt = nextPrompt;
        row.options = nextOptions;
        row.answers = nextAnswers;
        row.why = nextWhy;
        stats.changed++;
        cellChanged = true;
        changedBySource[row.source] = (changedBySource[row.source] || 0) + 1;
      }
    }

    assert.deepEqual(data.items.map(r => r.id), oldIds, `ID order changed in ${key}`);
    const body = JSON.stringify(data) + '\n';
    entry.count = data.items.length;
    entry.oneTap = data.items.filter(q => q.format === 'choice-one' && q.options.length === 4).length;
    entry.sha256 = hash(body);
    if (write && cellChanged) writeFileSync(path, body, 'utf8');
    else if (write && hash(read(path)) !== entry.sha256) writeFileSync(path, body, 'utf8');
    stats.cells++;
  }
}

index.revision = 'KOS-V1-' + hash(JSON.stringify(index.cells));
const indexBody = JSON.stringify(index, null, 2) + '\n';
const indexDigest = hash(indexBody);

if (write) {
  if (read(folder + 'index.json') !== indexBody) {
    writeFileSync(folder + 'index.json', indexBody, 'utf8');
  }
  for (const path of ['hra/js/garaz-kos.mjs', 'hra/js/pravidla/garaz-upravy.js']) {
    const oldCode = read(path);
    assert.match(oldCode, /KOS-V1-[0-9a-f]{64}/, `Revision pattern missing in ${path}`);
    const hasDigest = /const indexDigest='[0-9a-f]+'/.test(oldCode);
    const code = oldCode
      .replace(/KOS-V1-[0-9a-f]{64}/g, index.revision)
      .replace(/const indexDigest='[0-9a-f]+'/, `const indexDigest='${indexDigest}'`);
    assert.ok(code.includes(index.revision), `Revision update failed in ${path}`);
    if (hasDigest) assert.ok(code.includes(`const indexDigest='${indexDigest}'`), `Digest update failed in ${path}`);
    if (code !== oldCode) writeFileSync(path, code, 'utf8');
  }
}
void formatNumbers;

// Validate every cell via openCatalogue (matching hra/js/garaz-kos.mjs)
if (write) {
  const {SUBJECTS} = await import('../../hra/garaz-kos/grade-proof.mjs');
  const savedIndex = JSON.parse(read(folder + 'index.json'));
  assert.equal(hash(read(folder + 'index.json')), indexDigest);
  assert.equal(savedIndex.revision, index.revision);
  for (const l of LOCALES) {
    for (const g of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const k = l + '/' + g;
      const desc = savedIndex.cells[k];
      const cat = openCatalogue({schema: 1, revision: savedIndex.revision, cells: {[k]: desc}}, async p => {
        assert.equal(p, desc.path);
        const raw = read(folder + p);
        assert.equal(hash(raw), desc.sha256);
        return JSON.parse(raw);
      });
      const lists = await Promise.all(SUBJECTS.filter(s => s !== 'matematika').map(s => cat.list({locale: l, grade: g, subject: s})));
      assert.equal(lists.flat().length, desc.count, `Count mismatch in ${k}`);
    }
  }
}

console.log(JSON.stringify({
  mode: write ? 'WRITE' : 'DRY',
  cells: stats.cells,
  total: stats.total,
  refreshed: stats.refreshed,
  changed: stats.changed,
  missingCount: stats.missing.length,
  missingSample: stats.missing.slice(0, 10),
  changedBySource,
  revision: index.revision,
  indexDigest,
}, null, 2));
