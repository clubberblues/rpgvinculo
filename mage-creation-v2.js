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
const els={loading:document.getElementById('loading'),panel:document.getElementById('creation-panel'),race:document.getElementById('race-context'),error:document.getElementById('error'),attributes:document.getElementById('attributes'),budget:document.getElementById('budget-value'),fill:document.getElementById('budget-fill'),remaining:document.getElementById('remaining-label'),draft:document.getElementById('draft-status'),continue:document.getElementById('continue-button'),back:document.getElementById('back-button'),attributeStage:document.getElementById('attribute-stage'),reviewStage:document.getElementById('review-stage'),identityStage:document.getElementById('identity-stage'),reviewGrid:document.getElementById('review-grid'),reviewNote:document.getElementById('review-note'),title:document.getElementById('panel-title'),description:document.getElementById('panel-description'),heroTitle:document.querySelector('.hero h1'),heroIntro:document.querySelector('.hero .intro'),progressStep:document.getElementById('progress-step'),progressPercent:document.getElementById('progress-percent'),progressFill:document.getElementById('progress-fill'),stageDotAttributes:document.getElementById('stage-dot-attributes'),stageDotIdentity:document.getElementById('stage-dot-identity'),stageAttributes:document.getElementById('stage-attributes'),stageIdentity:document.getElementById('stage-identity')};
let client,user,race,klass,base={...rules.DEFAULT_BASE_SCORES},confirmed=false,draftKey='',stage='identity',identity={},cropState=null;
const DEITIES_BY_CLASS={wizard:[
 {id:'wee-jas',name:'Wee Jas',alignment:'Leal e neutra',domains:'Morte · Lei · Magia',portfolio:'Morte e magia',emblem:'✧',description:'Deusa da morte e da magia, associada à disciplina arcana e às leis.'},
 {id:'boccob',name:'Boccob',alignment:'Neutra',domains:'Conhecimento · Magia · Trapaça',portfolio:'Magia e conhecimento arcano',emblem:'◉',description:'Deus da magia e do conhecimento arcano; patrono tradicional de magos, feiticeiros e sábios.'},
 {id:'vecna',name:'Vecna',alignment:'Neutra e mau',domains:'Mal · Conhecimento · Magia',portfolio:'Segredos e conhecimento proibido',emblem:'◈',description:'Deus dos segredos, associado a magos, espiões e à busca por conhecimentos ocultos.'}
]};
const AGE_THRESHOLDS={
 'Humano':[15,35,53,70],'Anão':[40,125,188,250],'Elfo':[110,175,263,350],
 'Gnomo':[40,100,150,200],'Halfling':[20,50,75,100],'Meio-elfo':[20,62,93,125],'Meio-orc':[14,30,45,60]
};
function ageInfo(){const age=Number(identity.age);const name=String(race&&race.nome||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();const raceKey=Object.keys(AGE_THRESHOLDS).find(k=>k.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase()===name);if(!Number.isInteger(age)||age<1||!raceKey)return null;const [adult,middle,old,venerable]=AGE_THRESHOLDS[raceKey];let category='Adulto',physical=0,mental=0;if(age>=venerable){category='Venerável';physical=-3;mental=1;}else if(age>=old){category='Idoso';physical=-2;mental=1;}else if(age>=middle){category='Meia-idade';physical=-1;mental=1;}else if(age<adult){category='Abaixo da idade adulta';}return {age,category,physical,mental,adult,middle,old,venerable,raceKey};}
function ageAdjustment(key){const info=ageInfo();if(!info)return 0;return ['FOR','DES','CON'].includes(key)?info.physical:info.mental;}
function combinedAdjustments(){const out={};keys.forEach(key=>{out[key]=racial(key)+ageAdjustment(key);});return out;}
function renderDeityCatalog(){const root=document.getElementById('deity-catalog');if(!root)return;root.replaceChildren();const options=DEITIES_BY_CLASS[klass&&klass.class_key]||[];options.forEach(item=>{const card=document.createElement('button');card.type='button';card.className='deity-banner'+(identity.deity===item.id?' is-selected':'');card.setAttribute('aria-pressed',identity.deity===item.id?'true':'false');const art=document.createElement('span');art.className='deity-banner-art';art.textContent=item.emblem;const name=document.createElement('span');name.className='deity-banner-name';name.textContent=item.name;const meta=document.createElement('span');meta.className='deity-banner-meta';meta.textContent=item.alignment;const mark=document.createElement('span');mark.className='deity-banner-mark';mark.textContent='✦';card.append(art,name,meta,mark);card.addEventListener('click',()=>{identity.deity=item.id;root.querySelectorAll('.deity-banner').forEach(el=>{const selected=el===card;el.classList.toggle('is-selected',selected);el.setAttribute('aria-pressed',selected?'true':'false');});const note=document.getElementById('deity-note');note.textContent=item.description+' Domínios: '+item.domains+'.';saveDraft();});root.append(card);});const note=document.getElementById('deity-note');if(note&&!identity.deity)note.textContent='Escolha uma das divindades apresentadas para Mago. As opções seguem a tabela de divindades por classe do Livro do Jogador 3.5.';if(note&&identity.deity){const chosen=options.find(x=>x.id===identity.deity);if(chosen)note.textContent=chosen.description+' Domínios: '+chosen.domains+'.';}}
function renderPortrait(){const frame=document.getElementById('portrait-frame'),img=document.getElementById('portrait-render');if(!frame||!img)return;const portrait=identity.portrait;if(!portrait||!portrait.dataUrl){frame.classList.add('empty');img.hidden=true;document.getElementById('portrait-edit').hidden=true;document.getElementById('portrait-remove').hidden=true;return;}frame.classList.remove('empty');img.hidden=false;img.onload=()=>applyPortraitGeometry(img,frame,portrait);img.src=portrait.dataUrl;if(img.complete)applyPortraitGeometry(img,frame,portrait);document.getElementById('portrait-edit').hidden=false;document.getElementById('portrait-remove').hidden=false;}
function applyPortraitGeometry(img,frame,p){const size=frame.clientWidth||frame.getBoundingClientRect().width;if(!size||!p.naturalWidth||!p.naturalHeight)return;const fit=Math.max(size/p.naturalWidth,size/p.naturalHeight);const w=p.naturalWidth*fit*p.zoom,h=p.naturalHeight*fit*p.zoom;img.style.width=w+'px';img.style.height=h+'px';img.style.left=(p.leftRatio*size)+'px';img.style.top=(p.topRatio*size)+'px';}
function cropGeometry(){if(!cropState)return;const viewport=document.getElementById('crop-viewport'),img=document.getElementById('crop-image'),size=viewport.clientWidth;const fit=Math.max(size/cropState.width,size/cropState.height);const zoom=Number(document.getElementById('crop-zoom').value);const w=cropState.width*fit*zoom,h=cropState.height*fit*zoom;cropState.left=Math.max(size-w,Math.min(0,cropState.left));cropState.top=Math.max(size-h,Math.min(0,cropState.top));img.style.width=w+'px';img.style.height=h+'px';img.style.left=cropState.left+'px';img.style.top=cropState.top+'px';}
function openCropper(dataUrl,existing){const modal=document.getElementById('crop-modal'),img=document.getElementById('crop-image');img.onload=()=>{const size=document.getElementById('crop-viewport').clientWidth;const w=img.naturalWidth,h=img.naturalHeight;const fit=Math.max(size/w,size/h);const zoom=existing?existing.zoom:1;document.getElementById('crop-zoom').value=String(zoom);cropState={dataUrl,width:w,height:h,left:existing?existing.leftRatio*size:(size-w*fit*zoom)/2,top:existing?existing.topRatio*size:(size-h*fit*zoom)/2};cropGeometry();};img.src=dataUrl;modal.classList.add('open');modal.setAttribute('aria-hidden','false');}
function closeCropper(){document.getElementById('crop-modal').classList.remove('open');document.getElementById('crop-modal').setAttribute('aria-hidden','true');cropState=null;}
function saveCroppedPortrait(){if(!cropState)return;const size=document.getElementById('crop-viewport').clientWidth;identity.portrait={dataUrl:cropState.dataUrl,mimeType:cropState.dataUrl.slice(5,cropState.dataUrl.indexOf(';')),naturalWidth:cropState.width,naturalHeight:cropState.height,zoom:Number(document.getElementById('crop-zoom').value),leftRatio:cropState.left/size,topRatio:cropState.top/size};closeCropper();renderPortrait();saveDraft();}
function setupPortraitTools(){const input=document.getElementById('portrait-file'),viewport=document.getElementById('crop-viewport'),img=document.getElementById('crop-image');document.getElementById('portrait-choose').addEventListener('click',()=>input.click());document.getElementById('portrait-edit').addEventListener('click',()=>{if(identity.portrait)openCropper(identity.portrait.dataUrl,identity.portrait);});document.getElementById('portrait-remove').addEventListener('click',()=>{delete identity.portrait;renderPortrait();saveDraft();});input.addEventListener('change',()=>{const file=input.files&&input.files[0];input.value='';if(!file)return;if(!['image/png','image/jpeg','image/gif'].includes(file.type)){showError('Use uma imagem PNG, JPEG ou GIF.');return;}if(file.size>2.5*1024*1024){showError('A imagem deve ter até 2,5 MB para caber no rascunho local da criação.');return;}const reader=new FileReader();reader.onload=()=>openCropper(String(reader.result),null);reader.onerror=()=>showError('Não foi possível ler a imagem selecionada.');reader.readAsDataURL(file);});document.getElementById('crop-zoom').addEventListener('input',cropGeometry);document.getElementById('crop-cancel').addEventListener('click',closeCropper);document.getElementById('crop-save').addEventListener('click',saveCroppedPortrait);let drag=null;viewport.addEventListener('pointerdown',e=>{if(!cropState)return;drag={x:e.clientX,y:e.clientY,left:cropState.left,top:cropState.top};viewport.setPointerCapture(e.pointerId);});viewport.addEventListener('pointermove',e=>{if(!drag||!cropState)return;cropState.left=drag.left+(e.clientX-drag.x);cropState.top=drag.top+(e.clientY-drag.y);cropGeometry();});['pointerup','pointercancel','lostpointercapture'].forEach(name=>viewport.addEventListener(name,()=>{drag=null;}));window.addEventListener('resize',()=>{if(identity.portrait)renderPortrait();if(cropState)cropGeometry();});}
function showError(message){els.error.textContent=message;els.error.classList.add('show');}
function clearError(){els.error.textContent='';els.error.classList.remove('show');}
function modifierLabel(value){return value>0?'+'+value:String(value);}
function racial(key){return Number((race&&race.ajustes_atributos||{})[key]||0);}
function result(){return rules.calculateAbilityDistribution(base,combinedAdjustments());}
function readIdentity(){const fields=['name','alignment','age','origin'];fields.forEach(key=>{const field=document.getElementById('identity-'+key);if(field)identity[key]=field.value;});}
function writeIdentity(){Object.keys(identity).forEach(key=>{const field=document.getElementById('identity-'+key);if(field)field.value=identity[key]||'';});renderDeityCatalog();renderPortrait();}
function saveDraft(){if(!draftKey)return;try{if(els.identityStage&&!els.identityStage.hidden)readIdentity();localStorage.setItem(draftKey,JSON.stringify({version:3,base,confirmed,stage,identity,updatedAt:new Date().toISOString()}));els.draft.textContent='Rascunho salvo neste dispositivo';}catch(_){els.draft.textContent='Não foi possível salvar automaticamente neste navegador.';}}
function setProgress(step,title,intro){const identityActive=step==='identity';if(els.heroTitle)els.heroTitle.textContent=title;if(els.heroIntro)els.heroIntro.textContent=intro;if(els.progressStep)els.progressStep.textContent=identityActive?'ETAPA 1 DE 11':'ETAPA 2 DE 11';if(els.progressPercent)els.progressPercent.textContent=identityActive?'09%':'18%';if(els.progressFill)els.progressFill.style.width=identityActive?'9%':'18%';if(els.stageDotAttributes)els.stageDotAttributes.classList.toggle('active',!identityActive);if(els.stageDotIdentity)els.stageDotIdentity.classList.toggle('active',identityActive);if(els.stageAttributes)els.stageAttributes.classList.toggle('active',!identityActive);if(els.stageIdentity)els.stageIdentity.classList.toggle('active',identityActive);}
function render(){
 const calc=result();els.attributes.replaceChildren();
 const wrap=document.createElement('div');wrap.className='attribute-table-wrap';
 const table=document.createElement('table');table.className='attribute-table';
 const thead=document.createElement('thead'),headRow=document.createElement('tr');
 ['Atributo','Valor comprado','Ajuste racial','Ajuste etário','Valor final','Modificador','Custo'].forEach(label=>{const th=document.createElement('th');th.textContent=label;headRow.append(th);});
 thead.append(headRow);table.append(thead);
 const tbody=document.createElement('tbody');
 keys.forEach(key=>{
  const item=calc.abilities[key],row=document.createElement('tr');
  const nameCell=document.createElement('td');nameCell.className='attribute-name';nameCell.textContent=names[key];row.append(nameCell);
  const baseCell=document.createElement('td');const controls=document.createElement('div');controls.className='attribute-control';
  const minus=document.createElement('button');minus.type='button';minus.className='adjust';minus.textContent='−';minus.setAttribute('aria-label','Diminuir '+names[key]);minus.disabled=base[key]<=8;minus.addEventListener('click',()=>change(key,-1));
  const value=document.createElement('span');value.className='base-value';value.textContent=String(base[key]);value.setAttribute('aria-label','Valor base '+base[key]);
  const plus=document.createElement('button');plus.type='button';plus.className='adjust';plus.textContent='+';plus.setAttribute('aria-label','Aumentar '+names[key]);plus.disabled=base[key]>=18||calc.remaining<nextCost(key);plus.addEventListener('click',()=>change(key,1));
  controls.append(minus,value,plus);baseCell.append(controls);row.append(baseCell);
  const racialCell=document.createElement('td');racialCell.className='racial';racialCell.textContent=(racial(key)>0?'+':'')+racial(key);row.append(racialCell);
  const ageCell=document.createElement('td');ageCell.className='racial';ageCell.textContent=(ageAdjustment(key)>0?'+':'')+ageAdjustment(key);row.append(ageCell);
  const finalCell=document.createElement('td');finalCell.className='final-value';finalCell.textContent=String(item.final);row.append(finalCell);
  const modCell=document.createElement('td');modCell.className='modifier';modCell.textContent=modifierLabel(item.modifier);row.append(modCell);
  const costCell=document.createElement('td');costCell.className='cost';costCell.textContent=item.cost+' pt';row.append(costCell);
  tbody.append(row);
 });
 table.append(tbody);wrap.append(table);els.attributes.append(wrap);
 els.budget.textContent=calc.spent+' / '+calc.budget;
 els.fill.style.width=Math.min(100,calc.spent/calc.budget*100)+'%';
 els.remaining.textContent=calc.remaining+' pontos restantes';
 els.continue.disabled=!calc.complete;
 els.continue.textContent='Avançar';
}
function nextCost(key){const next=base[key]+1;return next<=18?rules.pointBuyCost(next)-rules.pointBuyCost(base[key]):Infinity;}
function change(key,delta){if(confirmed)return;clearError();const next=base[key]+delta;if(next<8||next>18)return;const candidate={...base,[key]:next};const calc=rules.calculateAbilityDistribution(candidate,race.ajustes_atributos||{});if(!calc.valid){showError(calc.errors.join(' '));return;}base=candidate;saveDraft();render();}
function sizeModifier(size){return rules.sizeEffects(size).ac;}
function renderReview(){
 const calc=result();const a=calc.abilities;const intMod=a.INT.modifier,conMod=a.CON.modifier,dexMod=a.DES.modifier,wisMod=a.SAB.modifier;
 const size=rules.sizeEffects(race.tamanho);const age=ageInfo();
 const deity=(DEITIES_BY_CLASS[klass&&klass.class_key]||[]).find(item=>item.id===identity.deity);
 const entries=[
  ['Divindade',deity?deity.name:'—'],['Idade',String(identity.age||'—')+' anos'],['Faixa etária',age?age.category:'Não identificada'],
  ['Tamanho racial',size.label],
  ['Deslocamento racial',String(race.deslocamento||'—')],
  ['Pontos utilizados',calc.spent+' / 25'],
  ['Pontos restantes',String(calc.remaining)],
  ['Pontos de vida',String(Math.max(1,4+conMod))+' PV'],
  ['Iniciativa',modifierLabel(dexMod)],
  ['Classe de Armadura',String(10+dexMod+size.ac)+' (tamanho '+modifierLabel(size.ac)+')'],
  ['Ataque',modifierLabel(size.attack)+' pelo tamanho'],
  ['Agarrar',modifierLabel(size.grapple)+' pelo tamanho'],
  ['Esconder-se',modifierLabel(size.hide)+' pelo tamanho'],
  ['Espaço / alcance natural',size.space+' / '+size.reach],
  ['Multiplicador de capacidade de carga',size.carryingCapacity],
  ['Fortitude',modifierLabel(conMod)],
  ['Reflexos',modifierLabel(dexMod)],
  ['Vontade',modifierLabel(2+wisMod)],
  ['CD das magias de 1º círculo',String(11+intMod)]
 ];
 els.reviewGrid.replaceChildren();
 entries.forEach(([label,value])=>{const item=document.createElement('div');item.className='review-item';const l=document.createElement('span');l.textContent=label;const v=document.createElement('strong');v.textContent=value;item.append(l,v);els.reviewGrid.append(item);});
 const parts=keys.map(k=>names[k]+': '+a[k].final+' ('+modifierLabel(a[k].modifier)+')');
 els.reviewNote.textContent='Atributos finais consideram compra de pontos, ajustes raciais e ajustes etários de '+(age?age.category:'idade adulta')+'. A raça também define tamanho e deslocamento; os modificadores de tamanho são aplicados separadamente em CA, ataque, agarrar e Esconder-se. Atributos finais: '+parts.join(' · ')+'. Os resultados são calculados pelo sistema.';
}
function showReview(){stage='review';renderReview();els.attributeStage.hidden=true;els.identityStage.hidden=true;els.reviewStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Editar atributos';els.continue.textContent='Próxima etapa em preparação';els.continue.disabled=true;els.title.textContent='Atributos definidos';els.description.textContent='Confira os resultados calculados automaticamente antes de seguir.';setProgress('attributes','Confira os atributos do personagem','Os valores finais já incluem os ajustes raciais. Eles são calculados pelo sistema e não podem ser editados diretamente.');saveDraft();}
function confirmAttributes(){const calc=result();if(!calc.complete){showError('Distribua exatamente os 25 pontos para avançar.');return;}confirmed=true;showReview();}
function showIdentity(){stage='identity';els.attributeStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.continue.textContent='Avançar para atributos';els.continue.disabled=false;els.title.textContent='Identidade do personagem';els.description.textContent='Dê um nome ao personagem e registre os detalhes que quiser levar para a campanha.';setProgress('identity','Dê identidade ao seu personagem','Escolha um nome e acrescente detalhes narrativos se desejar. Raça, classe e nível já estão definidos.');writeIdentity();saveDraft();document.getElementById('identity-name').focus();}
function backFromIdentity(){readIdentity();stage='identity';els.identityStage.hidden=false;els.attributeStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=true;els.back.textContent='Editar atributos';els.continue.textContent='Continuar: identidade';els.continue.disabled=false;els.title.textContent='Atributos definidos';els.description.textContent='Confira os resultados calculados automaticamente antes de seguir.';setProgress('attributes','Confira os atributos do personagem','Os valores finais já incluem os ajustes raciais. Eles são calculados pelo sistema e não podem ser editados diretamente.');saveDraft();}
function editAttributes(){confirmed=false;stage='attributes';saveDraft();els.attributeStage.hidden=false;els.reviewStage.hidden=true;els.identityStage.hidden=true;document.getElementById('budget-box').hidden=false;els.back.hidden=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Cada atributo começa em 8. Use os controles para distribuir seu orçamento.';setProgress('attributes','Construa os atributos do seu personagem','Distribua os 25 pontos entre os seis atributos. Os ajustes da sua raça são aplicados automaticamente e não consomem pontos.');render();}
function saveIdentity(){readIdentity();if(!identity.deity){showError('Escolha uma divindade no catálogo para continuar.');document.getElementById('deity-catalog').scrollIntoView({behavior:'smooth',block:'center'});return;}if(!String(identity.name||'').trim()){showError('Informe o nome do personagem para continuar.');document.getElementById('identity-name').focus();return;}const age=ageInfo();if(!age){showError('Informe uma idade válida para a raça selecionada.');document.getElementById('identity-age').focus();return;}if(age.category==='Abaixo da idade adulta'){showError('A idade informada está abaixo da idade adulta da raça ('+age.adult+' anos).');document.getElementById('identity-age').focus();return;}clearError();identity.name=String(identity.name).trim();stage='attributes';saveDraft();els.identityStage.hidden=true;els.attributeStage.hidden=false;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=false;els.back.hidden=false;els.back.textContent='Voltar à identidade';els.continue.textContent='Avançar';els.continue.disabled=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Distribua os 25 pontos. Os ajustes raciais e etários serão aplicados automaticamente ao resultado.';setProgress('attributes','Construa os atributos do seu personagem','Distribua os 25 pontos entre os seis atributos. A raça e a idade aplicam seus ajustes automaticamente, sem consumir pontos.');render();}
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
 draftKey='vinculo:dnd35:creation:v3:'+user.id+':'+raceId+':'+classId;
 const saved=localStorage.getItem(draftKey);let savedStage='attributes';
 if(saved){try{const parsed=JSON.parse(saved);if(parsed.version===3&&parsed.base){const candidate=rules.calculateAbilityDistribution(parsed.base,race.ajustes_atributos||{});if(candidate.valid){base={...parsed.base};confirmed=!!parsed.confirmed&&candidate.complete;identity=parsed.identity&&typeof parsed.identity==='object'?parsed.identity:{};savedStage=parsed.stage||'attributes';}}}catch(_){localStorage.removeItem(draftKey);}}
 els.loading.hidden=true;els.panel.hidden=false;setupPortraitTools();render();
 if(confirmed){showIdentity();if(savedStage==='review')showReview();}else{showIdentity();}
}
els.continue.addEventListener('click',()=>{if(stage==='identity')saveIdentity();else if(stage==='attributes')confirmAttributes();});
els.back.addEventListener('click',()=>{if(stage==='attributes')showIdentity();else if(stage==='review')editAttributes();});
['name','alignment','age','origin'].forEach(key=>{const field=document.getElementById('identity-'+key);field.addEventListener('input',()=>{clearError();readIdentity();if(stage==='identity'){els.continue.disabled=false;els.continue.textContent='Avançar para atributos';}saveDraft();});field.addEventListener('change',()=>{readIdentity();saveDraft();});});
init().catch(error=>{els.loading.textContent=error&&error.message?error.message:'Não foi possível iniciar a criação.';els.loading.setAttribute('role','alert');});
})();