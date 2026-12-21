export const LOCALES=Object.freeze(['sk','en','de','ru','zh-Hans','ja','hi']);
export const SUBJECTS=Object.freeze(['matematika','slovencina','anglictina','logika','prirodoveda','fyzika','chemia']);
const native=['de','ru','zh-Hans','ja','hi'];
// Review of the exact Slovak prompts against the primary/lower secondary SJL standards.
const skSjlReview=Object.freeze({
  'slovencina/g34/30':4,'slovencina/g34/31':4,'slovencina/g34/32':4
});
const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
// Grade 9, reviewed curriculum subsets only. See tests/vlna1-kos.mjs.
const gradeNine = {fyzika:[2,3,4,5,19,20,21,24,25,34,35],chemia:[19,26,27,28,35,39,40]};
export function gradeProof({id,subject,grade,locale,tag,early={}}={}) {
  if(typeof id!=='string'||!Number.isInteger(grade)||grade<1||grade>9||!LOCALES.includes(locale)||!SUBJECTS.includes(subject))return null;
  if((subject==='prirodoveda'&&grade>4)||(['chemia','fyzika'].includes(subject)&&grade<5)||(subject==='anglictina'&&(locale!=='sk'||grade<3)))return null;
  const atlas=/^(prirodoveda|logika-nove|anglictina-nova|fyzika-priprava|chemia-priprava|rodny-(sk|en|de|ru|zh|ja|hi))\/atlas-v1\/g([1-9])\/([a-z0-9][a-z0-9-]{2,63})$/.exec(id);
  if(atlas){
    const [,base,lane,g,slug]=atlas;
    if(+g!==grade)return null;
    if(slug.startsWith('b-')){
      const m=/^b-(f|c|esl|de|ru|zh|ja|hi)([3-9])-([a-z]+)-(0[1-9]|[12][0-9]|30)$/.exec(slug);
      if(!m||m[2]!==g)return null;
      const code=m[1], part=Math.floor((+m[4]-1)/6);
      if(code==='esl'){
        if(base!=='anglictina-nova'||subject!=='anglictina'||locale!=='sk')return null;
        return ['vocabulary','dialogue','grammar','meaning','reading'][part]===m[3]?'declared-grade':null;
      }
      if(grade<7)return null;
      if(code==='f'||code==='c'){
        const expected=code==='f'?'fyzika':'chemia';
        if(subject!==expected||base!==expected+'-priprava')return null;
        const topics=code==='f'?
          ["meranie skupenstvo prenos vymena teplo","svetlo sila tlak pohyb praca","magnet naboj meranie odpor energia"]:
          ["zmesi roztoky delenie latky reakcie","castice prvky oxidy kyseliny reakcie","vazby zdroje derivaty prirodne polymery"];
        return topics[grade-7].split(' ')[part]===m[3]?'declared-grade':null;
      }
      if(subject!=='slovencina'||code!==lane||locale!==(lane==='zh'?'zh-Hans':lane))return null;
      return ['grammar','sentence','meaning','dialogue','reading'][part]===m[3]?'declared-grade':null;
    }
    if(slug.startsWith('a2-')&&(base==='prirodoveda'||base==='logika-nove')){
      if(grade>4)return null;
      const code=base==='logika-nove'?/^a2-(?:classify|order|deduction|space|conditions)-([1-4])(?:0[1-9]|10)-[1-4]$/:/^a2-[a-z-]+-([1-4])(?:0[1-9]|[1-3][0-9]|40)$/;
      const expected=base==='logika-nove'?'logika':'prirodoveda';
      return subject===expected&&code.exec(slug)?.[1]===g?'declared-grade':null;
    }
    if(base==='logika-nove'&&slug.startsWith('review-g1-'))return grade===1&&subject==='logika'&&
      ['de','ru','zh-Hans','ja','hi'].includes(locale)&&/^review-g1-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='anglictina-nova'&&slug.startsWith('review-esl-'))return [4,6,8,9].includes(grade)&&
      subject==='anglictina'&&locale==='sk'&&/^review-esl-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-de'&&slug.startsWith('review-de-'))return grade>=1&&grade<=6&&
      subject==='slovencina'&&locale==='de'&&/^review-de-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-ru'&&slug.startsWith('review-ru-'))return grade>=1&&grade<=6&&
      subject==='slovencina'&&locale==='ru'&&/^review-ru-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-zh'&&slug.startsWith('review-zh-'))return grade>=1&&grade<=6&&
      subject==='slovencina'&&locale==='zh-Hans'&&/^review-zh-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-ja'&&slug.startsWith('review-ja-'))return grade>=1&&grade<=6&&
      subject==='slovencina'&&locale==='ja'&&/^review-ja-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-hi'&&slug.startsWith('review-hi-'))return grade>=1&&grade<=6&&
      subject==='slovencina'&&locale==='hi'&&/^review-hi-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-sk'&&slug.startsWith('review-sk123-'))return grade>=1&&grade<=3&&
      subject==='slovencina'&&locale==='sk'&&/^review-sk123-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-sk'&&slug.startsWith('review-sk45-'))return grade>=4&&grade<=5&&
      subject==='slovencina'&&locale==='sk'&&/^review-sk45-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-sk'&&slug.startsWith('review-sk6-'))return grade===6&&
      subject==='slovencina'&&locale==='sk'&&/^review-sk6-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-sk'&&slug.startsWith('review-sk789-'))return grade>=7&&grade<=9&&
      subject==='slovencina'&&locale==='sk'&&/^review-sk789-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-en'&&slug.startsWith('review-en123-'))return grade>=1&&grade<=3&&
      subject==='slovencina'&&locale==='en'&&/^review-en123-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-en'&&slug.startsWith('review-en45-'))return grade>=4&&grade<=5&&
      subject==='slovencina'&&locale==='en'&&/^review-en45-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-en'&&slug.startsWith('review-en67-'))return grade>=6&&grade<=7&&
      subject==='slovencina'&&locale==='en'&&/^review-en67-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='rodny-en'&&slug.startsWith('review-en89-'))return grade>=8&&grade<=9&&
      subject==='slovencina'&&locale==='en'&&/^review-en89-[a-z0-9][a-z0-9-]{2,52}$/.test(slug)?'declared-grade':null;
    if(base==='chemia-priprava')return (grade>=5&&grade<=9)&&subject==='chemia'?'declared-grade':null;
    if(base==='fyzika-priprava')return (grade>=5&&grade<=9)&&subject==='fyzika'?'declared-grade':null;
    if(lane){
      const inLane=lane==='en'?grade!==2:lane==='de'||lane==='ru'||lane==='zh'||lane==='ja'||lane==='hi'||grade>=7||(lane==='sk'&&grade!==2);
      return subject==='slovencina'&&inLane&&locale===(lane==='zh'?'zh-Hans':lane)?'declared-grade':null;
    }
    return ({prirodoveda:'prirodoveda','logika-nove':'logika','anglictina-nova':'anglictina'})[base]===subject?'declared-grade':null;
  }
  const [book,group,number,...rest]=id.split('/');
  if(book==='slovencina'&&subject==='slovencina'&&native.includes(group))return group===locale&&+number===grade&&rest.length===1&&/^\d+$/.test(rest[0]??'')? 'native-grade-slot':null;
  if(rest.length||!/^\d+$/.test(number??'')||book!==(subject==='prirodoveda'?'fyzika':subject))return null;
  if(group==='dvojice'||group.startsWith('common')||group==='zaklad')return null;
  if(locale==='sk'&&subject==='slovencina'&&own(skSjlReview,id))return skSjlReview[id]===grade?'curriculum-reviewed-grade':null;
  if(tag?.from===grade&&tag.to===grade)return 'explicit-row-grade';
  if(tag?.from&&(grade<tag.from||grade>tag.to))return null;
  const key=book+'/'+group;
  if(grade===9&&group==="g89"&&gradeNine[book]?.includes(+number))return "curriculum-reviewed-grade";
  if(own(early,key)&&own(early[key],grade)&&early[key][grade].includes(+number))return 'explicit-review-list';
  const dedicated=subject==='logika'&&group==='l'+grade||subject==='prirodoveda'&&new RegExp('^priroda'+grade+'[a-d]$').test(group)||
    ['slovencina','anglictina','prirodoveda'].includes(subject)&&grade<=2&&group==='u'+grade||subject==='chemia'&&(grade===6&&group==='u6'||grade===7&&group==='g7');
  return dedicated?'dedicated-grade-pool':null;
}
