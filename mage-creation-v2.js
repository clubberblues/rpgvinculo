(function(){
'use strict';
const SUPABASE_URL='https://grrgwxcagvvafdmzsmro.supabase.co';
const SUPABASE_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdycmd3eGNhZ3Z2YWZkbXpzbXJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAyNTY4MTQsImV4cCI6MjEwNTgzMjgxNH0.hqLiYynGXHwyUtqcbGTTa2orSStm7ko2C5R03QNmqtQ';
const params=new URLSearchParams(location.search);
const raceId=params.get('raca');
const classId=params.get('classe');
const rules=window.DND35CharacterCreationRules;
const keys=['FOR','DES','CON','INT','SAB','CAR'];
const names={FOR:'Força',DES:'Destreza',CON:'Constituição',INT:'Inteligência',SAB:'Sabedoria',CAR:'Carisma'};
const els={loading:document.getElementById('loading'),panel:document.getElementById('creation-panel'),race:document.getElementById('race-context'),error:document.getElementById('error'),attributes:document.getElementById('attributes'),budget:document.getElementById('budget-value'),fill:document.getElementById('budget-fill'),remaining:document.getElementById('remaining-label'),draft:document.getElementById('draft-status'),continue:document.getElementById('continue-button'),back:document.getElementById('back-button'),attributeStage:document.getElementById('attribute-stage'),reviewStage:document.getElementById('review-stage'),reviewGrid:document.getElementById('review-grid'),reviewNote:document.getElementById('review-note'),title:document.getElementById('panel-title'),description:document.getElementById('panel-description')};
let client,user,race,klass,base={...rules.DEFAULT_BASE_SCORES},confirmed=false,draftKey='';
function showError(message){els.error.textContent=message;els.error.classList.add('show');}
function clearError(){els.error.textContent='';els.error.classList.remove('show');}
function modifierLabel(value){return value>0?'+'+value:String(value);}
function racial(key){return Number((race&&race.ajustes_atributos||{})[key]||0);}
function result(){return rules.calculateAbilityDistribution(base,race&&race.ajustes_atributos||{});}
function saveDraft(){if(!draftKey)return;try{localStorage.setItem(draftKey,JSON.stringify({version:2,base,confirmed,updatedAt:new Date().toISOString()}));els.draft.textContent='Rascunho salvo neste dispositivo';}catch(_){els.draft.textContent='Não foi possível salvar automaticamente neste navegador.';}}
function render(){
 const calc=result();els.attributes.replaceChildren();
 keys.forEach(key=>{
  const item=calc.abilities[key],card=document.createElement('article');card.className='attribute';
  const top=document.createElement('div');top.className='attribute-top';
  const name=document.createElement('span');name.className='attribute-name';name.textContent=names[key];top.append(name);
  const raceTag=document.createElement('span');raceTag.className='racial';raceTag.textContent=racial(key)===0?'Sem ajuste racial':(racial(key)>0?'+':'')+racial(key)+' racial';top.append(raceTag);
  const middle=document.createElement('div');middle.className='attribute-middle';
  const minus=document.createElement('button');minus.type='button';minus.className='adjust';minus.textContent='−';minus.setAttribute('aria-label','Diminuir '+names[key]);minus.disabled=base[key]<=8;minus.addEventListener('click',()=>change(key,-1));
  const value=document.createElement('div');value.className='base-value';value.textContent=String(base[key]);value.setAttribute('aria-label','Valor comprado '+base[key]);
  const plus=document.createElement('button');plus.type='button';plus.className='adjust';plus.textContent='+';plus.setAttribute('aria-label','Aumentar '+names[key]);plus.disabled=base[key]>=18||calc.remaining<nextCost(key);plus.addEventListener('click',()=>change(key,1));
  middle.append(minus,value,plus);
  const cost=document.createElement('div');cost.className='cost';cost.textContent='CUSTO · '+item.cost+' PONTO'+(item.cost===1?'':'S');
  const bottom=document.createElement('div');bottom.className='attribute-bottom';
  const bought=document.createElement('span');bought.textContent='Final com raça';const final=document.createElement('strong');final.textContent=item.final+'  ';const mod=document.createElement('span');mod.className='modifier';mod.textContent='('+modifierLabel(item.modifier)+')';final.append(mod);bottom.append(bought,final);
  card.append(top,middle,cost,bottom);els.attributes.append(card);
 });
 els.budget.textContent=calc.spent+' / '+calc.budget;
 els.fill.style.width=Math.min(100,calc.spent/calc.budget*100)+'%';
 els.remaining.textContent=calc.remaining+' pontos restantes';
 els.continue.disabled=!calc.complete;
 if(calc.complete){els.continue.textContent=confirmed?'Distribuição confirmada':'Confirmar distribuição';}
 else{els.continue.textContent='Use todos os 25 pontos';}
}
function nextCost(key){const next=base[key]+1;return next<=18?rules.pointBuyCost(next)-rules.pointBuyCost(base[key]):Infinity;}
function change(key,delta){if(confirmed)return;clearError();const next=base[key]+delta;if(next<8||next>18)return;const candidate={...base,[key]:next};const calc=rules.calculateAbilityDistribution(candidate,race.ajustes_atributos||{});if(!calc.valid){showError(calc.errors.join(' '));return;}base=candidate;saveDraft();render();}
function sizeModifier(size){const s=String(size||'').toLowerCase();if(s.includes('pequeno'))return 1;if(s.includes('grande'))return -1;if(s.includes('enorme'))return -2;if(s.includes('miúdo')||s.includes('miudo'))return 2;if(s.includes('miúdo'))return 2;return 0;}
function renderReview(){
 const calc=result();const a=calc.abilities;const intMod=a.INT.modifier,conMod=a.CON.modifier,dexMod=a.DES.modifier,wisMod=a.SAB.modifier;
 const entries=[
  ['Pontos utilizados',calc.spent+' / 25'],
  ['Pontos restantes',String(calc.remaining)],
  ['Pontos de vida',String(Math.max(1,4+conMod))+' PV'],
  ['Iniciativa',modifierLabel(dexMod)],
  ['Classe de Armadura',String(10+dexMod+sizeModifier(race.tamanho))],
  ['Fortitude',modifierLabel(conMod)],
  ['Reflexos',modifierLabel(dexMod)],
  ['Vontade',modifierLabel(2+wisMod)],
  ['CD das magias de 1º círculo',String(11+intMod)]
 ];
 els.reviewGrid.replaceChildren();
 entries.forEach(([label,value])=>{const item=document.createElement('div');item.className='review-item';const l=document.createElement('span');l.textContent=label;const v=document.createElement('strong');v.textContent=value;item.append(l,v);els.reviewGrid.append(item);});
 const parts=keys.map(k=>names[k]+': '+a[k].final+' ('+modifierLabel(a[k].modifier)+')');
 els.reviewNote.textContent='Valores finais calculados automaticamente após os ajustes raciais. '+parts.join(' · ')+'. Estes resultados são informativos e não podem ser editados diretamente.';
}
function confirmAttributes(){
 const calc=result();if(!calc.complete){showError('A distribuição só pode ser confirmada quando os 25 pontos estiverem utilizados.');return;}
 confirmed=true;saveDraft();renderReview();els.attributeStage.hidden=true;els.reviewStage.hidden=false;els.back.hidden=false;els.continue.textContent='Etapa confirmada';els.continue.disabled=true;els.title.textContent='Atributos definidos';els.description.textContent='Confira os resultados que a ficha calculou a partir das suas escolhas.';els.draft.textContent='Distribuição confirmada e salva neste dispositivo';
}
function editAttributes(){confirmed=false;saveDraft();els.attributeStage.hidden=false;els.reviewStage.hidden=true;els.back.hidden=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Cada atributo começa em 8. Use os controles para distribuir seu orçamento.';render();}
async function init(){
 if(!rules)throw new Error('O motor de regras da criação não foi carregado.');
 if(!raceId||!classId)throw new Error('A raça e a classe precisam vir da etapa anterior. Volte ao compêndio e retome a criação.');
 if(!window.supabase||typeof window.supabase.createClient!=='function')throw new Error('Não foi possível carregar a conexão com a ficha.');
 client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 const auth=await client.auth.getUser();if(auth.error)throw auth.error;user=auth.data&&auth.data.user;if(!user){location.replace('index.html');return;}
 const [raceResult,classResult]=await Promise.all([
  client.from('srd_races').select('id,nome,ajustes_atributos,deslocamento,tamanho').eq('id',raceId).maybeSingle(),
  client.from('srd_classes').select('id,nome,class_key').eq('id',classId).maybeSingle()
 ]);
 if(raceResult.error)throw raceResult.error;if(classResult.error)throw classResult.error;
 race=raceResult.data;klass=classResult.data;
 if(!race||!klass)throw new Error('Não foi possível recuperar a raça ou classe selecionada anteriormente.');
 if(klass.class_key!=='wizard')throw new Error('Este primeiro modelo de criação está preparado para a classe Mago.');
 els.race.textContent=race.nome;document.getElementById('class-context').textContent=klass.nome+' · Nível 1';
 draftKey='vinculo:dnd35:creation:v2:'+user.id+':'+raceId+':'+classId;
 const saved=localStorage.getItem(draftKey);
 if(saved){try{const parsed=JSON.parse(saved);if(parsed.version===2&&parsed.base){const candidate=rules.calculateAbilityDistribution(parsed.base,race.ajustes_atributos||{});if(candidate.valid){base={...parsed.base};confirmed=!!parsed.confirmed&&candidate.complete;}}}catch(_){localStorage.removeItem(draftKey);}}
 els.loading.hidden=true;els.panel.hidden=false;render();
 if(confirmed)confirmAttributes();
}
els.continue.addEventListener('click',confirmAttributes);
els.back.addEventListener('click',editAttributes);
init().catch(error=>{els.loading.textContent=error&&error.message?error.message:'Não foi possível iniciar a criação.';els.loading.setAttribute('role','alert');});
})();