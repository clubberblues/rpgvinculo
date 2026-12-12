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
const els={loading:document.getElementById('loading'),panel:document.getElementById('creation-panel'),race:document.getElementById('race-context'),error:document.getElementById('error'),attributes:document.getElementById('attributes'),budget:document.getElementById('budget-value'),fill:document.getElementById('budget-fill'),remaining:document.getElementById('remaining-label'),draft:document.getElementById('draft-status'),continue:document.getElementById('continue-button'),back:document.getElementById('back-button'),attributeStage:document.getElementById('attribute-stage'),reviewStage:document.getElementById('review-stage'),identityStage:document.getElementById('identity-stage'),reviewGrid:document.getElementById('review-grid'),reviewNote:document.getElementById('review-note'),title:document.getElementById('panel-title'),description:document.getElementById('panel-description'),heroTitle:document.querySelector('.hero h1'),heroIntro:document.querySelector('.hero .intro'),progressStep:document.getElementById('progress-step'),progressPercent:document.getElementById('progress-percent'),progressFill:document.getElementById('progress-fill'),stageDotAttributes:document.getElementById('stage-dot-attributes'),stageDotIdentity:document.getElementById('stage-dot-identity'),stageDotSkills:document.getElementById('stage-dot-skills'),stageAttributes:document.getElementById('stage-attributes'),stageIdentity:document.getElementById('stage-identity'),stageSkills:document.getElementById('stage-skills'),skillsStage:document.getElementById('skills-stage'),stageDotTalents:document.getElementById('stage-dot-talents'),stageTalents:document.getElementById('stage-talents'),talentsStage:document.getElementById('talents-stage'),stageDotWizard:document.getElementById('stage-dot-wizard'),stageWizard:document.getElementById('stage-wizard'),stageDotSpellbook:document.getElementById('stage-dot-spellbook'),stageSpellbook:document.getElementById('stage-spellbook'),wizardStage:document.getElementById('wizard-features-stage'),schoolsGrid:document.getElementById('schools-grid'),prohibitedGrid:document.getElementById('prohibited-schools-grid'),familiarsGrid:document.getElementById('familiars-grid'),wizardSelectionSummary:document.getElementById('wizard-selection-summary'),spellbookStage:document.getElementById('spellbook-stage'),talentsGrid:document.getElementById('talents-grid'),talentsCount:document.getElementById('talents-count'),talentsSelected:document.getElementById('talents-selected')};
let client,user,race,klass,base={...rules.DEFAULT_BASE_SCORES},confirmed=false,draftKey='',stage='identity',identity={},cropState=null,skillCatalog=[],skillRanks={},skillSpecializations={oficio:[],profissao:[]},skillSpecializationOrder=[],skillsConfirmed=false,skillBudget=0,featCatalog=[],featSelections=[],wizardFeatures={specialization:'',prohibited:[],familiar:'',familiarLanguage:''},spellCatalog=[],spellMetadataCatalog=[],spellbookSelections=[],languageCatalog=[],selectedBonusLanguages=[],familiarConditions={withinMile:true,withinArmReach:true,lighting:'normal'},equipment={packageVersion:1,packageId:'phb35_wizard',items:[],gold:null,goldRoll:null,outfit:'Traje de viajante'},equipmentConfirmed=false,createdCharacterId=null,characterSaved=false,isSavingCharacter=false;
const DEITIES_BY_CLASS={wizard:[
 {id:'wee-jas',name:'Wee Jas',alignment:'Leal e neutra',domains:'Morte · Lei · Magia',portfolio:'Morte e magia',emblem:'✧',description:'Deusa da morte e da magia, associada à disciplina arcana e às leis.'},
 {id:'boccob',name:'Boccob',alignment:'Neutra',domains:'Conhecimento · Magia · Trapaça',portfolio:'Magia e conhecimento arcano',emblem:'◉',description:'Deus da magia e do conhecimento arcano; patrono tradicional de magos, feiticeiros e sábios.'},
 {id:'vecna',name:'Vecna',alignment:'Neutra e mau',domains:'Mal · Conhecimento · Magia',portfolio:'Segredos e conhecimento proibido',emblem:'◈',description:'Deus dos segredos, associado a magos, espiões e à busca por conhecimentos ocultos.'}
]};
const AGE_THRESHOLDS={
 'Humano':[15,35,53,70],'Anão':[40,125,188,250],'Elfo':[110,175,263,350],
 'Gnomo':[40,100,150,200],'Halfling':[20,50,75,100],'Meio-elfo':[20,62,93,125],'Meio-orc':[14,30,45,60]
};
const WIZARD_STARTING_AGE_DICE={'Humano':2,'Anão':7,'Elfo':10,'Gnomo':9,'Halfling':4,'Meio-elfo':3,'Meio-orc':2};
function raceAgeThresholds(){const name=String(race&&race.nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const raceKey=Object.keys(AGE_THRESHOLDS).find(k=>k.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()===name);return raceKey?{raceKey,limits:AGE_THRESHOLDS[raceKey]}:null;}
function minimumStartingAge(){const info=raceAgeThresholds();if(!info)return null;const dice=Number(WIZARD_STARTING_AGE_DICE[info.raceKey])||0;return info.limits[0]+dice;}
function ageRange(category){const info=raceAgeThresholds();if(!info||!category)return null;const [adult,middle,old,venerable]=info.limits;const minimum=minimumStartingAge();return {Adulto:{min:minimum==null?adult:minimum,max:middle-1},'Meia-idade':{min:middle,max:old-1},Idoso:{min:old,max:venerable-1},Venerável:{min:venerable,max:null}}[category]||null;}
function updateAgeControls(){const category=document.getElementById('identity-age-category'),age=document.getElementById('identity-age'),hint=document.getElementById('age-range');if(!category||!age||!hint)return;const range=ageRange(category.value);age.disabled=!range;age.min=range?String(range.min):'1';age.max=range&&range.max!==null?String(range.max):'10000';if(!range){hint.textContent='Os limites de idade serão exibidos após escolher a faixa etária.';age.placeholder='Escolha primeiro a faixa etária';return;}hint.textContent=range.max===null?'A partir de '+range.min+' anos.':range.min+' a '+range.max+' anos.';age.placeholder='Informe a idade';if(age.value&&(Number(age.value)<range.min||(range.max!==null&&Number(age.value)>range.max)))age.value='';}
function ageInfo(){const age=Number(identity.age),category=String(identity.age_category||'');const info=raceAgeThresholds();if(!Number.isInteger(age)||age<1||!info)return null;const [adult,middle,old,venerable]=info.limits;const range=ageRange(category);if(!range||age<range.min||(range.max!==null&&age>range.max))return null;const adjustments={Adulto:[0,0],'Meia-idade':[-1,1],Idoso:[-3,2],Venerável:[-6,3]}[category];return {age,category,physical:adjustments[0],mental:adjustments[1],adult,middle,old,venerable,raceKey:info.raceKey};}
function ageAdjustment(key){const info=ageInfo();if(!info)return 0;return ['FOR','DES','CON'].includes(key)?info.physical:info.mental;}
function combinedAdjustments(){const out={};keys.forEach(key=>{out[key]=racial(key)+ageAdjustment(key);});return out;}
function renderDeityCatalog(){const root=document.getElementById('deity-catalog');if(!root)return;root.replaceChildren();const options=DEITIES_BY_CLASS[klass&&klass.class_key]||[];
 const none=document.createElement('button');none.type='button';none.className='deity-banner'+(!identity.deity?' is-selected':'');none.setAttribute('aria-pressed',!identity.deity?'true':'false');
 const noneArt=document.createElement('span');noneArt.className='deity-banner-art';noneArt.textContent='—';
 const noneName=document.createElement('span');noneName.className='deity-banner-name';noneName.textContent='Sem divindade específica';
 const noneMeta=document.createElement('span');noneMeta.className='deity-banner-meta';noneMeta.textContent='Opção válida para Mago';
 const noneMark=document.createElement('span');noneMark.className='deity-banner-mark';noneMark.textContent='✓';none.append(noneArt,noneName,noneMeta,noneMark);
 none.addEventListener('click',()=>{identity.deity='';root.querySelectorAll('.deity-banner').forEach(el=>{const selected=el===none;el.classList.toggle('is-selected',selected);el.setAttribute('aria-pressed',selected?'true':'false');});const note=document.getElementById('deity-note');if(note)note.textContent='O personagem não segue uma divindade específica.';saveDraft();});root.append(none);
 options.forEach(item=>{const card=document.createElement('button');card.type='button';card.className='deity-banner'+(identity.deity===item.id?' is-selected':'');card.setAttribute('aria-pressed',identity.deity===item.id?'true':'false');const art=document.createElement('span');art.className='deity-banner-art';art.textContent=item.emblem;const name=document.createElement('span');name.className='deity-banner-name';name.textContent=item.name;const meta=document.createElement('span');meta.className='deity-banner-meta';meta.textContent=item.alignment;const mark=document.createElement('span');mark.className='deity-banner-mark';mark.textContent='✦';card.append(art,name,meta,mark);card.addEventListener('click',()=>{identity.deity=item.id;root.querySelectorAll('.deity-banner').forEach(el=>{const selected=el===card;el.classList.toggle('is-selected',selected);el.setAttribute('aria-pressed',selected?'true':'false');});const note=document.getElementById('deity-note');note.textContent=item.description+' Domínios: '+item.domains+'.';saveDraft();});root.append(card);});const note=document.getElementById('deity-note');if(note&&!identity.deity)note.textContent='A divindade é opcional para o Mago. Escolha uma opção acima ou prossiga sem registrar uma divindade.';if(note&&identity.deity){const chosen=options.find(x=>x.id===identity.deity);if(chosen)note.textContent=chosen.description+' Domínios: '+chosen.domains+'.';}}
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
function writeIdentity(){if(identity.age&&!identity.age_category){const raw=Number(identity.age),info=raceAgeThresholds();if(info){const [adult,middle,old,venerable]=info.limits;identity.age_category=raw>=venerable?'Venerável':raw>=old?'Idoso':raw>=middle?'Meia-idade':'Adulto';}}['name','alignment','age'].forEach(key=>{const field=document.getElementById('identity-'+key);if(field)field.value=identity[key]||'';});const category=document.getElementById('identity-age-category');if(category)category.value=identity.age_category||'';updateAgeControls();renderDeityCatalog();renderPortrait();}
async function saveDraft(){if(!draftKey)return;try{if(els.identityStage&&!els.identityStage.hidden)readIdentity();const savedIdentity={...identity};if(identity.portrait){const portrait={...identity.portrait};delete portrait.dataUrl;savedIdentity.portrait=portrait;if(portraitDirty){await storePortrait(dataUrlToBlob(identity.portrait.dataUrl));portraitDirty=false;}}else if(portraitDirty){await removeStoredPortrait();portraitDirty=false;}localStorage.setItem(draftKey,JSON.stringify({version:3,base,confirmed,stage,identity:savedIdentity,skillRanks,skillSpecializations,skillSpecializationOrder,skillsConfirmed,featSelections,wizardFeatures,spellbookSelections,languageSelections:selectedBonusLanguages,familiarConditions,equipment,equipmentConfirmed,createdCharacterId,characterSaved,updatedAt:new Date().toISOString()}));els.draft.textContent='Rascunho salvo neste dispositivo';}catch(error){els.draft.textContent='Não foi possível salvar a imagem neste navegador.';showError(error&&error.message?error.message:'Falha ao salvar a imagem no dispositivo.');}}
function setProgress(step,title,intro){
 window.scrollTo({top:0,left:0,behavior:'instant'});document.documentElement.scrollTop=0;document.body.scrollTop=0;const identityActive=step==='identity';if(els.heroTitle)els.heroTitle.textContent=title;if(els.heroIntro)els.heroIntro.textContent=intro;const skillsActive=step==='skills';const talentsActive=step==='talents';const wizardActive=step==='wizard';const spellbookActive=step==='spellbook';const attributeActive=step==='attributes';const equipmentActive=step==='equipment';const reviewActive=step==='review';const current=identityActive?1:attributeActive?2:skillsActive?3:talentsActive?4:wizardActive?5:spellbookActive?6:equipmentActive?7:reviewActive?8:3;const percent=Math.round(current/8*100);if(els.progressStep)els.progressStep.textContent='ETAPA '+current+' DE 8';if(els.progressPercent)els.progressPercent.textContent=String(percent).padStart(2,'0')+'%';if(els.progressFill)els.progressFill.style.width=percent+'%';if(els.stageDotAttributes)els.stageDotAttributes.classList.toggle('active',attributeActive);if(els.stageDotIdentity)els.stageDotIdentity.classList.toggle('active',identityActive);if(els.stageDotSkills)els.stageDotSkills.classList.toggle('active',skillsActive);if(els.stageDotTalents)els.stageDotTalents.classList.toggle('active',talentsActive);if(els.stageTalents)els.stageTalents.classList.toggle('active',talentsActive);if(els.stageDotWizard)els.stageDotWizard.classList.toggle('active',wizardActive);if(els.stageWizard)els.stageWizard.classList.toggle('active',wizardActive);if(els.stageDotSpellbook)els.stageDotSpellbook.classList.toggle('active',spellbookActive);if(els.stageSpellbook)els.stageSpellbook.classList.toggle('active',spellbookActive);if(els.stageAttributes)els.stageAttributes.classList.toggle('active',attributeActive);if(els.stageIdentity)els.stageIdentity.classList.toggle('active',identityActive);if(els.stageSkills)els.stageSkills.classList.toggle('active',skillsActive);}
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
function renderDerivedResults(calc){const root=document.getElementById('derived-results');if(!root)return;root.replaceChildren();const a=calc.abilities,size=rules.sizeEffects(race.tamanho),age=ageInfo();const groups=[['Defesa e combate',[['Pontos de vida',Math.max(1,4+a.CON.modifier)+' PV','4 PV de base no nível 1'],['Iniciativa',modifierLabel(a.DES.modifier),'Modificador de Destreza'],['Classe de Armadura',10+a.DES.modifier+size.ac,'Base 10 + Destreza '+modifierLabel(a.DES.modifier)+' + defesa '+modifierLabel(size.ac)],['Bônus Base de Ataque','+0','Progressão média'],['Ataques',modifierLabel(size.attack),'Ajuste de porte'],['Agarrar',modifierLabel(a.FOR.modifier+size.grapple),'BBA +0 + Força + ajuste de porte'],['Esconder-se',modifierLabel(size.hide),'Ajuste de porte']]],['Resistências',[['Fortitude',modifierLabel(a.CON.modifier+racialSaveBonus('fortitude')),'Constituição'+(racialSaveBonus('fortitude')?' + bônus racial universal':'')],['Reflexos',modifierLabel(a.DES.modifier+racialSaveBonus('reflexos')),'Destreza'+(racialSaveBonus('reflexos')?' + bônus racial universal':'')],['Vontade',modifierLabel(2+a.SAB.modifier+racialSaveBonus('vontade')),'Bônus base de Mago + Sabedoria'+(racialSaveBonus('vontade')?' + bônus racial universal':'')]]],['Magia',[['CD base de 1º círculo',11+a.INT.modifier,'Antes dos bônus específicos da escola e da raça; a CD final aparece em cada magia.']]],['Características raciais',[['Faixa etária',age?age.category:'—',age?age.age+' anos':'Selecione uma idade válida'],['Porte',size.label,''],['Deslocamento',String(race.deslocamento||'—')+' m',''],['Espaço ocupado',feetToMeters(size.space),'Área que o personagem ocupa no mapa'],['Alcance natural',feetToMeters(size.reach),'Distância de ataque corpo a corpo sem se deslocar'],['Capacidade de carga',carryingCapacityDescription(size.category)[0],carryingCapacityDescription(size.category)[1]]]],['Orçamento',[['Pontos utilizados',calc.spent+' / '+calc.budget,'Compra de atributos'],['Pontos restantes',String(calc.remaining),'']]]];const conditionalSaves=window.DND35RaceRules&&typeof window.DND35RaceRules.conditionalSaveNotes==='function'?window.DND35RaceRules.conditionalSaveNotes(race):[];const conditionalCombat=window.DND35RaceRules&&typeof window.DND35RaceRules.conditionalCombatNotes==='function'?window.DND35RaceRules.conditionalCombatNotes(race):[];const conditionalTraits=window.DND35RaceRules&&typeof window.DND35RaceRules.conditionalTraitNotes==='function'?window.DND35RaceRules.conditionalTraitNotes(race):[];const conditionalItems=[...conditionalSaves.map(item=>[modifierLabel(item.bonus)+(item.kind==='fortitude'?' em Fortitude':' em testes de resistência'),item.condition,'Aplicável apenas quando a condição ocorrer']),...conditionalCombat.map(item=>[modifierLabel(item.bonus)+(item.kind==='ac'?' na CA':item.kind==='attack'?' em ataques':' em testes de habilidade'),item.condition,'Aplicável apenas quando a condição ocorrer']),...conditionalTraits.map(item=>[item.kind==='detection'?'Detecção especial':item.kind==='movement'?'Movimentação racial':item.kind==='spell-like'?'Habilidade similar à magia':'Característica racial',item.condition,'Aplicável conforme a situação indicada'])];if(conditionalItems.length)groups.push(['Benefícios raciais condicionais',conditionalItems]);const heading=document.createElement('h3');heading.className='derived-heading';heading.textContent='Resultados calculados';root.append(heading);const intro=document.createElement('p');intro.className='derived-intro';intro.textContent='Os valores abaixo acompanham automaticamente cada alteração nos atributos.';root.append(intro);groups.forEach(([name,items])=>{const section=document.createElement('section');section.className='derived-group';const title=document.createElement('h3');title.textContent=name;section.append(title);const grid=document.createElement('div');grid.className='derived-grid';items.forEach(([label,value,detail])=>{const card=document.createElement('div');card.className='derived-item';const l=document.createElement('span');l.textContent=label;const v=document.createElement('strong');v.textContent=String(value);card.append(l,v);if(detail){const d=document.createElement('small');d.textContent=detail;card.append(d);}grid.append(card);});section.append(grid);root.append(section);});}
function nextCost(key){const next=base[key]+1;return next<=18?rules.pointBuyCost(next)-rules.pointBuyCost(base[key]):Infinity;}
function change(key,delta){confirmed=false;clearError();const next=base[key]+delta;if(next<8||next>18)return;const candidate={...base,[key]:next};const calc=rules.calculateAbilityDistribution(candidate,race.ajustes_atributos||{});if(!calc.valid){showError(calc.errors.join(' '));return;}base=candidate;saveDraft();render();}
function sizeModifier(size){return rules.sizeEffects(size).ac;}
function renderFamiliarConditions(){
 const root=document.getElementById('familiar-conditions');if(!root)return;root.replaceChildren();
 if(!wizardFeatures.familiar){root.hidden=true;return;}root.hidden=false;
 const title=document.createElement('h3');title.textContent='Condições atuais do familiar';root.append(title);
 const mileLabel=document.createElement('label');mileLabel.className='familiar-condition-toggle';
 const mile=document.createElement('input');mile.type='checkbox';mile.checked=!!familiarConditions.withinMile;
 mile.addEventListener('change',()=>{familiarConditions.withinMile=mile.checked;if(!mile.checked)familiarConditions.withinArmReach=false;renderReview();renderSkills();saveDraft();});
 mileLabel.append(mile,document.createTextNode(' Familiar a até 1.609 m (bônus próprios da criatura)'));root.append(mileLabel);
 const reachLabel=document.createElement('label');reachLabel.className='familiar-condition-toggle';
 const reach=document.createElement('input');reach.type='checkbox';reach.checked=!!familiarConditions.withinArmReach;reach.disabled=!familiarConditions.withinMile;
 reach.addEventListener('change',()=>{familiarConditions.withinArmReach=reach.checked;if(reach.checked)familiarConditions.withinMile=true;renderReview();renderSkills();saveDraft();});
 reachLabel.append(reach,document.createTextNode(' Familiar a até 1,5 m (Prontidão +2 em Ouvir e Observar)'));root.append(reachLabel);
 if(['hawk','owl'].includes(wizardFeatures.familiar)){
  const lightLabel=document.createElement('label');lightLabel.className='familiar-condition-light';lightLabel.textContent='Condição de iluminação';
  const select=document.createElement('select');[['normal','Iluminação normal'],['bright','Luz forte'],['shadows','Sombras']].forEach(([value,label])=>{const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);});select.value=familiarConditions.lighting;
  select.addEventListener('change',()=>{familiarConditions.lighting=select.value;renderReview();renderSkills();saveDraft();});lightLabel.append(select);root.append(lightLabel);
 }
 const note=document.createElement('p');note.textContent='Os bônus mostrados nos totais são recalculados conforme estas condições. Falcão recebe +3 em Observar sob luz forte; coruja recebe +3 em Observar nas sombras.';root.append(note);
}
function reviewNode(tag,className,text){
 const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined&&text!==null)node.textContent=String(text);return node;
}
function reviewSection(title,sub){
 const section=reviewNode('section','sheet-section');const head=reviewNode('div','sheet-section-head');head.append(reviewNode('h3','',title));if(sub)head.append(reviewNode('p','',sub));section.append(head);return section;
}
function renderReview(){
 const calc=result(),a=calc.abilities,size=rules.sizeEffects(race.tamanho),age=ageInfo();
 const root=document.getElementById('review-sheet-root');if(!root)return;root.replaceChildren();
 const sheet=reviewNode('article','character-sheet-preview');
 const portraitPanel=reviewNode('div','sheet-portrait');
 const portrait=reviewNode('div','sheet-portrait-frame');
 if(identity.portrait&&identity.portrait.dataUrl){
  const img=reviewNode('img','');img.alt='Retrato de '+(identity.name||'personagem');
  portrait.append(img);
  const p=identity.portrait;img.onload=()=>applyPortraitGeometry(img,portrait,p);img.src=p.dataUrl;if(img.complete)applyPortraitGeometry(img,portrait,p);
 }else{portrait.classList.add('no-portrait');portrait.append(reviewNode('span','', 'Retrato não escolhido'));}
 portraitPanel.append(portrait,reviewNode('div','sheet-portrait-caption','PERSONAGEM'));
 const header=reviewNode('header','sheet-identity');
 header.append(reviewNode('div','sheet-kicker','FICHA DE PERSONAGEM · D&D 3.5'),reviewNode('h2','',identity.name||'Personagem sem nome'));
 const meta=reviewNode('div','sheet-identity-meta');
 [[race.nome,'Raça'],[klass.nome+' · Nível 1','Classe'],[identity.alignment||'Tendência não definida','Tendência'],[identity.age?identity.age+' anos · '+(age?age.category:''): 'Idade não definida','Idade']].forEach(([v,l])=>{const b=reviewNode('div','sheet-meta-item');b.append(reviewNode('small','',l),reviewNode('strong','',v));meta.append(b);});
 const deity=(DEITIES_BY_CLASS[klass&&klass.class_key]||[]).find(item=>item.id===identity.deity);
 if(deity){const d=reviewNode('div','sheet-deity');d.append(reviewNode('small','','DIVINDADE'),reviewNode('strong','',deity.name));meta.append(d);}
 header.append(meta);
 const hero=reviewNode('div','sheet-hero');hero.append(portraitPanel,header);sheet.append(hero);
 const sizeInfo=size.label||race.tamanho||'Médio';
 const con=a.CON.modifier,dex=a.DES.modifier,intMod=a.INT.modifier,wis=a.SAB.modifier;
 const hp=Math.max(1,4+con)+familiarHitPointBonus()+passiveFeatModifier('hit_points');
 const stats=reviewSection('Combate e sobrevivência','Valores calculados para o personagem de 1º nível.');
 const statGrid=reviewNode('div','sheet-stat-grid');
 [['Pontos de vida',hp+' PV'],['Classe de Armadura',10+dex+size.ac],['Iniciativa',modifierLabel(dex+passiveFeatModifier('initiative'))],['Deslocamento',String(race.deslocamento||'—')],['Fortitude',modifierLabel(con+racialSaveBonus('fortitude')+familiarSaveBonus('fortitude')+passiveFeatModifier('fortitude'))],['Reflexos',modifierLabel(dex+racialSaveBonus('reflexos')+familiarSaveBonus('reflexos')+passiveFeatModifier('reflex'))],['Vontade',modifierLabel(2+wis+racialSaveBonus('vontade')+passiveFeatModifier('will'))],['Penetração mágica',modifierLabel(passiveFeatModifier('spell_penetration'))],['Bônus Base de Ataque','+0'],['Agarrar',modifierLabel(a.FOR.modifier+size.grapple)],['Tamanho',sizeInfo],['CD base de 1º círculo',a.INT.final>=11?11+intMod:'—'],['Pontos de perícia',skillPointsSpent()+'/'+skillBudgetTotal()]].forEach(([label,value])=>{const card=reviewNode('div','sheet-stat');card.append(reviewNode('small','',label),reviewNode('strong','',value));statGrid.append(card);});
 stats.append(statGrid);sheet.append(stats);
 const attr=reviewSection('Atributos','Valor final e modificador.');
 const attrGrid=reviewNode('div','sheet-attribute-grid');
 keys.forEach(key=>{const item=reviewNode('div','sheet-attribute');item.append(reviewNode('small','',names[key]),reviewNode('strong','',a[key].final),reviewNode('span','',modifierLabel(a[key].modifier)));attrGrid.append(item);});
 attr.append(attrGrid);sheet.append(attr);
 const racial=reviewSection('Características raciais','Traços e benefícios concedidos pela raça, independentemente da classe.');
 const racialGrid=reviewNode('div','sheet-card-grid');
 (Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[]).forEach((trait,index)=>racialGrid.append(reviewNode('article','sheet-detail-card',String(index+1).padStart(2,'0')+' · '+String(trait))));
 if(!racialGrid.children.length)racialGrid.append(reviewNode('p','sheet-muted','Nenhuma característica racial cadastrada para esta raça.'));
 racial.append(racialGrid);sheet.append(racial);
 const conditionalSkillNotes=allAllocatableSkills().flatMap(skill=>racialSkillContextNotes(skill).map(note=>({skill:skill.nome,...note})));const conditionalSaveNotes=window.DND35RaceRules&&typeof window.DND35RaceRules.conditionalSaveNotes==='function'?window.DND35RaceRules.conditionalSaveNotes(race):[];const conditionalCombatNotes=window.DND35RaceRules&&typeof window.DND35RaceRules.conditionalCombatNotes==='function'?window.DND35RaceRules.conditionalCombatNotes(race):[];const conditionalTraitNotes=window.DND35RaceRules&&typeof window.DND35RaceRules.conditionalTraitNotes==='function'?window.DND35RaceRules.conditionalTraitNotes(race):[];
 if(conditionalSkillNotes.length||conditionalSaveNotes.length||conditionalCombatNotes.length||conditionalTraitNotes.length){const situational=reviewSection('Benefícios raciais condicionais','Aplicam-se somente quando a condição indicada estiver presente; não estão somados aos totais gerais.');const situationalGrid=reviewNode('div','sheet-card-grid');conditionalSkillNotes.forEach(note=>situationalGrid.append(reviewNode('article','sheet-detail-card',note.skill+' +'+note.bonus+' — '+note.condition+'.')));conditionalSaveNotes.forEach(note=>situationalGrid.append(reviewNode('article','sheet-detail-card',(note.kind==='fortitude'?'Fortitude +':'Testes de resistência +')+note.bonus+' — '+note.condition+'.')));conditionalCombatNotes.forEach(note=>situationalGrid.append(reviewNode('article','sheet-detail-card',modifierLabel(note.bonus)+(note.kind==='ac'?' na CA':note.kind==='attack'?' em ataques':' em testes de habilidade')+' — '+note.condition+'.')));conditionalTraitNotes.forEach(note=>situationalGrid.append(reviewNode('article','sheet-detail-card',note.condition+'.')));situational.append(situationalGrid);sheet.append(situational);}
 const skills=reviewSection('Perícias','Graduações, modificadores aplicáveis e total. Perícias de classe estão destacadas.');
 const skillGrid=reviewNode('div','sheet-skill-grid');
 allAllocatableSkills().forEach(skill=>{const parts=skillBreakdown(skill),item=reviewNode('div','sheet-skill'+(skillIsClass(skill)?' is-class':''));item.append(reviewNode('span','sheet-skill-name',skill.nome),reviewNode('strong','sheet-skill-total',modifierLabel(parts.total)));item.title='Graduações '+parts.rank+' · Atributo '+modifierLabel(parts.attribute)+' · Raça '+modifierLabel(parts.racial)+(racialSkillContextNotes(skill).length?' · Bônus raciais condicionais: '+racialSkillContextNotes(skill).map(note=>'+'+note.bonus+' '+note.condition).join('; '):'')+' · Tamanho '+modifierLabel(parts.sizeBonus)+' · Talentos '+modifierLabel(parts.talents)+' · Outros '+modifierLabel(parts.other);skillGrid.append(item);});
 skills.append(skillGrid);sheet.append(skills);
 const feats=reviewSection('Talentos','Escolhas confirmadas para esta ficha.');
 const featGrid=reviewNode('div','sheet-card-grid');
 featSelections.forEach(selection=>{const feat=featCatalog.find(item=>item.id===selection.id);if(!feat)return;const card=reviewNode('article','sheet-detail-card');card.append(reviewNode('strong','',feat.nome_pt),reviewNode('p','',feat.descricao_pt));if(selection.parameter)card.append(reviewNode('small','',selection.parameter));featGrid.append(card);});
 if(!featGrid.children.length)featGrid.append(reviewNode('p','sheet-muted','Nenhum talento selecionado.'));
 feats.append(featGrid);sheet.append(feats);
 const proficiencies=wizardFeatProficiencies(),profSection=reviewSection('Proficiências','Inclui as proficiências da classe e as concedidas pelos talentos escolhidos.');
 const featProfGrid=reviewNode('div','sheet-card-grid');
 [['Armas',proficiencies.armas],['Armaduras',proficiencies.armaduras],['Escudos',proficiencies.escudos]].forEach(([label,values])=>{
  const card=reviewNode('article','sheet-detail-card');card.append(reviewNode('strong','',label),reviewNode('p','',values.length?values.join(', '):'Nenhuma proficiência adicional concedida por talento.'));
  featProfGrid.append(card);
 });
 profSection.append(featProfGrid);sheet.append(profSection);
 const wizard=reviewSection('Características do Mago','Especialização, escolas proibidas e familiar arcano.');
 const special=wizardSpecializationBenefits(),familiar=wizardFamiliar(wizardFeatures.familiar);
 const wizardGrid=reviewNode('div','sheet-card-grid');
 const schoolCard=reviewNode('article','sheet-detail-card');schoolCard.append(reviewNode('strong','',special.school?special.school.name:'Mago generalista'),reviewNode('p','',special.school?special.school.briefing:'Sem especialização: o Mago mantém acesso às oito escolas.'));wizardGrid.append(schoolCard);
 const prohibited=(wizardFeatures.prohibited||[]).map(id=>wizardSchool(id)?.name||id);
 const prohibitedCard=reviewNode('article','sheet-detail-card');prohibitedCard.append(reviewNode('strong','','Escolas proibidas'),reviewNode('p','',prohibited.length?prohibited.join(' · '):'Nenhuma'));wizardGrid.append(prohibitedCard);
 const familiarCard=reviewNode('article','sheet-detail-card');familiarCard.append(reviewNode('strong','',familiar?familiar.name:'Familiar não selecionado'),reviewNode('p','',familiar?familiar.bonus:'Nenhum benefício de familiar registrado.'));if(familiar&&wizardFeatures.familiar==='raven'&&wizardFeatures.familiarLanguage)familiarCard.append(reviewNode('small','','Idioma falado: '+wizardFeatures.familiarLanguage));wizardGrid.append(familiarCard);
 const alertness=characterHasAlertness()?'Prontidão concedida pelo talento':(familiar&&familiarConditions.withinArmReach?'Prontidão ativa: familiar a até 1,5 m':'Prontidão inativa');
 wizardGrid.append(reviewNode('p','sheet-muted',alertness+(familiar&&familiarConditions.withinMile?' · Familiar a até 1.609 m.':' · Familiar fora do alcance de 1.609 m.')));
 wizard.append(wizardGrid);sheet.append(wizard);

 const spells=reviewSection('Grimório','Magias conhecidas. A preparação será definida durante a campanha.');
 const spellGrid=reviewNode('div','sheet-spell-grid');
 const known=availableWizardSpells().filter(spell=>Number(spell.circulo)===0).concat(selectedFirstLevelSpells().map(id=>spellCatalog.find(spell=>spell.id===id)).filter(Boolean));
 known.forEach(spell=>{const item=reviewNode('div','sheet-spell');item.append(reviewNode('small','',Number(spell.circulo)===0?'0º CÍRCULO':'1º CÍRCULO'),reviewNode('strong','',spell.nome_pt),reviewNode('span','',spell.escola||''));const technical=resolveSpellDescriptionParts(spell);if(spellHasSavingThrow(technical)){const dc=wizardSpellDc(spell);if(dc)item.append(reviewNode('small','sheet-spell-dc','CD '+dc.value));}item.title=spell.descricao_pt||'';spellGrid.append(item);});
 if(!known.length)spellGrid.append(reviewNode('p','sheet-muted','Nenhuma magia selecionada.'));
 spells.append(spellGrid);
 const effects=reviewNode('p','sheet-muted','Magias de 0º círculo incluídas: '+availableWizardSpells().filter(x=>Number(x.circulo)===0).length+'. Magias de 1º círculo escolhidas: '+selectedFirstLevelSpells().length+'. '+(special.extraSlotsAtLevel1?'Especialização concede +1 espaço de 1º círculo para a escola '+special.school.name+'. ':'')+(special.spellLearningBonus?'+2 em Identificar Magia para aprender magias de '+special.school.name+'.':''));
 spells.append(effects);sheet.append(spells);
 const gear=reviewSection('Riqueza inicial','O inventário começa vazio. O personagem recebe apenas o ouro determinado pela rolagem da classe.');
 const gearGrid=reviewNode('div','sheet-equipment-grid');
 const goldCard=reviewNode('div','sheet-gold');goldCard.append(reviewNode('small','','DINHEIRO INICIAL'),reviewNode('strong','',equipment.goldRoll?equipment.gold+' po':'Não rolado'),reviewNode('span','',equipment.goldRoll?'Rolagem 3d4 × 10: '+equipment.goldRoll.dice.join(' + '):''));
 gearGrid.append(goldCard);gear.append(gearGrid,reviewNode('p','sheet-muted','Traje comum gratuito: '+(equipment.outfit||'Traje de viajante')+'. Nenhum kit inicial foi adicionado.'));sheet.append(gear);
 const footer=reviewNode('footer','sheet-footer','Vínculo RPG · Ficha de criação · Nível 1');sheet.append(footer);
 const autoFeatRecords=automaticClassFeatRecords().map(record=>featCatalog.find(feat=>feat.id===record.id)).filter(Boolean);
 if(autoFeatRecords.length){const autoSection=reviewSection('Talentos automáticos de classe','Concedidos pelas regras da classe; não consomem escolhas normais.');const autoGrid=reviewNode('div','sheet-card-grid');autoFeatRecords.forEach(feat=>autoGrid.append(reviewNode('article','sheet-detail-card',feat.nome_pt+' — concedido automaticamente pela classe.')));autoSection.append(autoGrid);sheet.append(autoSection);}
 root.append(sheet);
}
async function saveFinalCharacter(){
 if(isSavingCharacter)return;
 const note=document.getElementById('save-character-status');
 const reject=(message)=>{if(note)note.textContent=message;showError(message);return false;};
 try{
  if(characterSaved)return reject('Esta ficha já foi salva.');
  if(!equipment.goldRoll)return reject('A rolagem do dinheiro inicial ainda não foi registrada.');
  if(!identity.name||identity.name.trim().length<2||identity.name.trim().length>40)return reject('Informe um nome entre 2 e 40 caracteres.');
  if(!result().complete)return reject('A distribuição de atributos precisa estar completa.');
  if(!spellbookIsValid())return reject('Revise a seleção de magias do grimório.');
  const spellMasteryErrors=spellMasteryValidationErrors();if(spellMasteryErrors.length)return reject('Revise Maestria em Magia: '+spellMasteryErrors.join(' '));
  if(!wizardLanguagesAreValid())return reject('Confirme todos os idiomas adicionais exigidos pela Inteligência.');
  const choiceErrors=wizardChoiceErrors();if(choiceErrors.length)return reject('Revise as características do Mago: '+choiceErrors.join(' '));
  if(featSelections.length!==featSlotCount())return reject('Escolha todos os talentos disponíveis antes de salvar.');
  const invalidFeats=selectedFeatEligibilityErrors();if(invalidFeats.length)return reject('Revise os pré-requisitos dos talentos: '+invalidFeats.map(item=>(item.feat?item.feat.nome_pt:'Talento')+' — '+item.reasons.join(' · ')).join(' | '));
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
  const knownSpells=availableWizardSpells().filter(spell=>Number(spell.circulo)===0).map(spell=>spell.id).concat(selectedFirstLevelSpells());
  const deity=(DEITIES_BY_CLASS[klass.class_key]||[]).find(item=>item.id===identity.deity);
  const portraitMeta=identity.portrait?{...identity.portrait}:null;if(portraitMeta)delete portraitMeta.dataUrl;
  const identityData={...wizardFichaIdentity(wizardFeatures,familiarConditions),nome:identity.name.trim(),tendencia:identity.alignment||null,idade:Number(identity.age),faixa_etaria:identity.age_category,raca:{id:race.id,nome:race.nome,ajustes_atributos:race.ajustes_atributos||{},tamanho:race.tamanho,deslocamento:race.deslocamento,habilidades_raciais:Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[]},caracteristicas_raciais:Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[],divindade:deity?{id:deity.id,nome:deity.name,tendencia:deity.alignment,dominios:deity.domains}:null,retrato:portraitMeta,retrato_url:portraitUrl,atributos_detalhados:abilities,talentos_automaticos_classe:automaticClassFeatRecords(),talentos_detalhados:featSelections.map(item=>({id:item.id,parametro:item.parameter||null})),especializacao:wizardFeatures.specialization,escolas_proibidas:wizardFeatures.prohibited||[],familiar:wizardFeatures.familiar,condicoes_familiar:familiarConditions,proficiencias:wizardFeatProficiencies(),traje:equipment.outfit,skill_specializations:wizardSkillSpecializationRecords()};
  const gold=Number(equipment.gold||0);
  const initialEquipment={versao:2,pacote:null,itens:[],ouro_inicial:gold,rolagem_ouro:equipment.goldRoll,formula:'3d4 × 10',traje:equipment.outfit};
  const prepared={version:1,conhecidas:knownSpells,preparadas:[],usos:{}};
  const hp=Math.max(1,4+calc.abilities.CON.modifier)+familiarHitPointBonus()+passiveFeatModifier('hit_points');
  const {error:sheetError,data:sheetData}=await client.from('srd_character_sheets').update({
   atributos:Object.fromEntries(keys.map(key=>[key,calc.abilities[key].final])),
   pv_atual:hp,pv_max:hp,ouro:gold,talentos:[...featSelections.map(item=>item.id),...automaticClassFeatRecords().map(item=>item.id)],
   magias_conhecidas:knownSpells,pericias_treinadas:skillRows.filter(item=>item.graduacoes>0).map(item=>item.id),
   pericias:{versao:1,pontos_gastos:skillPointsSpent(),pontos_disponiveis:skillBudgetTotal(),lista:skillRows},
   magias_preparadas:prepared,idiomas_conhecidos:wizardLanguagePayload(),equipamento_inicial:initialEquipment,identidade:identityData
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
 els.attributeStage.hidden=true;els.identityStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.wizardStage.hidden=true;els.spellbookStage.hidden=true;
 document.getElementById('equipment-stage').hidden=true;els.reviewStage.hidden=false;
 document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos equipamentos';
 els.continue.hidden=true;const saveButton=document.getElementById('save-character-button');if(saveButton){saveButton.hidden=characterSaved;saveButton.disabled=isSavingCharacter;saveButton.textContent=characterSaved?'Ficha salva com sucesso':'Salvar ficha e concluir';}const saveStatus=document.getElementById('save-character-status');if(saveStatus)saveStatus.textContent=characterSaved?'Ficha salva no banco de dados.':'Ao confirmar, o personagem será gravado na sua conta.';els.title.textContent='Ficha completa';els.description.textContent='Confira o personagem em uma única ficha visual. Volte à etapa anterior se precisar corrigir alguma escolha.';
 setProgress('review','Ficha completa','Todas as informações do personagem reunidas em uma única composição.');
 saveDraft();
}

const FREE_CLOTHING_OUTFITS=['Traje de artesão','Traje de artista','Traje de explorador','Traje de monge','Traje de camponês','Traje de estudioso','Traje de viajante'];
function renderEquipment(){
 const gold=document.getElementById('equipment-gold');if(gold)gold.textContent=equipment.goldRoll?equipment.gold+' po':'Aguardando rolagem';
 const roll=document.getElementById('equipment-gold-roll');if(roll)roll.textContent=equipment.goldRoll?'Dados: '+equipment.goldRoll.dice.join(' + ')+' = '+equipment.goldRoll.total+' × 10 = '+equipment.gold+' po':'Role 3d4 e multiplique o total por 10 para obter as PO iniciais do Mago.';
 const button=document.getElementById('equipment-roll-gold');if(button)button.disabled=!!equipment.goldRoll;
 const list=document.getElementById('equipment-items');if(list)list.replaceChildren();
 const outfit=document.getElementById('equipment-outfit');if(outfit)outfit.value=equipment.outfit||'Traje de viajante';
 const status=document.getElementById('equipment-status');if(status)status.textContent=equipmentConfirmed?'Riqueza inicial registrada. O inventário permanece vazio para escolha posterior.':'Nenhum kit inicial será fornecido. Role o ouro da classe; o traje comum é gratuito.';
 els.continue.disabled=!equipment.goldRoll;els.continue.textContent=equipmentConfirmed?'Voltar à ficha completa':'Confirmar riqueza inicial';
}
function showEquipmentStage(){
 stage='equipment';equipment.packageVersion=2;equipment.packageId=null;equipment.items=[];els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.wizardStage.hidden=true;els.spellbookStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=false;
 document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.continue.hidden=false;els.back.textContent='Voltar ao grimório';els.title.textContent='Riqueza inicial';els.description.textContent='Role o ouro inicial previsto para o Mago. O inventário ficará vazio para você escolher os itens depois.';
 setProgress('equipment','Defina sua riqueza inicial','O Mago rola 3d4 × 10 PO. Não há pacote de equipamentos nesta etapa.');renderEquipment();saveDraft();
}
function rollWizardStartingGold(){
 if(equipment.goldRoll)return;
 const dice=Array.from({length:3},()=>1+Math.floor(Math.random()*4)),total=dice.reduce((a,b)=>a+b,0),gold=total*10;
 equipment.gold=gold;equipment.goldRoll={dice,total,multiplier:10,gold,formula:'3d4 × 10'};equipmentConfirmed=false;renderEquipment();saveDraft();
}
function confirmEquipment(){
 if(!equipment.goldRoll){showError('Role 3d4 × 10 para registrar o dinheiro inicial.');return;}
 equipmentConfirmed=true;clearError();renderEquipment();saveDraft();showReview();
}

function showReview(){stage='review';renderReview();els.attributeStage.hidden=true;els.identityStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.wizardStage.hidden=true;els.spellbookStage.hidden=true;els.reviewStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar ao Grimório';els.continue.textContent='Avançar';els.continue.disabled=true;els.title.textContent='Revisão das escolhas';els.description.textContent='Confira como as escolhas de escola, familiar e magias foram aplicadas à ficha.';setProgress('spellbook','Revise sua ficha','As escolhas e seus efeitos estão reunidos abaixo.');saveDraft();}

const SKILL_ATTRIBUTE_NAMES={FOR:'Força',DES:'Destreza',CON:'Constituição',INT:'Inteligência',SAB:'Sabedoria',CAR:'Carisma'};
function normalizeSkillName(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();}
function skillIsClass(skill){const list=Array.isArray(klass&&klass.pericias_classe)?klass.pericias_classe:[];const name=normalizeSkillName(skill.nome);const specialBase=skill._specializationKind==='oficio'?'oficio':skill._specializationKind==='profissao'?'profissao':null;return list.some(entry=>{const normalized=normalizeSkillName(entry);return normalized==='conhecimento (qualquer)'?name.startsWith('conhecimento ('):specialBase?normalized===specialBase:name===normalized;});}
function visibleSkillCatalog(){return skillCatalog.filter(skill=>!['srd35_skill_knowledge','srd35_skill_perform','oficio','profissao','srd35_skill_speak_language'].includes(skill.id));}
function skillBudgetTotal(){const intMod=result().abilities.INT.modifier;const perLevel=Number(klass&&klass.pericias_por_nivel||2);const basePoints=Math.max(1,perLevel+intMod)*4;const racial=window.DND35RaceRules?window.DND35RaceRules.skillPoints(race,1):(race&&Array.isArray(race.habilidades_raciais)&&race.habilidades_raciais.some(x=>/4 pontos de perícia adicionais no 1º nível/i.test(x))?4:0);return basePoints+racial;}
function skillRankCost(skill,ranks){return ranks*(skillIsClass(skill)?1:2);}
function specializationSkill(kind,name){const baseSkill=skillCatalog.find(x=>x.id===(kind==='oficio'?'oficio':'profissao'));return {...(baseSkill||{}),id:'special:'+kind+':'+normalizeSkillName(name).replace(/[^a-z0-9]+/g,'-'),nome:(kind==='oficio'?'Ofício':'Profissão')+' ('+name+')',atributo:kind==='oficio'?'INT':'SAB',treinada_apenas:true,_specializationKind:kind};}
function specializationOrderKey(kind,name){return kind+'|'+normalizeSkillName(name);}
function wizardSkillSpecializationRecords(){
 return ['oficio','profissao'].flatMap(type=>(skillSpecializations[type]||[]).map(name=>{
  const slug=normalizeSkillName(name).replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
  return {type,key:'srd35_skill_'+type+'_'+slug,name:String(name)};
 }));
}
function allAllocatableSkills(){
 const regular=visibleSkillCatalog();
 const available=[];['oficio','profissao'].forEach(kind=>{(skillSpecializations[kind]||[]).forEach(name=>available.push({kind,name,key:specializationOrderKey(kind,name)}));});
 const byKey=new Map(available.map(item=>[item.key,item]));
 const ordered=[];skillSpecializationOrder.forEach(key=>{const item=byKey.get(key);if(item){const skill=specializationSkill(item.kind,item.name);skill._specializationName=item.name;ordered.push(skill);byKey.delete(key);}});
 byKey.forEach(item=>{const skill=specializationSkill(item.kind,item.name);skill._specializationName=item.name;ordered.push(skill);});
 return regular.concat(ordered);
}
function skillPointsSpent(){return allAllocatableSkills().reduce((sum,skill)=>sum+skillRankCost(skill,Number(skillRanks[skill.id]||0)),0);}
function racialSkillContextNotes(skill){return window.DND35RaceRules&&typeof window.DND35RaceRules.conditionalSkillNotes==='function'?window.DND35RaceRules.conditionalSkillNotes(race,skill.nome):[];}
 function racialSkillBonus(skill){if(window.DND35RaceRules)return window.DND35RaceRules.skill(race,skill.nome);const features=race&&Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[];let bonus=0;features.forEach(line=>{const text=String(line);const re=/([+-]?\d+)\s+em\s+([^.;]+)/gi;let match;while((match=re.exec(text))){const phrase=match[2];if(/relacionad|contra|para notar|quando|ao passar/i.test(phrase))continue;const parts=phrase.replace(/\s+e\s+/gi,',').split(',').map(x=>normalizeSkillName(x.trim()));if(parts.includes(normalizeSkillName(skill.nome)))bonus+=Number(match[1]);}});return bonus;}
function familiarSkillBonus(skill){
 const name=normalizeSkillName(skill.nome),id=wizardFeatures.familiar;if(!id||!familiarConditions.withinMile)return 0;
 if(id==='hawk'&&familiarConditions.lighting!=='bright')return 0;if(id==='owl'&&familiarConditions.lighting!=='shadows')return 0;
 const abilities={bat:['ouvir',3],cat:['mover-se silenciosamente',3],hawk:['observar',3],lizard:['escalar',3],owl:['observar',3],raven:['avaliacao',3],snake_small_viper:['blefe',3]};
 const ability=abilities[id];return ability&&name===ability[0]?ability[1]:0;
}
function characterHasAlertness(){return featSelections.some(selection=>{const feat=featCatalog.find(item=>item.id===selection.id);return feat&&normalizeSkillName(feat.nome_pt)==='prontidao';});}
function alertnessSkillBonus(skill){const name=normalizeSkillName(skill.nome);const active=characterHasAlertness()||(wizardFeatures.familiar&&familiarConditions.withinArmReach);return active&&(['ouvir','listen','observar','spot'].includes(name))?2:0;}
function familiarSpecificBonusActive(){const id=wizardFeatures.familiar;if(!id||!familiarConditions.withinMile)return false;if(id==='hawk')return familiarConditions.lighting==='bright';if(id==='owl')return familiarConditions.lighting==='shadows';return true;}
function familiarSaveBonus(kind){if(!familiarConditions.withinMile)return 0;return kind==='fortitude'&&wizardFeatures.familiar==='rat'?2:kind==='reflexos'&&wizardFeatures.familiar==='weasel'?2:0;}
function familiarHitPointBonus(){return familiarConditions.withinMile&&wizardFeatures.familiar==='toad'?3:0;}
function wizardFichaIdentity(features,conditions){
 const selected=features&&features.specialization||'';
 const familiar=features&&features.familiar||'';
 const state=conditions||{};
 const lighting=state.lighting||'normal';
 return {
  wizard_specialization:selected==='generalist'?'universalista':selected,
  wizard_prohibited_schools:Array.isArray(features&&features.prohibited)?features.prohibited.slice():[],
  familiar_id:familiar,familiar_idioma:familiar==='raven'?String(features&&features.familiarLanguage||''):'',
  familiar_proximo:state.withinMile!==false,
  familiar_alertness:!!state.withinArmReach,
  familiar_pv_aplicado:familiar==='toad'&&state.withinMile!==false,
  familiar_vision_condition:familiar==='hawk'&&lighting==='bright'?'bright':(familiar==='owl'&&lighting==='shadows'?'dim':'')
 };
}
function wizardSpecializationBenefits(){
 const id=wizardFeatures.specialization;
 return id&&id!=='generalist'?{school:wizardSchool(id),extraSlotsAtLevel1:Number(result().abilities.INT.final)>=11?1:0,spellLearningBonus:2}:{school:null,extraSlotsAtLevel1:0,spellLearningBonus:0};
}

function wizardSpellDcBonuses(schoolKey){
 const school=normalizeSkillName(spellSchoolName(schoolKey));
 const has=id=>featSelections.some(item=>String(item&&item.id||'')===id&&normalizeSkillName(item.parameter||'')===school);
 const focus=has('srd35_feat_spell_focus'),greater=focus&&has('srd35_feat_greater_spell_focus');
 const racial=schoolKey==='illusion'&&window.DND35RaceRules?Number(window.DND35RaceRules.get(race).conditional.illusionDc)||0:0;
 const labels=[];if(focus)labels.push('Foco em Magia +1');if(greater)labels.push('Foco em Magia Maior +1');if(racial)labels.push('Gnomo +'+racial+' na CD de Ilusão');
 return {total:(focus?1:0)+(greater?1:0)+racial,labels};
}
function wizardSpellDc(spell){
 const circle=Number(spell&&spell.circulo),school=spellSchoolId(spell);if(!Number.isInteger(circle)||circle<0||!school)return null;
 const intelligence=Number(result().abilities.INT.modifier||0),bonuses=wizardSpellDcBonuses(school);
 return {value:10+circle+intelligence+bonuses.total,school,circle,intelligence,bonuses};
}

function spellSchoolId(spell){
 const raw=normalizeSkillName(spell&&spell.escola||'');
 if(raw.startsWith('universal'))return 'universal';
 const mappings=[['abjuration','abjuration'],['abjuracao','abjuration'],['conjuration','conjuration'],['conjuracao','conjuration'],['divination','divination'],['adivinhacao','divination'],['enchantment','enchantment'],['encantamento','enchantment'],['evocation','evocation'],['evocacao','evocation'],['illusion','illusion'],['ilusao','illusion'],['necromancy','necromancy'],['necromancia','necromancy'],['transmutation','transmutation'],['transmutacao','transmutation']];
 const found=mappings.find(([prefix])=>raw.startsWith(prefix));return found?found[1]:null;
}
function spellSchoolName(id){return id==='universal'?'Universal':(wizardSchool(id)?.name||'Escola não identificada');}
function spellSchoolIcon(id){return id==='universal'?'✨':(wizardSchool(id)?.icon||'🔮');}
function uniqueSpellCatalog(list){
 const map=new Map();
 (Array.isArray(list)?list:[]).forEach(spell=>{
  const name=normalizeSkillName(spell.nome_pt||spell.nome||''),circle=Number.isFinite(Number(spell.circulo))?Number(spell.circulo):String(spell.nivel||'');
  const key=name+'|'+circle,old=map.get(key),score=item=>(String(item.descricao_pt||'').length)+(item.nivel?10000:0)+(item.escola?100:0);
  if(!old||score(spell)>score(old))map.set(key,spell);
 });
 return [...map.values()].sort((a,b)=>(Number(a.circulo)||0)-(Number(b.circulo)||0)||String(a.nome_pt||'').localeCompare(String(b.nome_pt||''),'pt-BR'));
}
function availableWizardSpells(){spellCatalog=uniqueSpellCatalog(spellCatalog);
 const intelligence=Number(result().abilities.INT.final||0),prohibited=new Set(wizardFeatures.prohibited||[]);
 return spellCatalog.filter(spell=>{
  const circle=Number(spell.circulo);if(!Number.isInteger(circle)||circle<0||circle>1||intelligence<10+circle)return false;
  const school=spellSchoolId(spell);
  return school==='universal'||(school!==null&&!prohibited.has(school));
 });
}
function requiredFirstLevelSpells(){const intelligence=Number(result().abilities.INT.final||0);return intelligence<11?0:3+Math.max(0,Number(result().abilities.INT.modifier||0));}
function pruneSpellbookSelections(){const allowed=new Set(availableWizardSpells().filter(spell=>Number(spell.circulo)===1).map(spell=>spell.id));spellbookSelections=spellbookSelections.filter(id=>allowed.has(id));}
function selectedFirstLevelSpells(){const allowed=new Set(availableWizardSpells().filter(x=>Number(x.circulo)===1).map(x=>x.id));return spellbookSelections.filter(id=>allowed.has(id));}
function spellMasteryRecords(){return featSelections.filter(selection=>String(selection&&selection.id||'')==='srd35_feat_spell_mastery');}
function spellMasterySpellIds(selection){return String(selection&&selection.parameter||'').split(/[,;\n]/).map(value=>value.trim()).filter(Boolean);}
function pruneSpellMasterySelections(){
 const available=availableWizardSpells(),selected=new Set(selectedFirstLevelSpells());
 const known=new Set(available.filter(spell=>Number(spell.circulo)===0||selected.has(String(spell.id))).map(spell=>String(spell.id)));
 let changed=false;
 spellMasteryRecords().forEach(selection=>{
  const oldIds=spellMasterySpellIds(selection),next=oldIds.filter(id=>known.has(id));
  if(next.length!==oldIds.length){selection.parameter=next.join(',');changed=true;}
 });
 return changed;
}
function spellMasteryValidationErrors(){
 const records=spellMasteryRecords();if(!records.length)return [];
 const required=Math.max(0,Math.floor(Number(result().abilities.INT.modifier)||0));
 const available=availableWizardSpells(),selected=new Set(selectedFirstLevelSpells());
 const known=new Set(available.filter(spell=>Number(spell.circulo)===0||selected.has(String(spell.id))).map(spell=>String(spell.id)));
 return records.flatMap((selection,index)=>{
  const ids=spellMasterySpellIds(selection),errors=[];
  if(ids.length!==required)errors.push('Escolha exatamente '+required+' magia(s) conhecida(s) para a ocorrência '+(index+1)+' de Maestria em Magia (atualmente '+ids.length+').');
  if(new Set(ids).size!==ids.length)errors.push('Não repita a mesma magia na mesma escolha de Maestria em Magia.');
  if(ids.some(id=>!known.has(id)))errors.push('Maestria em Magia só pode incluir truques ou magias de 1º círculo já registrados no grimório.');
  return errors;
 });
}
function spellbookIsValid(){return selectedFirstLevelSpells().length===requiredFirstLevelSpells()&&spellMasteryValidationErrors().length===0;}
function passiveFeatModifier(stat){
 const totals={};
 featSelections.forEach(selection=>{
  const feat=featCatalog.find(item=>String(item.id)===String(selection.id));if(!feat)return;
  const mechanics=feat.mechanics||{};
  if(!['ready','implemented'].includes(String(mechanics.engine_status||''))||!mechanics.activation||mechanics.activation.mode!=='passive')return;
  const effects=mechanics.resolution&&Array.isArray(mechanics.resolution.effects)?mechanics.resolution.effects:[];
  effects.forEach(effect=>{
   if(!effect||effect.kind!=='modifier'||String(effect.stat||'')!==String(stat)||effect.conditions&&effect.conditions.length)return;
   let value=Number(effect.value);if(!Number.isFinite(value))return;
   if(Array.isArray(effect.rank_thresholds)&&effect.rank_thresholds.length){const rankCount=Number(skillRankForRequirement(skill.id)||0);effect.rank_thresholds.forEach(threshold=>{const minimum=Number(threshold&&threshold.minimum_ranks),candidate=Number(threshold&&threshold.value);if(Number.isFinite(minimum)&&rankCount>=minimum&&Number.isFinite(candidate))value=candidate;});}
   const type=String(effect.bonus_type||'untyped');
   if(!totals[type])totals[type]={sum:0,max:-Infinity};
   totals[type].sum+=value;totals[type].max=Math.max(totals[type].max,value);
  });
 });
 return Object.keys(totals).reduce((sum,type)=>sum+(['untyped','dodge','circumstance'].includes(type)?totals[type].sum:totals[type].max),0);
}
function wizardFeatProficiencies(){
 const proficiencies={armas:['Clava','Adaga','Besta leve','Besta pesada','Bordão'],armaduras:[],escudos:[]};
 const add=(list,value)=>{const text=String(value||'').trim();if(text&&!list.some(item=>normalizeSkillName(item)===normalizeSkillName(text)))list.push(text);};
 featSelections.forEach(selection=>{
  const id=String(selection&&selection.id||''),parameter=String(selection&&selection.parameter||'').trim();
  if(id==='srd35_feat_simple_weapon_proficiency')add(proficiencies.armas,'Armas simples');
  if(id==='srd35_feat_martial_weapon_proficiency'&&parameter)add(proficiencies.armas,parameter);
  if(id==='srd35_feat_exotic_weapon_proficiency'&&parameter)add(proficiencies.armas,parameter);
  if(id==='srd35_feat_armor_proficiency_light')add(proficiencies.armaduras,'Armaduras leves');
  if(id==='srd35_feat_armor_proficiency_medium'){add(proficiencies.armaduras,'Armaduras leves');add(proficiencies.armaduras,'Armaduras médias');}
  if(id==='srd35_feat_armor_proficiency_heavy'){add(proficiencies.armaduras,'Armaduras leves');add(proficiencies.armaduras,'Armaduras médias');add(proficiencies.armaduras,'Armaduras pesadas');}
  if(id==='srd35_feat_shield_proficiency')add(proficiencies.escudos,'Escudos');
  if(id==='srd35_feat_tower_shield_proficiency'){add(proficiencies.escudos,'Escudos');add(proficiencies.escudos,'Escudo de corpo');}
 });
 return proficiencies;
}
function racialSaveBonus(kind){return window.DND35RaceRules?window.DND35RaceRules.save(race,kind,''):0;}
function skillEffectTargetKey(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');}
function passiveFeatSkillBonus(skill){
 const totals={};
 featSelections.forEach(selection=>{
  const feat=featCatalog.find(item=>String(item.id)===String(selection.id));if(!feat)return;
  if(normalizeSkillName(feat.nome_pt)==='prontidao')return;
  const mechanics=feat.mechanics||{};
  if(!['ready','implemented'].includes(String(mechanics.engine_status||''))||!mechanics.activation||mechanics.activation.mode!=='passive')return;
  const effects=mechanics.resolution&&Array.isArray(mechanics.resolution.effects)?mechanics.resolution.effects:[];
  effects.forEach(effect=>{
   if(!effect||effect.kind!=='modifier'||!String(effect.stat||effect.stat_template||'').startsWith('skill:')||effect.conditions&&effect.conditions.length)return;
   let target=String(effect.stat||'');
   if(effect.stat_template){const parameter=String(selection.parameter||'').trim();if(!parameter)return;target=String(effect.stat_template).replace('{parameter}',parameter);}
   const key=skillEffectTargetKey(target.slice(6));
   if(!key)return;
   const targetAlias=key.replace(/^srd35_skill_/,''),candidates=[skill.id,skill.nome,skill.key,skill.slug].map(skillEffectTargetKey),matches=candidates.some(candidate=>candidate===key||candidate.replace(/^srd35_skill_/,'')===targetAlias);
   if(!matches)return;
   let value=Number(effect.value);if(!Number.isFinite(value))return;
   if(Array.isArray(effect.rank_thresholds)&&effect.rank_thresholds.length){const rankCount=Number(skillRankForRequirement(skill.id)||0);effect.rank_thresholds.forEach(threshold=>{const minimum=Number(threshold&&threshold.minimum_ranks),candidate=Number(threshold&&threshold.value);if(Number.isFinite(minimum)&&rankCount>=minimum&&Number.isFinite(candidate))value=candidate;});}
   const type=String(effect.bonus_type||'untyped');
   if(!totals[type])totals[type]={sum:0,max:-Infinity};
   totals[type].sum+=value;totals[type].max=Math.max(totals[type].max,value);
  });
 });
 return Object.keys(totals).reduce((sum,type)=>sum+(['untyped','dodge','circumstance'].includes(type)?totals[type].sum:totals[type].max),0);
}
function skillBreakdown(skill){
 const ability=result().abilities[skill.atributo];
 const rank=Number(skillRanks[skill.id]||0);
 const attribute=ability?ability.modifier:0;
 const racial=racialSkillBonus(skill);
 const sizeBonus=normalizeSkillName(skill.nome)==='esconder-se'?rules.sizeEffects(race.tamanho).hide:0;
 // A ficha inicial é de 1º nível: o máximo é 4 graduações, abaixo do limiar de 5 para sinergia.
 // A ficha salva calcula as sinergias quando o personagem alcançar esse limiar.
 const talents=alertnessSkillBonus(skill)+passiveFeatSkillBonus(skill),synergy=0,equipment=0,other=familiarSkillBonus(skill);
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
  racialSkillContextNotes(skill).forEach(note=>{const context=document.createElement('small');context.className='skill-context-note';context.textContent='+'+note.bonus+' racial '+note.condition;nameCell.append(context);});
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
 const grid=document.getElementById('skills-grid');renderSkillTable(allAllocatableSkills(),grid,true);renderWizardLanguages();
 els.continue.disabled=used!==skillBudget||!wizardLanguagesAreValid();els.continue.textContent=used!==skillBudget?'Distribua os pontos':(!wizardLanguagesAreValid()?'Confirme os idiomas':'Confirmar perícias');
}
function addSkillSpecialization(kind){const input=document.getElementById(kind==='oficio'?'craft-specialization-input':'profession-specialization-input');const value=String(input.value||'').trim();if(!value)return;const list=skillSpecializations[kind]||[];if(list.some(x=>normalizeSkillName(x)===normalizeSkillName(value))){showError('Essa especialização já foi adicionada.');return;}skillSpecializations[kind]=list.concat(value);skillSpecializationOrder.push(specializationOrderKey(kind,value));input.value='';clearError();saveDraft();renderSkills();}
function showSkillsStage(){stage='skills';skillsConfirmed=false;els.identityStage.hidden=true;els.attributeStage.hidden=true;els.reviewStage.hidden=true;els.wizardStage.hidden=true;els.talentsStage.hidden=true;els.skillsStage.hidden=false;document.getElementById('budget-box').hidden=false;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.title.textContent='Perícias';els.description.textContent='Distribua os pontos de perícia do seu Mago. Todas as perícias permanecem visíveis para consulta e escolha.';setProgress('skills','Escolha as perícias do seu personagem','Distribua os pontos disponíveis entre as perícias. Atributos e bônus raciais entram no total de cada uma.');renderSkills();saveDraft();}
function confirmSkills(){const used=skillPointsSpent();if(used!==skillBudgetTotal()){showError('Distribua todos os pontos de perícia antes de avançar.');return;}if(!wizardLanguagesAreValid()){showError('Confirme todos os idiomas adicionais exigidos pela Inteligência antes de avançar.');return;}clearError();skillsConfirmed=true;saveDraft();showTalentsStage();}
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
function featParameterPrerequisiteErrors(req,parameter,selections){
 const errors=[],chosen=Array.isArray(selections)?selections:[];
 const schoolLabels={abjuration:'Abjuração',conjuration:'Conjuração',divination:'Adivinhação',enchantment:'Encantamento',evocation:'Evocação',illusion:'Ilusão',necromancy:'Necromancia',transmutation:'Transmutação'};
 const display=value=>schoolLabels[featParameterKey(value)]||String(value||'').trim();
 const catalog=typeof featCatalog!=='undefined'&&Array.isArray(featCatalog)?featCatalog:[];
 const featName=id=>{const found=catalog.find(item=>item.id===id);return found?found.nome_pt:String(id||'').replace(/_/g,' ');};
 if(req&&req.feat_parameters&&typeof req.feat_parameters==='object')Object.entries(req.feat_parameters).forEach(([id,required])=>{
  const valid=chosen.some(item=>item&&item.id===id&&featParameterKey(item.parameter||item.parametro)===featParameterKey(required));
  if(!valid)errors.push('Escolha '+featName(id)+' com a opção '+display(required)+'.');
 });
 if(req&&Array.isArray(req.feat_parameter_matches))req.feat_parameter_matches.forEach(id=>{
  const valid=chosen.some(item=>item&&item.id===id&&featParameterKey(item.parameter||item.parametro)===featParameterKey(parameter));
  if(!valid)errors.push('Escolha '+featName(id)+' com a mesma opção deste talento.');
 });
 return errors;
}
function weaponProficiencyRequirementMissing(value){
 const key=featParameterKey(value),classKey=klass&&klass.class_key;
 if(!key)return 'Escolha a arma exigida pelo talento.';
 if(['ataque desarmado','unarmed strike','agarrar','grapple'].includes(key))return '';
 if(['raio','ray'].includes(key))return ['bard','cleric','druid','sorcerer','wizard'].includes(classKey)?'':'A opção raio exige capacidade de conjuração.';
 const simpleWeapons=new Set([
  'adaga','adaga de soco','manopla','manopla com cravos','ataque desarmado','unarmed strike',
  'maça leve','light mace','foice','sickle','clava','club','maça pesada','heavy mace',
  'estrela da manha','morningstar','lança curta','shortspear','lança longa','longspear',
  'bordao','quarterstaff','lança','spear','besta pesada','heavy crossbow','besta leve',
  'light crossbow','dardo','dart','azagaia','javelin','funda','sling'
 ].map(featParameterKey));
 const martialWeapons=new Set([
  'machado de arremesso','throwing axe','martelo leve','light hammer','machadinha','handaxe',
  'kukri','picareta leve','light pick','porrete','sap','espada curta','short sword',
  'machado de batalha','battleaxe','mangual','flail','espada longa','longsword',
  'picareta pesada','heavy pick','rapieira','rapier','cimitarra','scimitar','tridente','trident',
  'martelo de guerra','warhammer','falchion','glaive','machado grande','greataxe',
  'clava grande','greatclub','mangual pesado','heavy flail','espadão','greatsword',
  'guisarme','alabarda','halberd','lance','ranseur','gadanho','scythe',
  'arco longo','longbow','arco longo composto','composite longbow',
  'arco curto','shortbow','arco curto composto','composite shortbow'
 ].map(featParameterKey));
 const classWeapons=klass&&klass.dados_tecnicos&&klass.dados_tecnicos.proficiencias&&klass.dados_tecnicos.proficiencias.armas;
 const declared=Array.isArray(classWeapons)?classWeapons.map(featParameterKey):[];
 if(declared.includes(key))return '';
 if(declared.includes('todas as armas simples e marciais')&&(simpleWeapons.has(key)||martialWeapons.has(key)))return '';
 if(declared.includes('armas simples')&&simpleWeapons.has(key))return '';
 const selections=Array.isArray(featSelections)?featSelections:[];
 const granted=selections.some(item=>{
  if(!item||featParameterKey(item.parameter||item.parametro)!==key)return false;
  return item.id==='srd35_feat_martial_weapon_proficiency'||item.id==='srd35_feat_exotic_weapon_proficiency';
 });
 if(granted)return '';
 return 'Proficiência com '+String(value||'a arma escolhida').trim()+' não consta entre as proficiências da classe nem entre os talentos escolhidos.';
}
function featEligibility(feat,parameterValue,ignoredSelection){
 const req=feat.requisitos&&typeof feat.requisitos==='object'?feat.requisitos:{},abilities=result().abilities||{},reasons=[],parameter=String(parameterValue||'').trim(),parameterKey=featParameterKey(parameter);
 if(typeof automaticClassFeatRecords==='function'&&automaticClassFeatRecords().some(record=>record.id===feat.id))reasons.push('Este talento é concedido automaticamente pela classe e não precisa ser escolhido.');
 const abilityFields={for_min:['FOR','Força'],des_min:['DES','Destreza'],con_min:['CON','Constituição'],int_min:['INT','Inteligência'],sab_min:['SAB','Sabedoria'],car_min:['CAR','Carisma']};
 Object.entries(abilityFields).forEach(([field,entry])=>{const [key,label]=entry;if(Number(req[field]||0)>Number(abilities[key]&&abilities[key].final||0))reasons.push(label+' '+req[field]);});
 const currentBab=klass&&klass.bab_progression==='good'?1:0;if(Number(req.bab_min||0)>currentBab)reasons.push('Bônus Base de Ataque +'+req.bab_min);
 const currentCasterLevel=['bard','cleric','druid','sorcerer','wizard'].includes(klass&&klass.class_key)?1:0;if(Number(req.caster_level_min||0)>currentCasterLevel)reasons.push('Nível de conjurador '+req.caster_level_min);
 if(Number(req.character_level_min||0)>1)reasons.push('Nível de personagem '+req.character_level_min);
 if(req.class_key_required&&req.class_key_required!==klass.class_key)reasons.push('Classe exigida: '+req.class_key_required);
 if(Number(req.class_level_min||0)>1)reasons.push('Nível de classe '+req.class_level_min);
 if(Array.isArray(req.feat_ids))req.feat_ids.forEach(id=>{if(!featSelections.some(item=>item.id===id)&&!(typeof automaticClassFeatRecords==='function'&&automaticClassFeatRecords().some(record=>record.id===id))){const dependency=featCatalog.find(item=>item.id===id);reasons.push(dependency?dependency.nome_pt:'outro talento obrigatório');}});
 featParameterPrerequisiteErrors(req,parameter,featSelections).forEach(reason=>reasons.push(reason));
 if(req.weapon_proficiency_required&&parameter){const missingWeaponProficiency=weaponProficiencyRequirementMissing(parameter);if(missingWeaponProficiency)reasons.push(missingWeaponProficiency);}
 if(req.skill_ranks&&typeof req.skill_ranks==='object'){const labels={cavalgar:'Cavalgar',ride:'Cavalgar',adestrar_animais:'Adestrar Animais','handle animal':'Adestrar Animais',sobrevivencia:'Sobrevivência',survival:'Sobrevivência',identificar_magia:'Identificar Magia',spellcraft:'Identificar Magia',concentracao:'Concentração',concentration:'Concentração'};Object.entries(req.skill_ranks).forEach(([key,minimum])=>{if(skillRankForRequirement(key)<Number(minimum))reasons.push('Graduações em '+(labels[key]||key.replace(/_/g,' '))+' '+minimum);});}
 if(req.special_ability_required){const missingAbility=specialAbilityRequirementMissing(req.special_ability_required);if(missingAbility)reasons.push(missingAbility);}
 
 if(req.dynamic_prerequisites)reasons.push(String(req.dynamic_prerequisites));
 const supported=new Set(['raw','type','audit_status','source_url','source_url_primary','official_catalog_index','bab_min','caster_level_min','character_level_min','class_key_required','class_level_min','for_min','des_min','con_min','int_min','sab_min','car_min','feat_ids','skill_ranks','special_ability_required','weapon_proficiency_required','feat_parameters','feat_parameter_matches','dynamic_prerequisites','parameter_type','repeatable','repeatable_mode','conditional_ability_min']);
 if(Object.keys(req).some(key=>!supported.has(key)))reasons.push('Pré-requisito não interpretado automaticamente');
 const knownConstraint=Object.keys(req).some(key=>!['raw','type','audit_status','source_url','source_url_primary','official_catalog_index','parameter_type','repeatable','repeatable_mode'].includes(key));
 if(req.raw&&String(req.raw).trim()&&String(req.raw).trim().toLowerCase()!=='nenhum.'&&!knownConstraint)reasons.push('Pré-requisito textual precisa de conferência');
 if(req.conditional_ability_min&&parameterValue){const parameterKey=featParameterKey(parameterValue);Object.entries(req.conditional_ability_min).forEach(([key,condition])=>{const params=Array.isArray(condition.parameters)?condition.parameters.map(featParameterKey):[];if(params.includes(parameterKey)&&Number(abilities[key]&&abilities[key].final||0)<Number(condition.minimum||0))reasons.push((key==='FOR'?'Força':key)+' '+condition.minimum+' para '+parameterValue);});}
 featParameterTypeErrors(req,parameter,abilities).forEach(reason=>reasons.push(reason));
 const priorSelections=featSelections.filter(item=>item.id===feat.id&&item!==ignoredSelection);if(priorSelections.length&&!req.repeatable)reasons.push('Este talento já foi escolhido.');if(priorSelections.length&&req.repeatable_mode==='different_parameter'&&parameter&&priorSelections.some(item=>featParameterKey(item.parameter)===featParameterKey(parameter)))reasons.push('Este talento já foi escolhido com essa opção.');return {eligible:reasons.length===0,reasons};
}
function selectedFeatEligibilityErrors(){
  return featSelections.flatMap(selection=>{
   const feat=featCatalog.find(item=>item.id===selection.id);
   if(!feat)return [{selection,feat:null,reasons:['Talento não encontrado no catálogo carregado.']}];
   const status=featEligibility(feat,selection.parameter||'',selection);
   return status.eligible?[]:[{selection,feat,reasons:status.reasons}];
  });
 }
 function automaticClassFeatRecords(){
 return klass&&klass.class_key==='wizard'?[{id:'srd35_feat_scribe_scroll',parametro:null,origem:'talento concedido automaticamente pela classe'}]:[];
}
function featTextSections(raw){
 const text=String(raw||'')
  .replace(/\\r\n?/g,'\n').replace(/\n/g,'\n').replace(/\\t/g,' ')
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
 const req=feat&&feat.requisitos&&typeof feat.requisitos==='object'?feat.requisitos:{};
 const sections=featTextSections(feat&&feat.descricao_pt);
 const source=sections.find(section=>/^pré-requisitos?$/i.test(section.label));
 const sourceText=String(source&&source.text||'').trim();
 if(sourceText&&!/^(?:nenhum|não há pré-requisitos?)(?:\.)?$/i.test(sourceText))return sourceText;
 const parts=[],abilityLabels={for_min:'Força',des_min:'Destreza',con_min:'Constituição',int_min:'Inteligência',sab_min:'Sabedoria',car_min:'Carisma'};
 const classLabels={barbarian:'Bárbaro',bard:'Bardo',cleric:'Clérigo',druid:'Druida',fighter:'Guerreiro',monk:'Monge',paladin:'Paladino',ranger:'Patrulheiro',rogue:'Ladino',sorcerer:'Feiticeiro',wizard:'Mago'};
 const schoolLabels={abjuration:'Abjuração',conjuration:'Conjuração',divination:'Adivinhação',enchantment:'Encantamento',evocation:'Evocação',illusion:'Ilusão',necromancy:'Necromancia',transmutation:'Transmutação'};
 const parameterMatches=new Set(Array.isArray(req.feat_parameter_matches)?req.feat_parameter_matches:[]);
 const fixedParameters=req.feat_parameters&&typeof req.feat_parameters==='object'?req.feat_parameters:{};
 const parameterMatchLabel=()=>{
  if(req.parameter_type==='spell_school')return 'mesma escola escolhida';
  if(['weapon','weapon_martial','weapon_exotic'].includes(req.parameter_type))return 'mesma arma escolhida';
  if(req.parameter_type==='crossbow')return 'mesmo tipo de besta escolhido';
  return 'mesma opção escolhida';
 };
 const featName=id=>{const found=featCatalog.find(item=>item.id===id);return found?found.nome_pt:String(id||'').replace(/_/g,' ');};
 const formatParameter=value=>schoolLabels[featParameterKey(value)]||String(value||'').trim();
 Object.entries(abilityLabels).forEach(([key,label])=>{if(Number(req[key]||0)>0)parts.push(label+' '+req[key]);});
 if(Number(req.bab_min||0)>0)parts.push('Bônus Base de Ataque +'+req.bab_min);
 if(Number(req.caster_level_min||0)>0)parts.push('Nível de conjurador '+req.caster_level_min);
 if(Number(req.character_level_min||0)>0)parts.push('Nível de personagem '+req.character_level_min);
 if(req.class_key_required)parts.push('Classe: '+(classLabels[req.class_key_required]||req.class_key_required));
 if(Number(req.class_level_min||0)>0)parts.push('Nível de classe '+req.class_level_min);
 const listedFeatIds=new Set();
 (Array.isArray(req.feat_ids)?req.feat_ids:[]).forEach(id=>{
  if(listedFeatIds.has(id))return;
  listedFeatIds.add(id);
  let detail='';
  if(Object.prototype.hasOwnProperty.call(fixedParameters,id))detail=' ('+formatParameter(fixedParameters[id])+')';
  else if(parameterMatches.has(id))detail=' ('+parameterMatchLabel()+')';
  parts.push(featName(id)+detail);
 });
 Object.entries(fixedParameters).forEach(([id,value])=>{if(!listedFeatIds.has(id))parts.push(featName(id)+' ('+formatParameter(value)+')');});
 parameterMatches.forEach(id=>{if(!listedFeatIds.has(id))parts.push(featName(id)+' ('+parameterMatchLabel()+')');});
 if(req.skill_ranks&&typeof req.skill_ranks==='object')Object.entries(req.skill_ranks).forEach(([key,rank])=>{
  const skill=visibleSkillCatalog().find(item=>normalizeSkillName(item.nome)===normalizeSkillName(key)||normalizeSkillName(item.id)===normalizeSkillName(key));
  parts.push((skill?skill.nome:key.replace(/_/g,' '))+' '+rank+' graduação(ões)');
 });
 if(req.special_ability_required)parts.push(specialAbilityRequirementLabel(req.special_ability_required));
 if(req.weapon_proficiency_required)parts.push(req.parameter_type==='crossbow'?'Proficiência com o tipo de besta escolhido':'Proficiência com a arma escolhida');
 if(req.dynamic_prerequisites)parts.push(String(req.dynamic_prerequisites));
 if(req.conditional_ability_min&&typeof req.conditional_ability_min==='object')Object.entries(req.conditional_ability_min).forEach(([key,condition])=>{
  const label=abilityLabels[key.toLowerCase()+'_min']||({FOR:'Força',DES:'Destreza',CON:'Constituição',INT:'Inteligência',SAB:'Sabedoria',CAR:'Carisma'}[key]||key);
  const targets=Array.isArray(condition.parameters)?condition.parameters.map(value=>({'bastard sword':'espada bastarda','dwarven waraxe':'machado de guerra anão'}[featParameterKey(value)]||value)):[];
  parts.push(label+' '+condition.minimum+(targets.length?' para '+targets.join(' e '):''));
 });
 if(parts.length)return [...new Set(parts)].join('; ');
 const raw=String(req.raw||'').trim();
 if(!raw||/^(?:nenhum|none)(?:\.)?$/i.test(raw))return '';
 return raw.replace(/Base attack bonus/gi,'Bônus Base de Ataque').replace(/\bStr\b/gi,'Força').replace(/\bDex\b/gi,'Destreza').replace(/\bInt\b/gi,'Inteligência').replace(/\bWis\b/gi,'Sabedoria').replace(/\bCha\b/gi,'Carisma');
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
  const existingSelections=featSelections.map((item,index)=>({item,index})).filter(entry=>entry.item.id===feat.id),repeatable=Boolean(feat.requisitos&&feat.requisitos.repeatable),chosen=existingSelections.length>0,eligibility=featEligibility(feat),invalidSelections=existingSelections.filter(entry=>!featEligibility(feat,entry.item.parameter||'',entry.item).eligible),card=document.createElement('article');card.className='feat-card'+(chosen?' is-selected':'')+(!eligibility.eligible&&!chosen?' is-locked':'')+(invalidSelections.length?' is-invalid':'');card.tabIndex=0;card.setAttribute('role','group');card.setAttribute('aria-label','Ver detalhes de '+feat.nome_pt);
  const head=document.createElement('div');head.className='feat-card-head';const title=document.createElement('h3');title.textContent=feat.nome_pt;const status=document.createElement('span');status.className='feat-status '+(chosen?'selected':eligibility.eligible?'available':'locked');status.textContent=chosen?(repeatable?'Escolhido '+existingSelections.length+'x':'Escolhido'):eligibility.eligible?'Disponível':'Bloqueado';head.append(title,status);card.append(head);
  const requirementSummary=featRequirementSummary(feat);if(requirementSummary){const req=document.createElement('p');req.className='feat-card-prereq';const reqLabel=document.createElement('strong');reqLabel.textContent='Pré-requisito';req.append(reqLabel,document.createTextNode(requirementSummary));card.append(req);}if(invalidSelections.length){const warning=document.createElement('p');warning.className='feat-card-prereq feat-card-invalid-reason';warning.textContent=invalidSelections.map(entry=>featEligibility(feat,entry.item.parameter||'',entry.item).reasons.join(' · ')).join(' | ');card.append(warning);}
  const benefit=document.createElement('p');benefit.className='feat-card-benefit';const benefitLabel=document.createElement('strong');benefitLabel.textContent='Benefício';benefit.append(benefitLabel,document.createTextNode(featBenefitSummary(feat)));card.append(benefit);
  const parameterExisting=existingSelections[0]&&existingSelections[0].item;
  let parameterInput=null;
  if(feat.exige_parametro){const label=document.createElement('label');label.className='feat-parameter-label';label.textContent='Escolha '+featParameterLabel(feat.requisitos&&feat.requisitos.parameter_type)+':';parameterInput=document.createElement('input');parameterInput.type='text';parameterInput.maxLength=60;parameterInput.className='feat-parameter-input';parameterInput.placeholder='Informe sua escolha';parameterInput.value=repeatable?'':parameterExisting?parameterExisting.parameter:'';parameterInput.addEventListener('click',event=>event.stopPropagation());parameterInput.addEventListener('keydown',event=>event.stopPropagation());label.append(parameterInput);card.append(label);}
  if(existingSelections.length){const list=document.createElement('div');list.className='feat-selected-choices';list.style.display='flex';list.style.flexWrap='wrap';list.style.gap='6px';list.style.margin='8px 0';existingSelections.forEach(({item,index},choiceIndex)=>{const chip=document.createElement('div');chip.className='feat-selected-choice';chip.style.display='inline-flex';chip.style.alignItems='center';chip.style.gap='6px';chip.style.padding='4px 8px';chip.style.border='1px solid var(--border,#777)';chip.style.borderRadius='999px';const value=document.createElement('span');value.textContent=item.parameter||('Escolha '+(choiceIndex+1));const remove=document.createElement('button');remove.type='button';remove.className='feat-chip-remove';remove.textContent='Remover';remove.addEventListener('click',event=>{event.stopPropagation();featSelections=featSelections.filter((_,i)=>i!==index);saveDraft();renderTalents();});chip.append(value,remove);list.append(chip);});card.append(list);}
  const action=document.createElement('button');action.type='button';action.className='feat-select-button';
  const updateTalentChoiceState=()=>{
   const chosenParameter=parameterInput?parameterInput.value.trim():'';
   const validation=featEligibility(feat,chosenParameter);
   const parameterPending=Boolean(feat.exige_parametro)&&!chosenParameter;
   const canRemove=chosen&&!repeatable;
   const canAdd=validation.eligible&&!parameterPending&&featSelections.length<slots;
   action.disabled=canRemove?false:!canAdd;
   action.textContent=canRemove?'Remover seleção':chosen&&repeatable?(parameterPending?'Defina a opção':'Adicionar outra escolha'):(parameterPending?'Defina a opção':canAdd?'Escolher talento':'Indisponível');
   if(!chosen){
    status.textContent=parameterPending&&featEligibility(feat,'').eligible?'Defina a opção':validation.eligible?'Disponível':'Bloqueado';
    status.className='feat-status '+(validation.eligible?'available':'locked');
    card.classList.toggle('is-locked',!canAdd);
   }
   if(parameterInput)parameterInput.setAttribute('aria-invalid',chosenParameter&&!validation.eligible?'true':'false');
  };
  action.addEventListener('click',event=>{
   event.stopPropagation();
   if(chosen&&!repeatable){featSelections=featSelections.filter(item=>item.id!==feat.id);}
   else{
    if(featSelections.length>=slots){showError('Você já escolheu todos os talentos disponíveis.');return;}
    const parameter=parameterInput?parameterInput.value.trim():'';
    if(feat.exige_parametro&&!parameter){showError('Informe a opção exigida por este talento.');return;}
    const parameterStatus=featEligibility(feat,parameter);
    if(!parameterStatus.eligible){showError(parameterStatus.reasons.join(' · '));updateTalentChoiceState();return;}
    featSelections.push({id:feat.id,parameter});
   }
   clearError();saveDraft();renderTalents();
  });
  if(parameterInput)parameterInput.addEventListener('input',updateTalentChoiceState);
  card.append(action);
  updateTalentChoiceState();
  card.addEventListener('click',()=>openFeatDetail(feat));card.addEventListener('keydown',event=>{if(event.target===card&&(event.key==='Enter'||event.key===' ')){event.preventDefault();openFeatDetail(feat);}});
  els.talentsGrid.append(card);
 });
 els.continue.disabled=featSelections.length!==slots;
 els.continue.textContent=featSelections.length===slots?'Confirmar talentos':'Escolha '+(slots-featSelections.length)+' talento(s)';
}
function showTalentsStage(){stage='talents';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.wizardStage.hidden=true;els.reviewStage.hidden=true;els.talentsStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar às perícias';els.title.textContent='Talentos';els.description.textContent='Escolha os talentos permitidos pelas regras para seu personagem de 1º nível.';setProgress('talents','Escolha os talentos do seu personagem','Os talentos disponíveis são verificados pelos atributos, nível, perícias e pré-requisitos já preenchidos.');renderTalents();saveDraft();}
function confirmTalents(){if(featSelections.length!==featSlotCount()){showError('Escolha todos os talentos disponíveis antes de avançar.');return;}const invalid=selectedFeatEligibilityErrors();if(invalid.length){showError(invalid.map(item=>(item.feat?item.feat.nome_pt:'Talento')+': '+item.reasons.join(' · ')).join(' | '));renderTalents();return;}clearError();saveDraft();showWizardFeaturesStage();}

const WIZARD_RACE_LANGUAGES={
 humano:{automatic:['Comum'],bonus:null},
 anao:{automatic:['Comum','Anão'],bonus:['Gigante','Gnômico','Goblin','Orc','Terrano','Subcomum']},
 elfo:{automatic:['Comum','Élfico'],bonus:['Dracônico','Gnoll','Gnômico','Goblin','Orc','Silvestre']},
 gnomo:{automatic:['Comum','Gnômico'],bonus:['Dracônico','Anão','Élfico','Gigante','Goblin','Orc']},
 halfling:{automatic:['Comum','Halfling'],bonus:['Anão','Élfico','Gnômico','Goblin','Orc']},
 'meio-elfo':{automatic:['Comum','Élfico'],bonus:null},
 'meio-orc':{automatic:['Comum','Orc'],bonus:['Dracônico','Gigante','Gnoll','Goblin','Abissal']}
};
function wizardLanguageRules(raceRecord,catalog,intModifier){
 const rule=WIZARD_RACE_LANGUAGES[String(raceRecord&&raceRecord.id||'')]||{automatic:[],bonus:[]};
 const available=(Array.isArray(catalog)?catalog:[]).filter(item=>item&&!item.is_secret).map(item=>String(item.nome||'').trim()).filter(Boolean);
 const canonical=name=>available.find(value=>normalizeSkillName(value)===normalizeSkillName(name))||String(name||'').trim();
 const automatic=Array.from(new Set(rule.automatic.map(canonical).filter(Boolean)));
 let options=rule.bonus===null?available.slice():available.filter(name=>rule.bonus.some(value=>normalizeSkillName(value)===normalizeSkillName(name)));
 const draconic=available.find(name=>normalizeSkillName(name)==='draconico');
 if(draconic&&!options.some(name=>normalizeSkillName(name)==='draconico'))options.push(draconic);
 options=Array.from(new Set(options)).filter(name=>!automatic.some(value=>normalizeSkillName(value)===normalizeSkillName(name)));
 return {automatic,options,count:Math.max(0,Math.floor(Number(intModifier)||0))};
}
function wizardLanguagesAreValid(){
 const rules=wizardLanguageRules(race,languageCatalog,result().abilities.INT.modifier);
 return selectedBonusLanguages.length===rules.count&&new Set(selectedBonusLanguages.map(normalizeSkillName)).size===selectedBonusLanguages.length&&selectedBonusLanguages.every(name=>rules.options.some(option=>normalizeSkillName(option)===normalizeSkillName(name)));
}
function wizardLanguagePayload(){
 const rules=wizardLanguageRules(race,languageCatalog,result().abilities.INT.modifier);
 return {automaticos:rules.automatic.slice(),bonus_inteligencia:selectedBonusLanguages.slice(),comprados_falar_idioma:[]};
}
function renderWizardLanguages(){
 const root=document.getElementById('wizard-languages');if(!root)return;
 const rules=wizardLanguageRules(race,languageCatalog,result().abilities.INT.modifier);
 root.replaceChildren();
 const heading=document.createElement('div');heading.className='wizard-language-heading';
 const title=document.createElement('h3');title.textContent='Idiomas';const intro=document.createElement('p');intro.textContent='Os idiomas raciais são automáticos. Confirme cada idioma adicional individualmente, conforme seu modificador de Inteligência.';heading.append(title,intro);root.append(heading);
 const automatic=document.createElement('div');automatic.className='wizard-language-automatic';
 const automaticLabel=document.createElement('strong');automaticLabel.textContent='Idiomas automáticos';const automaticValue=document.createElement('span');automaticValue.textContent=rules.automatic.join(' · ')||'Nenhum';automatic.append(automaticLabel,automaticValue);root.append(automatic);
 const slots=document.createElement('div');slots.className='wizard-language-slots';
 for(let i=0;i<selectedBonusLanguages.length;i++){
  const slot=document.createElement('div');slot.className='wizard-language-slot is-filled';
  const label=document.createElement('span');label.textContent='Idioma adicional '+(i+1);
  const value=document.createElement('strong');value.textContent=selectedBonusLanguages[i];
  const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='Alterar';remove.addEventListener('click',()=>{selectedBonusLanguages=selectedBonusLanguages.slice(0,i);saveDraft();renderWizardLanguages();renderSkills();});
  slot.append(label,value,remove);slots.append(slot);
 }
 if(selectedBonusLanguages.length<rules.count){
  const index=selectedBonusLanguages.length,slot=document.createElement('div');slot.className='wizard-language-slot is-current';
  const label=document.createElement('label');label.textContent='Escolha o idioma '+(index+1)+' de '+rules.count;
  const select=document.createElement('select');select.id='wizard-language-select';
  const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Selecione um idioma';select.append(placeholder);
  rules.options.filter(name=>!selectedBonusLanguages.some(value=>normalizeSkillName(value)===normalizeSkillName(name))).forEach(name=>{const option=document.createElement('option');option.value=name;option.textContent=name;select.append(option);});
  const confirm=document.createElement('button');confirm.type='button';confirm.className='primary wizard-language-confirm';confirm.textContent='Confirmar idioma';confirm.disabled=!rules.options.length;
  confirm.addEventListener('click',()=>{if(!select.value)return;selectedBonusLanguages.push(select.value);saveDraft();renderWizardLanguages();renderSkills();});
  slot.append(label,select,confirm);slots.append(slot);
 }
 root.append(slots);
 const status=document.createElement('p');status.className='wizard-language-status';status.textContent=selectedBonusLanguages.length>rules.count?'Remova '+(selectedBonusLanguages.length-rules.count)+' idioma(s) excedente(s).':(selectedBonusLanguages.length===rules.count?'Todos os idiomas adicionais foram confirmados.':(rules.count-selectedBonusLanguages.length)+' escolha(s) de idioma restante(s).');root.append(status);
 if(!languageCatalog.length){const warning=document.createElement('p');warning.className='wizard-language-warning';warning.textContent='O catálogo oficial de idiomas não foi carregado. Não é possível concluir a seleção com segurança.';root.append(warning);}
}

const WIZARD_SCHOOLS=[
{id:'abjuration',name:'Abjuração',icon:'🛡️',summary:'Magias de proteção, defesa, barreiras e neutralização de efeitos.',briefing:'A Abjuração reúne magias que protegem, afastam ou anulam ameaças. Seus efeitos criam defesas, dissipam magia, selam passagens e protegem criaturas ou áreas. É uma especialização voltada à prevenção e à neutralização de perigos.',examples:'Proteções mágicas, dissipar magia, resistência a energia e círculos de proteção.'},
{id:'conjuration',name:'Conjuração',icon:'🌀',summary:'Magias que trazem criaturas, objetos e energia, ou transportam seres.',briefing:'A Conjuração permite trazer criaturas e objetos até o conjurador, criar matéria ou energia, curar em determinadas linhas de magia e transportar criaturas entre lugares. Suas magias são divididas em categorias como convocação, criação, cura, chamado e teletransporte.',examples:'Invocar criaturas, névoas, criação de objetos e teletransporte.'},
{id:'divination',name:'Adivinhação',icon:'🔮',summary:'Magias de percepção, conhecimento, revelação e previsão.',briefing:'A Adivinhação revela informações que normalmente permaneceriam ocultas. Suas magias permitem detectar presenças, observar lugares distantes, compreender idiomas, descobrir propriedades e obter pistas sobre acontecimentos. Um especialista em Adivinhação precisa proibir somente uma outra escola, em vez de duas.',examples:'Detectar magia, identificar, ver o invisível e localizar criaturas.'},
{id:'enchantment',name:'Encantamento',icon:'💗',summary:'Magias que influenciam a mente, emoções, atitudes e comportamento.',briefing:'O Encantamento afeta a mente de outras criaturas. Suas magias podem influenciar atitudes, impor ordens, fascinar, enfraquecer a vontade ou controlar o comportamento. Muitas delas dependem de efeitos mentais e podem não afetar criaturas imunes a esse tipo de influência.',examples:'Enfeitiçar pessoas, sono, heroísmo e dominar pessoa.'},
{id:'evocation',name:'Evocação',icon:'⚡',summary:'Magias que manipulam energia e produzem efeitos poderosos e diretos.',briefing:'A Evocação canaliza energia para produzir efeitos imediatos e intensos. Pode criar explosões, raios, campos de força e manifestações elementais. É uma escola frequentemente associada a dano direto, mas também inclui efeitos de força e outras manifestações energéticas.',examples:'Mísseis mágicos, mãos flamejantes, relâmpagos e muralhas de energia.'},
{id:'illusion',name:'Ilusão',icon:'🌙',summary:'Magias que alteram percepção, aparência, sons e sensações.',briefing:'A Ilusão cria imagens, sons e sensações falsas, altera a percepção ou oculta a realidade. Algumas ilusões enganam os sentidos; outras criam manifestações parcialmente reais ou escondem criaturas e objetos. A interação e a observação cuidadosa podem revelar certas ilusões.',examples:'Imagem silenciosa, invisibilidade, disfarce e padrão hipnótico.'},
{id:'necromancy',name:'Necromancia',icon:'☠️',summary:'Magias relacionadas à força vital, morte, energia negativa e não mortos.',briefing:'A Necromancia manipula a força vital e a energia associada à vida e à morte. Suas magias podem enfraquecer criaturas, causar efeitos ligados à morte, controlar ou criar mortos-vivos e manipular energia negativa. Nem toda magia da escola cria mortos-vivos; seus efeitos abrangem diferentes aspectos da vida e da morte.',examples:'Raio de enfraquecimento, toque do carniçal, animar mortos e proteção contra a morte.'},
{id:'transmutation',name:'Transmutação',icon:'🔄',summary:'Magias que transformam propriedades, formas e capacidades de criaturas e objetos.',briefing:'A Transmutação altera as propriedades físicas de criaturas, objetos e matéria. Pode modificar tamanho, forma, movimento, resistência e capacidades, além de transformar substâncias. É uma escola versátil, capaz de aprimorar aliados ou mudar as condições do ambiente.',examples:'Aumentar pessoa, patas de aranha, voo e velocidade.'}
];
const WIZARD_FAMILIARS=[
{id:'bat',name:'Morcego',icon:'🦇',bonus:'+3 em Ouvir (até 1.609 m)',briefing:'O morcego é um familiar ágil, com sentidos auditivos excepcionais. Concede ao mestre +3 em testes de Ouvir enquanto estiver a até 1.609 m do familiar.'},
{id:'cat',name:'Gato',icon:'🐈',bonus:'+3 em Mover-se Silenciosamente (até 1.609 m)',briefing:'Discreto e silencioso, o gato favorece movimentos furtivos. Concede ao mestre +3 em testes de Mover-se Silenciosamente enquanto estiver a até 1.609 m do familiar.'},
{id:'hawk',name:'Falcão',icon:'🦅',bonus:'+3 em Observar sob luz forte (até 1.609 m)',briefing:'O falcão é atento e possui excelente visão. Concede ao mestre +3 em testes de Observar quando estiver sob luz forte e a até 1.609 m do familiar.'},
{id:'lizard',name:'Lagarto',icon:'🦎',bonus:'+3 em Escalar (até 1.609 m)',briefing:'Pequeno e adaptado a superfícies difíceis, o lagarto auxilia em escaladas. Concede ao mestre +3 em testes de Escalar enquanto estiver a até 1.609 m do familiar.'},
{id:'owl',name:'Coruja',icon:'🦉',bonus:'+3 em Observar nas sombras (até 1.609 m)',briefing:'A coruja é silenciosa e possui visão aguçada em ambientes escuros. Concede ao mestre +3 em testes de Observar quando estiver nas sombras e a até 1.609 m do familiar.'},
{id:'rat',name:'Rato',icon:'🐀',bonus:'+2 em Fortitude (até 1.609 m)',briefing:'Resistente e adaptável, o rato favorece a resistência física. Concede ao mestre +2 em testes de resistência de Fortitude enquanto estiver a até 1.609 m do familiar.'},
{id:'raven',name:'Corvo',icon:'🐦‍⬛',bonus:'+3 em Avaliação (até 1.609 m)',briefing:'Observador e curioso, o corvo é associado à atenção a objetos e detalhes. Concede ao mestre +3 em testes de Avaliação enquanto estiver a até 1.609 m. Um corvo familiar pode falar um idioma, escolhido pelo mestre, como habilidade sobrenatural.'},
{id:'snake_small_viper',name:'Víbora miúda',icon:'🐍',bonus:'+3 em Blefar (até 1.609 m)',briefing:'A víbora miúda é um familiar serpentino, discreto e perigoso. Concede ao mestre +3 em testes de Blefar enquanto estiver a até 1.609 m do familiar.'},
{id:'toad',name:'Sapo',icon:'🐸',bonus:'+3 PV (até 1.609 m)',briefing:'O sapo compartilha sua resistência com o mestre. Concede +3 pontos de vida ao total do mestre enquanto estiver a até 1.609 m do familiar.'},
{id:'weasel',name:'Doninha',icon:'🦡',bonus:'+2 em testes de Reflexos (até 1.609 m)',briefing:'A doninha é rápida e ágil. Concede ao mestre +2 em testes de resistência de Reflexos enquanto estiver a até 1.609 m do familiar.'}
];
function wizardSchool(id){return WIZARD_SCHOOLS.find(item=>item.id===id);}
function wizardFamiliar(id){return WIZARD_FAMILIARS.find(item=>item.id===id);}
function wizardProhibitedCount(){if(!wizardFeatures.specialization)return null;return wizardFeatures.specialization==='divination'?1:wizardFeatures.specialization==='generalist'?0:2;}
function wizardChoiceErrors(){
 const schoolIds=new Set(['generalist',...WIZARD_SCHOOLS.map(item=>item.id)]),familiarIds=new Set(WIZARD_FAMILIARS.map(item=>item.id));
 const specialization=wizardFeatures.specialization,count=wizardProhibitedCount(),prohibited=Array.isArray(wizardFeatures.prohibited)?wizardFeatures.prohibited:[];
 const errors=[];
 if(!schoolIds.has(specialization))errors.push('Escolha uma escola de magia ou Mago generalista.');
 if(count>0){
  if(prohibited.length!==count)errors.push('Escolha exatamente '+count+' escola(s) proibida(s).');
  if(new Set(prohibited).size!==prohibited.length)errors.push('Há escolas proibidas repetidas.');
  if(prohibited.includes('divination'))errors.push('A escola de Adivinhação não pode ser proibida.');
  if(prohibited.includes(specialization))errors.push('A escola de especialização não pode ser proibida.');
  if(prohibited.some(id=>!WIZARD_SCHOOLS.some(item=>item.id===id)))errors.push('Há uma escola proibida inválida.');
 }else if(count===0&&prohibited.length)errors.push('O Mago generalista não possui escolas proibidas.');
 if(wizardFeatures.familiar&&!familiarIds.has(wizardFeatures.familiar))errors.push('A escolha de familiar não é válida.');if(wizardFeatures.familiar==='raven'){const chosen=normalizeSkillName(wizardFeatures.familiarLanguage||'');const permitted=languageCatalog.some(item=>item&&normalizeSkillName(item.nome)===chosen);if(!permitted)errors.push('Escolha um idioma do catálogo para o Corvo familiar.');}
 return errors;
}
function wizardChoiceStatus(){
 const errors=wizardChoiceErrors(),count=wizardProhibitedCount();
 return {valid:errors.length===0,errors,count,school:wizardFeatures.specialization==='generalist'?'Mago generalista':wizardSchool(wizardFeatures.specialization)?.name||'Pendente',familiar:wizardFamiliar(wizardFeatures.familiar)?.name||'A definir durante a campanha',banned:(wizardFeatures.prohibited||[]).map(id=>wizardSchool(id)?.name||id)};
}
function openWizardDetail(kind,item){const modal=document.getElementById('wizard-detail-modal');const title=document.getElementById('wizard-detail-title'),content=document.getElementById('wizard-detail-content'),action=document.getElementById('wizard-detail-select');title.textContent=(item.icon||'✦')+'  '+item.name;action.disabled=false;content.replaceChildren();const p=document.createElement('p');p.textContent=item.briefing;content.append(p);if(kind==='school'&&item.id!=='generalist'){const h=document.createElement('h3');h.textContent='Benefícios da especialização';const b=document.createElement('p');b.textContent='Você recebe um espaço de magia adicional por círculo de magia que consegue conjurar, que deve ser usado para preparar uma magia da escola escolhida. Também recebe +2 em testes de Identificar Magia para aprender magias dessa escola. Para se especializar, deve escolher duas escolas proibidas (ou apenas uma ao escolher Adivinhação).';content.append(h,b);}if(kind==='familiar'){const h=document.createElement('h3');h.textContent='Habilidades compartilhadas por todos os familiares';const b=document.createElement('p');b.textContent='O bônus próprio desta criatura (apresentado no cartão) funciona enquanto Mago e familiar estiverem a até 1.609 m. Separadamente, o Mago recebe Prontidão (+2 em Ouvir e Observar) somente quando o familiar estiver a até 1,5 m. No 1º nível, o familiar também recebe evasão aprimorada, compartilhar magias e vínculo empático. Em níveis mais altos, pode transmitir magias de toque, comunicar-se com o mestre e com animais de sua espécie, ganhar resistência à magia e permitir que o mestre observe através de seus sentidos.';content.append(h,b);}if(item.examples){const h=document.createElement('h3');h.textContent='Exemplos de magias';const ex=document.createElement('p');ex.textContent=item.examples;content.append(h,ex);}if(item.bonus){const h=document.createElement('h3');h.textContent='Benefício do familiar';const b=document.createElement('p');b.textContent=item.bonus;content.append(h,b);}action.textContent=kind==='school'?(item.id==='generalist'?'Escolher Mago generalista':'Especializar-se nesta escola'):'Escolher este familiar';action.onclick=()=>{if(kind==='school'){wizardFeatures.specialization=item.id;wizardFeatures.prohibited=[];pruneSpellbookSelections();renderWizardFeatures();}else{wizardFeatures.familiar=item.id;if(item.id!=='raven')wizardFeatures.familiarLanguage='';renderWizardFeatures();renderSkills();}closeWizardDetail();saveDraft();};modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('feat-detail-open');action.focus();}
function closeWizardDetail(){const modal=document.getElementById('wizard-detail-modal');if(!modal)return;modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('feat-detail-open');}
function renderWizardFeatures(){
 const status=wizardChoiceStatus(),schools=els.schoolsGrid;schools.replaceChildren();
 const generalist={id:'generalist',name:'Mago generalista',icon:'📚',summary:'Estude todas as escolas sem escolher escolas proibidas.',briefing:'O Mago generalista não se especializa em uma escola. Mantém acesso às magias das oito escolas e não precisa escolher escolas proibidas. Em contrapartida, não recebe o espaço de magia adicional por círculo nem o bônus de +2 em Identificar Magia concedidos pela especialização.'};
 [generalist,...WIZARD_SCHOOLS].forEach(item=>{
  const selected=wizardFeatures.specialization===item.id,card=document.createElement('button');card.type='button';card.className='deity-banner wizard-banner school-banner'+(selected?' is-selected':'');card.setAttribute('aria-pressed',selected?'true':'false');
  const art=document.createElement('span');art.className='deity-banner-art wizard-icon';art.textContent=item.icon||'✦';
  const name=document.createElement('span');name.className='deity-banner-name';name.textContent=item.name;
  const meta=document.createElement('span');meta.className='deity-banner-meta';meta.textContent=item.summary;
  const mark=document.createElement('span');mark.className='deity-banner-mark';mark.textContent=selected?'✓':'◈';card.append(art,name,meta,mark);
  card.addEventListener('click',()=>openWizardDetail('school',item));schools.append(card);
 });
 const count=wizardProhibitedCount(),section=document.getElementById('prohibited-schools-section'),prohibited=els.prohibitedGrid;
 section.hidden=count===null||count===0;prohibited.replaceChildren();
 if(count>0){
  WIZARD_SCHOOLS.filter(item=>item.id!==wizardFeatures.specialization&&item.id!=='divination').forEach(item=>{
   const selected=wizardFeatures.prohibited.includes(item.id),atLimit=wizardFeatures.prohibited.length>=count&&!selected,card=document.createElement('button');card.type='button';card.disabled=atLimit;card.className='deity-banner wizard-banner prohibited-banner'+(selected?' is-selected':'')+(atLimit?' is-unavailable':'');card.setAttribute('aria-pressed',selected?'true':'false');
   const art=document.createElement('span');art.className='deity-banner-art wizard-icon';art.textContent=item.icon||'✦';
   const name=document.createElement('span');name.className='deity-banner-name';name.textContent=item.name;
   const meta=document.createElement('span');meta.className='deity-banner-meta';meta.textContent=selected?'Escola proibida':atLimit?'Limite atingido':'Marque para proibir';
   const mark=document.createElement('span');mark.className='deity-banner-mark';mark.textContent=selected?'✕':atLimit?'—':'◈';card.append(art,name,meta,mark);
   card.addEventListener('click',()=>{if(selected)wizardFeatures.prohibited=wizardFeatures.prohibited.filter(id=>id!==item.id);else if(wizardFeatures.prohibited.length<count)wizardFeatures.prohibited.push(item.id);pruneSpellbookSelections();clearError();renderWizardFeatures();saveDraft();});
   prohibited.append(card);
  });
  document.getElementById('prohibited-school-count').textContent=wizardFeatures.prohibited.length+' de '+count+' escolas proibidas escolhidas';
 }
 const fams=els.familiarsGrid;fams.replaceChildren();
 WIZARD_FAMILIARS.forEach(item=>{
  const selected=wizardFeatures.familiar===item.id,card=document.createElement('button');card.type='button';card.className='deity-banner wizard-banner familiar-banner'+(selected?' is-selected':'');card.setAttribute('aria-pressed',selected?'true':'false');
  const art=document.createElement('span');art.className='deity-banner-art wizard-icon';art.textContent=item.icon||'🐾';
  const name=document.createElement('span');name.className='deity-banner-name';name.textContent=item.name;
  const meta=document.createElement('span');meta.className='deity-banner-meta';meta.textContent=item.bonus;
  const mark=document.createElement('span');mark.className='deity-banner-mark';mark.textContent=selected?'✓':'◈';card.append(art,name,meta,mark);
  card.addEventListener('click',()=>openWizardDetail('familiar',item));fams.append(card);
 });
 const summary=document.getElementById('wizard-selection-summary');summary.replaceChildren();
 const schoolBox=document.createElement('div');schoolBox.className='wizard-summary-part';
 const schoolLabel=document.createElement('strong');schoolLabel.textContent='ESCOLA DE MAGIA';
 const schoolValue=document.createElement('span');schoolValue.textContent=status.school;
 const prohibitedValue=document.createElement('small');prohibitedValue.textContent=count===0?'Nenhuma escola proibida (generalista).':count===null?'Aguardando a escolha da escola.':(status.banned.length?'Proibidas: '+status.banned.join(', '):'Escolha '+count+' escola(s) proibida(s).');
 schoolBox.append(schoolLabel,schoolValue,prohibitedValue);
 const familiarBox=document.createElement('div');familiarBox.className='wizard-summary-part';
 const familiarLabel=document.createElement('strong');familiarLabel.textContent='FAMILIAR ARCANO';
 const familiarValue=document.createElement('span');familiarValue.textContent=status.familiar;familiarBox.append(familiarLabel,familiarValue);if(wizardFeatures.familiar==='raven'){const languageLabel=document.createElement('label');languageLabel.className='wizard-raven-language-label';languageLabel.textContent='Idioma falado pelo Corvo';const languageSelect=document.createElement('select');languageSelect.className='wizard-raven-language-select';languageSelect.setAttribute('aria-label','Idioma falado pelo Corvo');const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Escolha um idioma';languageSelect.append(placeholder);languageCatalog.forEach(item=>{const option=document.createElement('option');option.value=item.nome;option.textContent=item.nome;languageSelect.append(option);});languageSelect.value=wizardFeatures.familiarLanguage||'';languageSelect.addEventListener('change',()=>{wizardFeatures.familiarLanguage=languageSelect.value;clearError();renderWizardFeatures();saveDraft();});languageLabel.append(languageSelect);familiarBox.append(languageLabel);const languageNote=document.createElement('small');languageNote.textContent='O idioma é escolhido pelo mestre do familiar e não consome os idiomas conhecidos pelo personagem.';familiarBox.append(languageNote);}
 summary.append(schoolBox,familiarBox);
 const validation=document.createElement('p');validation.className='wizard-validation '+(status.valid?'is-valid':'is-pending');validation.textContent=status.valid?'Todas as escolhas obrigatórias foram atendidas.':status.errors[0];summary.append(validation);
 els.continue.disabled=!status.valid;els.continue.textContent='Avançar';
}
function showWizardFeaturesStage(){stage='wizard';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.spellbookStage.hidden=true;els.reviewStage.hidden=true;els.wizardStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos talentos';els.title.textContent='Características do Mago';els.description.textContent='Escolha sua relação com as escolas de magia e selecione um familiar arcano.';setProgress('wizard','Defina sua tradição arcana','Escolha a especialização (ou permaneça generalista), as escolas proibidas e seu familiar arcano.');renderWizardFeatures();saveDraft();}
function advanceFromWizardFeatures(){const status=wizardChoiceStatus();if(!status.valid){showError(status.errors[0]||'Revise as escolhas do Mago antes de avançar.');return;}clearError();saveDraft();showSpellbookStage();}
function renderSpellbook(){
 pruneSpellbookSelections();
 if(pruneSpellMasterySelections())saveDraft();
 const root=document.getElementById('spellbook-catalog'),status=document.getElementById('spellbook-status'),effects=document.getElementById('spellbook-effects');
 if(!root||!status||!effects)return;
 const available=availableWizardSpells(),cantrips=available.filter(x=>Number(x.circulo)===0),first=available.filter(x=>Number(x.circulo)===1),required=requiredFirstLevelSpells(),selected=selectedFirstLevelSpells();
 const query=normalizeSkillName(document.getElementById('spellbook-search')?.value||'');
 const intelligence=Number(result().abilities.INT.final||0);const abilityNote=intelligence<10?' Inteligência 10 é necessária para magias de 0º círculo e 11 para magias de 1º círculo.':intelligence<11?' Inteligência 11 é necessária para aprender, preparar ou conjurar magias de 1º círculo.':'';
 status.textContent='Magias de 0º círculo: '+cantrips.length+' incluídas automaticamente. Magias de 1º círculo: '+selected.length+' de '+required+' escolhidas.'+abilityNote;els.continue.disabled=!spellbookIsValid();
 effects.replaceChildren();

 const mastery=spellMasteryRecords();
 if(mastery.length){
  const requiredMastery=Math.max(0,Math.floor(Number(result().abilities.INT.modifier)||0));
  const knownMasterySpells=available.filter(spell=>Number(spell.circulo)===0||selected.includes(String(spell.id)));
  const section=document.createElement('section');section.className='spellbook-mastery-section';
  const heading=document.createElement('h4');heading.textContent='Maestria em Magia';section.append(heading);
  const intro=document.createElement('p');intro.textContent=requiredMastery>0?'Para cada ocorrência do talento, escolha '+requiredMastery+' magia(s) que já conhece. Depois, poderá prepará-las sem consultar o grimório.':'Seu modificador de Inteligência é +0; nenhuma magia precisa ser escolhida para este talento.';section.append(intro);
  mastery.forEach((selection,index)=>{
   const group=document.createElement('div');group.className='spellbook-mastery-choice';
   const label=document.createElement('strong');label.textContent='Escolha '+(index+1)+' · '+spellMasterySpellIds(selection).length+'/'+requiredMastery+' magias';group.append(label);
   if(requiredMastery>0){
    knownMasterySpells.forEach(spell=>{
     const id=String(spell.id),chosen=spellMasterySpellIds(selection),checked=chosen.includes(id);
     const row=document.createElement('label');row.className='spellbook-mastery-option';
     const input=document.createElement('input');input.type='checkbox';input.checked=checked;input.disabled=!checked&&chosen.length>=requiredMastery;
     input.addEventListener('change',()=>{
      const current=spellMasterySpellIds(selection);
      const next=input.checked?current.concat(id):current.filter(value=>value!==id);
      if(next.length>requiredMastery){input.checked=false;return;}
      selection.parameter=next.join(',');saveDraft();renderSpellbook();
     });
     const name=document.createElement('span');name.textContent=spell.nome_pt+' · '+(Number(spell.circulo)===0?'Truque':'1º círculo');
     row.append(input,name);group.append(row);
    });
    if(!knownMasterySpells.length){const empty=document.createElement('p');empty.textContent='Escolha primeiro as magias conhecidas do grimório.';group.append(empty);}
   }
   section.append(group);
  });
  effects.append(section);
 }
 const special=wizardSpecializationBenefits(),effect=document.createElement('p');
 effect.textContent=special.school?'Especialização em '+special.school.name+': '+(special.extraSlotsAtLevel1?'+1 espaço de magia de 1º círculo, reservado para uma magia dessa escola. ':'Sem espaço adicional de 1º círculo enquanto sua Inteligência não permitir conjurá-lo. ')+'Você também recebe +2 em Identificar Magia ao aprender magias dela.':'Mago generalista: sem espaço adicional de especialização ou bônus de aprendizagem.';
 effects.append(effect);
 const masteryErrors=spellMasteryValidationErrors();
 if(masteryErrors.length){const warning=document.createElement('p');warning.className='wizard-validation is-pending';warning.textContent=masteryErrors[0];effects.append(warning);}
 const groups=[{title:'Círculo 0 — incluídas automaticamente',items:cantrips},{title:'Círculo 1 — escolha '+required+' magias',items:first}];
 root.replaceChildren();
 groups.forEach(group=>{
  const section=document.createElement('section');section.className='spellbook-level-group';
  const heading=document.createElement('h4');heading.textContent=group.title;section.append(heading);
  const grid=document.createElement('div');grid.className='spellbook-grid';
  group.items.filter(spell=>!query||normalizeSkillName(spell.nome_pt).includes(query)||normalizeSkillName(spell.descricao_pt).includes(query)||normalizeSkillName(spellSchoolName(spellSchoolId(spell))).includes(query)).forEach(spell=>{
   const isCantrip=Number(spell.circulo)===0,isSelected=isCantrip||selected.includes(spell.id),card=document.createElement('button');card.type='button';card.className='spellbook-card'+(isSelected?' is-selected':'');
   const icon=document.createElement('span');icon.className='spellbook-card-icon';icon.textContent=spellSchoolIcon(spellSchoolId(spell));
   const title=document.createElement('strong');title.textContent=spell.nome_pt;
   const meta=document.createElement('small');meta.textContent=spellSchoolName(spellSchoolId(spell))+' · '+(isCantrip?'0º círculo':'1º círculo');
   const summary=document.createElement('span');summary.textContent=spellSummary(spell.descricao_pt);
   const technical=resolveSpellDescriptionParts(spell);if(spellHasSavingThrow(technical)){const dc=wizardSpellDc(spell);if(dc){const dcLabel=document.createElement('small');dcLabel.className='spellbook-card-dc';dcLabel.textContent='CD '+dc.value+(dc.bonuses.labels.length?' · '+dc.bonuses.labels.join(' · '):'');card.append(dcLabel);}}
   const mark=document.createElement('span');mark.className='spellbook-card-mark';mark.textContent=isCantrip?(intelligence<10?'No livro · exige INT 10':'Incluída'):isSelected?(intelligence<11?'Selecionada · INT insuficiente':'✓ Selecionada'):intelligence<11?'Exige INT 11':'Ver detalhes';
   card.append(icon,title,meta,summary,mark);card.addEventListener('click',()=>openSpellDetail(spell));grid.append(card);
  });
  section.append(grid);root.append(section);
 });
 if(!available.length)root.textContent='Não há magias disponíveis com as restrições atuais.';
}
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

function findSpellBaseReference(spell,body){
 const opening=(Array.isArray(body)?body.slice(0,2):[]).join(' ');
 const relation=opening.match(/funciona\s+como\s+(?:a\s+magia\s+)?([^.;]+?)(?:,\s*exceto|,\s*mas|;|\.|$)/i);
 if(!relation)return null;
 const reference=normalizeSkillName(relation[1]);
 const sourceCatalog=spellMetadataCatalog.length?spellMetadataCatalog:spellCatalog;const candidates=sourceCatalog.filter(item=>item&&item.id!==spell.id&&item.nome_pt).slice().sort((a,b)=>normalizeSkillName(b.nome_pt).length-normalizeSkillName(a.nome_pt).length);
 return candidates.find(item=>{const base=normalizeSkillName(item.nome_pt);return reference===base||reference.startsWith(base+' ')||reference.includes(base);})||null;
}
function resolveSpellDescriptionParts(spell,visited){
 const own=spellDescriptionParts(spell&&spell.descricao_pt||'');
 if(!spell)return {...own,inheritedFrom:[]};
 const seen=new Set(visited||[]),key=String(spell.id||normalizeSkillName(spell.nome_pt));
 if(seen.has(key))return {...own,inheritedFrom:[]};seen.add(key);
 const base=findSpellBaseReference(spell,own.body);if(!base)return {...own,inheritedFrom:[]};
 const inherited=resolveSpellDescriptionParts(base,seen),merged=new Map();
 inherited.metadata.forEach(field=>merged.set(field.label,field));own.metadata.forEach(field=>merged.set(field.label,field));
 return {metadata:[...merged.values()],body:own.body,inheritedFrom:[base.nome_pt,...(inherited.inheritedFrom||[])]};
}
function spellHasSavingThrow(parts){
 const field=(parts&&parts.metadata||[]).find(item=>item.label==='Teste de Resistência');
 return !!field&&!/^(nenhum|none)\b/i.test(String(field.value||'').trim());
}

function renderSpellDescription(spellOrRaw,root){
 const spell=spellOrRaw&&typeof spellOrRaw==='object'?spellOrRaw:null;
 const parts=spell?resolveSpellDescriptionParts(spell):spellDescriptionParts(spellOrRaw),meta=document.createElement('div');meta.className='spell-detail-metadata';
 const order=['Nível','Componentes','Tempo de Execução','Tempo de Conjuração','Alcance','Alvo','Alvos','Área','Efeito','Efeitos','Duração','Teste de Resistência','Resistência à Magia','Foco','Componente Material','Componente Material Arcano','Custo em XP'];
 parts.metadata.sort((a,b)=>order.indexOf(a.label)-order.indexOf(b.label)).forEach(field=>{
  const item=document.createElement('div');item.className='spell-detail-field';
  const label=document.createElement('span');label.className='spell-detail-field-label';label.textContent=field.label;
  const value=document.createElement('span');value.className='spell-detail-field-value';value.textContent=field.value;
  item.append(label,value);meta.append(item);
 });
 if(meta.childElementCount)root.append(meta);
 if(parts.inheritedFrom&&parts.inheritedFrom.length){const note=document.createElement('p');note.className='spell-specialization-note';note.textContent='Campos técnicos herdados de '+parts.inheritedFrom.join(' → ')+', exceto os campos redefinidos por esta magia.';root.append(note);}
 if(spell&&spellHasSavingThrow(parts)){const dc=wizardSpellDc(spell);if(dc){const note=document.createElement('p');note.className='spell-specialization-note';note.textContent='CD para o teste de resistência: '+dc.value+' (10 + círculo '+dc.circle+' + Inteligência '+modifierLabel(dc.intelligence)+(dc.bonuses.labels.length?' + '+dc.bonuses.labels.join(' + '):'')+').';root.append(note);}}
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
 #wizard-detail-content{display:flex;flex-direction:column;gap:14px}
 #wizard-detail-content .spell-detail-meta{margin:0;padding:10px 13px;border-left:3px solid #b99a62;background:rgba(185,154,98,.10);font-weight:650;letter-spacing:.03em}
 #wizard-detail-content .spell-detail-metadata{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px}
 #wizard-detail-content .spell-detail-field{min-width:0;padding:10px 12px;border:1px solid rgba(190,190,190,.16);border-radius:9px;background:rgba(255,255,255,.035)}
 #wizard-detail-content .spell-detail-field-label{display:block;margin-bottom:4px;color:#c4a873;font-size:.72rem;font-weight:750;letter-spacing:.07em;text-transform:uppercase}
 #wizard-detail-content .spell-detail-field-value{display:block;line-height:1.5;overflow-wrap:anywhere}
 #wizard-detail-content .spell-detail-paragraph{margin:0;line-height:1.72;white-space:normal}
 #wizard-detail-content .spell-detail-section{padding:12px 14px;border-left:2px solid rgba(196,168,115,.65);background:rgba(255,255,255,.025);border-radius:0 8px 8px 0}
 #wizard-detail-content .spell-detail-section h4{margin:0 0 6px;color:#d5bc8e;font-size:.92rem}
 #wizard-detail-content .spell-detail-section p{margin:0;line-height:1.65}
 #wizard-detail-content .spell-detail-note{margin:0;padding:10px 12px;border-radius:8px;background:rgba(196,168,115,.08);line-height:1.6}
 #wizard-detail-content .spell-detail-table-wrap{max-width:100%;overflow-x:auto}
 #wizard-detail-content .spell-detail-table{width:100%;border-collapse:collapse;font-size:.88rem}
 #wizard-detail-content .spell-detail-table th,#wizard-detail-content .spell-detail-table td{padding:9px 11px;border:1px solid rgba(190,190,190,.18);text-align:left;vertical-align:top}
 #wizard-detail-content .spell-detail-table th{background:rgba(196,168,115,.12);color:#e0c99e}
 @media(max-width:600px){#wizard-detail-content .spell-detail-metadata{grid-template-columns:1fr}#wizard-detail-content .spell-detail-field{padding:9px 10px}}
 `;
 document.head.append(style);
}
function openSpellDetail(spell){
 const modal=document.getElementById('wizard-detail-modal'),title=document.getElementById('wizard-detail-title'),content=document.getElementById('wizard-detail-content'),action=document.getElementById('wizard-detail-select');
 const circle=Number(spell.circulo),cantrip=circle===0,selected=selectedFirstLevelSpells().includes(spell.id),special=wizardSpecializationBenefits(),school=spellSchoolId(spell),intelligence=Number(result().abilities.INT.final||0),abilityBlocked=intelligence<(cantrip?10:11);
 title.textContent=spellSchoolIcon(school)+'  '+spell.nome_pt;content.replaceChildren();
 const meta=document.createElement('p');meta.className='spell-detail-meta';meta.textContent=spellSchoolName(school)+' · '+circle+'º círculo';content.append(meta);
 renderSpellDescription(spell,content);
 if(abilityBlocked){const note=document.createElement('p');note.className='spell-specialization-note';note.textContent='Sua Inteligência ainda não atende ao mínimo para aprender, preparar ou conjurar esta magia (INT '+(cantrip?10:11)+' necessária).';content.append(note);}
 if(special.school&&school===special.school.id){const note=document.createElement('p');note.className='spell-specialization-note';note.textContent='Sua especialização concede +2 em Identificar Magia ao aprender esta magia.'+(special.extraSlotsAtLevel1?' Ela também pode ocupar seu espaço adicional de 1º círculo.':'');content.append(note);}
 action.disabled=cantrip||(!selected&&(abilityBlocked||selectedFirstLevelSpells().length>=requiredFirstLevelSpells()));
 action.textContent=cantrip?'Incluída automaticamente':selected?'Remover do grimório':abilityBlocked?'Exige Inteligência '+(circle+10):action.disabled?'Limite de escolhas atingido':'Adicionar ao grimório';
 action.onclick=()=>{if(cantrip)return;if(selected)spellbookSelections=spellbookSelections.filter(id=>id!==spell.id);else if(selectedFirstLevelSpells().length<requiredFirstLevelSpells())spellbookSelections.push(spell.id);renderSpellbook();closeWizardDetail();saveDraft();};
 modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('feat-detail-open');
}
function showSpellbookStage(){
 stage='spellbook';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.wizardStage.hidden=true;els.spellbookStage.hidden=false;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=true;
 document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar às características';els.continue.textContent='Avançar';
 els.continue.disabled=!spellbookIsValid();els.title.textContent='Grimório';
 els.description.textContent='As magias proibidas pela sua especialização não aparecem aqui. Os truques de 0º círculo são incluídos automaticamente; escolha as magias iniciais de 1º círculo.';
 setProgress('spellbook','Monte seu grimório','Escolha as magias que seu Mago conhece. A preparação será definida durante a campanha.');
 renderSpellbook();saveDraft();
}
function confirmAttributes(){const calc=result();if(!calc.complete){showError('Distribua exatamente os 25 pontos para avançar.');return;}confirmed=true;saveDraft();showSkillsStage();}
function showIdentity(){stage='identity';els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.wizardStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.continue.textContent='Avançar para atributos';els.continue.disabled=false;els.title.textContent='Identidade do personagem';els.description.textContent='Dê um nome ao personagem e registre os detalhes que quiser levar para a campanha.';setProgress('identity','Dê identidade ao seu personagem','Escolha um nome e acrescente detalhes narrativos se desejar. Raça, classe e nível já estão definidos.');writeIdentity();saveDraft();document.getElementById('identity-name').focus();}
function backFromIdentity(){readIdentity();stage='identity';els.identityStage.hidden=false;els.attributeStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=true;els.back.textContent='Editar atributos';els.continue.textContent='Continuar: identidade';els.continue.disabled=false;els.title.textContent='Atributos definidos';els.description.textContent='Confira os resultados calculados automaticamente antes de seguir.';setProgress('attributes','Confira os atributos do personagem','Os valores finais já incluem os ajustes raciais. Eles são calculados pelo sistema e não podem ser editados diretamente.');saveDraft();}
function editAttributes(){confirmed=false;stage='attributes';saveDraft();els.attributeStage.hidden=false;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.wizardStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=true;document.getElementById('budget-box').hidden=false;document.getElementById('budget-caption').textContent='PONTOS UTILIZADOS';els.back.hidden=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Cada atributo começa em 8. Use os controles para distribuir seu orçamento.';setProgress('attributes','Construa os atributos do seu personagem','Distribua os 25 pontos entre os seis atributos. Os ajustes da sua raça são aplicados automaticamente e não consomem pontos.');render();}
function saveIdentity(){readIdentity();if(!String(identity.name||'').trim()){showError('Informe o nome do personagem para continuar.');document.getElementById('identity-name').focus();return;}const age=ageInfo();if(!age){showError('Escolha uma faixa etária e informe uma idade dentro dos limites da raça.');document.getElementById('identity-age-category').focus();return;}clearError();identity.name=String(identity.name).trim();stage='attributes';saveDraft();els.identityStage.hidden=true;els.attributeStage.hidden=false;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=false;els.back.hidden=false;els.back.textContent='Voltar à identidade';els.continue.textContent='Avançar';els.continue.disabled=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Distribua os 25 pontos. Os ajustes raciais e etários serão aplicados automaticamente ao resultado.';setProgress('attributes','Construa os atributos do seu personagem','Distribua os 25 pontos entre os seis atributos. A raça e a idade aplicam seus ajustes automaticamente, sem consumir pontos.');render();}
async function init(){
 if(!rules)throw new Error('O motor de regras da criação não foi carregado.');
 if(!raceId||!classId)throw new Error('A raça e a classe precisam vir da etapa anterior. Volte ao compêndio e retome a criação.');
 if(!window.supabase||typeof window.supabase.createClient!=='function')throw new Error('Não foi possível carregar a conexão com a ficha.');
 client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 const auth=await client.auth.getUser();if(auth.error)throw auth.error;user=auth.data&&auth.data.user;if(!user){location.replace('index.html');return;}
 const [raceResult,classResult]=await Promise.all([
  client.from('srd_races').select('id,nome,ajustes_atributos,deslocamento,tamanho,habilidades_raciais').eq('id',raceId).maybeSingle(),
  client.from('srd_classes').select('id,nome,class_key,pericias_por_nivel,pericias_classe,bab_progression,dados_tecnicos').eq('id',classId).maybeSingle()
 ]);
 if(raceResult.error)throw raceResult.error;if(classResult.error)throw classResult.error;const [skillsResult,featsResult,spellsResult,languagesResult,spellMetadataResult]=await Promise.all([client.from('srd_skills').select('id,nome,atributo,treinada_apenas,penalidade_armadura,descricao,dados_tecnicos,source_status').eq('source_status','verified_srd').order('nome'),client.from('srd_feats').select('id,nome_pt,descricao_pt,requisitos,exige_parametro,mechanics').order('nome_pt'),client.from('srd_spells').select('id,nome_pt,descricao_pt,nivel,circulo,escola,classes').contains('classes',['wizard']).order('circulo').order('nome_pt'),client.from('srd_languages').select('id,nome,is_secret,source_status').eq('source_status','official').order('nome'),client.from('srd_spells').select('id,nome_pt,descricao_pt,nivel,circulo,escola,classes').order('circulo').order('nome_pt')]);if(skillsResult.error)throw skillsResult.error;if(featsResult.error)throw featsResult.error;if(spellsResult.error)throw spellsResult.error;if(languagesResult.error)throw languagesResult.error;if(spellMetadataResult.error)throw spellMetadataResult.error;spellMetadataCatalog=(spellMetadataResult.data||[]).filter(item=>item.nome_pt&&item.descricao_pt);languageCatalog=languagesResult.data||[];skillCatalog=skillsResult.data||[];featCatalog=(featsResult.data||[]).filter(item=>item.nome_pt&&item.descricao_pt);spellCatalog=(spellsResult.data||[]).filter(item=>item.nome_pt&&item.descricao_pt);
 race=raceResult.data;klass=classResult.data;
 if(!race||!klass)throw new Error('Não foi possível recuperar a raça ou classe selecionada anteriormente.');
 if(klass.class_key!=='wizard')throw new Error('Este primeiro modelo de criação está preparado para a classe Mago.');
 els.race.textContent=race.nome;document.getElementById('class-context').textContent=klass.nome+' · Nível 1';
 draftKey='vinculo:dnd35:creation:v4:'+user.id+':'+raceId+':'+classId+':'+draftId;
 const saved=localStorage.getItem(draftKey);let savedStage='identity';
 if(saved){try{const parsed=JSON.parse(saved);if(parsed.version===3&&parsed.base){const candidate=rules.calculateAbilityDistribution(parsed.base,race.ajustes_atributos||{});if(candidate.valid){base={...parsed.base};confirmed=!!parsed.confirmed&&candidate.complete;identity=parsed.identity&&typeof parsed.identity==='object'?parsed.identity:{};skillRanks=parsed.skillRanks&&typeof parsed.skillRanks==='object'?parsed.skillRanks:{};skillSpecializations=parsed.skillSpecializations&&typeof parsed.skillSpecializations==='object'?{oficio:Array.isArray(parsed.skillSpecializations.oficio)?parsed.skillSpecializations.oficio:[],profissao:Array.isArray(parsed.skillSpecializations.profissao)?parsed.skillSpecializations.profissao:[]}: {oficio:[],profissao:[]};skillSpecializationOrder=Array.isArray(parsed.skillSpecializationOrder)?parsed.skillSpecializationOrder:[];['oficio','profissao'].forEach(kind=>(skillSpecializations[kind]||[]).forEach(name=>{const key=specializationOrderKey(kind,name);if(!skillSpecializationOrder.includes(key))skillSpecializationOrder.push(key);}));skillsConfirmed=!!parsed.skillsConfirmed;featSelections=Array.isArray(parsed.featSelections)?parsed.featSelections.filter(item=>item&&typeof item.id==='string').map(item=>({id:item.id,parameter:String(item.parameter||'')})):[];wizardFeatures=parsed.wizardFeatures&&typeof parsed.wizardFeatures==='object'?{specialization:parsed.wizardFeatures.specialization||'',prohibited:Array.isArray(parsed.wizardFeatures.prohibited)?parsed.wizardFeatures.prohibited.filter((id,index,list)=>list.indexOf(id)===index):[],familiar:parsed.wizardFeatures.familiar||'',familiarLanguage:typeof parsed.wizardFeatures.familiarLanguage==='string'?parsed.wizardFeatures.familiarLanguage:''}:{specialization:'',prohibited:[],familiar:''};spellbookSelections=Array.isArray(parsed.spellbookSelections)?parsed.spellbookSelections.filter(id=>typeof id==='string'):[];selectedBonusLanguages=Array.isArray(parsed.languageSelections)?parsed.languageSelections.filter(x=>typeof x==='string'):[];familiarConditions=parsed.familiarConditions&&typeof parsed.familiarConditions==='object'?{withinMile:parsed.familiarConditions.withinMile!==false,withinArmReach:parsed.familiarConditions.withinArmReach!==false,lighting:['normal','bright','shadows'].includes(parsed.familiarConditions.lighting)?parsed.familiarConditions.lighting:'normal'}:{withinMile:true,withinArmReach:true,lighting:'normal'};equipment=parsed.equipment&&parsed.equipment.packageVersion===1?{packageVersion:1,packageId:'phb35_wizard',items:Array.isArray(parsed.equipment.items)?parsed.equipment.items:[],gold:parsed.equipment.gold===null||parsed.equipment.gold===undefined?null:Number(parsed.equipment.gold),goldRoll:parsed.equipment.goldRoll&&typeof parsed.equipment.goldRoll==='object'?parsed.equipment.goldRoll:null,outfit:FREE_CLOTHING_OUTFITS.includes(parsed.equipment.outfit)?parsed.equipment.outfit:'Traje de viajante'}:{packageVersion:1,packageId:'phb35_wizard',items:[],gold:null,goldRoll:null,outfit:'Traje de viajante'};equipmentConfirmed=!!parsed.equipmentConfirmed&&!!equipment.goldRoll;createdCharacterId=parsed.createdCharacterId?String(parsed.createdCharacterId):null;characterSaved=!!parsed.characterSaved;if(familiarConditions.withinArmReach)familiarConditions.withinMile=true;savedStage=parsed.stage||'attributes';if(identity.portrait&&identity.portrait.dataUrl){portraitDirty=true;await storePortrait(dataUrlToBlob(identity.portrait.dataUrl));delete identity.portrait.dataUrl;}}}}catch(error){if(identity.portrait)throw error;localStorage.removeItem(draftKey);}}
 if(identity.portrait&&!identity.portrait.dataUrl){const stored=await readStoredPortrait();if(stored)identity.portrait.dataUrl=await blobToDataUrl(stored);}els.loading.hidden=true;els.panel.hidden=false;setupPortraitTools();render();
 document.getElementById('budget-caption').textContent='PONTOS UTILIZADOS';if(savedStage==='talents')showTalentsStage();else if(savedStage==='skills')showSkillsStage();else if(savedStage==='wizard')showWizardFeaturesStage();else if(savedStage==='spellbook')showSpellbookStage();else if(savedStage==='equipment')showEquipmentStage();else if(savedStage==='review')showReview();else if(savedStage==='attributes')editAttributes();else showIdentity();
}
els.continue.addEventListener('click',()=>{if(stage==='identity')saveIdentity();else if(stage==='attributes')confirmAttributes();else if(stage==='skills')confirmSkills();else if(stage==='talents')confirmTalents();else if(stage==='wizard')advanceFromWizardFeatures();else if(stage==='spellbook'){if(!spellbookIsValid()){const masteryErrors=spellMasteryValidationErrors();showError(masteryErrors.length?masteryErrors.join(' '):'Escolha exatamente '+requiredFirstLevelSpells()+' magias de 1º círculo para avançar.');return;}clearError();saveDraft();showEquipmentStage();}else if(stage==='equipment')confirmEquipment();});
els.back.addEventListener('click',()=>{if(stage==='attributes')showIdentity();else if(stage==='skills')editAttributes();else if(stage==='talents')showSkillsStage();else if(stage==='wizard')showTalentsStage();else if(stage==='spellbook')showWizardFeaturesStage();else if(stage==='equipment')showSpellbookStage();else if(stage==='review')showEquipmentStage();});
['name','alignment','age','age-category'].forEach(key=>{const field=document.getElementById('identity-'+key);field.addEventListener('input',()=>{clearError();readIdentity();if(key==='age-category')updateAgeControls();if(stage==='identity'){els.continue.disabled=false;els.continue.textContent='Avançar para atributos';}if(stage==='attributes')render();saveDraft();});field.addEventListener('change',()=>{if(key==='age-category')updateAgeControls();readIdentity();saveDraft();});});
document.getElementById('spellbook-search').addEventListener('input',renderSpellbook);document.getElementById('equipment-roll-gold').addEventListener('click',rollWizardStartingGold);document.getElementById('equipment-outfit').addEventListener('change',event=>{equipment.outfit=event.target.value;equipmentConfirmed=false;renderEquipment();saveDraft();});
document.getElementById('save-character-button').addEventListener('click',saveFinalCharacter);document.getElementById('feat-detail-close').addEventListener('click',closeFeatDetail);document.getElementById('wizard-detail-close').addEventListener('click',closeWizardDetail);document.getElementById('wizard-detail-modal').addEventListener('click',event=>{if(event.target.id==='wizard-detail-modal')closeWizardDetail();});document.getElementById('feat-detail-modal').addEventListener('click',event=>{if(event.target.id==='feat-detail-modal')closeFeatDetail();});document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeFeatDetail();closeWizardDetail();}});
document.getElementById('add-craft-specialization').addEventListener('click',()=>addSkillSpecialization('oficio'));document.getElementById('add-profession-specialization').addEventListener('click',()=>addSkillSpecialization('profissao'));['craft-specialization-input','profession-specialization-input'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById(id==='craft-specialization-input'?'add-craft-specialization':'add-profession-specialization').click();}}));
init().catch(error=>{els.loading.hidden=false;els.loading.textContent=error&&error.message?error.message:'Não foi possível iniciar a criação.';els.loading.setAttribute('role','alert');});
})();