import {RESERVES,RESERVE_VERSION as pinnedReserve,RESERVE_COUNT} from './rezerva.mjs';
import {RESERVE_VERSION,scope,portable,validPack,stamp,pin} from './kos-format.mjs?v=futbal-kos-1';
export function reserve(l,g){
 const cell=RESERVES[l]?.[g];
 if(!scope(l,g)||pinnedReserve!==RESERVE_VERSION||RESERVE_COUNT!==120||!Array.isArray(cell)||cell.length!==RESERVE_COUNT||cell.some(q=>q.locale!==l||q.grade!==g))throw new RangeError('Missing exact football reserve');
 return cell.map(portable);
}
export function makeFeed(pack,prepareFeed){
 if(!validPack(pack)||typeof prepareFeed!=='function')throw new TypeError('Invalid saved football questions');
 const {id,grade,locale,reserveId}=pack,reserveQuestions=reserve(locale,grade);
 if(stamp(reserveQuestions)!==pack.reserveStamp)throw new RangeError('Football reserve changed');
 const prepared=prepareFeed({id,grade,locale,questions:pack.questions.map(portable),reserveId,reserveQuestions});
 if(!Object.entries(pin(pack)).every(([k,x])=>prepared?.[k]===x))throw new RangeError('Football feed changed');
 return prepared;
}
