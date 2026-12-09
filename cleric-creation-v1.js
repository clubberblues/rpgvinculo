(function(){
'use strict';
const SUPABASE_URL='https://grrgwxcagvvafdmzsmro.supabase.co';
const SUPABASE_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdycmd3eGNhZ3Z2YWZkbXpzbXJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAyNTY4MTQsImV4cCI6MjEwNTgzMjgxNH0.hqLiYynGXHwyUtqcbGTTa2orSStm7ko2C5R03QNmqtQ';
const params=new URLSearchParams(location.search);
const draftId=params.get('draft')||(window.crypto&&typeof window.crypto.randomUUID==='function'?window.crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
const raceId=params.get('raca');
const classId=params.get('classe');
const rules=window.DND35CharacterCreationRules;
const keys=['FOR','DES','CON','INT','SAB','CAR'];
const names={FOR:'Força',DES:'Destreza',CON:'Constituição',INT:'Inteligência',SAB:'Sabedoria',CAR:'Carisma'};
const els={loading:document.getElementById('loading'),panel:document.getElementById('creation-panel'),race:document.getElementById('race-context'),error:document.getElementById('error'),attributes:document.getElementById('attributes'),budget:document.getElementById('budget-value'),fill:document.getElementById('budget-fill'),remaining:document.getElementById('remaining-label'),draft:document.getElementById('draft-status'),continue:document.getElementById('continue-button'),back:document.getElementById('back-button'),attributeStage:document.getElementById('attribute-stage'),reviewStage:document.getElementById('review-stage'),identityStage:document.getElementById('identity-stage'),title:document.getElementById('panel-title'),description:document.getElementById('panel-description'),heroTitle:document.querySelector('.hero h1'),heroIntro:document.querySelector('.hero .intro'),progressStep:document.getElementById('progress-step'),progressPercent:document.getElementById('progress-percent'),progressFill:document.getElementById('progress-fill'),stageDotAttributes:document.getElementById('stage-dot-attributes'),stageDotIdentity:document.getElementById('stage-dot-identity'),stageDotSkills:document.getElementById('stage-dot-skills'),stageAttributes:document.getElementById('stage-attributes'),stageIdentity:document.getElementById('stage-identity'),stageSkills:document.getElementById('stage-skills'),skillsStage:document.getElementById('skills-stage'),stageDotTalents:document.getElementById('stage-dot-talents'),stageTalents:document.getElementById('stage-talents'),talentsStage:document.getElementById('talents-stage'),stageDotCleric:document.getElementById('stage-dot-cleric'),stageCleric:document.getElementById('stage-cleric'),stageDotKnownSpells:document.getElementById('stage-dot-known-spells'),stageKnownSpells:document.getElementById('stage-known-spells'),clericStage:document.getElementById('cleric-features-stage'),clericFeaturesGrid:document.getElementById('cleric-class-features-grid'),clericFeaturesSummary:document.getElementById('cleric-class-features-summary'),knownSpellsStage:document.getElementById('known-spells-stage'),talentsGrid:document.getElementById('talents-grid'),talentsCount:document.getElementById('talents-count'),talentsSelected:document.getElementById('talents-selected')};
let client,user,race,klass,base={...rules.DEFAULT_BASE_SCORES},confirmed=false,draftKey='',stage='identity',identity={},cropState=null,skillCatalog=[],skillRanks={},skillSpecializations={oficio:[],profissao:[]},skillSpecializationOrder=[],skillsConfirmed=false,skillBudget=0,featCatalog=[],featSelections=[],clericFeatures={},spellCatalog=[],selectedDomainIds=[],equipment={packageVersion:1,packageId:null,items:[],gold:null,goldRoll:null,outfit:'Traje de viajante'},equipmentConfirmed=false,createdCharacterId=null,characterSaved=false,isSavingCharacter=false;
const AGE_THRESHOLDS={
 'Humano':[15,35,53,70],'Anão':[40,125,188,250],'Elfo':[110,175,263,350],
 'Gnomo':[40,100,150,200],'Halfling':[20,50,75,100],'Meio-elfo':[20,62,93,125],'Meio-orc':[14,30,45,60]
};
function raceAgeThresholds(){const name=String(race&&race.nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const raceKey=Object.keys(AGE_THRESHOLDS).find(k=>k.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()===name);return raceKey?{raceKey,limits:AGE_THRESHOLDS[raceKey]}:null;}
function ageRange(category){const info=raceAgeThresholds();if(!info||!category)return null;const [adult,middle,old,venerable]=info.limits;return {Adulto:{min:adult,max:middle-1},'Meia-idade':{min:middle,max:old-1},Idoso:{min:old,max:venerable-1},Venerável:{min:venerable,max:null}}[category]||null;}
function updateAgeControls(){const category=document.getElementById('identity-age-category'),age=document.getElementById('identity-age'),hint=document.getElementById('age-range');if(!category||!age||!hint)return;const range=ageRange(category.value);age.disabled=!range;age.min=range?String(range.min):'1';age.max=range&&range.max!==null?String(range.max):'10000';if(!range){hint.textContent='Os limites de idade serão exibidos após escolher a faixa etária.';age.placeholder='Escolha primeiro a faixa etária';return;}hint.textContent=range.max===null?'A partir de '+range.min+' anos.':range.min+' a '+range.max+' anos.';age.placeholder='Informe a idade';if(age.value&&(Number(age.value)<range.min||(range.max!==null&&Number(age.value)>range.max)))age.value='';}
function ageInfo(){const age=Number(identity.age),category=String(identity.age_category||'');const info=raceAgeThresholds();if(!Number.isInteger(age)||age<1||!info)return null;const [adult,middle,old,venerable]=info.limits;const range=ageRange(category);if(!range||age<range.min||(range.max!==null&&age>range.max))return null;const adjustments={Adulto:[0,0],'Meia-idade':[-1,1],Idoso:[-3,2],Venerável:[-6,3]}[category];return {age,category,physical:adjustments[0],mental:adjustments[1],adult,middle,old,venerable,raceKey:info.raceKey};}
function ageAdjustment(key){const info=ageInfo();if(!info)return 0;return ['FOR','DES','CON'].includes(key)?info.physical:info.mental;}
function combinedAdjustments(){const out={};keys.forEach(key=>{out[key]=racial(key)+ageAdjustment(key);});return out;}
function renderPortrait(){const frame=document.getElementById('portrait-frame'),img=document.getElementById('portrait-render');if(!frame||!img)return;const portrait=identity.portrait;if(!portrait||!portrait.dataUrl){frame.classList.add('empty');img.hidden=true;document.getElementById('portrait-edit').hidden=true;document.getElementById('portrait-remove').hidden=true;return;}frame.classList.remove('empty');img.hidden=false;img.onload=()=>applyPortraitGeometry(img,frame,portrait);img.src=portrait.dataUrl;if(img.complete)applyPortraitGeometry(img,frame,portrait);document.getElementById('portrait-edit').hidden=false;document.getElementById('portrait-remove').hidden=false;}
const PORTRAIT_DB='vinculo-character-drafts',PORTRAIT_STORE='portraits';let portraitDirty=false;
function openPortraitDB(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){reject(new Error('Este navegador não oferece armazenamento local ampliado para imagens.'));return;}const request=indexedDB.open(PORTRAIT_DB,1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(PORTRAIT_STORE))db.createObjectStore(PORTRAIT_STORE);};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error('Falha ao abrir o armazenamento de imagens.'));});}
async function storePortrait(blob){const db=await openPortraitDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction(PORTRAIT_STORE,'readwrite');tx.objectStore(PORTRAIT_STORE).put(blob,draftKey);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Falha ao salvar a imagem.'));});}finally{db.close();}}
async function readStoredPortrait(){const db=await openPortraitDB();try{return await new Promise((resolve,reject)=>{const request=db.transaction(PORTRAIT_STORE,'readonly').objectStore(PORTRAIT_STORE).get(draftKey);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});}finally{db.close();}}
async function removeStoredPortrait(){const db=await openPortraitDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction(PORTRAIT_STORE,'readwrite');tx.objectStore(PORTRAIT_STORE).delete(draftKey);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
function blobToDataUrl(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error||new Error('Não foi possível recuperar a imagem salva.'));reader.readAsDataURL(blob);});}
function dataUrlToBlob(dataUrl){const parts=dataUrl.split(','),mime=(parts[0].match(/data:([^;]+)/)||[])[1]||'application/octet-stream';const binary=atob(parts[1]);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return new Blob([bytes],{type:mime});}
function applyPortraitGeometry(img,frame,p){const size=frame.clientWidth||frame.getBoundingClientRect().width;if(!size||!p.naturalWidth||!p.naturalHeight)return;const fit=Math.max(size/p.naturalWidth,size/p.naturalHeight);const w=p.naturalWidth*fit*p.zoom,h=p.naturalHeight*fit*p.zoom;img.style.width=w+'px';img.style.height=h+'px';img.style.left=(p.leftRatio*size)+'px';img.style.top=(p.topRatio*size)+'px';}
function cropGeometry(){if(!cropState)return;const viewport=document.getElementById('crop-viewport'),img=document.getElementById('crop-image'),size=viewport.clientWidth;const fit=Math.max(size/cropState.width,size/cropState.height);const zoom=Number(document.getElementById('crop-zoom').value);const w=cropState.width*fit*zoom,h=cropState.height*fit*zoom;cropState.left=Math.max(size-w,Math.min(0,cropState.left));cropState.top=Math.max(size-h,Math.min(0,cropState.top));img.style.width=w+'px';img.style.height=h+'px';img.style.left=cropState.left+'px';img.style.top=cropState.top+'px';}
function openCropper(dataUrl,existing){const modal=document.getElementById('crop-modal'),img=document.getElementById('crop-image');img.onload=()=>{const size=document.getElementById('crop-viewport').clientWidth;const w=img.naturalWidth,h=img.naturalHeight;const fit=Math.max(size/w,size/h);const zoom=existing?existing.zoom:1;document.getElementById('crop-zoom').value=String(zoom);cropState={dataUrl,width:w,height:h,left:existing?existing.leftRatio*size:(size-w*fit*zoom)/2,top:existing?existing.topRatio*size:(size-h*fit*zoom)/2};cropGeometry();};img.src=dataUrl;modal.classList.add('open');modal.setAttribute('aria-hidden','false');}
function closeCropper(){document.getElementById('crop-modal').classList.remove('open');document.getElementById('crop-modal').setAttribute('aria-hidden','true');cropState=null;}
function saveCroppedPortrait(){if(!cropState)return;const size=document.getElementById('crop-viewport').clientWidth;identity.portrait={dataUrl:cropState.dataUrl,mimeType:cropState.dataUrl.slice(5,cropState.dataUrl.indexOf(';')),naturalWidth:cropState.width,naturalHeight:cropState.height,zoom:Number(document.getElementById('crop-zoom').value),leftRatio:cropState.left/size,topRatio:cropState.top/size};portraitDirty=true;closeCropper();renderPortrait();saveDraft();}
function setupPortraitTools(){const input=document.getElementById('portrait-file'),viewport=document.getElementById('crop-viewport'),img=document.getElementById('crop-image');document.getElementById('portrait-choose').addEventListener('click',()=>input.click());document.getElementById('portrait-edit').addEventListener('click',()=>{if(identity.portrait)openCropper(identity.portrait.dataUrl,identity.portrait);});document.getElementById('portrait-remove').addEventListener('click',()=>{delete identity.portrait;portraitDirty=false;removeStoredPortrait().catch(()=>{});renderPortrait();saveDraft();});input.addEventListener('change',()=>{const file=input.files&&input.files[0];input.value='';if(!file)return;if(!['image/png','image/jpeg','image/gif'].includes(file.type)){showError('Use uma imagem PNG, JPEG ou GIF.');return;}const reader=new FileReader();reader.onload=()=>openCropper(String(reader.result),null);reader.onerror=()=>showError('Não foi possível ler a imagem selecionada.');reader.readAsDataURL(file);});document.getElementById('crop-zoom').addEventListener('input',cropGeometry);document.getElementById('crop-cancel').addEventListener('click',closeCropper);document.getElementById('crop-save').addEventListener('click',saveCroppedPortrait);let drag=null;viewport.addEventListener('pointerdown',e=>{if(!cropState)return;drag={x:e.clientX,y:e.clientY,left:cropState.left,top:cropState.top};viewport.setPointerCapture(e.pointerId);});viewport.addEventListener('pointermove',e=>{if(!drag||!cropState)return;cropState.left=drag.left+(e.clientX-drag.x);cropState.top=drag.top+(e.clientY-drag.y);cropGeometry();});['pointerup','pointercancel','lostpointercapture'].forEach(name=>viewport.addEventListener(name,()=>{drag=null;}));window.addEventListener('resize',()=>{if(identity.portrait)renderPortrait();if(cropState)cropGeometry();});}
function showError(message){els.error.textContent=message;els.error.classList.add('show');}
function clearError(){els.error.textContent='';els.error.classList.remove('show');}
function modifierLabel(value){return value>0?'+'+value:String(value);}
function racial(key){return Number((race&&race.ajustes_atributos||{})[key]||0);}
function result(){return rules.calculateAbilityDistribution(base,combinedAdjustments());}
function readIdentity(){['name','alignment','age'].forEach(key=>{const field=document.getElementById('identity-'+key);if(field)identity[key]=field.value;});const category=document.getElementById('identity-age-category');if(category)identity.age_category=category.value;}
function writeIdentity(){if(identity.age&&!identity.age_category){const raw=Number(identity.age),info=raceAgeThresholds();if(info){const [adult,middle,old,venerable]=info.limits;identity.age_category=raw>=venerable?'Venerável':raw>=old?'Idoso':raw>=middle?'Meia-idade':'Adulto';}}['name','alignment','age'].forEach(key=>{const field=document.getElementById('identity-'+key);if(field)field.value=identity[key]||'';});const category=document.getElementById('identity-age-category');if(category)category.value=identity.age_category||'';updateAgeControls();renderPortrait();}
async function saveDraft(){if(!draftKey)return;try{if(els.identityStage&&!els.identityStage.hidden)readIdentity();const savedIdentity={...identity};if(identity.portrait){const portrait={...identity.portrait};delete portrait.dataUrl;savedIdentity.portrait=portrait;if(portraitDirty){await storePortrait(dataUrlToBlob(identity.portrait.dataUrl));portraitDirty=false;}}else if(portraitDirty){await removeStoredPortrait();portraitDirty=false;}localStorage.setItem(draftKey,JSON.stringify({version:3,base,confirmed,stage,identity:savedIdentity,skillRanks,skillSpecializations,skillSpecializationOrder,skillsConfirmed,featSelections,clericFeatures,selectedDomainIds,selectedDeityId,equipment,equipmentConfirmed,createdCharacterId,characterSaved,updatedAt:new Date().toISOString()}));els.draft.textContent='Rascunho salvo neste dispositivo';}catch(error){els.draft.textContent='Não foi possível salvar a imagem neste navegador.';showError(error&&error.message?error.message:'Falha ao salvar a imagem no dispositivo.');}}
function setProgress(step,title,intro){
 window.scrollTo({top:0,left:0,behavior:'instant'});document.documentElement.scrollTop=0;document.body.scrollTop=0;const identityActive=step==='identity';if(els.heroTitle)els.heroTitle.textContent=title;if(els.heroIntro)els.heroIntro.textContent=intro;const skillsActive=step==='skills';const talentsActive=step==='talents';const clericActive=step==='cleric';const knownSpellsActive=step==='known-spells';const attributeActive=step==='attributes';const equipmentActive=step==='equipment';const reviewActive=step==='review';const current=identityActive?1:attributeActive?2:knownSpellsActive?3:skillsActive?4:talentsActive?5:clericActive?6:equipmentActive?7:reviewActive?8:3;const percent=Math.round(current/8*100);if(els.progressStep)els.progressStep.textContent='ETAPA '+current+' DE 8';if(els.progressPercent)els.progressPercent.textContent=String(percent).padStart(2,'0')+'%';if(els.progressFill)els.progressFill.style.width=percent+'%';if(els.stageDotAttributes)els.stageDotAttributes.classList.toggle('active',attributeActive);if(els.stageDotIdentity)els.stageDotIdentity.classList.toggle('active',identityActive);if(els.stageDotSkills)els.stageDotSkills.classList.toggle('active',skillsActive);if(els.stageDotTalents)els.stageDotTalents.classList.toggle('active',talentsActive);if(els.stageTalents)els.stageTalents.classList.toggle('active',talentsActive);if(els.stageDotCleric)els.stageDotCleric.classList.toggle('active',clericActive);if(els.stageCleric)els.stageCleric.classList.toggle('active',clericActive);if(els.stageDotKnownSpells)els.stageDotKnownSpells.classList.toggle('active',knownSpellsActive);if(els.stageKnownSpells)els.stageKnownSpells.classList.toggle('active',knownSpellsActive);if(els.stageAttributes)els.stageAttributes.classList.toggle('active',attributeActive);if(els.stageIdentity)els.stageIdentity.classList.toggle('active',identityActive);if(els.stageSkills)els.stageSkills.classList.toggle('active',skillsActive);}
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
 renderDerivedResults(calc);
}
function feetToMeters(value){const match=String(value||'').match(/([\d½¼¾]+)\s*p[eé]/i);if(!match)return String(value||'—');const token=match[1];const fractions={'½':0.5,'¼':0.25,'¾':0.75};let feet=0;if(token.includes('½'))feet=Number(token.replace('½',''))+0.5;else if(token.includes('¼'))feet=Number(token.replace('¼',''))+0.25;else if(token.includes('¾'))feet=Number(token.replace('¾',''))+0.75;else feet=Number(token);const meters=feet*0.3048;return meters.toLocaleString('pt-BR',{maximumFractionDigits:2})+' m';}
function carryingCapacityDescription(category){const descriptions={fine:['Muito reduzida','1/8 da capacidade padrão para a mesma Força'],diminutive:['Bastante reduzida','1/4 da capacidade padrão para a mesma Força'],tiny:['Reduzida','Metade da capacidade padrão para a mesma Força'],small:['Ligeiramente reduzida','3/4 da capacidade padrão para a mesma Força'],medium:['Padrão','Segue a tabela normal de carga conforme a Força'],large:['Ampliada','O dobro da capacidade padrão para a mesma Força'],huge:['Muito ampliada','4 vezes a capacidade padrão para a mesma Força'],gargantuan:['Extremamente ampliada','8 vezes a capacidade padrão para a mesma Força'],colossal:['Extremamente ampliada','16 vezes a capacidade padrão para a mesma Força']};return descriptions[category]||['Padrão','Segue a tabela normal de carga conforme a Força'];}
function renderDerivedResults(calc){const root=document.getElementById('derived-results');if(!root)return;root.replaceChildren();const a=calc.abilities,size=rules.sizeEffects(race.tamanho),age=ageInfo();const groups=[['Defesa e combate',[['Pontos de vida',Math.max(1,8+a.CON.modifier)+' PV','8 PV de base no nível 1'],['Iniciativa',modifierLabel(a.DES.modifier),'Modificador de Destreza'],['Classe de Armadura',10+a.DES.modifier+size.ac,'Base 10 + Destreza '+modifierLabel(a.DES.modifier)+' + defesa '+modifierLabel(size.ac)],['Bônus Base de Ataque','+0','Progressão média'],['Ajuste de tamanho nos ataques',modifierLabel(size.attack),'Modificador de tamanho'],['Agarrar',modifierLabel(a.FOR.modifier+size.grapple),'BBA +0 + Força + ajuste de porte'],['Esconder-se',modifierLabel(size.hide),'Ajuste de porte']]],['Resistências',[['Fortitude',modifierLabel(2+a.CON.modifier+racialSaveBonus('fortitude')),'Constituição'+(racialSaveBonus('fortitude')?' + bônus racial universal':'')],['Reflexos',modifierLabel(a.DES.modifier+racialSaveBonus('reflexos')),'Destreza'+(racialSaveBonus('reflexos')?' + bônus racial universal':'')],['Vontade',modifierLabel(2+a.SAB.modifier+racialSaveBonus('vontade')),'Bônus base de Clérigo + Sabedoria'+(racialSaveBonus('vontade')?' + bônus racial universal':'')]]],['Magia',[['CD das magias de 0º círculo',a.SAB.final>=10?10+a.SAB.modifier:'—','10 + círculo da magia + Sabedoria']]],['Características raciais',[['Faixa etária',age?age.category:'—',age?age.age+' anos':'Selecione uma idade válida'],['Porte',size.label,''],['Deslocamento',String(race.deslocamento||'—')+' m',''],['Espaço ocupado',feetToMeters(size.space),'Área que o personagem ocupa no mapa'],['Alcance natural',feetToMeters(size.reach),'Distância de ataque corpo a corpo sem se deslocar'],['Capacidade de carga',carryingCapacityDescription(size.category)[0],carryingCapacityDescription(size.category)[1]]]],['Orçamento',[['Pontos utilizados',calc.spent+' / '+calc.budget,'Compra de atributos'],['Pontos restantes',String(calc.remaining),'']]]];const heading=document.createElement('h3');heading.className='derived-heading';heading.textContent='Resultados calculados';root.append(heading);const intro=document.createElement('p');intro.className='derived-intro';intro.textContent='Os valores abaixo acompanham automaticamente cada alteração nos atributos.';root.append(intro);groups.forEach(([name,items])=>{const section=document.createElement('section');section.className='derived-group';const title=document.createElement('h3');title.textContent=name;section.append(title);const grid=document.createElement('div');grid.className='derived-grid';items.forEach(([label,value,detail])=>{const card=document.createElement('div');card.className='derived-item';const l=document.createElement('span');l.textContent=label;const v=document.createElement('strong');v.textContent=String(value);card.append(l,v);if(detail){const d=document.createElement('small');d.textContent=detail;card.append(d);}grid.append(card);});section.append(grid);root.append(section);});}
function nextCost(key){const next=base[key]+1;return next<=18?rules.pointBuyCost(next)-rules.pointBuyCost(base[key]):Infinity;}
function change(key,delta){confirmed=false;clearError();const next=base[key]+delta;if(next<8||next>18)return;const candidate={...base,[key]:next};const calc=rules.calculateAbilityDistribution(candidate,race.ajustes_atributos||{});if(!calc.valid){showError(calc.errors.join(' '));return;}base=candidate;saveDraft();render();}
function sizeModifier(size){return rules.sizeEffects(size).ac;}


function reviewNode(tag,className,text){
 const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined&&text!==null)node.textContent=String(text);return node;
}
function reviewSection(title,sub){
 const section=reviewNode('section','sheet-section');const head=reviewNode('div','sheet-section-head');head.append(reviewNode('h3','',title));if(sub)head.append(reviewNode('p','',sub));section.append(head);return section;
}



async function saveFinalCharacter(){
 if(isSavingCharacter)return;
 const note=document.getElementById('save-character-status');
 const reject=(message)=>{if(note)note.textContent=message;showError(message);return false;};
 try{
  if(characterSaved)return reject('Esta ficha já foi salva.');
  if(!isValidClericGoldRoll(equipment.goldRoll,equipment.gold))return reject('Registre novamente a rolagem correta de 5d4 × 10 PO antes de salvar.');
  if(!identity.name||identity.name.trim().length<2||identity.name.trim().length>40)return reject('Informe um nome entre 2 e 40 caracteres.');
  if(!result().complete)return reject('A distribuição de atributos precisa estar completa.');
  if(!clericDomainsAreValid())return reject('Escolha exatamente dois domínios compatíveis com sua divindade ou filosofia.');
  
  if(featSelections.length!==featSlotCount())return reject('Escolha todos os talentos disponíveis antes de salvar.');
  if(skillPointsSpent()!==skillBudgetTotal())return reject('Distribua todos os pontos de perícia antes de salvar.');
 }catch(validationError){return reject(validationError&&validationError.message?validationError.message:'Não foi possível validar a ficha.');}
 const button=document.getElementById('save-character-button');
 isSavingCharacter=true;if(button){button.disabled=true;button.textContent='Salvando ficha…';}
 clearError();if(note)note.textContent='Gravando os dados do personagem…';
 try{
  if(!createdCharacterId){
   const {data,error}=await client.rpc('criar_personagem_srd',{p_nome:identity.name.trim(),p_raca_id:raceId,p_classe_id:classId,p_atributos:base});
   if(error)throw error;
   if(!data)throw new Error('O banco não retornou o identificador da ficha.');
   createdCharacterId=String(data);await saveDraft();
  }
  let portraitUrl=null;
  if(identity.portrait&&identity.portrait.dataUrl){const blob=dataUrlToBlob(identity.portrait.dataUrl),mime=blob.type||'image/png',ext=mime==='image/gif'?'gif':mime==='image/jpeg'?'jpg':mime==='image/webp'?'webp':'png',path=user.id+'/'+createdCharacterId+'/portrait.'+ext;const {error:uploadError}=await client.storage.from('character-portraits').upload(path,blob,{contentType:mime,upsert:true,cacheControl:'3600'});if(uploadError)throw uploadError;portraitUrl=client.storage.from('character-portraits').getPublicUrl(path).data.publicUrl;}
  const calc=result(),abilities={};
  keys.forEach(key=>{abilities[key]={base:calc.abilities[key].base,ajuste_racial:racial(key),ajuste_etario:ageAdjustment(key),final:calc.abilities[key].final,modificador:calc.abilities[key].modifier};});
  const skillRows=allAllocatableSkills().map(skill=>{const p=skillBreakdown(skill);return {id:skill.id,nome:skill.nome,atributo:skill.atributo,graduacoes:p.rank,modificador_atributo:p.attribute,bonus_racial:p.racial,bonus_talentos:p.talents,sinergia:p.synergy,equipamento:p.equipment,outros:p.other,total:p.total,pericia_de_classe:skillIsClass(skill)};});
  const knownSpells=[];
  const portraitMeta=identity.portrait?{...identity.portrait}:null;if(portraitMeta)delete portraitMeta.dataUrl;
  const identityData={nome:identity.name.trim(),tendencia:identity.alignment||null,idade:Number(identity.age),faixa_etaria:identity.age_category,raca:{id:race.id,nome:race.nome,ajustes_atributos:race.ajustes_atributos||{},tamanho:race.tamanho,deslocamento:race.deslocamento,habilidades_raciais:Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[]},caracteristicas_raciais:Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[],retrato:portraitMeta,retrato_url:portraitUrl,atributos_detalhados:abilities,talentos_automaticos_classe:automaticClassFeatRecords(),talentos_detalhados:featSelections.map(item=>({id:item.id,parametro:item.parameter||null})),tipo_conjuracao:'divina_preparada',magias_conhecidas:[],divindade:deityById(selectedDeityId),dominios:selectedDomainIds.slice(),aura:clericAura(),recursos_classe:{expulsar_mortos_vivos:{modo:clericTurningMode(),usos_diarios_regra:Math.max(0,3+Number(calc.abilities.CAR.modifier||0)),formula_usos_diarios:'3 + modificador de Carisma (mínimo 0)',controle_de_uso:'narrativo'},conversao_espontanea:{tipo:clericSpontaneousConversion(),controle_de_uso:'narrativo'},magia_divina:{atributo_chave:'SAB',preparacao:'durante a campanha'}},proficiencias:{armas:['Todas as armas simples',...(selectedDomainIds.includes('war')&&deityById(selectedDeityId)?.favored_weapon?[deityById(selectedDeityId).favored_weapon]:[])],armaduras:['Leves','Médias','Pesadas'],escudos:['Todos, exceto escudo de corpo'],arma_favorecida_da_divindade:selectedDomainIds.includes('war')?deityById(selectedDeityId)?.favored_weapon||null:null},traje:equipment.outfit};
  const gold=Number(equipment.gold||0);
  const initialEquipment={versao:2,pacote:null,itens:[],ouro_inicial:gold,rolagem_ouro:equipment.goldRoll,formula:'5d4 × 10',traje:equipment.outfit};
  const prepared={version:1,conhecidas:[],preparadas:[],usos:{},tipo_conjuracao:'divina_preparada',divindade:selectedDeityId||null,dominios:selectedDomainIds.slice()};
  const hp=Math.max(1,8+calc.abilities.CON.modifier);
  const {error:sheetError,data:sheetData}=await client.from('srd_character_sheets').update({
   atributos:Object.fromEntries(keys.map(key=>[key,calc.abilities[key].final])),
   pv_atual:hp,pv_max:hp,ouro:gold,talentos:[...featSelections.map(item=>item.id),...automaticClassFeatRecords().map(item=>item.id)],
   magias_conhecidas:[],pericias_treinadas:skillRows.filter(item=>item.graduacoes>0).map(item=>item.id),
   pericias:{versao:1,pontos_gastos:skillPointsSpent(),pontos_disponiveis:skillBudgetTotal(),lista:skillRows},
   magias_preparadas:prepared,equipamento_inicial:initialEquipment,identidade:identityData
  }).eq('character_id',createdCharacterId).select('character_id').maybeSingle();
  if(sheetError)throw sheetError;if(!sheetData)throw new Error('A ficha foi criada, mas não foi possível confirmar a gravação dos seus dados.');
  const {error:characterError}=await client.from('characters').update({nome:identity.name.trim(),ouro:gold,idade:Number(identity.age),retrato_url:portraitUrl}).eq('id',createdCharacterId).eq('user_id',user.id);
  if(characterError)throw characterError;
  characterSaved=true;await saveDraft();
  if(button){button.disabled=true;button.textContent='Ficha salva com sucesso';}
  const note=document.getElementById('save-character-status');if(note)note.textContent='Ficha salva! Fechando a criação…';
  const closeButton=document.getElementById('save-character-button');if(closeButton)closeButton.hidden=true;
  document.getElementById('review-stage').hidden=true;document.getElementById('creation-panel').hidden=true;
  const loading=document.getElementById('loading');if(loading){loading.hidden=false;loading.setAttribute('aria-label','Personagem salvo. Retornando à mesa.');}
  window.setTimeout(()=>{if(window.history.length>1)window.history.back();else window.location.replace('index.html');},900);
 }catch(error){
  console.error('Falha ao salvar a ficha D&D 3.5:',error);
  const message=error&&error.message?error.message:'Não foi possível salvar a ficha. Suas escolhas continuam no rascunho deste dispositivo.';showError(message);if(note)note.textContent='Não foi possível salvar: '+message;
  if(button){button.disabled=false;button.textContent=createdCharacterId?'Tentar concluir salvamento':'Salvar ficha e concluir';}
 }finally{isSavingCharacter=false;}
}
function showReview(){
 stage='review';renderReview();
 els.attributeStage.hidden=true;els.identityStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.clericStage.hidden=true;els.knownSpellsStage.hidden=true;
 document.getElementById('equipment-stage').hidden=true;els.reviewStage.hidden=false;
 document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos equipamentos';
 els.continue.hidden=true;const saveButton=document.getElementById('save-character-button');if(saveButton){saveButton.hidden=characterSaved;saveButton.disabled=isSavingCharacter;saveButton.textContent=characterSaved?'Ficha salva com sucesso':'Salvar ficha e concluir';}const saveStatus=document.getElementById('save-character-status');if(saveStatus)saveStatus.textContent=characterSaved?'Ficha salva no banco de dados.':'Ao confirmar, o personagem será gravado na sua conta.';els.title.textContent='Ficha completa';els.description.textContent='Confira o personagem em uma única ficha visual. Volte à etapa anterior se precisar corrigir alguma escolha.';
 setProgress('review','Ficha completa','Todas as informações do personagem reunidas em uma única composição.');
 saveDraft();
}

const FREE_CLOTHING_OUTFITS=['Traje de artesão','Traje de artista','Traje de explorador','Traje de monge','Traje de camponês','Traje de estudioso','Traje de viajante'];
function renderEquipment(){
 const gold=document.getElementById('equipment-gold');if(gold)gold.textContent=equipment.goldRoll?equipment.gold+' po':'Aguardando rolagem';
 const roll=document.getElementById('equipment-gold-roll');if(roll)roll.textContent=equipment.goldRoll?'Dados: '+equipment.goldRoll.dice.join(' + ')+' = '+equipment.goldRoll.total+' × 10 = '+equipment.gold+' po':'Role 5d4 e multiplique o total por 10 para obter as PO iniciais do Clérigo.';
 const button=document.getElementById('equipment-roll-gold');if(button)button.disabled=!!equipment.goldRoll;
 const list=document.getElementById('equipment-items');if(list)list.replaceChildren();
 const outfit=document.getElementById('equipment-outfit');if(outfit)outfit.value=equipment.outfit||'Traje de viajante';
 const status=document.getElementById('equipment-status');if(status)status.textContent=equipmentConfirmed?'Riqueza inicial registrada. O inventário permanece vazio para escolha posterior.':'Nenhum kit inicial será fornecido. Role o ouro da classe; o traje comum é gratuito.';
 els.continue.disabled=!equipment.goldRoll;els.continue.textContent=equipmentConfirmed?'Voltar à ficha completa':'Confirmar riqueza inicial';
}

function showEquipmentStage(){stage='equipment';equipment.packageVersion=2;equipment.packageId=null;equipment.items=[];els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.clericStage.hidden=true;els.knownSpellsStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.continue.hidden=false;els.back.textContent='Voltar às características';els.title.textContent='Riqueza inicial';els.description.textContent='Role o ouro inicial previsto para o Clérigo. O inventário ficará vazio para você escolher os itens depois.';setProgress('equipment','Defina sua riqueza inicial','O Clérigo rola 5d4 × 10 PO. Não há pacote de equipamentos nesta etapa.');renderEquipment();saveDraft();}

function rollClericStartingGold(){if(isValidClericGoldRoll(equipment.goldRoll,equipment.gold))return;const dice=Array.from({length:5},()=>1+Math.floor(Math.random()*4)),total=dice.reduce((a,b)=>a+b,0),gold=total*10;equipment.gold=gold;equipment.goldRoll={dice,total,multiplier:10,gold};equipmentConfirmed=false;renderEquipment();saveDraft();}

function confirmEquipment(){if(!isValidClericGoldRoll(equipment.goldRoll,equipment.gold)){showError('Role 5d4 × 10 para registrar corretamente o dinheiro inicial.');return;}equipmentConfirmed=true;clearError();renderEquipment();saveDraft();showReview();}

function showReview(){stage='review';renderReview();els.attributeStage.hidden=true;els.identityStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.clericStage.hidden=true;els.knownSpellsStage.hidden=true;els.reviewStage.hidden=false;document.getElementById('equipment-stage').hidden=true;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos domínios';els.continue.textContent='Avançar';els.continue.disabled=true;els.title.textContent='Revisão das escolhas';els.description.textContent='Confira as magias conhecidas, as habilidades de classe e os demais dados da ficha.';setProgress('review','Revise sua ficha','As escolhas e seus efeitos estão reunidos abaixo.');saveDraft();}

const SKILL_ATTRIBUTE_NAMES={FOR:'Força',DES:'Destreza',CON:'Constituição',INT:'Inteligência',SAB:'Sabedoria',CAR:'Carisma'};
function normalizeSkillName(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();}
function clericDomainClassSkills(){const skills=[];if(selectedDomainIds.some(id=>id==='animal'||id==='plant'))skills.push('Conhecimento (Natureza)');if(selectedDomainIds.includes('knowledge'))skills.push('Conhecimento (qualquer)');if(selectedDomainIds.includes('travel'))skills.push('Sobrevivência');if(selectedDomainIds.includes('trickery'))skills.push('Blefe','Disfarce','Esconder-se');return skills;}
function skillIsClass(skill){const list=[...(Array.isArray(klass&&klass.pericias_classe)?klass.pericias_classe:[]),...clericDomainClassSkills()];const name=normalizeSkillName(skill.nome);const specialBase=skill._specializationKind==='oficio'?'oficio':skill._specializationKind==='profissao'?'profissao':null;return list.some(entry=>{const normalized=normalizeSkillName(entry);return normalized==='conhecimento (qualquer)'?name.startsWith('conhecimento ('):specialBase?normalized===specialBase:name===normalized;});}
function visibleSkillCatalog(){return skillCatalog.filter(skill=>!['srd35_skill_knowledge','srd35_skill_perform','oficio','profissao','srd35_skill_speak_language'].includes(skill.id));}
function skillBudgetTotal(){const intMod=result().abilities.INT.modifier;const perLevel=Number(klass&&klass.pericias_por_nivel||2);const basePoints=Math.max(1,perLevel+intMod)*4;const racial=window.DND35RaceRules?window.DND35RaceRules.skillPoints(race,1):(race&&Array.isArray(race.habilidades_raciais)&&race.habilidades_raciais.some(x=>/4 pontos de perícia adicionais no 1º nível/i.test(x))?4:0);return basePoints+racial;}
function skillRankCost(skill,ranks){return ranks*(skillIsClass(skill)?1:2);}
function specializationSkill(kind,name){const baseSkill=skillCatalog.find(x=>x.id===(kind==='oficio'?'oficio':'profissao'));return {...(baseSkill||{}),id:'special:'+kind+':'+normalizeSkillName(name).replace(/[^a-z0-9]+/g,'-'),nome:(kind==='oficio'?'Ofício':'Profissão')+' ('+name+')',atributo:kind==='oficio'?'INT':'SAB',treinada_apenas:true,_specializationKind:kind};}
function specializationOrderKey(kind,name){return kind+'|'+normalizeSkillName(name);}
function allAllocatableSkills(){
 const regular=visibleSkillCatalog();
 const available=[];['oficio','profissao'].forEach(kind=>{(skillSpecializations[kind]||[]).forEach(name=>available.push({kind,name,key:specializationOrderKey(kind,name)}));});
 const byKey=new Map(available.map(item=>[item.key,item]));
 const ordered=[];skillSpecializationOrder.forEach(key=>{const item=byKey.get(key);if(item){const skill=specializationSkill(item.kind,item.name);skill._specializationName=item.name;ordered.push(skill);byKey.delete(key);}});
 byKey.forEach(item=>{const skill=specializationSkill(item.kind,item.name);skill._specializationName=item.name;ordered.push(skill);});
 return regular.concat(ordered);
}
function skillPointsSpent(){return allAllocatableSkills().reduce((sum,skill)=>sum+skillRankCost(skill,Number(skillRanks[skill.id]||0)),0);}
function racialSkillBonus(skill){if(window.DND35RaceRules)return window.DND35RaceRules.skill(race,skill.nome);const features=race&&Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[];let bonus=0;features.forEach(line=>{const text=String(line);const re=/([+-]?\d+)\s+em\s+([^.;]+)/gi;let match;while((match=re.exec(text))){const phrase=match[2];if(/relacionad|contra|para notar|quando|ao passar/i.test(phrase))continue;const parts=phrase.replace(/\s+e\s+/gi,',').split(',').map(x=>normalizeSkillName(x.trim()));if(parts.includes(normalizeSkillName(skill.nome)))bonus+=Number(match[1]);}});return bonus;}


function characterHasAlertness(){return featSelections.some(selection=>{const feat=featCatalog.find(item=>item.id===selection.id);return feat&&normalizeSkillName(feat.nome_pt)==='prontidao';});}
function alertnessSkillBonus(skill){const name=normalizeSkillName(skill.nome);return characterHasAlertness()&&(['ouvir','listen','observar','spot'].includes(name))?2:0;}







function spellSchoolId(spell){
 const raw=normalizeSkillName(spell&&spell.escola||'');
 if(raw.startsWith('universal'))return 'universal';
 const mappings=[['abjuration','abjuration'],['abjuracao','abjuration'],['conjuration','conjuration'],['conjuracao','conjuration'],['divination','divination'],['adivinhacao','divination'],['enchantment','enchantment'],['encantamento','enchantment'],['evocation','evocation'],['evocacao','evocation'],['illusion','illusion'],['ilusao','illusion'],['necromancy','necromancy'],['necromancia','necromancy'],['transmutation','transmutation'],['transmutacao','transmutation']];
 const found=mappings.find(([prefix])=>raw.startsWith(prefix));return found?found[1]:null;
}
function spellSchoolIcon(id){return ({abjuration:'🛡️',conjuration:'🌀',divination:'🔮',enchantment:'💗',evocation:'⚡',illusion:'🌫️',necromancy:'💀',transmutation:'🧪',universal:'✨'})[id]||'🔮';}


function racialSaveBonus(kind){return window.DND35RaceRules?window.DND35RaceRules.save(race,kind,''):0;}
function skillBreakdown(skill){
 const ability=result().abilities[skill.atributo];
 const rank=Number(skillRanks[skill.id]||0);
 const attribute=ability?ability.modifier:0;
 const racial=racialSkillBonus(skill);
 const sizeBonus=normalizeSkillName(skill.nome)==='esconder-se'?rules.sizeEffects(race.tamanho).hide:0;
 // These sources are shown separately; they remain zero until a verified
 // feat, synergy, equipment or situational rule is explicitly implemented.
 const talents=alertnessSkillBonus(skill),synergy=0,equipment=0,other=0;
 return {rank,attribute,racial,sizeBonus,talents,synergy,equipment,other,total:rank+attribute+racial+sizeBonus+talents+synergy+equipment+other};
}
function skillTotal(skill){return skillBreakdown(skill).total;}
function formatSkillMod(value){return value>0?'+'+value:String(value);}
function renderSkillTable(skills,container,removable){
 const table=document.createElement('table');table.className='skill-breakdown-table';
 const thead=document.createElement('thead'),head=document.createElement('tr');
 ['Perícia','Graduações','Atributo','Raça','Tamanho','Talentos','Sinergia','Equip./itens','Outros','Total'].forEach(label=>{const th=document.createElement('th');th.textContent=label;head.append(th);});
 thead.append(head);table.append(thead);
 const tbody=document.createElement('tbody');
 skills.forEach(skill=>{
  const classSkill=skillIsClass(skill),parts=skillBreakdown(skill),step=classSkill?1:0.5,max=classSkill?4:2;
  const tr=document.createElement('tr');if(classSkill)tr.classList.add('is-class-skill');
  const nameCell=document.createElement('td');nameCell.className='skill-name-cell';
  const name=document.createElement('span');name.className='skill-table-name'+(classSkill?' class-skill-glow':'');name.textContent=skill.nome;
  nameCell.append(name);
  const marker=document.createElement('span');marker.className=classSkill?'skill-class-marker':'skill-cross-marker';marker.textContent=classSkill?'PERÍCIA DE CLASSE':'FORA DA CLASSE';nameCell.append(marker);
  if(skill.treinada_apenas){const trained=document.createElement('span');trained.className='skill-trained-marker';trained.textContent='Exige treino';nameCell.append(trained);}
  if(removable&&['oficio','profissao'].includes(skill._specializationKind)){const remove=document.createElement('button');remove.type='button';remove.className='skill-specialization-remove';remove.textContent='Remover';remove.setAttribute('aria-label','Remover especialização '+skill.nome);remove.addEventListener('click',()=>{const kind=skill._specializationKind;skillSpecializations[kind]=skillSpecializations[kind].filter(x=>x!==skill._specializationName);skillSpecializationOrder=skillSpecializationOrder.filter(key=>key!==specializationOrderKey(kind,skill._specializationName));delete skillRanks[skill.id];saveDraft();renderSkills();});nameCell.append(remove);}
  tr.append(nameCell);
  const rankCell=document.createElement('td');rankCell.className='skill-rank-cell';
  const controls=document.createElement('div');controls.className='skill-adjustments';
  const minus=document.createElement('button');minus.type='button';minus.className='skill-adjust';minus.textContent='−';minus.disabled=parts.rank<=0;minus.setAttribute('aria-label','Diminuir graduações em '+skill.nome);
  minus.addEventListener('click',()=>{skillRanks[skill.id]=Math.max(0,Math.round((parts.rank-step)*2)/2);skillsConfirmed=false;saveDraft();renderSkills();});
  const value=document.createElement('strong');value.textContent=String(parts.rank).replace('.',',');
  const plus=document.createElement('button');plus.type='button';plus.className='skill-adjust';plus.textContent='+';const used=skillPointsSpent();plus.disabled=parts.rank+step>max||used+step*(classSkill?1:2)>skillBudget;plus.setAttribute('aria-label','Aumentar graduações em '+skill.nome);
  plus.addEventListener('click',()=>{skillRanks[skill.id]=Math.round((parts.rank+step)*2)/2;skillsConfirmed=false;saveDraft();renderSkills();});
  controls.append(minus,value,plus);rankCell.append(controls);tr.append(rankCell);
  [['attribute','attribute'],['racial','racial'],['sizeBonus','sizeBonus'],['talents','talents'],['synergy','synergy'],['equipment','equipment'],['other','other']].forEach(([key])=>{const td=document.createElement('td');td.className='skill-number-cell';td.textContent=formatSkillMod(parts[key]);if(parts[key]===0)td.classList.add('is-zero');tr.append(td);});
  const total=document.createElement('td');total.className='skill-total-cell';total.textContent=formatSkillMod(parts.total);tr.append(total);
  tbody.append(tr);
 });
 table.append(tbody);container.replaceChildren(table);
}
function renderSkills(){
 if(!els.skillsStage)return;skillBudget=skillBudgetTotal();const used=skillPointsSpent();
 document.getElementById('skill-points-used').textContent=used+' / '+skillBudget;
 document.getElementById('skill-points-remaining').textContent=(skillBudget-used)+' pontos restantes';
 els.budget.textContent=used+' / '+skillBudget;document.getElementById('budget-caption').textContent='PONTOS DE PERÍCIA';
 els.fill.style.width=Math.min(100,used/Math.max(1,skillBudget)*100)+'%';els.remaining.textContent=(skillBudget-used)+' pontos restantes';
 const grid=document.getElementById('skills-grid');renderSkillTable(allAllocatableSkills(),grid,true);
 els.continue.disabled=used!==skillBudget;els.continue.textContent=used===skillBudget?'Confirmar perícias':'Distribua os pontos';
}
function addSkillSpecialization(kind){const input=document.getElementById(kind==='oficio'?'craft-specialization-input':'profession-specialization-input');const value=String(input.value||'').trim();if(!value)return;const list=skillSpecializations[kind]||[];if(list.some(x=>normalizeSkillName(x)===normalizeSkillName(value))){showError('Essa especialização já foi adicionada.');return;}skillSpecializations[kind]=list.concat(value);skillSpecializationOrder.push(specializationOrderKey(kind,value));input.value='';clearError();saveDraft();renderSkills();}
function showSkillsStage(){stage='skills';skillsConfirmed=false;els.identityStage.hidden=true;els.attributeStage.hidden=true;els.reviewStage.hidden=true;els.clericStage.hidden=true;els.talentsStage.hidden=true;els.knownSpellsStage.hidden=true;els.skillsStage.hidden=false;document.getElementById('budget-box').hidden=false;els.back.hidden=false;els.back.textContent='Voltar aos domínios';els.title.textContent='Perícias';els.description.textContent='Distribua os pontos de perícia do seu Clérigo. As perícias adicionais concedidas pelos domínios escolhidos já estão consideradas.';setProgress('skills','Escolha as perícias do seu personagem','Os domínios já definem suas perícias de classe adicionais; distribua os pontos disponíveis entre todas as opções.');renderSkills();saveDraft();}
function confirmSkills(){const used=skillPointsSpent();if(used!==skillBudgetTotal()){showError('Distribua todos os pontos de perícia antes de avançar.');return;}clearError();skillsConfirmed=true;saveDraft();showTalentsStage();}
function featSlotCount(){const raceName=normalizeSkillName(race&&race.nome);return raceName==='humano'||raceName==='human'?2:1;}
function featParameterKey(value){
 const key=normalizeSkillName(value);
 const aliases={conjuracao:'conjuration',abjuracao:'abjuration',adivinhacao:'divination',encantamento:'enchantment',evocacao:'evocation',ilusao:'illusion',necromancia:'necromancy',transmutacao:'transmutation','bastard sword':'espada bastarda','dwarven waraxe':'machado de guerra anao'};
 return aliases[key]||key;
}
function featParameterLabel(type){return ({school:'escola de magia',weapon:'arma',weapon_martial:'arma marcial',weapon_exotic:'arma exótica',crossbow:'tipo de besta'})[type]||'opção exigida pelo talento';}
function skillRankForRequirement(key){const names={cavalgar:'Cavalgar',ride:'Cavalgar',adestrar_animais:'Adestrar Animais','handle animal':'Adestrar Animais',sobrevivencia:'Sobrevivência',survival:'Sobrevivência',identificar_magia:'Identificar Magia',spellcraft:'Identificar Magia',concentracao:'Concentração',concentration:'Concentração',furtividade:'Furtividade',hide:'Esconder-se',acrobacia:'Acrobacia',tumble:'Acrobacia',saltar:'Saltar',jump:'Saltar'};const wanted=normalizeSkillName(names[key]||key);const skill=allAllocatableSkills().find(item=>normalizeSkillName(item.nome).replace(/^.*\((.*)\)$/,'$1')===wanted||normalizeSkillName(item.nome)===wanted);return skill?Number(skillRanks[skill.id]||0):0;}
function specialAbilityRequirementLabel(key){
 const labels={turn_or_rebuke_creatures:'Habilidade de expulsar ou repreender mortos-vivos (Clérigo; Paladino somente a partir do 4º nível)',wild_shape:'Forma Selvagem (Druida a partir do 5º nível)',familiar:'Familiar arcano, alinhamento compatível e nível de conjurador exigido'};
 return labels[String(key||'')]||String(key||'').replace(/_/g,' ');
}
function specialAbilityRequirementMissing(key){
 const classKey=klass&&klass.class_key;
 if(key==='turn_or_rebuke_creatures'&&classKey==='cleric')return '';
 if(key==='turn_or_rebuke_creatures'&&classKey==='paladin')return 'Expulsar mortos-vivos: o Paladino só recebe esta habilidade no 4º nível.';
 if(key==='wild_shape'&&classKey==='druid')return 'Forma Selvagem: o Druida só recebe esta habilidade no 5º nível.';
 if(key==='familiar'&&(classKey==='wizard'||classKey==='sorcerer'))return '';
 return specialAbilityRequirementLabel(key);
}
function featParameterTypeErrors(req,parameter,abilities){
 const errors=[];if(!parameter)return errors;const key=featParameterKey(parameter),type=req&&req.parameter_type;
 const schools=['abjuration','conjuration','divination','enchantment','evocation','illusion','necromancy','transmutation'];
 const martial=['machado de arremesso','martelo leve','machadinha','kukri','picareta leve','porrete','espada curta','machado de batalha','mangual','espada longa','picareta pesada','rapieira','cimitarra','tridente','martelo de guerra','falchion','glaive','machado grande','clava grande','mangual pesado','espadao','guisarme','alabarda','lance','ranseur','gadanho','arco longo','arco longo composto','arco curto','arco curto composto'];
 if(type==='spell_school'&&!schools.includes(key))errors.push('Escolha uma das oito escolas de magia.');
 if(type==='skill'&&!visibleSkillCatalog().some(skill=>normalizeSkillName(skill.nome)===normalizeSkillName(parameter)))errors.push('Escolha uma perícia existente no catálogo.');
 if(type==='crossbow'){const valid=['besta de mao','besta leve','besta pesada','hand crossbow','light crossbow','heavy crossbow'];if(!valid.includes(key))errors.push('Escolha uma besta de mão, leve ou pesada.');else{const classKey=klass&&klass.class_key,isHand=['besta de mao','hand crossbow'].includes(key),selected=[...(Array.isArray(featSelections)?featSelections:[])];if(typeof fighterBonusFeat!=='undefined'&&fighterBonusFeat)selected.push(fighterBonusFeat);const hasExotic=selected.some(item=>item&&item.id==='srd35_feat_exotic_weapon_proficiency'&&featParameterKey(item.parameter||item.parametro)===key);if(isHand&&classKey!=='rogue'&&!hasExotic)errors.push('Proficiência com besta de mão: Rogue ou Usar Arma Exótica (besta de mão).');if(!isHand&&classKey==='druid')errors.push('O Druida não possui proficiência com bestas leves ou pesadas.');}}
 if(type==='weapon_martial'&&!martial.includes(key))errors.push('Escolha uma arma marcial válida do D&D 3.5.');
 if(type==='weapon_exotic'&&!rules.isExoticWeapon(parameter))errors.push('Escolha uma arma exótica válida do D&D 3.5.');


 return errors;
}
function featEligibility(feat,parameterValue){
 const req=feat.requisitos&&typeof feat.requisitos==='object'?feat.requisitos:{},abilities=result().abilities||{},reasons=[],parameter=String(parameterValue||'').trim(),parameterKey=featParameterKey(parameter);
 if(typeof automaticClassFeatRecords==='function'&&automaticClassFeatRecords().some(record=>record.id===feat.id))reasons.push('Este talento é concedido automaticamente pela classe e não precisa ser escolhido.');
 const abilityFields={for_min:['FOR','Força'],des_min:['DES','Destreza'],con_min:['CON','Constituição'],int_min:['INT','Inteligência'],sab_min:['SAB','Sabedoria'],car_min:['CAR','Carisma']};
 Object.entries(abilityFields).forEach(([field,entry])=>{const [key,label]=entry;if(Number(req[field]||0)>Number(abilities[key]&&abilities[key].final||0))reasons.push(label+' '+req[field]);});
 const currentBab=['barbarian','fighter','paladin','ranger'].includes(klass&&klass.class_key)?1:0;if(Number(req.bab_min||0)>currentBab)reasons.push('Bônus Base de Ataque +'+req.bab_min);
 const currentCasterLevel=['bard','cleric','druid','sorcerer','wizard'].includes(klass&&klass.class_key)?1:0;if(Number(req.caster_level_min||0)>currentCasterLevel)reasons.push('Nível de conjurador '+req.caster_level_min);
 if(Number(req.character_level_min||0)>1)reasons.push('Nível de personagem '+req.character_level_min);
 if(req.class_key_required&&req.class_key_required!==klass.class_key)reasons.push('Classe exigida: '+req.class_key_required);
 if(Number(req.class_level_min||0)>1)reasons.push('Nível de classe '+req.class_level_min);
 if(Array.isArray(req.feat_ids))req.feat_ids.forEach(id=>{if(!featSelections.some(item=>item.id===id)&&!(typeof automaticClassFeatRecords==='function'&&automaticClassFeatRecords().some(record=>record.id===id))){const dependency=featCatalog.find(item=>item.id===id);reasons.push(dependency?dependency.nome_pt:'outro talento obrigatório');}});
 if(req.skill_ranks&&typeof req.skill_ranks==='object'){const labels={cavalgar:'Cavalgar',ride:'Cavalgar',adestrar_animais:'Adestrar Animais','handle animal':'Adestrar Animais',sobrevivencia:'Sobrevivência',survival:'Sobrevivência',identificar_magia:'Identificar Magia',spellcraft:'Identificar Magia',concentracao:'Concentração',concentration:'Concentração'};Object.entries(req.skill_ranks).forEach(([key,minimum])=>{if(skillRankForRequirement(key)<Number(minimum))reasons.push('Graduações em '+(labels[key]||key.replace(/_/g,' '))+' '+minimum);});}
 if(req.special_ability_required){const missingAbility=specialAbilityRequirementMissing(req.special_ability_required);if(missingAbility)reasons.push(missingAbility);}
 
 if(req.dynamic_prerequisites)reasons.push(String(req.dynamic_prerequisites));
 const supported=new Set(['raw','type','audit_status','source_url','source_url_primary','official_catalog_index','bab_min','caster_level_min','character_level_min','class_key_required','class_level_min','for_min','des_min','con_min','int_min','sab_min','car_min','feat_ids','skill_ranks','special_ability_required','weapon_proficiency_required','feat_parameters','feat_parameter_matches','dynamic_prerequisites','parameter_type','repeatable','repeatable_mode','conditional_ability_min']);
 if(Object.keys(req).some(key=>!supported.has(key)))reasons.push('Pré-requisito não interpretado automaticamente');
 const knownConstraint=Object.keys(req).some(key=>!['raw','type','audit_status','source_url','source_url_primary','official_catalog_index','parameter_type','repeatable','repeatable_mode'].includes(key));
 if(req.raw&&String(req.raw).trim()&&String(req.raw).trim().toLowerCase()!=='nenhum.'&&!knownConstraint)reasons.push('Pré-requisito textual precisa de conferência');
 if(req.conditional_ability_min&&parameterValue){const parameterKey=featParameterKey(parameterValue);Object.entries(req.conditional_ability_min).forEach(([key,condition])=>{const params=Array.isArray(condition.parameters)?condition.parameters.map(featParameterKey):[];if(params.includes(parameterKey)&&Number(abilities[key]&&abilities[key].final||0)<Number(condition.minimum||0))reasons.push((key==='FOR'?'Força':key)+' '+condition.minimum+' para '+parameterValue);});}
 featParameterTypeErrors(req,parameter,abilities).forEach(reason=>reasons.push(reason));
 const priorSelections=featSelections.filter(item=>item.id===feat.id);if(priorSelections.length&&!req.repeatable)reasons.push('Este talento já foi escolhido.');if(priorSelections.length&&req.repeatable_mode==='different_parameter'&&parameter&&priorSelections.some(item=>featParameterKey(item.parameter)===featParameterKey(parameter)))reasons.push('Este talento já foi escolhido com essa opção.');return {eligible:reasons.length===0,reasons};
}
function automaticClassFeatRecords(){
 const grants={barbarian:['srd35_feat_shield_proficiency'],bard:['srd35_feat_shield_proficiency'],cleric:['srd35_feat_shield_proficiency'],druid:['srd35_feat_shield_proficiency'],fighter:['srd35_feat_shield_proficiency','srd35_feat_tower_shield_proficiency'],paladin:['srd35_feat_shield_proficiency'],ranger:['srd35_feat_shield_proficiency']};
 const records=(grants[klass&&klass.class_key]||[]).map(id=>({id,parametro:null,origem:'talento concedido automaticamente pela classe'}));
 if(selectedDomainIds.includes('war')){
  const deity=deityById(selectedDeityId),weapon=deity&&deity.favored_weapon;
  if(weapon){
   records.push({id:'foco_em_arma',parametro:weapon,origem:'dominio_guerra'});
   const martial=['machado de arremesso','martelo leve','machadinha','kukri','picareta leve','machado de batalha','mangual','espada longa','picareta pesada','rapieira','cimitarra','martelo de guerra','falchion','glaive','machado grande','clava grande','mangual pesado','espadão','guisarme','alabarda','lance','ranseur','gadanho','arco longo','arco longo composto','arco curto','arco curto composto'];
   if(martial.includes(normalizeSkillName(weapon)))records.push({id:'srd35_feat_martial_weapon_proficiency',parametro:weapon,origem:'dominio_guerra'});
  }
 }
 return records;
}
function featTextSections(raw){
 const text=String(raw||'')
  .replace(/\\r\\n?/g,'\n').replace(/\\n/g,'\n').replace(/\\t/g,' ')
  .replace(/\r/g,'').replace(/[ \t]+\n/g,'\n').replace(/[ \t]+/g,' ')
  .replace(/\n{3,}/g,'\n\n').trim();
 const pattern=/(?:^|\n)\s*(Pré-requisitos?|Benefícios?|Benefício|Normal|Especial|Modificadores de Liderança|Tabela de Liderança|Pontuação de Liderança|Nível do aliado|Reputação do líder — Modificador|Condição do líder — Modificador|Aliados recebem pontos de experiência da seguinte forma|Quantidade de seguidores por nível)\s*:/gi;
 const matches=[];let match;
 while((match=pattern.exec(text)))matches.push({label:match[1],start:pattern.lastIndex,index:match.index});
 if(!matches.length)return [{label:'',text}];
 const sections=[];const first=text.slice(0,matches[0].index).trim();if(first)sections.push({label:'',text:first});
 matches.forEach((item,index)=>{const end=index+1<matches.length?matches[index+1].index:text.length;const value=text.slice(item.start,end).trim();if(value)sections.push({label:item.label,text:value});});
 return sections;
}
function featBenefitSummary(feat){
 const sections=featTextSections(feat.descricao_pt);
 const benefit=sections.find(section=>/^benefício$/i.test(section.label));
 const source=benefit?benefit.text:(sections.find(section=>!/^normal$|^especial$|^pré-requisitos?$/i.test(section.label))||sections[0]||{}).text||'';
 const compact=source.replace(/\s+/g,' ').trim();
 if(!compact)return 'Consulte os detalhes deste talento.';
 const sentence=compact.match(/^.{1,230}?(?:[.!?](?:\s|$)|$)/);
 return (sentence?sentence[0]:compact.slice(0,220)+(compact.length>220?'…':'')).trim();
}
function appendFeatTable(parent,headers,rows){
 const wrap=document.createElement('div');wrap.className='feat-detail-table-wrap';
 const table=document.createElement('table');table.className='feat-detail-table';
 const thead=document.createElement('thead'),headRow=document.createElement('tr');
 headers.forEach(value=>{const th=document.createElement('th');th.textContent=value;headRow.append(th);});thead.append(headRow);table.append(thead);
 const tbody=document.createElement('tbody');
 rows.forEach(values=>{const row=document.createElement('tr');values.forEach(value=>{const cell=document.createElement('td');cell.textContent=value;row.append(cell);});tbody.append(row);});
 table.append(tbody);wrap.append(table);parent.append(wrap);
}
function renderFeatFullText(root,feat){
 root.replaceChildren();
 const sections=featTextSections(feat.descricao_pt);
 sections.forEach(section=>{
  const block=document.createElement('section');block.className='feat-detail-section';
  if(section.label){const heading=document.createElement('h3');heading.textContent=section.label;block.append(heading);}
  const lines=section.text.split(/\n+/).map(line=>line.trim()).filter(Boolean);
  const pipeRows=lines.filter(line=>line.includes('|')).map(line=>line.split('|').map(cell=>cell.trim()));
  if(pipeRows.length>=2){
   const headers=pipeRows[0],rows=pipeRows.slice(1).filter(row=>row.length===headers.length);
   if(rows.length){appendFeatTable(block,headers,rows);root.append(block);return;}
  }
  const modifierItems=section.text.split(';').map(item=>item.trim()).filter(item=>item.includes('—'));
  if(modifierItems.length>=2){
   const rows=modifierItems.map(item=>{const parts=item.split('—');return [parts[0].trim(),parts.slice(1).join('—').trim()];});
   appendFeatTable(block,['Fator','Modificador'],rows);
   const remaining=section.text.split(';').map(item=>item.trim()).filter(item=>item&&!item.includes('—'));
   remaining.forEach(line=>{const p=document.createElement('p');p.textContent=line;block.append(p);});
   root.append(block);return;
  }
  let list=null;
  lines.forEach(line=>{
   const bullet=line.match(/^(?:[-•*]|\d+[.)])\s+(.+)$/);
   if(bullet){if(!list){list=document.createElement('ul');block.append(list);}const li=document.createElement('li');li.textContent=bullet[1];list.append(li);return;}
   list=null;const paragraph=document.createElement('p');paragraph.textContent=line;block.append(paragraph);
  });
  root.append(block);
 });
}
function featRequirementSummary(feat){
 const req=feat&&feat.requisitos&&typeof feat.requisitos==='object'?feat.requisitos:{},sections=featTextSections(feat&&feat.descricao_pt),source=sections.find(section=>/^pré-requisitos?$/i.test(section.label));
 let requirement=source&&source.text?source.text:String(req.raw||'').trim();
 if(!requirement){const parts=[],abilities={for_min:'Força',des_min:'Destreza',con_min:'Constituição',int_min:'Inteligência',sab_min:'Sabedoria',car_min:'Carisma'};Object.entries(abilities).forEach(([key,label])=>{if(Number(req[key]||0)>0)parts.push(label+' '+req[key]);});if(Number(req.bab_min||0)>0)parts.push('Bônus Base de Ataque +'+req.bab_min);if(Number(req.caster_level_min||0)>0)parts.push('Nível de conjurador '+req.caster_level_min);if(Number(req.character_level_min||0)>0)parts.push('Nível de personagem '+req.character_level_min);if(req.class_key_required)parts.push('Classe: '+req.class_key_required);if(Number(req.class_level_min||0)>0)parts.push('Nível de classe '+req.class_level_min);if(Array.isArray(req.feat_ids))req.feat_ids.forEach(id=>{const dep=featCatalog.find(item=>item.id===id);parts.push(dep?dep.nome_pt:String(id).replace(/_/g,' '));});if(req.feat_parameters&&typeof req.feat_parameters==='object')Object.entries(req.feat_parameters).forEach(([id,p])=>{const dep=featCatalog.find(item=>item.id===id);parts.push((dep?dep.nome_pt:String(id).replace(/_/g,' '))+' ('+p+')');});if(req.skill_ranks&&typeof req.skill_ranks==='object')Object.entries(req.skill_ranks).forEach(([key,rank])=>{const sk=visibleSkillCatalog().find(item=>normalizeSkillName(item.nome)===normalizeSkillName(key)||normalizeSkillName(item.id)===normalizeSkillName(key));parts.push((sk?sk.nome:key.replace(/_/g,' '))+' '+rank+' graduação(ões)');});if(req.special_ability_required)parts.push(specialAbilityRequirementLabel(req.special_ability_required));requirement=parts.join('; ');}
 return String(requirement||'Nenhum pré-requisito adicional.').replace(/\\bStr\\b/gi,'Força').replace(/\\bDex\\b/gi,'Destreza').replace(/\\bCon\\b/gi,'Constituição').replace(/\\bInt\\b/gi,'Inteligência').replace(/\\bWis\\b/gi,'Sabedoria').replace(/\\bCha\\b/gi,'Carisma').replace(/Base attack bonus/gi,'Bônus Base de Ataque').replace(/\\bBAB\\b/gi,'BBA').replace(/\\s+/g,' ').trim();
}
function renderFeatFullText(root,feat){
 root.replaceChildren();
 const sections=featTextSections(feat.descricao_pt);
 sections.forEach(section=>{
  const block=document.createElement('section');block.className='feat-detail-section';
  if(section.label){const heading=document.createElement('h3');heading.textContent=section.label;block.append(heading);}
  const lines=section.text.split(/\n+/).map(line=>line.trim()).filter(Boolean);
  let list=null;
  lines.forEach(line=>{
   const bullet=line.match(/^(?:[-•*]|\\d+[.)])\\s+(.+)$/);
   if(bullet){if(!list){list=document.createElement('ul');block.append(list);}const li=document.createElement('li');li.textContent=bullet[1];list.append(li);return;}
   list=null;const paragraph=document.createElement('p');paragraph.textContent=line;block.append(paragraph);
  });
  root.append(block);
 });
}
function openFeatDetail(feat){
 const modal=document.getElementById('feat-detail-modal');
 document.getElementById('feat-detail-title').textContent=feat.nome_pt;
 renderFeatFullText(document.getElementById('feat-detail-content'),feat);
 modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('feat-detail-open');
 document.getElementById('feat-detail-close').focus();
}
function closeFeatDetail(){
 const modal=document.getElementById('feat-detail-modal');if(!modal)return;
 modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('feat-detail-open');
}
function renderTalents(){
 const slots=featSlotCount(),selectedIds=featSelections.map(item=>item.id);
 const sorted=featCatalog.slice().sort((a,b)=>Number(featEligibility(b).eligible)-Number(featEligibility(a).eligible)||String(a.nome_pt).localeCompare(String(b.nome_pt),'pt-BR'));
 const visible=sorted;
 const available=featCatalog.filter(feat=>featEligibility(feat).eligible).length;
 if(els.talentsCount)els.talentsCount.textContent=available+' disponíveis · '+featCatalog.length+' talentos no catálogo';
 if(els.talentsSelected){const names=featSelections.map(item=>{const feat=featCatalog.find(entry=>entry.id===item.id);return feat?feat.nome_pt+(item.parameter?' ('+item.parameter+')':''):item.id;});els.talentsSelected.textContent=featSelections.length+' de '+slots+' talentos escolhidos'+(slots>1?' (inclui o talento adicional humano)':'')+(names.length?': '+names.join(' · '):'');}
 els.talentsGrid.replaceChildren();
 visible.forEach(feat=>{
  const existingSelections=featSelections.map((item,index)=>({item,index})).filter(entry=>entry.item.id===feat.id),repeatable=Boolean(feat.requisitos&&feat.requisitos.repeatable),chosen=existingSelections.length>0,eligibility=featEligibility(feat),card=document.createElement('article');card.className='feat-card'+(chosen?' is-selected':'')+(!eligibility.eligible&&!chosen?' is-locked':'');card.tabIndex=0;card.setAttribute('role','group');card.setAttribute('aria-label','Ver detalhes de '+feat.nome_pt);
  const head=document.createElement('div');head.className='feat-card-head';const title=document.createElement('h3');title.textContent=feat.nome_pt;const status=document.createElement('span');status.className='feat-status '+(chosen?'selected':eligibility.eligible?'available':'locked');status.textContent=chosen?(repeatable?'Escolhido '+existingSelections.length+'x':'Escolhido'):eligibility.eligible?'Disponível':'Bloqueado';head.append(title,status);card.append(head);
  const req=document.createElement('p');req.className='feat-card-prereq';const reqLabel=document.createElement('strong');reqLabel.textContent='Pré-requisito';req.append(reqLabel,document.createTextNode(featRequirementSummary(feat)));card.append(req);
  const benefit=document.createElement('p');benefit.className='feat-card-benefit';const benefitLabel=document.createElement('strong');benefitLabel.textContent='Benefício';benefit.append(benefitLabel,document.createTextNode(featBenefitSummary(feat)));card.append(benefit);
  const parameterExisting=existingSelections[0]&&existingSelections[0].item;
  let parameterInput=null;
  if(feat.exige_parametro){const label=document.createElement('label');label.className='feat-parameter-label';label.textContent='Escolha '+featParameterLabel(feat.requisitos&&feat.requisitos.parameter_type)+':';parameterInput=document.createElement('input');parameterInput.type='text';parameterInput.maxLength=60;parameterInput.className='feat-parameter-input';parameterInput.placeholder='Informe sua escolha';parameterInput.value=repeatable?'':parameterExisting?parameterExisting.parameter:'';parameterInput.addEventListener('click',event=>event.stopPropagation());parameterInput.addEventListener('keydown',event=>event.stopPropagation());label.append(parameterInput);card.append(label);}
  if(existingSelections.length){const list=document.createElement('div');list.className='feat-selected-choices';list.style.display='flex';list.style.flexWrap='wrap';list.style.gap='6px';list.style.margin='8px 0';existingSelections.forEach(({item,index},choiceIndex)=>{const chip=document.createElement('div');chip.className='feat-selected-choice';chip.style.display='inline-flex';chip.style.alignItems='center';chip.style.gap='6px';chip.style.padding='4px 8px';chip.style.border='1px solid var(--border,#777)';chip.style.borderRadius='999px';const value=document.createElement('span');value.textContent=item.parameter||('Escolha '+(choiceIndex+1));const remove=document.createElement('button');remove.type='button';remove.className='feat-chip-remove';remove.textContent='Remover';remove.addEventListener('click',event=>{event.stopPropagation();featSelections=featSelections.filter((_,i)=>i!==index);saveDraft();renderTalents();});chip.append(value,remove);list.append(chip);});card.append(list);}
  const action=document.createElement('button');action.type='button';action.className='feat-select-button';action.textContent=chosen&&!repeatable?'Remover seleção':chosen&&repeatable?'Adicionar outra escolha':eligibility.eligible?'Escolher talento':'Indisponível';action.disabled=repeatable?(!eligibility.eligible||featSelections.length>=slots):!chosen&&(!eligibility.eligible||featSelections.length>=slots);action.addEventListener('click',event=>{event.stopPropagation();if(chosen&&!repeatable){featSelections=featSelections.filter(item=>item.id!==feat.id);}else{if(featSelections.length>=slots){showError('Você já escolheu todos os talentos disponíveis.');return;}const parameter=parameterInput?parameterInput.value.trim():'';if(feat.exige_parametro&&!parameter){showError('Informe a opção exigida por este talento.');return;}const parameterStatus=featEligibility(feat,parameter);if(!parameterStatus.eligible){showError(parameterStatus.reasons.join(' · '));return;}featSelections.push({id:feat.id,parameter});}clearError();saveDraft();renderTalents();});card.append(action);
  card.addEventListener('click',()=>openFeatDetail(feat));card.addEventListener('keydown',event=>{if(event.target===card&&(event.key==='Enter'||event.key===' ')){event.preventDefault();openFeatDetail(feat);}});
  els.talentsGrid.append(card);
 });
 els.continue.disabled=featSelections.length!==slots;
 els.continue.textContent=featSelections.length===slots?'Confirmar talentos':'Escolha '+(slots-featSelections.length)+' talento(s)';
}
function showTalentsStage(){stage='talents';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.clericStage.hidden=true;els.reviewStage.hidden=true;els.talentsStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar às perícias';els.title.textContent='Talentos';els.description.textContent='Escolha os talentos permitidos pelas regras para seu personagem de 1º nível.';setProgress('talents','Escolha os talentos do seu personagem','Os talentos disponíveis são verificados pelos atributos, nível, perícias e pré-requisitos já preenchidos.');renderTalents();saveDraft();}
function confirmTalents(){if(featSelections.length!==featSlotCount()){showError('Escolha todos os talentos disponíveis antes de avançar.');return;}const invalid=featSelections.map(item=>featCatalog.find(feat=>feat.id===item.id)).filter(feat=>!feat||!featEligibility(feat).eligible);if(invalid.length){showError('Um talento selecionado perdeu um pré-requisito. Revise as escolhas destacadas antes de confirmar.');renderTalents();return;}clearError();saveDraft();showClericFeaturesStage();}

function clericSpellLevel(spell){const m=String(spell&&spell.nivel||'').match(/(?:^|[,\s])Clr\s*(\d+)(?:[,\s]|$)/i);return m?Number(m[1]):null;}





function isValidClericGoldRoll(roll,gold){if(!roll||!Array.isArray(roll.dice)||roll.dice.length!==5||!roll.dice.every(value=>Number.isInteger(value)&&value>=1&&value<=4))return false;const total=roll.dice.reduce((sum,value)=>sum+value,0),expected=total*10;return Number(roll.total)===total&&Number(roll.multiplier)===10&&Number(roll.gold)===expected&&Number(gold)===expected;}
function closeClericDetail(){const modal=document.getElementById('cleric-detail-modal');if(modal){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('feat-detail-open');}}












function spellMetadataLabel(line){
 const labels=['Nível','Componentes','Tempo de Execução','Tempo de Conjuração','Alcance','Alvo','Alvos','Área','Efeito','Efeitos','Duração','Teste de Resistência','Resistência à Magia','Foco','Componente Material','Componente Material Arcano','Custo em XP'];
 const value=String(line||'').trim(),match=labels.find(label=>value.toLocaleLowerCase('pt-BR').startsWith(label.toLocaleLowerCase('pt-BR')+':'));
 return match?{label:match,value:value.slice(match.length+1).trim()}:null;
}
function spellDescriptionParts(raw){
 const lines=String(raw||'').replace(/\r/g,'').split('\n').map(line=>line.trim());
 const metadata=[],body=[];let firstMeaningful=true;
 lines.forEach(line=>{
  if(!line)return;
  if(firstMeaningful){firstMeaningful=false;return;}
  const field=spellMetadataLabel(line);if(field){metadata.push(field);return;}
  body.push(line);
 });
 return {metadata,body};
}
function spellSummary(raw){
 const parts=spellDescriptionParts(raw),text=parts.body.filter(line=>!line.includes('|')&&!/^[-–—]{3,}$/.test(line)).join(' ');
 return text.slice(0,142)+(text.length>142?'…':'');
}
function renderSpellDescription(raw,root){
 const parts=spellDescriptionParts(raw),meta=document.createElement('div');meta.className='spell-detail-metadata';
 const order=['Nível','Componentes','Tempo de Execução','Tempo de Conjuração','Alcance','Alvo','Alvos','Área','Efeito','Efeitos','Duração','Teste de Resistência','Resistência à Magia','Foco','Componente Material','Componente Material Arcano','Custo em XP'];
 parts.metadata.sort((a,b)=>order.indexOf(a.label)-order.indexOf(b.label)).forEach(field=>{
  const item=document.createElement('div');item.className='spell-detail-field';
  const label=document.createElement('span');label.className='spell-detail-field-label';label.textContent=field.label;
  const value=document.createElement('span');value.className='spell-detail-field-value';value.textContent=field.value;
  item.append(label,value);meta.append(item);
 });
 if(meta.childElementCount)root.append(meta);
 const body=parts.body;let paragraph=[];
 const flush=()=>{if(!paragraph.length)return;const p=document.createElement('p');p.className='spell-detail-paragraph';p.textContent=paragraph.join(' ');root.append(p);paragraph=[];};
 for(let i=0;i<body.length;i++){
  const line=body[i];
  if(line.includes('|')){
   flush();const rows=[];
   while(i<body.length&&body[i].includes('|')){const cells=body[i].split('|').map(cell=>cell.trim()).filter(Boolean);if(cells.length)rows.push(cells);i++;}
   i--;
   const table=document.createElement('table');table.className='spell-detail-table';
   rows.forEach((cells,index)=>{if(index===1&&cells.every(cell=>/^:?-{2,}:?$/.test(cell)))return;const tr=document.createElement('tr');cells.forEach(cell=>{const td=document.createElement(index===0?'th':'td');td.textContent=cell;tr.append(td);});table.append(tr);});
   const wrap=document.createElement('div');wrap.className='spell-detail-table-wrap';wrap.append(table);root.append(wrap);continue;
  }
  const heading=line.match(/^(\d+[ªº]?\s+Rodada|[^.]{2,65}:)\s*(.*)$/);
  if(heading){flush();const section=document.createElement('section');section.className='spell-detail-section';const h=document.createElement('h4');h.textContent=heading[1].replace(/:$/,'');section.append(h);if(heading[2]){const p=document.createElement('p');p.textContent=heading[2];section.append(p);}root.append(section);continue;}
  if(/^(Nota|Observação|Especial|Aura Persistente|Intensidade da Aura|Componente Material|Foco):/i.test(line)){flush();const note=document.createElement('p');note.className='spell-detail-note';note.textContent=line;root.append(note);continue;}
  paragraph.push(line);
 }
 flush();
}

function installSpellDetailStyles(){
 if(document.getElementById('spell-detail-format-styles'))return;
 const style=document.createElement('style');style.id='spell-detail-format-styles';style.textContent=`
 #cleric-detail-content{display:flex;flex-direction:column;gap:14px}
 #cleric-detail-content .spell-detail-meta{margin:0;padding:10px 13px;border-left:3px solid #b99a62;background:rgba(185,154,98,.10);font-weight:650;letter-spacing:.03em}
 #cleric-detail-content .spell-detail-metadata{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px}
 #cleric-detail-content .spell-detail-field{min-width:0;padding:10px 12px;border:1px solid rgba(190,190,190,.16);border-radius:9px;background:rgba(255,255,255,.035)}
 #cleric-detail-content .spell-detail-field-label{display:block;margin-bottom:4px;color:#c4a873;font-size:.72rem;font-weight:750;letter-spacing:.07em;text-transform:uppercase}
 #cleric-detail-content .spell-detail-field-value{display:block;line-height:1.5;overflow-wrap:anywhere}
 #cleric-detail-content .spell-detail-paragraph{margin:0;line-height:1.72;white-space:normal}
 #cleric-detail-content .spell-detail-section{padding:12px 14px;border-left:2px solid rgba(196,168,115,.65);background:rgba(255,255,255,.025);border-radius:0 8px 8px 0}
 #cleric-detail-content .spell-detail-section h4{margin:0 0 6px;color:#d5bc8e;font-size:.92rem}
 #cleric-detail-content .spell-detail-section p{margin:0;line-height:1.65}
 #cleric-detail-content .spell-detail-note{margin:0;padding:10px 12px;border-radius:8px;background:rgba(196,168,115,.08);line-height:1.6}
 #cleric-detail-content .spell-detail-table-wrap{max-width:100%;overflow-x:auto}
 #cleric-detail-content .spell-detail-table{width:100%;border-collapse:collapse;font-size:.88rem}
 #cleric-detail-content .spell-detail-table th,#cleric-detail-content .spell-detail-table td{padding:9px 11px;border:1px solid rgba(190,190,190,.18);text-align:left;vertical-align:top}
 #cleric-detail-content .spell-detail-table th{background:rgba(196,168,115,.12);color:#e0c99e}
 @media(max-width:600px){#cleric-detail-content .spell-detail-metadata{grid-template-columns:1fr}#cleric-detail-content .spell-detail-field{padding:9px 10px}}
 `;
 document.head.append(style);
}
function openClericDomainSpellDetail(spell,circle){
 const modal=document.getElementById('cleric-detail-modal'),title=document.getElementById('cleric-detail-title'),content=document.getElementById('cleric-detail-content'),action=document.getElementById('cleric-detail-select'),actions=modal.querySelector('.cleric-detail-actions');
 title.textContent=spell.nome_pt||'Magia de domínio';content.replaceChildren();const meta=document.createElement('p');meta.className='spell-detail-meta';meta.textContent=(spell.escola||'Magia divina')+' · '+circle+'º círculo · Magia de domínio';content.append(meta);renderSpellDescription(spell.descricao_pt,content);action.hidden=true;if(actions)actions.hidden=true;
 modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('feat-detail-open');
}
function confirmAttributes(){const calc=result();if(!calc.complete){showError('Distribua exatamente os 25 pontos para avançar.');return;}confirmed=true;saveDraft();showKnownSpellsStage();}
function showIdentity(){stage='identity';els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.clericStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.continue.textContent='Avançar para atributos';els.continue.disabled=false;els.title.textContent='Identidade do personagem';els.description.textContent='Dê um nome ao personagem e registre os detalhes que quiser levar para a campanha.';setProgress('identity','Dê identidade ao seu personagem','Escolha um nome e acrescente detalhes narrativos se desejar. Raça, classe e nível já estão definidos.');writeIdentity();saveDraft();document.getElementById('identity-name').focus();}
function backFromIdentity(){readIdentity();stage='identity';els.identityStage.hidden=false;els.attributeStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=true;els.back.textContent='Editar atributos';els.continue.textContent='Continuar: identidade';els.continue.disabled=false;els.title.textContent='Atributos definidos';els.description.textContent='Confira os resultados calculados automaticamente antes de seguir.';setProgress('attributes','Confira os atributos do personagem','Os valores finais já incluem os ajustes raciais. Eles são calculados pelo sistema e não podem ser editados diretamente.');saveDraft();}
function editAttributes(){confirmed=false;stage='attributes';saveDraft();els.attributeStage.hidden=false;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.clericStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=true;document.getElementById('budget-box').hidden=false;document.getElementById('budget-caption').textContent='PONTOS UTILIZADOS';els.back.hidden=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Cada atributo começa em 8. Use os controles para distribuir seu orçamento.';setProgress('attributes','Construa os atributos do seu personagem','Distribua os 25 pontos entre os seis atributos. Os ajustes da sua raça são aplicados automaticamente e não consomem pontos.');render();}
function saveIdentity(){readIdentity();if(!String(identity.name||'').trim()){showError('Informe o nome do personagem para continuar.');document.getElementById('identity-name').focus();return;}const age=ageInfo();if(!age){showError('Escolha uma faixa etária e informe uma idade dentro dos limites da raça.');document.getElementById('identity-age-category').focus();return;}if(!clericAlignmentAllowed(identity.alignment,deityById(selectedDeityId)?.alignment)){showError('A tendência do Clérigo deve estar a até um passo da tendência da divindade escolhida.');document.getElementById('identity-alignment').focus();return;}clearError();identity.name=String(identity.name).trim();stage='attributes';saveDraft();els.identityStage.hidden=true;els.attributeStage.hidden=false;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=false;els.back.hidden=false;els.back.textContent='Voltar à identidade';els.continue.textContent='Avançar';els.continue.disabled=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Distribua os 25 pontos. Os ajustes raciais e etários serão aplicados automaticamente ao resultado.';setProgress('attributes','Construa os atributos do seu Clérigo','Distribua os 25 pontos entre os seis atributos. A raça e a idade aplicam seus ajustes automaticamente, sem consumir pontos.');render();}

async function init(){
 if(!rules)throw new Error('O motor de regras da criação não foi carregado.');
 if(!raceId||!classId)throw new Error('A raça e a classe precisam vir da etapa anterior. Volte ao compêndio e retome a criação.');
 if(!window.supabase||typeof window.supabase.createClient!=='function')throw new Error('Não foi possível carregar a conexão com a ficha.');
 client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 const auth=await client.auth.getUser();if(auth.error)throw auth.error;user=auth.data&&auth.data.user;if(!user){location.replace('index.html');return;}
 const [raceResult,classResult]=await Promise.all([
  client.from('srd_races').select('id,nome,ajustes_atributos,deslocamento,tamanho,habilidades_raciais').eq('id',raceId).maybeSingle(),
  client.from('srd_classes').select('id,nome,class_key,pericias_por_nivel,pericias_classe').eq('id',classId).maybeSingle()
 ]);
 if(raceResult.error)throw raceResult.error;if(classResult.error)throw classResult.error;const [skillsResult,featsResult,spellsResult,deitiesResult,domainsResult]=await Promise.all([client.from('srd_skills').select('id,nome,atributo,treinada_apenas,penalidade_armadura,descricao,dados_tecnicos,source_status').eq('source_status','verified_srd').order('nome'),client.from('srd_feats').select('id,nome_pt,descricao_pt,requisitos,exige_parametro').order('nome_pt'),client.from('srd_spells').select('id,nome_pt,descricao_pt,nivel,circulo,escola,classes').order('circulo').order('nome_pt'),client.from('srd_deities').select('*').order('name'),client.from('srd_domains').select('*').eq('verification_status','verified_srd').order('name')]);if(skillsResult.error)throw skillsResult.error;if(featsResult.error)throw featsResult.error;if(spellsResult.error)throw spellsResult.error;if(deitiesResult.error)throw deitiesResult.error;if(domainsResult.error)throw domainsResult.error;skillCatalog=skillsResult.data||[];featCatalog=(featsResult.data||[]).filter(item=>item.nome_pt&&item.descricao_pt);spellCatalog=(spellsResult.data||[]).filter(item=>item.nome_pt&&item.descricao_pt);deityCatalog=deitiesResult.data||[];domainCatalog=domainsResult.data||[];
 race=raceResult.data;klass=classResult.data;
 if(!race||!klass)throw new Error('Não foi possível recuperar a raça ou classe selecionada anteriormente.');
 if(klass.class_key!=='cleric')throw new Error('Esta ficha é exclusiva da classe Clérigo.');
 els.race.textContent=race.nome;document.getElementById('class-context').textContent=klass.nome+' · Nível 1';
 draftKey='vinculo:dnd35:creation:v4:'+user.id+':'+raceId+':'+classId+':'+draftId;
 const saved=localStorage.getItem(draftKey);let savedStage='identity';
 if(saved){try{const parsed=JSON.parse(saved);if(parsed.version===3&&parsed.base){const candidate=rules.calculateAbilityDistribution(parsed.base,race.ajustes_atributos||{});if(candidate.valid){base={...parsed.base};confirmed=!!parsed.confirmed&&candidate.complete;identity=parsed.identity&&typeof parsed.identity==='object'?parsed.identity:{};skillRanks=parsed.skillRanks&&typeof parsed.skillRanks==='object'?parsed.skillRanks:{};skillSpecializations=parsed.skillSpecializations&&typeof parsed.skillSpecializations==='object'?{oficio:Array.isArray(parsed.skillSpecializations.oficio)?parsed.skillSpecializations.oficio:[],profissao:Array.isArray(parsed.skillSpecializations.profissao)?parsed.skillSpecializations.profissao:[]}: {oficio:[],profissao:[]};skillSpecializationOrder=Array.isArray(parsed.skillSpecializationOrder)?parsed.skillSpecializationOrder:[];['oficio','profissao'].forEach(kind=>(skillSpecializations[kind]||[]).forEach(name=>{const key=specializationOrderKey(kind,name);if(!skillSpecializationOrder.includes(key))skillSpecializationOrder.push(key);}));skillsConfirmed=!!parsed.skillsConfirmed;featSelections=Array.isArray(parsed.featSelections)?parsed.featSelections.filter(item=>item&&typeof item.id==='string').map(item=>({id:item.id,parameter:String(item.parameter||'')})):[];clericFeatures=parsed.clericFeatures&&typeof parsed.clericFeatures==='object'?parsed.clericFeatures:{};selectedDomainIds=Array.isArray(parsed.selectedDomainIds)?parsed.selectedDomainIds.filter(id=>typeof id==='string'&&domainCatalog.some(domain=>domain.domain_id===id)).slice(0,2):[];selectedDeityId=typeof parsed.selectedDeityId==='string'?parsed.selectedDeityId:'';equipment=parsed.equipment&&[1,2].includes(parsed.equipment.packageVersion)?{packageVersion:2,packageId:null,items:Array.isArray(parsed.equipment.items)?parsed.equipment.items:[],gold:parsed.equipment.gold===null||parsed.equipment.gold===undefined?null:Number(parsed.equipment.gold),goldRoll:parsed.equipment.goldRoll&&typeof parsed.equipment.goldRoll==='object'?parsed.equipment.goldRoll:null,outfit:FREE_CLOTHING_OUTFITS.includes(parsed.equipment.outfit)?parsed.equipment.outfit:'Traje de viajante'}:{packageVersion:1,packageId:null,items:[],gold:null,goldRoll:null,outfit:'Traje de viajante'};if(!isValidClericGoldRoll(equipment.goldRoll,equipment.gold)){equipment.gold=null;equipment.goldRoll=null;}equipmentConfirmed=!!parsed.equipmentConfirmed&&!!equipment.goldRoll;createdCharacterId=parsed.createdCharacterId?String(parsed.createdCharacterId):null;characterSaved=!!parsed.characterSaved;savedStage=parsed.stage||'attributes';if(savedStage==='wizard')savedStage='cleric';if(savedStage==='spellbook')savedStage='known-spells';if(identity.portrait&&identity.portrait.dataUrl){portraitDirty=true;await storePortrait(dataUrlToBlob(identity.portrait.dataUrl));delete identity.portrait.dataUrl;}}}}catch(error){if(identity.portrait)throw error;localStorage.removeItem(draftKey);}}
 if(identity.portrait&&!identity.portrait.dataUrl){const stored=await readStoredPortrait();if(stored)identity.portrait.dataUrl=await blobToDataUrl(stored);}els.loading.hidden=true;els.panel.hidden=false;setupPortraitTools();render();
 document.getElementById('budget-caption').textContent='PONTOS UTILIZADOS';if(savedStage==='talents')showTalentsStage();else if(savedStage==='skills')showSkillsStage();else if(savedStage==='cleric')showClericFeaturesStage();else if(savedStage==='known-spells')showKnownSpellsStage();else if(savedStage==='equipment')showEquipmentStage();else if(savedStage==='review')showReview();else if(savedStage==='attributes')editAttributes();else showIdentity();
}
els.continue.addEventListener('click',()=>{if(stage==='identity')saveIdentity();else if(stage==='attributes')confirmAttributes();else if(stage==='skills')confirmSkills();else if(stage==='talents')confirmTalents();else if(stage==='cleric')advanceFromClericFeatures();else if(stage==='known-spells'){if(!clericDomainsAreValid()){showError('Escolha exatamente dois domínios compatíveis com sua divindade ou filosofia.');return;}clearError();saveDraft();showSkillsStage();}else if(stage==='equipment')confirmEquipment();});
els.back.addEventListener('click',()=>{if(stage==='attributes')showIdentity();else if(stage==='skills')showKnownSpellsStage();else if(stage==='talents')showSkillsStage();else if(stage==='cleric')showTalentsStage();else if(stage==='known-spells')editAttributes();else if(stage==='equipment')showClericFeaturesStage();else if(stage==='review')showEquipmentStage();});
['name','alignment','age','age-category'].forEach(key=>{const field=document.getElementById('identity-'+key);field.addEventListener('input',()=>{clearError();readIdentity();if(key==='age-category')updateAgeControls();if(stage==='identity'){els.continue.disabled=false;els.continue.textContent='Avançar para atributos';}if(stage==='attributes')render();saveDraft();});field.addEventListener('change',()=>{if(key==='age-category')updateAgeControls();readIdentity();saveDraft();});});
document.getElementById('cleric-deity-select').addEventListener('change',event=>{selectedDeityId=event.target.value;selectedDomainIds=selectedDomainIds.filter(id=>{const domain=domainCatalog.find(item=>item.domain_id===id);return domain&&domainAllowed(domain);});clearError();renderKnownSpells();saveDraft();});document.getElementById('equipment-roll-gold').addEventListener('click',rollClericStartingGold);document.getElementById('equipment-outfit').addEventListener('change',event=>{equipment.outfit=event.target.value;equipmentConfirmed=false;renderEquipment();saveDraft();});
document.getElementById('save-character-button').addEventListener('click',saveFinalCharacter);document.getElementById('feat-detail-close').addEventListener('click',closeFeatDetail);document.getElementById('cleric-detail-close').addEventListener('click',closeClericDetail);document.getElementById('cleric-detail-modal').addEventListener('click',event=>{if(event.target.id==='cleric-detail-modal')closeClericDetail();});document.getElementById('feat-detail-modal').addEventListener('click',event=>{if(event.target.id==='feat-detail-modal')closeFeatDetail();});document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeFeatDetail();closeClericDetail();}});
document.getElementById('add-craft-specialization').addEventListener('click',()=>addSkillSpecialization('oficio'));document.getElementById('add-profession-specialization').addEventListener('click',()=>addSkillSpecialization('profissao'));['craft-specialization-input','profession-specialization-input'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById(id==='craft-specialization-input'?'add-craft-specialization':'add-profession-specialization').click();}}));

// Clérigo: divindade, dois domínios e preparação narrativa.
const DOMAIN_PT={animal:'Animal',air:'Ar',chaos:'Caos',death:'Morte',destruction:'Destruição',earth:'Terra',evil:'Mal',fire:'Fogo',good:'Bem',healing:'Cura',knowledge:'Conhecimento',law:'Ordem',luck:'Sorte',magic:'Magia',plant:'Plantas',protection:'Proteção',strength:'Força',sun:'Sol',travel:'Viagem',trickery:'Trapaça',war:'Guerra',water:'Água'};
let deityCatalog=[],domainCatalog=[],selectedDeityId='';
function domainName(d){return DOMAIN_PT[d.domain_id]||d.name||d.domain_id;}
function deityById(id){return deityCatalog.find(d=>d.deity_id===id)||null;}
function clericAlignmentAllowed(a,b){if(!a||!b)return true;const axis=v=>{const n=normalizeSkillName(v);return n.includes('caot')?'chaotic':n.includes('leal')?'lawful':'neutral';},moral=v=>{const n=normalizeSkillName(v);return n.includes('bom')?'good':n.includes('mal')?'evil':'neutral';},steps=(x,y)=>x===y?0:(x==='neutral'||y==='neutral'?1:2);return steps(axis(a),axis(b))+steps(moral(a),moral(b))<=1;}
function domainAllowedByAlignment(domainId){const alignment=normalizeSkillName(identity.alignment||'');if(['good','evil','law','chaos'].includes(domainId)){if(domainId==='good'&&alignment.includes('mal'))return false;if(domainId==='evil'&&alignment.includes('bom'))return false;if(domainId==='law'&&alignment.includes('caot'))return false;if(domainId==='chaos'&&alignment.includes('leal'))return false;}return true;}
function domainAllowed(domain){const deity=deityById(selectedDeityId);return (!deity||(Array.isArray(deity.domains)&&deity.domains.includes(domain.domain_id)))&&domainAllowedByAlignment(domain.domain_id);}
function domainRestrictionReason(domain){const deity=deityById(selectedDeityId);if(deity&&(!Array.isArray(deity.domains)||!deity.domains.includes(domain.domain_id)))return 'Não faz parte dos domínios de '+deity.name+'.';if(!domainAllowedByAlignment(domain.domain_id))return 'Incompatível com a tendência escolhida.';return '';}
function clericDomainsAreValid(){const deity=deityById(selectedDeityId);return selectedDomainIds.length===2&&new Set(selectedDomainIds).size===2&&selectedDomainIds.every(id=>{const domain=domainCatalog.find(item=>item.domain_id===id);return !!domain&&domainAllowed(domain);})&&(!deity||clericAlignmentAllowed(identity.alignment,deity.alignment));}
function domainSourceName(domain){return String(domain&&domain.mechanics&&domain.mechanics.source_name||domain&&domain.domain_id||'');}
function domainSpells(domain){const source=domainSourceName(domain);if(!source)return [];const pattern=new RegExp('(?:^|[,\\s])'+source+'\\s*(\\d+)(?:[,\\s]|$)','i');return spellCatalog.map(spell=>({spell,match:String(spell.nivel||'').match(pattern)})).filter(item=>item.match).map(item=>({...item,level:Number(item.match[1])})).sort((a,b)=>a.level-b.level||String(a.spell.nome_pt).localeCompare(String(b.spell.nome_pt),'pt-BR'));}
function renderClericDomainSpells(root){const selected=selectedDomainIds.map(id=>domainCatalog.find(domain=>domain.domain_id===id)).filter(Boolean);if(!selected.length)return;const section=document.createElement('section');section.className='cleric-domain-spells';const heading=document.createElement('div');heading.className='cleric-domain-spells-heading';const title=document.createElement('h3');title.textContent='Magias concedidas pelos domínios';const intro=document.createElement('p');intro.textContent='Estas magias pertencem aos domínios escolhidos. Você não precisa selecionar cada uma agora: elas ficam disponíveis para preparação nos espaços de domínio durante a campanha.';heading.append(title,intro);section.append(heading);selected.forEach(domain=>{const block=document.createElement('article');block.className='cleric-domain-spell-block';const h=document.createElement('h4'),spells=domainSpells(domain),expected=Number(domain.mechanics&&domain.mechanics.source_spell_count||spells.length);h.textContent=domainName(domain)+' · '+spells.length+'/'+expected+' magias';block.append(h);if(!spells.length){const empty=document.createElement('p');empty.textContent='As magias deste domínio ainda não estão vinculadas no catálogo.';block.append(empty);}else{const list=document.createElement('div');list.className='cleric-domain-spell-list';spells.forEach(({spell,level})=>{const item=document.createElement('button');item.type='button';item.className='cleric-domain-spell-item';item.addEventListener('click',()=>openClericDomainSpellDetail(spell,level));const circle=document.createElement('span');circle.className='cleric-domain-spell-level';circle.textContent=level+'º';const name=document.createElement('strong');name.textContent=spell.nome_pt||spell.nome;item.append(circle,name);list.append(item);});block.append(list);if(spells.length<expected){const missing=document.createElement('p');missing.className='cleric-domain-spells-note';missing.textContent=(expected-spells.length)+' magia(s) deste domínio ainda não constam no catálogo.';block.append(missing);}}section.append(block);});const note=document.createElement('p');note.className='cleric-domain-spells-note';note.textContent='No 1º nível, somente as magias de 1º círculo podem ser preparadas. As magias de círculos superiores aparecem para consulta e serão liberadas conforme o Clérigo evoluir.';section.append(note);root.append(section);}

function closeClericDetail(){const m=document.getElementById('cleric-detail-modal');if(m){m.classList.remove('open');m.setAttribute('aria-hidden','true');}document.body.classList.remove('feat-detail-open');}
function clericAlignmentAxis(value){const a=normalizeSkillName(value||'');return a.includes('bom')?'good':a.includes('mau')?'evil':'neutral';}
function clericTurningMode(){const characterAxis=clericAlignmentAxis(identity.alignment),deity=deityById(selectedDeityId),deityAxis=deity?clericAlignmentAxis(deity.alignment):'neutral';if(characterAxis==='good'||deityAxis==='good')return 'expulsar';if(characterAxis==='evil'||deityAxis==='evil')return 'fascinar';return identity.turningChoice==='expulsar'||identity.turningChoice==='fascinar'?identity.turningChoice:'escolha_pendente';}
function clericAura(){const deity=deityById(selectedDeityId);if(deity){const a=normalizeSkillName(deity.alignment||''),auras=[];if(a.includes('leal'))auras.push('Leal');if(a.includes('caot'))auras.push('Caótica');if(a.includes('bom'))auras.push('Boa');if(a.includes('mau'))auras.push('Maligna');return auras.length?auras:null;}const labels={law:'Leal',chaos:'Caótica',good:'Boa',evil:'Maligna'},auras=selectedDomainIds.filter(id=>labels[id]).map(id=>labels[id]);return auras.length?auras:null;}
function clericSpontaneousConversion(){const mode=clericTurningMode();return mode==='expulsar'?'curar':mode==='fascinar'?'infligir':'escolha_pendente';}
function renderClericFeatures(){const root=els.clericFeaturesGrid;if(!root)return;root.replaceChildren();const mode=clericTurningMode(),aura=clericAura(),uses=Math.max(0,3+Number(result().abilities.CAR.modifier||0));const auraText=aura?'Aura '+aura.join(' e ').toLowerCase()+'; sua força equivale ao nível de Clérigo.':'Sem aura de tendência concedida pela divindade ou domínio escolhido.';const turningText=mode==='expulsar'?'Canaliza energia positiva e expulsa ou destrói mortos-vivos.':mode==='fascinar'?'Canaliza energia negativa e fascina ou comanda mortos-vivos.':'Escolha se canaliza energia positiva (expulsar mortos-vivos) ou negativa (fascinar mortos-vivos).';const conversionText=mode==='expulsar'?'Pode converter espontaneamente uma magia preparada em uma magia de Curar do mesmo nível ou inferior.':mode==='fascinar'?'Pode converter espontaneamente uma magia preparada em uma magia de Infligir do mesmo nível ou inferior.':'A escolha entre energia positiva e negativa também define a conversão espontânea: Curar ou Infligir.';[['Aura',auraText],['Domínios','Escolha dois domínios permitidos pela divindade ou filosofia. Cada um concede um poder e acesso às magias de domínio.'],['Expulsar ou fascinar mortos-vivos','Usos por dia: '+uses+' (3 + modificador de Carisma; mínimo 0). '+turningText+' A ficha não consome usos automaticamente.'],['Conversão espontânea',conversionText],['Conjuração divina','Acesso à lista completa de magias de Clérigo. A preparação por oração ou meditação será feita durante a campanha.']].forEach(([n,t])=>{const c=document.createElement('article');c.className='deity-banner';const h=document.createElement('strong');h.className='deity-banner-name';h.textContent=n;const p=document.createElement('p');p.className='cleric-feature-briefing';p.textContent=t;c.append(h,p);root.append(c);});if(mode==='escolha_pendente'){const card=document.createElement('article');card.className='deity-banner';const label=document.createElement('label');label.className='deity-banner-name';label.textContent='Escolha permanente de energia divina';const help=document.createElement('p');help.className='cleric-feature-briefing';help.textContent='Como sua tendência e sua divindade não definem uma energia, escolha uma opção. Ela determina tanto a habilidade de expulsar/fascinar quanto a conversão espontânea.';const select=document.createElement('select');select.id='cleric-turning-choice';select.className='domain-select';select.innerHTML='<option value="">Selecione uma opção</option><option value="expulsar">Energia positiva · Expulsar mortos-vivos · Converter em Curar</option><option value="fascinar">Energia negativa · Fascinar mortos-vivos · Converter em Infligir</option>';select.value=identity.turningChoice||'';select.addEventListener('change',()=>{identity.turningChoice=select.value;saveDraft();renderClericFeatures();});card.append(label,help,select);root.append(card);}const summary=document.getElementById('cleric-class-features-summary');if(summary)summary.textContent='Expulsar/fascinar mortos-vivos: '+uses+' uso(s) por dia. '+(mode==='expulsar'?'Energia positiva; conversão em Curar.':mode==='fascinar'?'Energia negativa; conversão em Infligir.':'Escolha de energia divina pendente.')+' Controle narrativo, sem bloqueio automático.';els.continue.disabled=mode==='escolha_pendente';}
function showClericFeaturesStage(){stage='cleric';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.knownSpellsStage.hidden=true;els.reviewStage.hidden=true;els.clericStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos talentos';els.title.textContent='Características do Clérigo';els.description.textContent='Aura, domínios, conversão espontânea e expulsar ou fascinar mortos-vivos.';setProgress('cleric','Características do Clérigo','Conjuração divina baseada em Sabedoria; preparação durante a campanha.');renderClericFeatures();saveDraft();}
function advanceFromClericFeatures(){if(clericTurningMode()==='escolha_pendente'){showError('Escolha a energia divina do Clérigo antes de avançar.');return;}clearError();saveDraft();showEquipmentStage();}
function renderKnownSpells(){
 const root=document.getElementById('known-spells-catalog'),status=document.getElementById('known-spells-status'),note=document.getElementById('known-spells-rules'),select=document.getElementById('cleric-deity-select');if(!root||!status||!note)return;
 const deity=deityById(selectedDeityId);
 if(select){const keep=selectedDeityId;select.replaceChildren();const none=document.createElement('option');none.value='';none.textContent='Filosofia ou causa sem divindade';select.append(none);deityCatalog.forEach(d=>{const option=document.createElement('option');option.value=d.deity_id;option.textContent=d.name+' · '+d.alignment;select.append(option);});select.value=keep;}
 const validSelected=selectedDomainIds.filter(id=>{const d=domainCatalog.find(item=>item.domain_id===id);return d&&domainAllowed(d);});
 if(validSelected.length!==selectedDomainIds.length)selectedDomainIds=validSelected;
 status.replaceChildren();const count=document.createElement('strong');count.className='cleric-domain-count';count.textContent=selectedDomainIds.length+' de 2 domínios escolhidos';const hint=document.createElement('span');hint.textContent=deity?(!clericAlignmentAllowed(identity.alignment,deity.alignment)?'A tendência do personagem não é compatível com '+deity.name+'.':'Opções permitidas por '+deity.name+'.'):'Escolha dois domínios compatíveis com sua tendência.';status.append(count,hint);
 const clericSpellCount=spellCatalog.filter(spell=>Array.isArray(spell.classes)&&spell.classes.includes('cleric')).length;note.textContent='Magias da classe cadastradas em português: '+clericSpellCount+'. O Clérigo tem acesso à lista completa da classe; os domínios acrescentam as magias exibidas abaixo e um espaço de domínio. Você não escolhe magias nesta etapa: a preparação, inclusive a escolha da magia de domínio, acontece durante a campanha.';
 root.replaceChildren();
 const grid=document.createElement('div');grid.className='cleric-domain-grid';
 domainCatalog.slice().sort((a,b)=>domainName(a).localeCompare(domainName(b),'pt-BR')).forEach(domain=>{
  const allowed=domainAllowed(domain),chosen=selectedDomainIds.includes(domain.domain_id),card=document.createElement('article');card.className='cleric-domain-card'+(chosen?' is-selected':'')+(!allowed?' is-unavailable':'');
  const top=document.createElement('div');top.className='cleric-domain-card-top';const name=document.createElement('h3');name.textContent=domainName(domain);const state=document.createElement('span');state.className='cleric-domain-state'+(chosen?' selected':'');state.textContent=chosen?'✓ Escolhido':allowed?'Disponível':'Não permitido';top.append(name,state);
  const powerLabel=document.createElement('span');powerLabel.className='cleric-domain-power-label';powerLabel.textContent='Poder concedido';const power=document.createElement('p');power.className='cleric-domain-power';power.textContent=domain.granted_power_summary||'Poder concedido descrito no compêndio.';
  const restriction=document.createElement('p');restriction.className='cleric-domain-restriction';restriction.textContent=allowed?'':domainRestrictionReason(domain);const action=document.createElement('button');action.type='button';action.className='cleric-domain-select';action.disabled=!allowed||(!chosen&&selectedDomainIds.length>=2);action.textContent=chosen?'Remover domínio':selectedDomainIds.length>=2?'Limite de 2 domínios':'Escolher domínio';action.setAttribute('aria-pressed',chosen?'true':'false');
  action.addEventListener('click',()=>{if(chosen)selectedDomainIds=selectedDomainIds.filter(id=>id!==domain.domain_id);else if(selectedDomainIds.length<2)selectedDomainIds.push(domain.domain_id);clearError();renderKnownSpells();saveDraft();});
  card.append(top,powerLabel,power);if(!allowed)card.append(restriction);card.append(action);grid.append(card);
 });
 root.append(grid);
 renderClericDomainSpells(root);
 els.continue.disabled=!clericDomainsAreValid();
 els.continue.textContent=clericDomainsAreValid()?'Confirmar divindade e domínios':'Escolha '+Math.max(0,2-selectedDomainIds.length)+' domínio(s)';
}
function showKnownSpellsStage(){stage='known-spells';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.clericStage.hidden=true;els.knownSpellsStage.hidden=false;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=true;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.continue.textContent='Avançar';els.continue.disabled=!clericDomainsAreValid();els.title.textContent='Divindade e domínios';els.description.textContent='Escolha uma divindade ou filosofia e dois domínios. A preparação de magias não acontece nesta etapa.';setProgress('known-spells','Divindade e domínios','A preparação de magias ficará para a campanha.');renderKnownSpells();saveDraft();}
function renderReview(){
 const calc=result(),a=calc.abilities,size=rules.sizeEffects(race.tamanho),age=ageInfo(),root=document.getElementById('review-sheet-root');if(!root)return;root.replaceChildren();
 const sheet=reviewNode('article','character-sheet-preview'),portraitPanel=reviewNode('div','sheet-portrait'),portrait=reviewNode('div','sheet-portrait-frame');
 if(identity.portrait&&identity.portrait.dataUrl){const img=reviewNode('img','');img.alt='Retrato de '+(identity.name||'personagem');portrait.append(img);const p=identity.portrait;img.onload=()=>applyPortraitGeometry(img,portrait,p);img.src=p.dataUrl;if(img.complete)applyPortraitGeometry(img,portrait,p);}else{portrait.classList.add('no-portrait');portrait.append(reviewNode('span','','Retrato não escolhido'));}
 portraitPanel.append(portrait,reviewNode('div','sheet-portrait-caption','PERSONAGEM'));const header=reviewNode('header','sheet-identity');header.append(reviewNode('div','sheet-kicker','FICHA DE PERSONAGEM · D&D 3.5'),reviewNode('h2','',identity.name||'Personagem sem nome'));
 const meta=reviewNode('div','sheet-identity-meta');[[race.nome,'Raça'],[klass.nome+' · Nível 1','Classe'],[identity.alignment||'Tendência não definida','Tendência'],[identity.age?identity.age+' anos · '+(age?age.category:''):'Idade não definida','Idade']].forEach(([v,l])=>{const b=reviewNode('div','sheet-meta-item');b.append(reviewNode('small','',l),reviewNode('strong','',v));meta.append(b);});header.append(meta);const hero=reviewNode('div','sheet-hero');hero.append(portraitPanel,header);sheet.append(hero);
 const con=a.CON.modifier,dex=a.DES.modifier,wis=a.SAB.modifier,cha=a.CAR.modifier,hp=Math.max(1,8+con),sz=size.label||race.tamanho||'Médio';
 const stats=reviewSection('Combate e sobrevivência','Valores calculados para o Clérigo de 1º nível.'),statGrid=reviewNode('div','sheet-stat-grid');
 [['Pontos de vida',hp+' PV'],['Classe de Armadura',10+dex+size.ac],['Iniciativa',modifierLabel(dex)],['Deslocamento',String(race.deslocamento||'—')],['Fortitude',modifierLabel(2+con+racialSaveBonus('fortitude'))],['Reflexos',modifierLabel(dex+racialSaveBonus('reflexos'))],['Vontade',modifierLabel(2+wis+racialSaveBonus('vontade'))],['Bônus Base de Ataque','+0'],['Agarrar',modifierLabel(a.FOR.modifier+size.grapple)],['Tamanho',sz],['CD magia 0º círculo',10+wis],['CD magia 1º círculo',11+wis],['Expulsar/fascinar mortos-vivos',Math.max(1,3+cha)+' uso(s)/dia'],['Pontos de perícia',skillPointsSpent()+'/'+skillBudgetTotal()]].forEach(([l,v])=>{const c=reviewNode('div','sheet-stat');c.append(reviewNode('small','',l),reviewNode('strong','',String(v)));statGrid.append(c);});stats.append(statGrid);sheet.append(stats);
 const attr=reviewSection('Atributos','Valor final e modificador.'),attrGrid=reviewNode('div','sheet-attribute-grid');keys.forEach(k=>{const it=reviewNode('div','sheet-attribute');it.append(reviewNode('small','',names[k]),reviewNode('strong','',a[k].final),reviewNode('span','',modifierLabel(a[k].modifier)));attrGrid.append(it);});attr.append(attrGrid);sheet.append(attr);
 const racial=reviewSection('Características raciais','Traços e benefícios concedidos pela raça.'),racialGrid=reviewNode('div','sheet-card-grid');(Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[]).forEach((t,i)=>racialGrid.append(reviewNode('article','sheet-detail-card',(i+1)+' · '+String(t))));if(!racialGrid.children.length)racialGrid.append(reviewNode('p','sheet-muted','Nenhuma característica racial cadastrada.'));racial.append(racialGrid);sheet.append(racial);
 const skills=reviewSection('Perícias','Graduações, modificadores e total. Perícias de classe estão destacadas.'),skillGrid=reviewNode('div','sheet-skill-grid');allAllocatableSkills().forEach(skill=>{const p=skillBreakdown(skill),it=reviewNode('div','sheet-skill'+(skillIsClass(skill)?' is-class':''));it.append(reviewNode('span','sheet-skill-name',skill.nome),reviewNode('strong','sheet-skill-total',modifierLabel(p.total)));skillGrid.append(it);});skills.append(skillGrid);sheet.append(skills);
 const feats=reviewSection('Talentos','Escolhas confirmadas para esta ficha.'),featGrid=reviewNode('div','sheet-card-grid');featSelections.forEach(sel=>{const f=featCatalog.find(x=>x.id===sel.id);if(f){const c=reviewNode('article','sheet-detail-card');c.append(reviewNode('strong','',f.nome_pt),reviewNode('p','',f.descricao_pt));if(sel.parameter)c.append(reviewNode('small','',sel.parameter));featGrid.append(c);}});if(!featGrid.children.length)featGrid.append(reviewNode('p','sheet-muted','Nenhum talento selecionado.'));feats.append(featGrid);sheet.append(feats);
 const domains=reviewSection('Divindade e domínios','Dois domínios e seus poderes concedidos.'),dg=reviewNode('div','sheet-card-grid'),deity=deityById(selectedDeityId);dg.append(reviewNode('article','sheet-detail-card',deity?deity.name+' · '+deity.alignment+' · Arma favorecida: '+(deity.favored_weapon||'não cadastrada'):'Causa ou filosofia sem divindade'));selectedDomainIds.forEach(id=>{const d=domainCatalog.find(x=>x.domain_id===id);if(d)dg.append(reviewNode('article','sheet-detail-card',domainName(d)+': '+(d.granted_power_summary||'')));});domains.append(dg);sheet.append(domains);
 const magic=reviewSection('Magia divina','O Clérigo tem acesso à lista de magias da classe e prepara por oração ou meditação durante a campanha.'),mg=reviewNode('div','sheet-card-grid');mg.append(reviewNode('article','sheet-detail-card','Atributo-chave: Sabedoria. Para conjurar uma magia, Sabedoria mínima 10 + círculo. CD dos testes de resistência: 10 + modificador de Sabedoria + círculo.'));mg.append(reviewNode('article','sheet-detail-card','No 1º nível: 3 espaços de 0º círculo e 1 espaço de 1º círculo, mais eventuais espaços adicionais por Sabedoria. Os dois domínios concedem acesso a magias de domínio e 1 espaço de domínio de 1º círculo.'));mg.append(reviewNode('article','sheet-detail-card','A ficha não escolhe magias conhecidas nem preparadas na criação e não bloqueia usos diários. O jogador registra a preparação durante a campanha conforme a narrativa.'));magic.append(mg);sheet.append(magic);
 const prof=reviewSection('Proficiências do Clérigo','Treinamento concedido pela classe.'),pg=reviewNode('div','sheet-card-grid');pg.append(reviewNode('article','sheet-detail-card','Armas: todas as armas simples. Com o domínio da Guerra, recebe Foco em Arma com a arma favorecida da divindade e proficiência com ela se for marcial.'),reviewNode('article','sheet-detail-card','Armaduras: leves, médias e pesadas.'),reviewNode('article','sheet-detail-card','Escudos: todos, exceto escudo de corpo.'));prof.append(pg);sheet.append(prof);
 const gear=reviewSection('Riqueza inicial','Inventário manual, sem kit inicial.'),gg=reviewNode('div','sheet-equipment-grid'),gold=reviewNode('div','sheet-gold');gold.append(reviewNode('small','','DINHEIRO INICIAL'),reviewNode('strong','',equipment.goldRoll?equipment.gold+' po':'Não rolado'),reviewNode('span','',equipment.goldRoll?'Rolagem 5d4 × 10: '+equipment.goldRoll.dice.join(' + '):''));gg.append(gold);gear.append(gg,reviewNode('p','sheet-muted','Traje comum gratuito: '+(equipment.outfit||'Traje de viajante')+'. Nenhum kit inicial foi adicionado.'));sheet.append(gear);
 sheet.append(reviewNode('footer','sheet-footer','Vínculo RPG · Ficha de criação · Clérigo · Nível 1'));const autoFeatRecords=automaticClassFeatRecords().map(record=>({...record,feat:featCatalog.find(feat=>feat.id===record.id)})).filter(record=>record.feat);
 if(autoFeatRecords.length){const autoSection=reviewSection('Talentos automáticos de classe e domínio','Concedidos pelas regras da classe ou pelos domínios; não consomem escolhas normais.');const autoGrid=reviewNode('div','sheet-card-grid');autoFeatRecords.forEach(record=>autoGrid.append(reviewNode('article','sheet-detail-card',record.feat.nome_pt+(record.parametro?' ('+record.parametro+')':'')+' — concedido automaticamente.')));autoSection.append(autoGrid);sheet.append(autoSection);}
 root.append(sheet);
}

init().catch(error=>{els.loading.hidden=false;els.loading.textContent=error&&error.message?error.message:'Não foi possível iniciar a criação.';els.loading.setAttribute('role','alert');});
})();