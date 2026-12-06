(function(root){
'use strict';
const DATA={
anao:{skills:{},saves:{poison:2,magic:2},attacks:{orc:1,goblinoid:1},ac:{giant:4},conditional:{stability:4,stonecunning:2,stoneCraftBonus:2,armorSpeed:true},senses:{darkvision:18},immunities:[],proficiencies:['Machado de guerra anão e urgrosh anão são tratados como armas marciais']},
elfo:{skills:{ouvir:2,procurar:2,observar:2},saves:{enchantment:2},attacks:{},ac:{},conditional:{secretDoorWithin:1.5},senses:{lowLight:true},immunities:['Sono mágico'],proficiencies:['Espada longa, rapieira, arco longo e arco curto, inclusive compostos']},
gnomo:{skills:{ouvir:2,'oficio alquimia':2},saves:{illusion:2},attacks:{kobold:1,goblinoid:1},ac:{giant:4},conditional:{illusionDc:1,burrowingMammals:true,spellLikeDaily:true,hide:4},senses:{lowLight:true},immunities:[],proficiencies:['Martelo-gancho gnomo é tratado como arma marcial']},
halfling:{skills:{escalar:2,saltar:2,ouvir:2,'mover se silenciosamente':2},saves:{all:1,fear:2},attacks:{thrown:1,sling:1},ac:{size:1},conditional:{hide:4,fearMorale:true},senses:{},immunities:[],proficiencies:[]},
humano:{skills:{},saves:{},attacks:{},ac:{},conditional:{bonusFeat:1,bonusSkillFirst:4,bonusSkillPerLevel:1},senses:{},immunities:[],proficiencies:[]},
'meio-elfo':{skills:{ouvir:1,procurar:1,observar:1,diplomacia:2,'obter informacao':2},saves:{enchantment:2},attacks:{},ac:{},conditional:{elfBlood:true},senses:{lowLight:true},immunities:['Sono mágico'],proficiencies:[]},
'meio-orc':{skills:{},saves:{},attacks:{},ac:{},conditional:{orcBlood:true},senses:{darkvision:18},immunities:[],proficiencies:[]}
};
function norm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function id(r){return norm(r&&(r.id||r.nome)).replace(/ /g,'-');}
function get(r){return DATA[id(r)]||{skills:{},saves:{},attacks:{},ac:{},conditional:{},senses:{},immunities:[],proficiencies:[]};}
function skill(r,n){const d=get(r),key=norm(n);return (Number(d.skills[key])||0)+(key==='esconder se'||key==='hide'?Number(d.conditional.hide)||0:0);}
function save(r,kind,context){const s=get(r).saves,c=norm(context);let v=Number(s.all)||0;if(kind==='fortitude'&&/poison|veneno/.test(c))v+=Number(s.poison)||0;if(/magic|magia|spell/.test(c))v+=Number(s.magic)||0;if(/enchantment|encantamento/.test(c))v+=Number(s.enchantment)||0;if(/illusion|ilusao/.test(c))v+=Number(s.illusion)||0;if(/fear|medo/.test(c))v+=Number(s.fear)||0;return v;}
function attack(r,target,weapon){const a=get(r).attacks,t=norm(target),w=norm(weapon);return (/(^| )orc(s)?( |$)/.test(t)?Number(a.orc)||0:0)+(/goblin|goblinoid/.test(t)?Number(a.goblinoid)||0:0)+(/kobold/.test(t)?Number(a.kobold)||0:0)+(/arremess|thrown/.test(w)?Number(a.thrown)||0:0)+(/funda|sling/.test(w)?Number(a.sling)||0:0);}
function ac(r,target){return /giant|gigante/.test(norm(target))?Number(get(r).ac.giant)||0:0;}
function weaponProficient(r,name){const raceId=id(r),w=norm(name);const lists={anao:['machado de guerra anao','urgrosh anao'],elfo:['espada longa','rapieira','arco longo','arco curto','arco longo composto','arco curto composto'],gnomo:['martelo gancho gnomo']};return (lists[raceId]||[]).some(function(x){return w===norm(x)||w.indexOf(norm(x))>=0;});}
function skillPoints(r,level){const c=get(r).conditional,l=Math.max(1,Number(level)||1);return (Number(c.bonusSkillFirst)||0)+(Number(c.bonusSkillPerLevel)||0)*Math.max(0,l-1);}
function snapshot(r){const d=get(r);return {id:id(r),skills:d.skills,saves:d.saves,attacks:d.attacks,ac:d.ac,conditional:d.conditional,senses:d.senses,immunities:d.immunities,proficiencies:d.proficiencies};}
root.DND35RaceRules=Object.freeze({data:DATA,normalize:norm,id,get,skill,save,attack,ac,weaponProficient,skillPoints,snapshot});
})(typeof window!=='undefined'?window:globalThis);