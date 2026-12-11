import {RESERVES,RESERVE_VERSION as pinnedReserve,RESERVE_COUNT} from './rezerva.mjs';
import {RESERVE_VERSION,scope,portable,feedFromPack} from './kos-format.mjs?v=futbal-spolocny-2';
export function reserve(l,g){
 const cell=RESERVES[l]?.[g];
 if(!scope(l,g)||pinnedReserve!==RESERVE_VERSION||RESERVE_COUNT!==120||!Array.isArray(cell)||cell.length!==RESERVE_COUNT||cell.some(q=>q.locale!==l||q.grade!==g))throw new RangeError('Missing exact football reserve');
 return cell.map(portable);
}
export function makeFeed(pack,prepareFeed){
 return feedFromPack(pack,prepareFeed,pack?.version===1?reserve(pack.locale,pack.grade):pack?.reserveQuestions);
}
