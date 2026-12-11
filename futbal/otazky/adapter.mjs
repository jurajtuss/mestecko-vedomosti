import {BANK, BANK_VERSION} from './banka.mjs?v=sk-20261211';
import {RESERVES, RESERVE_VERSION, RESERVE_COUNT} from './rezerva.mjs';
export {BANK_VERSION};
// grade is the authoritative selected grade, locale the exact UI language.
function findCell(locale, grade) {
  if (typeof locale !== 'string' || !Object.hasOwn(BANK, locale)
      || !Number.isInteger(grade) || grade < 1 || grade > 9) throw new RangeError('Unsupported exact football language/grade');
  const cell = BANK[locale][String(grade)];
  if (!Array.isArray(cell) || !cell.length || cell.some(q => q.locale !== locale || q.grade !== grade))
    throw new RangeError('Football question cell unavailable');
  return cell;
}
function reserveCell(locale,grade) {
  const xs=RESERVES[locale]?.[String(grade)];
  if(!Array.isArray(xs)||xs.length!==RESERVE_COUNT||xs.some(q=>q.locale!==locale||q.grade!==grade))
    throw new RangeError('Exact football reserve question cell unavailable');
  return xs;
}
export function footballCoverage({locale, grade}) {
  const cell=findCell(locale, grade);
  return {count:cell.length, reserveCount:reserveCell(locale,grade).length,subjects:[...new Set(cell.map(q=>q.subject))]};
}
export function createFootballFeed({locale, grade}, prepareFeed) {
  if (typeof prepareFeed !== 'function') throw new TypeError('Football core prepareFeed is required');
  const cell=findCell(locale, grade);
  const portable=({id,subject,prompt,options,correctIndex})=>({id,subject,prompt,options:[...options],correctIndex,grade,locale});
  const questions=cell.map(portable), reserveQuestions=reserveCell(locale,grade).map(portable);
  return prepareFeed({id:BANK_VERSION+'/'+locale+'/'+grade, grade, locale, questions,
    reserveId:RESERVE_VERSION+'/'+locale+'/'+grade, reserveQuestions});
}
