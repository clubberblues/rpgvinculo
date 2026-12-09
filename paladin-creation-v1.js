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
const FREE_CLOTHING_OUTFITS=['Traje de artesão','Traje de artista','Traje de explorador','Traje de monge','Traje de camponês','Traje de estudioso','Traje de viajante'];
const els={loading:document.getElementById('loading'),panel:document.getElementById('creation-panel'),race:document.getElementById('race-context'),error:document.getElementById('error'),attributes:document.getElementById('attributes'),budget:document.getElementById('budget-value'),fill:document.getElementById('budget-fill'),remaining:document.getElementById('remaining-label'),draft:document.getElementById('draft-status'),continue:document.getElementById('continue-button'),back:document.getElementById('back-button'),attributeStage:document.getElementById('attribute-stage'),reviewStage:document.getElementById('review-stage'),identityStage:document.getElementById('identity-stage'),title:document.getElementById('panel-title'),description:document.getElementById('panel-description'),heroTitle:document.querySelector('.hero h1'),heroIntro:document.querySelector('.hero .intro'),progressStep:document.getElementById('progress-step'),progressPercent:document.getElementById('progress-percent'),progressFill:document.getElementById('progress-fill'),stageDotAttributes:document.getElementById('stage-dot-attributes'),stageDotIdentity:document.getElementById('stage-dot-identity'),stageDotSkills:document.getElementById('stage-dot-skills'),stageAttributes:document.getElementById('stage-attributes'),stageIdentity:document.getElementById('stage-identity'),stageSkills:document.getElementById('stage-skills'),skillsStage:document.getElementById('skills-stage'),stageDotTalents:document.getElementById('stage-dot-talents'),stageTalents:document.getElementById('stage-talents'),talentsStage:document.getElementById('talents-stage'),stageDotPaladin:document.getElementById('stage-dot-paladin'),stagePaladin:document.getElementById('stage-paladin'),stageDotMagic:document.getElementById('stage-dot-magic'),stageMagic:document.getElementById('stage-magic'),paladinStage:document.getElementById('paladin-features-stage'),favoredEnemiesGrid:document.getElementById('favored-enemies-grid'),paladinSelectionSummary:document.getElementById('paladin-selection-summary'),magicStage:document.getElementById('magic-stage'),talentsGrid:document.getElementById('talents-grid'),talentsCount:document.getElementById('talents-count'),talentsSelected:document.getElementById('talents-selected'),spellCatalog:document.getElementById('paladin-spell-catalog'),spellSearch:document.getElementById('paladin-spell-search'),spellStatus:document.getElementById('paladin-spell-status')};
let client,user,race,klass,base={...(rules&&rules.DEFAULT_BASE_SCORES?rules.DEFAULT_BASE_SCORES:{FOR:8,DES:8,CON:8,INT:8,SAB:8,CAR:8})},confirmed=false,draftKey='',stage='identity',identity={},cropState=null,skillCatalog=[],skillRanks={},skillSpecializations={oficio:[],profissao:[]},skillSpecializationOrder=[],skillsConfirmed=false,skillBudget=0,featCatalog=[],trackFeatRecord=null,spellCatalog=[],featSelections=[],paladinFeatures={},equipment={packageVersion:2,packageId:null,items:[],gold:null,goldRoll:null,outfit:'Traje de viajante'},equipmentConfirmed=false,createdCharacterId=null,characterSaved=false,isSavingCharacter=false;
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
function racialSaveBonus(kind){if(window.DND35RaceRules&&typeof window.DND35RaceRules.save==='function')return Number(window.DND35RaceRules.save(race,kind,''))||0;const traits=race&&Array.isArray(race.habilidades_raciais)?race.habilidades_raciais:[];let bonus=0;traits.forEach(line=>{const text=String(line);const match=text.match(/([+]?\d+)\s+(?:de\s+)?b[oô]nus\s+(?:em\s+)?todos\s+os\s+testes\s+de\s+resist[eê]ncia/i)||text.match(/([+]?\d+)\s+em\s+todos\s+os\s+testes\s+de\s+resist[eê]ncia/i);if(match)bonus+=Number(match[1]);});return bonus;}
function result(){return rules.calculateAbilityDistribution(base,combinedAdjustments());}
function readIdentity(){if(klass&&klass.class_key==='paladin')identity.alignment='Leal e bom';['name','alignment','age'].forEach(key=>{const field=document.getElementById('identity-'+key);if(field)identity[key]=field.value;});const category=document.getElementById('identity-age-category');if(category)identity.age_category=category.value;}
function writeIdentity(){if(identity.age&&!identity.age_category){const raw=Number(identity.age),info=raceAgeThresholds();if(info){const [adult,middle,old,venerable]=info.limits;identity.age_category=raw>=venerable?'Venerável':raw>=old?'Idoso':raw>=middle?'Meia-idade':'Adulto';}}['name','alignment','age'].forEach(key=>{const field=document.getElementById('identity-'+key);if(field)field.value=identity[key]||'';});const category=document.getElementById('identity-age-category');if(category)category.value=identity.age_category||'';updateAgeControls();renderPortrait();}
async function saveDraft(){if(!draftKey)return;try{if(els.identityStage&&!els.identityStage.hidden)readIdentity();const savedIdentity={...identity};if(identity.portrait){const portrait={...identity.portrait};delete portrait.dataUrl;savedIdentity.portrait=portrait;if(portraitDirty){await storePortrait(dataUrlToBlob(identity.portrait.dataUrl));portraitDirty=false;}}else if(portraitDirty){await removeStoredPortrait();portraitDirty=false;}localStorage.setItem(draftKey,JSON.stringify({version:3,base,confirmed,stage,identity:savedIdentity,skillRanks,skillSpecializations,skillSpecializationOrder,skillsConfirmed,featSelections,paladinFeatures,equipment,equipmentConfirmed,createdCharacterId,characterSaved,updatedAt:new Date().toISOString()}));els.draft.textContent='Rascunho salvo neste dispositivo';}catch(error){els.draft.textContent='Não foi possível salvar a imagem neste navegador.';showError(error&&error.message?error.message:'Falha ao salvar a imagem no dispositivo.');}}
function setProgress(step,title,intro){
 window.scrollTo({top:0,left:0,behavior:'instant'});document.documentElement.scrollTop=0;document.body.scrollTop=0;const map={identity:1,attributes:2,skills:3,talents:4,paladin:5,magic:6,equipment:7,review:8},n=map[step]||1;if(els.heroTitle)els.heroTitle.textContent=title;if(els.heroIntro)els.heroIntro.textContent=intro;if(els.progressStep)els.progressStep.textContent='ETAPA '+n+' DE 8';if(els.progressPercent)els.progressPercent.textContent=String(Math.round(n/8*100)).padStart(2,'0')+'%';if(els.progressFill)els.progressFill.style.width=(n/8*100)+'%';const active={identity:step==='identity',attributes:step==='attributes',skills:step==='skills',talents:step==='talents',paladin:step==='paladin',magic:step==='magic'};[['Identity','identity'],['Attributes','attributes'],['Skills','skills'],['Talents','talents'],['Paladin','paladin'],['Magic','magic']].forEach(([key,name])=>{const dot=els['stageDot'+key],label=els['stage'+key];if(dot)dot.classList.toggle('active',!!active[name]);if(label)label.classList.toggle('active',!!active[name]);});}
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
function renderDerivedResults(calc){
 const root=document.getElementById('derived-results');if(!root)return;root.replaceChildren();const a=calc.abilities,size=rules.sizeEffects(race.tamanho),age=ageInfo();
 const groups=[['Defesa e combate',[['Pontos de vida',Math.max(1,10+a.CON.modifier)+' PV','Dado de Vida d10: máximo no 1º nível'],['Iniciativa',modifierLabel(a.DES.modifier),'Destreza'],['Classe de Armadura',10+a.DES.modifier+size.ac,'Base 10 + Destreza + porte'],['Ataque base','+1','Progressão alta'],['Agarrar',modifierLabel(1+a.FOR.modifier+size.grapple),'BBA +1, Força e ajuste de porte']]],['Resistências',[['Fortitude',modifierLabel(2+a.CON.modifier+racialSaveBonus('fortitude')),'Bônus base +2 + Constituição'],['Reflexos',modifierLabel(a.DES.modifier+racialSaveBonus('reflexos')),'Bônus base +0 + Destreza'],['Vontade',modifierLabel(a.SAB.modifier+racialSaveBonus('vontade')),'Bônus base +0 + Sabedoria']]],['Classe',[['Aura do Bem','Nível 1','Aura divina de força equivalente ao nível de Paladino'],['Detectar o Mal','À vontade','Habilidade similar a magia'],['Destruir o Mal','1 uso/dia','+Carisma no ataque e +nível de Paladino no dano contra alvo maligno']]],['Características raciais',[['Faixa etária',age?age.category:'—',age?age.age+' anos':'Selecione uma idade válida'],['Porte',size.label,''],['Deslocamento',String(race.deslocamento||'—')+' m','']]]];
 groups.forEach(([title,items])=>{const section=reviewSection(title,''),grid=reviewNode('div','derived-grid');items.forEach(([label,value,detail])=>{const card=reviewNode('article','derived-card');card.append(reviewNode('small','',label),reviewNode('strong','',value),reviewNode('span','',detail));grid.append(card);});section.append(grid);root.append(section);});
}
function nextCost(key){const next=base[key]+1;return next<=18?rules.pointBuyCost(next)-rules.pointBuyCost(base[key]):Infinity;}
function change(key,delta){confirmed=false;clearError();const next=base[key]+delta;if(next<8||next>18)return;const candidate={...base,[key]:next};const calc=rules.calculateAbilityDistribution(candidate,race.ajustes_atributos||{});if(!calc.valid){showError(calc.errors.join(' '));return;}base=candidate;saveDraft();render();}
function sizeModifier(size){return rules.sizeEffects(size).ac;}
function reviewNode(tag,className,text){
 const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined&&text!==null)node.textContent=String(text);return node;
}
function reviewSection(title,sub){
 const section=reviewNode('section','sheet-section');const head=reviewNode('div','sheet-section-head');head.append(reviewNode('h3','',title));if(sub)head.append(reviewNode('p','',sub));section.append(head);return section;
}
function renderReview(){
 const calc=result(),a=calc.abilities,size=rules.sizeEffects(race.tamanho),age=ageInfo(),root=document.getElementById('review-sheet-root');if(!root)return;root.replaceChildren();
 const sheet=reviewNode('article','character-sheet-preview'),portraitPanel=reviewNode('div','sheet-portrait'),portrait=reviewNode('div','sheet-portrait-frame');
 if(identity.portrait&&identity.portrait.dataUrl){const img=reviewNode('img','');img.alt='Retrato de '+(identity.name||'personagem');portrait.append(img);const p=identity.portrait;img.onload=()=>applyPortraitGeometry(img,portrait,p);img.src=p.dataUrl;if(img.complete)applyPortraitGeometry(img,portrait,p);}else{portrait.classList.add('no-portrait');portrait.append(reviewNode('span','','Retrato não escolhido'));}
 portraitPanel.append(portrait,reviewNode('div','sheet-portrait-caption','PERSONAGEM'));const header=reviewNode('header','sheet-identity');header.append(reviewNode('div','sheet-kicker','FICHA DE PERSONAGEM · D&D 3.5'),reviewNode('h2','',identity.name||'Personagem sem nome'));
 const meta=reviewNode('div','sheet-identity-meta');[[race.nome,'Raça'],['Paladino · Nível 1','Classe'],['Leal e bom','Tendência'],[identity.age?identity.age+' anos · '+(age?age.category:''):'Idade não definida','Idade']].forEach(([v,l])=>{const b=reviewNode('div','sheet-meta-item');b.append(reviewNode('small','',l),reviewNode('strong','',v));meta.append(b);});header.append(meta);
 const hero=reviewNode('div','sheet-hero');hero.append(portraitPanel,header);sheet.append(hero);
 const hp=Math.max(1,10+a.CON.modifier),dex=a.DES.modifier,grid=reviewNode('div','sheet-stat-grid'),stats=reviewSection('Combate e sobrevivência','Valores do Paladino de 1º nível.');
 [['Dado de Vida','d10'],['PV',hp+' PV'],['CA',10+dex+size.ac],['Iniciativa',modifierLabel(dex)],['Deslocamento',String(race.deslocamento||'—')],['Fortitude',modifierLabel(2+a.CON.modifier+racialSaveBonus('fortitude'))],['Reflexos',modifierLabel(dex+racialSaveBonus('reflexos'))],['Vontade',modifierLabel(a.SAB.modifier+racialSaveBonus('vontade'))],['BBA','+1'],['Agarrar',modifierLabel(1+a.FOR.modifier+size.grapple)],['Tamanho',size.label||race.tamanho],['Pontos de perícia',skillPointsSpent()+'/'+skillBudgetTotal()]].forEach(([l,v])=>{const x=reviewNode('div','sheet-stat');x.append(reviewNode('small','',l),reviewNode('strong','',v));grid.append(x);});stats.append(grid);sheet.append(stats);
 const attr=reviewSection('Atributos','Valor final e modificador.'),ag=reviewNode('div','sheet-attribute-grid');keys.forEach(k=>{const x=reviewNode('div','sheet-attribute');x.append(reviewNode('small','',names[k]),reviewNode('strong','',a[k].final),reviewNode('span','',modifierLabel(a[k].modifier)));ag.append(x);});attr.append(ag);sheet.append(attr);
 const racial=reviewSection('Características raciais','Traços e benefícios da raça.'),rg=reviewNode('div','sheet-card-grid');(race.habilidades_raciais||[]).forEach((t,i)=>rg.append(reviewNode('article','sheet-detail-card',String(i+1).padStart(2,'0')+' · '+String(t))));racial.append(rg);sheet.append(racial);
 const skills=reviewSection('Perícias','Graduações e totais; perícias de classe destacadas.'),sg=reviewNode('div','sheet-skill-grid');allAllocatableSkills().forEach(sk=>{const p=skillBreakdown(sk),x=reviewNode('div','sheet-skill'+(skillIsClass(sk)?' is-class':''));x.append(reviewNode('span','sheet-skill-name',sk.nome),reviewNode('strong','sheet-skill-total',modifierLabel(p.total)));sg.append(x);});skills.append(sg);sheet.append(skills);
 const feats=reviewSection('Talentos','Talentos escolhidos no 1º nível.'),fg=reviewNode('div','sheet-card-grid');featSelections.forEach(s=>{const f=featCatalog.find(x=>x.id===s.id);if(f)fg.append(reviewNode('article','sheet-detail-card',f.nome_pt+(s.parameter?' ('+s.parameter+')':'')+' — '+f.descricao_pt));});feats.append(fg);sheet.append(feats);
 const features=reviewSection('Características do Paladino','Benefícios automáticos no 1º nível.'),cg=reviewNode('div','sheet-card-grid');
 cg.append(reviewNode('article','sheet-detail-card','Aura do Bem: a força da aura equivale ao nível de Paladino.'),reviewNode('article','sheet-detail-card','Detectar o Mal: pode usar detectar o mal à vontade como habilidade similar a magia.'),reviewNode('article','sheet-detail-card','Destruir o Mal (1/dia): contra criatura maligna, soma o modificador de Carisma à jogada de ataque e o nível de Paladino ao dano. Contra alvo não maligno, o uso é desperdiçado.'),reviewNode('article','sheet-detail-card','Código de Conduta: deve manter a tendência Leal e Boa, respeitar autoridade legítima, agir com honra, ajudar quem precisa e punir quem ameaça inocentes. Não pode se associar conscientemente a personagens malignos; seus seguidores e companheiros permanentes devem ser Leais e Bons. Um ato maligno voluntário ou violação grave do código faz perder as habilidades de classe.'));
 features.append(cg);sheet.append(features);
 sheet.append(reviewSection('Proficiências do Paladino','Todas as armas simples e marciais; todos os tipos de armadura; todos os escudos, exceto escudo de corpo.'));
 sheet.append(reviewSection('Magias','O Paladino começa a conjurar magias divinas preparadas no 4º nível. Usa Sabedoria; o nível de conjurador é metade do nível de Paladino. No 1º nível não recebe espaços de magia.'));
 const gear=reviewSection('Riqueza inicial','Inventário livre para registro manual.'),gg=reviewNode('div','sheet-equipment-grid'),gold=reviewNode('div','sheet-gold');gold.append(reviewNode('small','','DINHEIRO INICIAL'),reviewNode('strong','',equipment.gold+' po'),reviewNode('span','',equipment.goldRoll.dice.join(' + ')+' × 10'));gg.append(gold);gear.append(gg,reviewNode('p','sheet-muted','Traje gratuito: '+equipment.outfit+'.'));sheet.append(gear);
 sheet.append(reviewNode('footer','sheet-footer','Vínculo RPG · Ficha de criação · Nível 1'));const autoFeatRecords=automaticClassFeatRecords().map(record=>featCatalog.find(feat=>feat.id===record.id)).filter(Boolean);
 if(autoFeatRecords.length){const autoSection=reviewSection('Talentos automáticos de classe','Concedidos pelas regras da classe; não consomem escolhas normais.');const autoGrid=reviewNode('div','sheet-card-grid');autoFeatRecords.forEach(feat=>autoGrid.append(reviewNode('article','sheet-detail-card',feat.nome_pt+' — concedido automaticamente pela classe.')));autoSection.append(autoGrid);sheet.append(autoSection);}
 root.append(sheet);
}
async function saveFinalCharacter(){
 if(isSavingCharacter)return;const note=document.getElementById('save-character-status'),reject=m=>{if(note)note.textContent=m;showError(m);return false;};
 try{if(characterSaved)return reject('Esta ficha já foi salva.');const blockers=[];if(!equipment.goldRoll)blockers.push('role o ouro inicial (6d4 × 10 PO)');if(!identity.name||identity.name.trim().length<2)blockers.push('informe um nome com pelo menos 2 caracteres');if(!result().complete)blockers.push('complete a distribuição dos 25 pontos de atributo');if(featSelections.length!==featSlotCount())blockers.push('escolha '+featSlotCount()+' talento(s)');if(skillPointsSpent()!==skillBudgetTotal())blockers.push('distribua todos os pontos de perícia ('+skillPointsSpent()+'/'+skillBudgetTotal()+')');if(blockers.length)return reject('Ainda falta: '+blockers.join('; ')+'.');}catch(e){return reject(e?.message||'Falha ao validar a ficha.');}
 const button=document.getElementById('save-character-button');isSavingCharacter=true;if(button){button.disabled=true;button.textContent='Salvando…';}
 try{
  if(!createdCharacterId){const {data,error}=await client.rpc('criar_personagem_srd',{p_nome:identity.name.trim(),p_raca_id:raceId,p_classe_id:classId,p_atributos:base});if(error)throw error;if(!data)throw Error('Banco não retornou o ID da ficha.');createdCharacterId=String(data);await saveDraft();}
  let portraitUrl=null;if(identity.portrait?.dataUrl){const blob=dataUrlToBlob(identity.portrait.dataUrl),mime=blob.type||'image/png',ext=mime==='image/jpeg'?'jpg':mime==='image/webp'?'webp':'png',path=user.id+'/'+createdCharacterId+'/portrait.'+ext;const {error}=await client.storage.from('character-portraits').upload(path,blob,{contentType:mime,upsert:true,cacheControl:'3600'});if(error)throw error;portraitUrl=client.storage.from('character-portraits').getPublicUrl(path).data.publicUrl;}
  const calc=result(),abilities={};keys.forEach(k=>abilities[k]={base:calc.abilities[k].base,ajuste_racial:racial(k),ajuste_etario:ageAdjustment(k),final:calc.abilities[k].final,modificador:calc.abilities[k].modifier});
  const skillRows=allAllocatableSkills().map(sk=>{const p=skillBreakdown(sk);return {id:sk.id,nome:sk.nome,atributo:sk.atributo,graduacoes:p.rank,modificador_atributo:p.attribute,bonus_racial:p.racial,bonus_tamanho:p.sizeBonus,bonus_talentos:p.talents,bonus_sinergia:p.synergy,bonus_equipamento:p.equipment,outros:p.other,total:p.total,pericia_de_classe:skillIsClass(sk)};});
  const gold=Number(equipment.gold||0),hp=Math.max(1,10+calc.abilities.CON.modifier),portraitMeta=identity.portrait?{...identity.portrait}:null;if(portraitMeta)delete portraitMeta.dataUrl;
  const identityData={nome:identity.name.trim(),tendencia:'Leal e bom',idade:Number(identity.age),faixa_etaria:identity.age_category,raca:{id:race.id,nome:race.nome,ajustes_atributos:race.ajustes_atributos||{},tamanho:race.tamanho,deslocamento:race.deslocamento,habilidades_raciais:race.habilidades_raciais||[]},caracteristicas_raciais:race.habilidades_raciais||[],retrato:portraitMeta,retrato_url:portraitUrl,atributos_detalhados:abilities,talentos_automaticos_classe:automaticClassFeatRecords(),talentos_detalhados:featSelections.map(x=>({id:x.id,parametro:x.parameter||null})),caracteristicas_classe:{aura_do_bem:{forca:'nível de Paladino',nivel:1},detectar_o_mal:{frequencia:'à vontade',tipo:'habilidade similar a magia'},destruir_o_mal:{usos_diarios:1,bonus_ataque:'modificador de Carisma',dano_adicional:'nível de Paladino',alvo:'criatura maligna'},codigo_de_conduta:{tendencia_obrigatoria:'Leal e bom',regras:['respeitar autoridade legítima','agir com honra','ajudar os necessitados sem favorecer fins malignos ou caóticos','punir quem ameaça inocentes'],associados:'não se associar conscientemente a personagens malignos; seguidores, henchmen e cohorts devem ser Leais e Bons',perda_de_habilidades:'ato maligno voluntário ou violação do código'}},proficiencias:{armas:['Armas simples','Armas marciais'],armaduras:['Leves','Médias','Pesadas'],escudos:['Todos, exceto escudo de corpo']},conjuracao:{tipo:'divina_preparada',atributo:'SAB',nivel_inicio:4,nivel_conjurador:'metade do nível de Paladino'},traje:equipment.outfit};
  const initialEquipment={versao:2,pacote:null,itens:[],ouro_inicial:gold,rolagem_ouro:equipment.goldRoll,formula:'6d4 × 10',traje:equipment.outfit},spellState={version:1,conhecidas:[],preparadas:[],usos:{},tipo_conjuracao:'divina_preparada',nivel_inicio:4,atributo:'SAB'};
  const {error,data}=await client.from('srd_character_sheets').update({atributos:Object.fromEntries(keys.map(k=>[k,calc.abilities[k].final])),pv_atual:hp,pv_max:hp,ouro:gold,talentos:[...featSelections.map(x=>x.id),...automaticClassFeatRecords().map(item=>item.id)],magias_conhecidas:[],pericias_treinadas:skillRows.filter(x=>x.graduacoes>0).map(x=>x.id),pericias:{versao:1,pontos_gastos:skillPointsSpent(),pontos_disponiveis:skillBudgetTotal(),lista:skillRows},magias_preparadas:spellState,equipamento_inicial:initialEquipment,identidade:identityData}).eq('character_id',createdCharacterId).select('character_id').maybeSingle();if(error)throw error;if(!data)throw Error('Não foi possível confirmar os dados da ficha.');
  const characterUpdate={nome:identity.name.trim(),ouro:gold,retrato_url:portraitUrl};if(Number.isInteger(Number(identity.age))&&Number(identity.age)>0)characterUpdate.idade=Number(identity.age);
  const {error:charError,data:charData}=await client.from('characters').update(characterUpdate).eq('id',createdCharacterId).eq('user_id',user.id).select('id').maybeSingle();if(charError)throw charError;if(!charData)throw Error('A ficha foi criada, mas não foi possível confirmar a atualização do personagem. Tente salvar novamente.');
  characterSaved=true;if(note)note.textContent='Ficha salva com sucesso.';button.hidden=true;document.getElementById('review-stage').hidden=true;document.getElementById('creation-panel').hidden=true;window.setTimeout(()=>{if(history.length>1)history.back();else location.replace('index.html');},900);
 }catch(e){const detail=[e?.message,e?.details,e?.hint,e?.code?'Código '+e.code:null].filter(Boolean).join(' · ')||'Não foi possível salvar a ficha.';showError(detail);if(note)note.textContent=detail;if(button){button.disabled=false;button.textContent='Tentar salvar novamente';}}finally{isSavingCharacter=false;}
}
function showReview(){stage='review';renderReview();els.attributeStage.hidden=true;els.identityStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.paladinStage.hidden=true;els.magicStage.hidden=true;document.getElementById('equipment-stage').hidden=true;els.reviewStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar à riqueza inicial';els.continue.hidden=true;const b=document.getElementById('save-character-button');if(b){b.hidden=characterSaved;b.disabled=isSavingCharacter;b.textContent='Salvar ficha e concluir';}els.title.textContent='Ficha completa';els.description.textContent='Confira o personagem antes de salvar.';setProgress('review','Ficha completa','Todas as informações do Paladino reunidas.');saveDraft();}
const SKILL_ATTRIBUTE_NAMES={FOR:'Força',DES:'Destreza',CON:'Constituição',INT:'Inteligência',SAB:'Sabedoria',CAR:'Carisma'};
function normalizeSkillName(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();}
function skillIsClass(skill){const list=Array.isArray(klass&&klass.pericias_classe)?klass.pericias_classe:[];const name=normalizeSkillName(skill.nome);const specialBase=skill._specializationKind==='oficio'?'oficio':skill._specializationKind==='profissao'?'profissao':null;return list.some(entry=>{const normalized=normalizeSkillName(entry);return normalized==='conhecimento (qualquer)'?name.startsWith('conhecimento ('):specialBase?normalized===specialBase:name===normalized;});}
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
function alertnessSkillBonus(skill){const n=normalizeSkillName(skill.nome);return characterHasAlertness()&&(['ouvir','listen','observar','spot'].includes(n))?2:0;}
function paladinSituationalSkillBonus(){return 0;}
function skillBreakdown(skill){
 const ability=result().abilities[skill.atributo];
 const rank=Number(skillRanks[skill.id]||0);
 const attribute=ability?ability.modifier:0;
 const racial=racialSkillBonus(skill);
 const sizeBonus=normalizeSkillName(skill.nome)==='esconder-se'?rules.sizeEffects(race.tamanho).hide:0;
 // These sources are shown separately; they remain zero until a verified
 // feat, synergy, equipment or situational rule is explicitly implemented.
 const talents=alertnessSkillBonus(skill),synergy=0,equipment=0,other=paladinSituationalSkillBonus(skill);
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
function showSkillsStage(){stage='skills';skillsConfirmed=false;els.identityStage.hidden=true;els.attributeStage.hidden=true;els.reviewStage.hidden=true;els.paladinStage.hidden=true;els.magicStage.hidden=true;els.talentsStage.hidden=true;els.skillsStage.hidden=false;document.getElementById('budget-box').hidden=false;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.title.textContent='Perícias';els.description.textContent='Distribua os pontos de perícia do seu Paladino. Todas as perícias permanecem visíveis para consulta e escolha.';setProgress('skills','Escolha as perícias do seu personagem','Distribua os pontos disponíveis entre as perícias. Atributos e bônus raciais entram no total de cada uma.');renderSkills();saveDraft();}
function confirmSkills(){const used=skillPointsSpent();if(used!==skillBudgetTotal()){showError('Distribua todos os pontos de perícia antes de avançar.');return;}clearError();skillsConfirmed=true;saveDraft();showTalentsStage();}
function featSlotCount(){const raceName=normalizeSkillName(race&&race.nome);return raceName==='humano'||raceName==='human'?2:1;}
function featParameterLabel(type){return ({school:'escola de magia',weapon:'arma',weapon_martial:'arma marcial',weapon_exotic:'arma exótica',crossbow:'tipo de besta'})[type]||'opção exigida pelo talento';}
function skillRankForRequirement(key){const names={cavalgar:'Cavalgar',ride:'Cavalgar',adestrar_animais:'Adestrar Animais','handle animal':'Adestrar Animais',sobrevivencia:'Sobrevivência',survival:'Sobrevivência',identificar_magia:'Identificar Magia',spellcraft:'Identificar Magia',concentracao:'Concentração',concentration:'Concentração',furtividade:'Furtividade',hide:'Esconder-se',acrobacia:'Acrobacia',tumble:'Acrobacia',saltar:'Saltar',jump:'Saltar'};const wanted=normalizeSkillName(names[key]||key);const skill=allAllocatableSkills().find(item=>normalizeSkillName(item.nome).replace(/^.*\((.*)\)$/,'$1')===wanted||normalizeSkillName(item.nome)===wanted);return skill?Number(skillRanks[skill.id]||0):0;}
function featParameterKey(value){
 const key=normalizeSkillName(value);
 const aliases={conjuracao:'conjuration',abjuracao:'abjuration',adivinhacao:'divination',encantamento:'enchantment',evocacao:'evocation',ilusao:'illusion',necromancia:'necromancy',transmutacao:'transmutation','bastard sword':'espada bastarda','dwarven waraxe':'machado de guerra anao'};
 return aliases[key]||key;
}
function paladinWeaponProficient(parameter,type){
 const key=featParameterKey(parameter);
 const crossbows=new Set(['besta leve','besta pesada']);
 if(type==='crossbow')return crossbows.has(key)||crossbows.has(({ 'light crossbow':'besta leve','heavy crossbow':'besta pesada'})[key]||'');
 const simple=['ataque desarmado','manopla','adaga','adaga de soco','manopla com cravos','maça leve','foice','clava','maça pesada','estrela da manhã','lança curta','lança longa','bastão','lança','besta pesada','besta leve','dardo','azagaia','funda'];
 const martial=['machado de arremesso','martelo leve','machadinha','kukri','picareta leve','porrete','escudo leve','armadura com cravos','escudo leve com cravos','espada curta','machado de batalha','mangual','espada longa','picareta pesada','rapieira','cimitarra','escudo pesado','escudo pesado com cravos','tridente','martelo de guerra','falchion','glaive','machado grande','clava grande','mangual pesado','espadao','guisarme','alabarda','lance','ranseur','gadanho','arco longo','arco longo composto','arco curto','arco curto composto'];
 const english=['unarmed strike','gauntlet','dagger','punching dagger','spiked gauntlet','light mace','sickle','club','heavy mace','morningstar','shortspear','longspear','quarterstaff','spear','heavy crossbow','light crossbow','dart','javelin','sling','throwing axe','light hammer','handaxe','kukri','light pick','sap','light shield','spiked armor','light spiked shield','short sword','battleaxe','flail','longsword','heavy pick','rapier','scimitar','heavy shield','heavy spiked shield','trident','warhammer','falchion','glaive','greataxe','greatclub','heavy flail','greatsword','guisarme','halberd','lance','ranseur','scythe','longbow','composite longbow','shortbow','composite shortbow'];
 return simple.includes(key)||martial.includes(key)||english.includes(key);
}
function paladinExoticWeapon(parameter){
 const key=featParameterKey(parameter);
 const exotic=new Set(['espada bastarda','machado de guerra anao','mangual duplo','martelo gancho gnomo','martelo-gancho gnomo','kama','nunchaku','sai','siangham','corrente com cravos','chicote','machado duplo orc','espada de duas laminas','urgrosh anao','besta de mao','besta de repeticao leve','besta de repeticao pesada','rede','bolas','shuriken']);
 return exotic.has(key);
}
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
 const martial=['machado de arremesso','martelo leve','machadinha','kukri','picareta leve','porrete','espada curta','machado de batalha','mangual','espada longa','picareta pesada','rapieira','cimitarra','tridente','martelo de guerra','falchion','glaive','machado grande','clava grande','mangual pesado','espadão','guisarme','alabarda','lance','ranseur','gadanho','arco longo','arco longo composto','arco curto','arco curto composto'];
 if(type==='spell_school'&&!schools.includes(key))errors.push('Escolha uma das oito escolas de magia.');
 if(type==='skill'&&!visibleSkillCatalog().some(skill=>normalizeSkillName(skill.nome)===normalizeSkillName(parameter)))errors.push('Escolha uma perícia existente no catálogo.');
 if(type==='crossbow'){const valid=['besta de mao','besta leve','besta pesada','hand crossbow','light crossbow','heavy crossbow'];if(!valid.includes(key))errors.push('Escolha uma besta de mão, leve ou pesada.');else{const classKey=klass&&klass.class_key,isHand=['besta de mao','hand crossbow'].includes(key),selected=[...(Array.isArray(featSelections)?featSelections:[])];if(typeof fighterBonusFeat!=='undefined'&&fighterBonusFeat)selected.push(fighterBonusFeat);const hasExotic=selected.some(item=>item&&item.id==='srd35_feat_exotic_weapon_proficiency'&&featParameterKey(item.parameter||item.parametro)===key);if(isHand&&classKey!=='rogue'&&!hasExotic)errors.push('Proficiência com besta de mão: Rogue ou Usar Arma Exótica (besta de mão).');if(!isHand&&classKey==='druid')errors.push('O Druida não possui proficiência com bestas leves ou pesadas.');}}
 if(type==='weapon_martial'&&!martial.includes(key))errors.push('Escolha uma arma marcial válida do D&D 3.5.');


 return errors;
}
function featEligibility(feat,parameterValue){
 const req=feat.requisitos&&typeof feat.requisitos==='object'?feat.requisitos:{},abilities=result().abilities||{},reasons=[];
 if(typeof automaticClassFeatRecords==='function'&&automaticClassFeatRecords().some(record=>record.id===feat.id))reasons.push('Este talento é concedido automaticamente pela classe e não precisa ser escolhido.');
 const parameter=String(parameterValue||'').trim(),parameterKey=featParameterKey(parameter),abilityFields={for_min:['FOR','Força'],des_min:['DES','Destreza'],con_min:['CON','Constituição'],int_min:['INT','Inteligência'],sab_min:['SAB','Sabedoria'],car_min:['CAR','Carisma']};
 Object.entries(abilityFields).forEach(([field,entry])=>{const [key,label]=entry;if(Number(req[field]||0)>Number(abilities[key]&&abilities[key].final||0))reasons.push(label+' '+req[field]);});
 const currentBab=klass&&klass.class_key==='paladin'?1:0,currentCasterLevel=0;
 if(Number(req.bab_min||0)>currentBab)reasons.push('Bônus Base de Ataque +'+req.bab_min);
 if(Number(req.caster_level_min||0)>currentCasterLevel)reasons.push('Nível de conjurador '+req.caster_level_min);
 if(Number(req.character_level_min||0)>1)reasons.push('Nível de personagem '+req.character_level_min);
 if(req.class_key_required&&req.class_key_required!==klass.class_key)reasons.push('Classe exigida: '+req.class_key_required);
 if(Number(req.class_level_min||0)>1)reasons.push('Nível de classe '+req.class_level_min);
 if(Array.isArray(req.feat_ids))req.feat_ids.forEach(id=>{if(!featSelections.some(item=>item.id===id)&&!(typeof automaticClassFeatRecords==='function'&&automaticClassFeatRecords().some(record=>record.id===id))){const dependency=featCatalog.find(item=>item.id===id);reasons.push(dependency?dependency.nome_pt:'outro talento obrigatório');}});
 if(req.feat_parameters&&typeof req.feat_parameters==='object')Object.entries(req.feat_parameters).forEach(([id,requiredParameter])=>{if(!featSelections.some(item=>item.id===id&&featParameterKey(item.parameter)===featParameterKey(requiredParameter))){const dependency=featCatalog.find(item=>item.id===id);reasons.push((dependency?dependency.nome_pt:'Talento obrigatório')+' ('+requiredParameter+')');}});
 if(Array.isArray(req.feat_parameter_matches)&&parameter)req.feat_parameter_matches.forEach(id=>{if(!featSelections.some(item=>item.id===id&&featParameterKey(item.parameter)===parameterKey)){const dependency=featCatalog.find(item=>item.id===id);reasons.push('A mesma escolha de '+(dependency?dependency.nome_pt:'talento exigido'));}});
 if(req.skill_ranks&&typeof req.skill_ranks==='object'){const labels={cavalgar:'Cavalgar',ride:'Cavalgar',adestrar_animais:'Adestrar Animais','handle animal':'Adestrar Animais',sobrevivencia:'Sobrevivência',survival:'Sobrevivência',identificar_magia:'Identificar Magia',spellcraft:'Identificar Magia',concentracao:'Concentração',concentration:'Concentração'};Object.entries(req.skill_ranks).forEach(([key,minimum])=>{if(skillRankForRequirement(key)<Number(minimum))reasons.push('Graduações em '+(labels[key]||key.replace(/_/g,' '))+' '+minimum);});}
 if(req.special_ability_required){const missingAbility=specialAbilityRequirementMissing(req.special_ability_required);if(missingAbility)reasons.push(missingAbility);}
 if(req.weapon_proficiency_required&&parameter&&req.parameter_type!=='crossbow'&&!paladinWeaponProficient(parameter,req.parameter_type))reasons.push('O Paladino não possui proficiência com '+parameter+'.');
 if(req.parameter_type==='weapon_exotic'&&parameter&&!paladinExoticWeapon(parameter))reasons.push('Escolha uma arma exótica válida do catálogo D&D 3.5.');
 if(req.conditional_ability_min&&parameter){Object.entries(req.conditional_ability_min).forEach(([key,condition])=>{const params=Array.isArray(condition.parameters)?condition.parameters.map(featParameterKey):[];if(params.includes(parameterKey)&&Number(abilities[key]&&abilities[key].final||0)<Number(condition.minimum||0))reasons.push((key==='FOR'?'Força':key)+' '+condition.minimum+' para '+parameter);});}
 if(req.dynamic_prerequisites)reasons.push(String(req.dynamic_prerequisites));
 const supported=new Set(['raw','type','audit_status','source_url','source_url_primary','official_catalog_index','bab_min','caster_level_min','character_level_min','class_key_required','class_level_min','for_min','des_min','con_min','int_min','sab_min','car_min','feat_ids','skill_ranks','special_ability_required','weapon_proficiency_required','feat_parameters','feat_parameter_matches','dynamic_prerequisites','parameter_type','repeatable','repeatable_mode','conditional_ability_min']);
 if(Object.keys(req).some(key=>!supported.has(key)))reasons.push('Pré-requisito não interpretado automaticamente');
 const knownConstraint=Object.keys(req).some(key=>!['raw','type','audit_status','source_url','source_url_primary','official_catalog_index','parameter_type','repeatable','repeatable_mode'].includes(key));
 if(req.raw&&String(req.raw).trim()&&String(req.raw).trim().toLowerCase()!=='nenhum.'&&!knownConstraint)reasons.push('Pré-requisito textual precisa de conferência');
 featParameterTypeErrors(req,parameter,abilities).forEach(reason=>reasons.push(reason));
 const priorSelections=featSelections.filter(item=>item.id===feat.id);if(priorSelections.length&&!req.repeatable)reasons.push('Este talento já foi escolhido.');if(priorSelections.length&&req.repeatable_mode==='different_parameter'&&parameter&&priorSelections.some(item=>featParameterKey(item.parameter)===featParameterKey(parameter)))reasons.push('Este talento já foi escolhido com essa opção.');return {eligible:reasons.length===0,reasons};
}
function automaticClassFeatRecords(){
 const grants={barbarian:['srd35_feat_shield_proficiency'],bard:['srd35_feat_shield_proficiency'],cleric:['srd35_feat_shield_proficiency'],druid:['srd35_feat_shield_proficiency'],fighter:['srd35_feat_shield_proficiency','srd35_feat_tower_shield_proficiency'],paladin:['srd35_feat_shield_proficiency'],ranger:['srd35_feat_shield_proficiency']};
 return (grants[klass&&klass.class_key]||[]).map(id=>({id,parametro:null,origem:'talento concedido automaticamente pela classe'}));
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
   const bullet=line.match(/^(?:[-•*]|\d+[.)])\s+(.+)$/);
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
  const action=document.createElement('button');action.type='button';action.className='feat-select-button';action.textContent=chosen&&!repeatable?'Remover seleção':chosen&&repeatable?'Adicionar outra escolha':eligibility.eligible?'Escolher talento':'Indisponível';action.disabled=repeatable?(!eligibility.eligible||featSelections.length>=slots):!chosen&&(!eligibility.eligible||featSelections.length>=slots);action.addEventListener('click',event=>{event.stopPropagation();if(chosen&&!repeatable){featSelections=featSelections.filter(item=>item.id!==feat.id);}else{if(featSelections.length>=slots){showError('Você já escolheu todos os talentos disponíveis.');return;}const parameter=parameterInput?parameterInput.value.trim():'';if(feat.exige_parametro&&!parameter){showError('Informe a opção exigida por este talento.');return;}const currentEligibility=featEligibility(feat,parameter);if(!currentEligibility.eligible){showError(currentEligibility.reasons.join(' · '));return;}featSelections.push({id:feat.id,parameter});}clearError();saveDraft();renderTalents();});card.append(action);
  card.addEventListener('click',()=>openFeatDetail(feat));card.addEventListener('keydown',event=>{if(event.target===card&&(event.key==='Enter'||event.key===' ')){event.preventDefault();openFeatDetail(feat);}});
  els.talentsGrid.append(card);
 });
 els.continue.disabled=featSelections.length!==slots;
 els.continue.textContent=featSelections.length===slots?'Confirmar talentos':'Escolha '+(slots-featSelections.length)+' talento(s)';
}
function showTalentsStage(){stage='talents';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.paladinStage.hidden=true;els.magicStage.hidden=true;els.reviewStage.hidden=true;els.talentsStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar às perícias';els.title.textContent='Talentos';els.description.textContent='Escolha os talentos permitidos pelas regras para seu personagem de 1º nível.';setProgress('talents','Escolha os talentos do seu personagem','Os talentos disponíveis são verificados pelos atributos, nível, perícias e pré-requisitos já preenchidos.');renderTalents();saveDraft();}
function confirmTalents(){if(featSelections.length!==featSlotCount()){showError('Escolha todos os talentos disponíveis antes de avançar.');return;}const invalid=featSelections.map(item=>featCatalog.find(feat=>feat.id===item.id)).filter(feat=>!feat||!featEligibility(feat).eligible);if(invalid.length){showError('Um talento selecionado perdeu um pré-requisito. Revise as escolhas destacadas antes de confirmar.');renderTalents();return;}clearError();saveDraft();showPaladinFeaturesStage();}

const PALADIN_FAVORED_ENEMIES=[
['aberracoes','Aberrações','🧬','Criaturas aberrantes'],['animais','Animais','🐾','Criaturas do tipo animal'],['construtos','Construtos','⚙️','Criaturas artificiais animadas'],['dragoes','Dragões','🐉','Criaturas do tipo dragão'],['elementais','Elementais','🌪️','Criaturas elementais'],['fadas','Fadas','🧚','Criaturas do tipo fada'],['gigantes','Gigantes','🗿','Criaturas do tipo gigante'],
['humanoide_aquatico','Humanoide (aquático)','🌊','Humanoides com subtipo aquático'],['humanoide_anão','Humanoide (anão)','⛏️','Humanoides com subtipo anão'],['humanoide_elfo','Humanoide (elfo)','🏹','Humanoides com subtipo elfo'],['humanoide_gnoll','Humanoide (gnoll)','🐺','Humanoides com subtipo gnoll'],['humanoide_gnomo','Humanoide (gnomo)','🧙','Humanoides com subtipo gnomo'],['humanoide_goblinoide','Humanoide (goblinoide)','👺','Goblins, hobgoblins e bugbears'],['humanoide_halfling','Humanoide (halfling)','🍃','Humanoides com subtipo halfling'],['humanoide_humano','Humanoide (humano)','🧑','Humanoides com subtipo humano'],['humanoide_orc','Humanoide (orc)','🪓','Orcs e humanoides com subtipo orc'],['humanoide_reptiliano','Humanoide (reptiliano)','🦎','Humanoides com subtipo reptiliano'],
['bestas_magicas','Bestas mágicas','🦄','Criaturas do tipo besta mágica'],['humanoides_monstruosos','Humanoides monstruosos','👹','Criaturas do tipo humanoide monstruoso'],['limos','Limos','🫧','Criaturas do tipo limo'],
['extraplanar_ar','Extraplanar (ar)','🌬️','Extraplanares com subtipo ar'],['extraplanar_caotico','Extraplanar (caótico)','🌀','Extraplanares com subtipo caótico'],['extraplanar_terra','Extraplanar (terra)','🪨','Extraplanares com subtipo terra'],['extraplanar_mal','Extraplanar (mal)','🔥','Extraplanares com subtipo mal'],['extraplanar_fogo','Extraplanar (fogo)','🔥','Extraplanares com subtipo fogo'],['extraplanar_bom','Extraplanar (bom)','✨','Extraplanares com subtipo bom'],['extraplanar_ordem','Extraplanar (ordem)','⚖️','Extraplanares com subtipo ordem'],['extraplanar_nativo','Extraplanar (nativo)','🌍','Extraplanares com subtipo nativo'],['extraplanar_agua','Extraplanar (água)','🌊','Extraplanares com subtipo água'],
['plantas','Plantas','🌿','Criaturas do tipo planta'],['mortos_vivos','Mortos-vivos','💀','Criaturas do tipo morto-vivo'],['vermes','Vermes','🪱','Criaturas do tipo verme']
].map(([id,name,icon,summary])=>({id,name,icon,summary}));
function paladinFavoredEnemy(){return null;}
function paladinChoiceErrors(){return [];}
function paladinChoiceStatus(){return {valid:true,errors:[]};}
function renderPaladinFeatures(){
 const root=els.favoredEnemiesGrid;if(!root)return;root.replaceChildren();
 const features=[
  {icon:'✧',name:'Aura do Bem',summary:'A força da aura é equivalente ao nível de Paladino. No 1º nível, sua aura é fraca.'},
  {icon:'◉',name:'Detectar o Mal',summary:'Pode usar detectar o mal à vontade, conforme a descrição da habilidade similar a magia.'},
  {icon:'⚔',name:'Destruir o Mal · 1/dia',summary:'Contra criatura maligna, soma Carisma ao ataque e o nível de Paladino ao dano.'},
  {icon:'⚖',name:'Código de Conduta',summary:'Tendência Leal e Boa; agir com honra, respeitar autoridade, ajudar os necessitados e proteger inocentes.'}
 ];
 features.forEach(item=>{const card=document.createElement('article');card.className='deity-banner paladin-banner paladin-feature-card';const art=document.createElement('span');art.className='deity-banner-art paladin-icon';art.textContent=item.icon;const name=document.createElement('span');name.className='deity-banner-name';name.textContent=item.name;const summary=document.createElement('span');summary.className='deity-banner-meta';summary.textContent=item.summary;card.append(art,name,summary);root.append(card);});
 const summary=document.getElementById('paladin-selection-summary');if(summary){summary.textContent='Aura do Bem, Detectar o Mal e Destruir o Mal são recebidos no 1º nível. O Código de Conduta acompanha a classe e não é uma escolha.';}
 els.continue.disabled=false;els.continue.textContent='Confirmar características';
}
function showPaladinFeaturesStage(){
 stage='paladin';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.paladinStage.hidden=false;els.magicStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=true;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos talentos';els.title.textContent='Características do Paladino';els.description.textContent='Confira as características que a classe concede automaticamente no 1º nível.';setProgress('paladin','Características do Paladino','Aura do Bem, Detectar o Mal e Destruir o Mal são concedidos automaticamente.');renderPaladinFeatures();saveDraft();
}
function advanceFromPaladinFeatures(){clearError();saveDraft();showMagicStage();}
function paladinSpellLevel(spell){const match=String(spell&&spell.nivel||'').match(/(?:^|[,\s])Pal\s*(\d+)(?:[,\s]|$)/i);return match?Number(match[1]):null;}
function paladinSpellCircleLabel(spell){const n=paladinSpellLevel(spell);return n!==null?'Magias de '+n+'º círculo':'Círculo não informado';}
function renderPaladinSpellDescription(raw,root){
 const text=String(raw||'').replace(/\r\n?/g,'\n').replaceAll('\\\\n','\n').replaceAll('\\n','\n').replace(/\n{3,}/g,'\n\n').trim();
 const lines=text.split(/\n+/).map(line=>line.trim()).filter(Boolean),metadata=[],body=[];
 const labels=['Nível','Escola','Componentes','Tempo de Execução','Tempo de Conjuração','Alcance','Alvo','Alvos','Área','Efeito','Efeitos','Duração','Teste de Resistência','Resistência à Magia','Foco','Componente Material','Custo em XP'];
 lines.forEach(line=>{const label=labels.find(item=>line.toLocaleLowerCase('pt-BR').startsWith(item.toLocaleLowerCase('pt-BR')+':'));if(label)metadata.push({label,value:line.slice(label.length+1).trim()});else body.push(line);});
 root.replaceChildren();
 if(metadata.length){const grid=document.createElement('div');grid.className='paladin-spell-detail-meta';metadata.forEach(field=>{const item=document.createElement('div');item.className='paladin-spell-detail-field';const label=document.createElement('small');label.textContent=field.label;const value=document.createElement('strong');value.textContent=field.value;item.append(label,value);grid.append(item);});root.append(grid);}
 const prose=document.createElement('div');prose.className='paladin-spell-detail-prose';let list=null;
 body.forEach(line=>{const bullet=line.match(/^(?:[-•*]|\d+[.)])\s+(.+)$/);if(bullet){if(!list){list=document.createElement('ul');prose.append(list);}const li=document.createElement('li');li.textContent=bullet[1];list.append(li);return;}list=null;const p=document.createElement('p');p.textContent=line;prose.append(p);});
 if(prose.childNodes.length)root.append(prose);
}
function openPaladinSpellDetail(spell){
 const modal=document.getElementById('paladin-spell-detail-modal'),title=document.getElementById('paladin-spell-detail-title'),content=document.getElementById('paladin-spell-detail-content');
 title.textContent='📖  '+spell.nome_pt;content.replaceChildren();
 const meta=document.createElement('p');meta.className='feat-detail-category';meta.textContent=(spell.escola||'Escola não informada')+' · '+paladinSpellCircleLabel(spell);content.append(meta);
 const body=document.createElement('div');body.className='paladin-spell-detail-body';renderPaladinSpellDescription(spell.descricao_pt,body);content.append(body);
 const note=document.createElement('p');note.className='spell-specialization-note';note.textContent='Consulta informativa: no 1º nível, esta magia não pode ser selecionada, preparada ou conjurada pelo Paladino.';content.append(note);
 modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('feat-detail-open');
}
function closePaladinSpellDetail(){const modal=document.getElementById('paladin-spell-detail-modal');if(!modal)return;modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('feat-detail-open');}
function uniqueSpellCatalog(list){
 const map=new Map();
 (Array.isArray(list)?list:[]).forEach(spell=>{
  const name=normalizeSkillName(spell.nome_pt||spell.nome||''),circle=Number.isFinite(Number(spell.circulo))?Number(spell.circulo):String(spell.nivel||'');
  const key=name+'|'+circle,old=map.get(key),score=item=>(String(item.descricao_pt||'').length)+(item.nivel?10000:0)+(item.escola?100:0);
  if(!old||score(spell)>score(old))map.set(key,spell);
 });
 return [...map.values()].sort((a,b)=>(Number(a.circulo)||0)-(Number(b.circulo)||0)||String(a.nome_pt||'').localeCompare(String(b.nome_pt||''),'pt-BR'));
}
function renderPaladinSpellCatalog(){spellCatalog=uniqueSpellCatalog(spellCatalog);
 const root=els.spellCatalog;if(!root)return;const q=normalizeSkillName(els.spellSearch?.value||'');
 const spells=spellCatalog.filter(spell=>!q||normalizeSkillName([spell.nome_pt,spell.descricao_pt,spell.escola].join(' ')).includes(q));
 if(els.spellStatus)els.spellStatus.textContent=spells.length+' de '+spellCatalog.length+' magias do Paladino · catálogo completo para consulta';
 root.replaceChildren();
 const circles=[...new Set(spells.map(paladinSpellLevel).filter(n=>n!==null))].sort((a,b)=>a-b);
 circles.forEach(circle=>{const section=document.createElement('section');section.className='paladin-spell-level';const heading=document.createElement('h4');heading.textContent='Magias de '+circle+'º círculo · '+spells.filter(s=>paladinSpellLevel(s)===circle).length+' magias';section.append(heading);const grid=document.createElement('div');grid.className='paladin-spell-grid';
 spells.filter(s=>paladinSpellLevel(s)===circle).forEach(spell=>{const card=document.createElement('button');card.type='button';card.className='paladin-spell-card';const school=document.createElement('small');school.textContent=spell.escola||'Escola não informada';const name=document.createElement('strong');name.textContent=spell.nome_pt;const summary=document.createElement('span');const plain=String(spell.descricao_pt).replace(/\s+/g,' ').trim();summary.textContent=plain.slice(0,190)+(plain.length>190?'…':'');const mark=document.createElement('em');mark.textContent='Ver descrição e informações completas';card.append(school,name,summary,mark);card.addEventListener('click',()=>openPaladinSpellDetail(spell));grid.append(card);});
 section.append(grid);root.append(section);});
 if(!spells.length)root.textContent=spellCatalog.length?'Nenhuma magia corresponde à busca.':'O catálogo de magias do Paladino não possui registros em português disponíveis.';
}

function showMagicStage(){stage='magic';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.paladinStage.hidden=true;els.magicStage.hidden=false;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=true;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar às características';els.continue.hidden=false;els.continue.disabled=false;els.continue.textContent='Avançar para riqueza inicial';els.title.textContent='Magias do Paladino';els.description.textContent='A conjuração do Paladino começa no 4º nível. No 1º nível, não há magias para escolher ou preparar.';setProgress('magic','Consulte as magias do Paladino','Veja as magias e suas informações completas. A conjuração só começa no 4º nível.');renderPaladinSpellCatalog();saveDraft();}
function renderEquipment(){const gold=document.getElementById('equipment-gold');if(gold)gold.textContent=equipment.goldRoll?equipment.gold+' po':'Aguardando rolagem';const roll=document.getElementById('equipment-gold-roll');if(roll)roll.textContent=equipment.goldRoll?'Dados: '+equipment.goldRoll.dice.join(' + ')+' = '+equipment.goldRoll.total+' × 10 = '+equipment.gold+' po':'Role 6d4 e multiplique o total por 10 para obter as PO iniciais do Paladino.';const button=document.getElementById('equipment-roll-gold');if(button)button.disabled=!!equipment.goldRoll;const outfit=document.getElementById('equipment-outfit');if(outfit)outfit.value=equipment.outfit||'Traje de viajante';const status=document.getElementById('equipment-status');if(status)status.textContent='Nenhum kit inicial será fornecido. Role o ouro da classe; o traje comum é gratuito.';els.continue.disabled=!equipment.goldRoll;els.continue.textContent=equipmentConfirmed?'Voltar à ficha completa':'Confirmar riqueza inicial';}
function showEquipmentStage(){stage='equipment';equipment.packageVersion=2;equipment.packageId=null;equipment.items=[];els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.paladinStage.hidden=true;els.magicStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar às magias';els.continue.hidden=false;els.title.textContent='Riqueza inicial';els.description.textContent='Role o ouro inicial previsto para o Paladino. O inventário ficará vazio para você escolher os itens depois.';setProgress('equipment','Defina sua riqueza inicial','O Paladino rola 6d4 × 10 PO. Não há kit inicial nesta etapa.');renderEquipment();saveDraft();}
function rollPaladinStartingGold(){if(equipment.goldRoll)return;const dice=Array.from({length:6},()=>1+Math.floor(Math.random()*4)),total=dice.reduce((a,b)=>a+b,0),gold=total*10;equipment.gold=gold;equipment.goldRoll={dice,total,multiplier:10,gold,formula:'6d4 × 10'};equipmentConfirmed=false;renderEquipment();saveDraft();}
function confirmEquipment(){if(!equipment.goldRoll){showError('Role 6d4 × 10 para registrar o dinheiro inicial.');return;}equipmentConfirmed=true;clearError();renderEquipment();saveDraft();showReview();}
function confirmAttributes(){const calc=result();if(!calc.complete){showError('Distribua exatamente os 25 pontos para avançar.');return;}confirmed=true;saveDraft();showSkillsStage();}
function showIdentity(){stage='identity';els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.paladinStage.hidden=true;els.magicStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.continue.textContent='Avançar para atributos';els.continue.disabled=false;els.title.textContent='Identidade do personagem';els.description.textContent='Dê um nome ao personagem e registre os detalhes que quiser levar para a campanha.';setProgress('identity','Dê identidade ao seu personagem','Escolha um nome e acrescente detalhes narrativos se desejar. Raça, classe e nível já estão definidos.');writeIdentity();saveDraft();document.getElementById('identity-name').focus();}
function backFromIdentity(){readIdentity();stage='identity';els.identityStage.hidden=false;els.attributeStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=true;els.back.textContent='Editar atributos';els.continue.textContent='Continuar: identidade';els.continue.disabled=false;els.title.textContent='Atributos definidos';els.description.textContent='Confira os resultados calculados automaticamente antes de seguir.';setProgress('attributes','Confira os atributos do personagem','Os valores finais já incluem os ajustes raciais. Eles são calculados pelo sistema e não podem ser editados diretamente.');saveDraft();}
function editAttributes(){confirmed=false;stage='attributes';saveDraft();els.attributeStage.hidden=false;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.paladinStage.hidden=true;els.magicStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=true;document.getElementById('budget-box').hidden=false;document.getElementById('budget-caption').textContent='PONTOS UTILIZADOS';els.back.hidden=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Cada atributo começa em 8. Use os controles para distribuir seu orçamento.';setProgress('attributes','Construa os atributos do seu personagem','Distribua os 25 pontos entre os seis atributos. Os ajustes da sua raça são aplicados automaticamente e não consomem pontos.');render();}
function saveIdentity(){if(klass&&klass.class_key==='paladin')identity.alignment='Leal e bom';readIdentity();if(!String(identity.name||'').trim()){showError('Informe o nome do personagem para continuar.');document.getElementById('identity-name').focus();return;}const age=ageInfo();if(!age){showError('Escolha uma faixa etária e informe uma idade dentro dos limites da raça.');document.getElementById('identity-age-category').focus();return;}clearError();identity.name=String(identity.name).trim();stage='attributes';saveDraft();els.identityStage.hidden=true;els.attributeStage.hidden=false;els.magicStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=false;els.back.hidden=false;els.back.textContent='Voltar à identidade';els.continue.textContent='Avançar';els.continue.disabled=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Distribua os 25 pontos. Os ajustes raciais e etários serão aplicados automaticamente ao resultado.';setProgress('attributes','Construa os atributos do seu Paladino','Distribua os 25 pontos entre os seis atributos. A raça e a idade aplicam seus ajustes automaticamente, sem consumir pontos.');render();}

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
 if(raceResult.error)throw raceResult.error;if(classResult.error)throw classResult.error;const [skillsResult,featsResult,spellsResult]=await Promise.all([client.from('srd_skills').select('id,nome,atributo,treinada_apenas,penalidade_armadura,descricao,dados_tecnicos,source_status').eq('source_status','verified_srd').order('nome'),client.from('srd_feats').select('id,nome_pt,descricao_pt,requisitos,exige_parametro').order('nome_pt'),client.from('srd_spells').select('id,nome_pt,descricao_pt,nivel,circulo,escola,classes').contains('classes',['paladin']).order('circulo').order('nome_pt')]);if(skillsResult.error)throw skillsResult.error;if(featsResult.error)throw featsResult.error;if(spellsResult.error)throw spellsResult.error;skillCatalog=skillsResult.data||[];spellCatalog=(spellsResult.data||[]).filter(x=>x.nome_pt&&x.descricao_pt&&paladinSpellLevel(x)!==null);featCatalog=(featsResult.data||[]).filter(x=>x.nome_pt&&x.descricao_pt&&x.id!=='srd35_feat_track');trackFeatRecord=null;
 race=raceResult.data;klass=classResult.data;
 if(!race||!klass)throw new Error('Não foi possível recuperar a raça ou classe selecionada anteriormente.');
 if(klass.class_key!=='paladin')throw new Error('Esta ficha é exclusiva da classe Paladino.');const alignmentField=document.getElementById('identity-alignment');if(alignmentField){alignmentField.value='Leal e bom';alignmentField.disabled=true;}identity.alignment='Leal e bom';
 els.race.textContent=race.nome;document.getElementById('class-context').textContent=klass.nome+' · Nível 1';
 draftKey='vinculo:dnd35:creation:v4:'+user.id+':'+raceId+':'+classId+':'+draftId;
 const saved=localStorage.getItem(draftKey);let savedStage='identity';
 if(saved){try{const parsed=JSON.parse(saved);if(parsed.version===3&&parsed.base){const candidate=rules.calculateAbilityDistribution(parsed.base,race.ajustes_atributos||{});if(candidate.valid){base={...parsed.base};confirmed=!!parsed.confirmed&&candidate.complete;identity=parsed.identity&&typeof parsed.identity==='object'?parsed.identity:{};skillRanks=parsed.skillRanks&&typeof parsed.skillRanks==='object'?parsed.skillRanks:{};skillSpecializations=parsed.skillSpecializations&&typeof parsed.skillSpecializations==='object'?{oficio:Array.isArray(parsed.skillSpecializations.oficio)?parsed.skillSpecializations.oficio:[],profissao:Array.isArray(parsed.skillSpecializations.profissao)?parsed.skillSpecializations.profissao:[]}: {oficio:[],profissao:[]};skillSpecializationOrder=Array.isArray(parsed.skillSpecializationOrder)?parsed.skillSpecializationOrder:[];['oficio','profissao'].forEach(kind=>(skillSpecializations[kind]||[]).forEach(name=>{const key=specializationOrderKey(kind,name);if(!skillSpecializationOrder.includes(key))skillSpecializationOrder.push(key);}));skillsConfirmed=!!parsed.skillsConfirmed;featSelections=Array.isArray(parsed.featSelections)?parsed.featSelections.filter(item=>item&&typeof item.id==='string').map(item=>({id:item.id,parameter:String(item.parameter||'')})):[];paladinFeatures={};equipment=parsed.equipment&&typeof parsed.equipment==='object'?{packageVersion:2,packageId:null,items:[],gold:parsed.equipment.gold===null||parsed.equipment.gold===undefined?null:Number(parsed.equipment.gold),goldRoll:parsed.equipment.goldRoll||null,outfit:FREE_CLOTHING_OUTFITS.includes(parsed.equipment.outfit)?parsed.equipment.outfit:'Traje de viajante'}:{packageVersion:2,packageId:null,items:[],gold:null,goldRoll:null,outfit:'Traje de viajante'};equipmentConfirmed=!!parsed.equipmentConfirmed&&!!equipment.goldRoll;createdCharacterId=parsed.createdCharacterId?String(parsed.createdCharacterId):null;characterSaved=!!parsed.characterSaved;savedStage=parsed.stage||'attributes';identity.alignment='Leal e bom';if(savedStage==='wizard'||savedStage==='sorcerer')savedStage='paladin';if(savedStage==='spellbook'||savedStage==='known-spells')savedStage='magic';if(identity.portrait&&identity.portrait.dataUrl){portraitDirty=true;await storePortrait(dataUrlToBlob(identity.portrait.dataUrl));delete identity.portrait.dataUrl;}}}}catch(error){if(identity.portrait)throw error;localStorage.removeItem(draftKey);}}
 if(identity.portrait&&!identity.portrait.dataUrl){const stored=await readStoredPortrait();if(stored)identity.portrait.dataUrl=await blobToDataUrl(stored);}els.loading.hidden=true;els.panel.hidden=false;setupPortraitTools();render();
 document.getElementById('budget-caption').textContent='PONTOS UTILIZADOS';if(savedStage==='talents')showTalentsStage();else if(savedStage==='skills')showSkillsStage();else if(savedStage==='paladin')showPaladinFeaturesStage();else if(savedStage==='magic'||savedStage==='known-spells')showMagicStage();else if(savedStage==='equipment')showEquipmentStage();else if(savedStage==='review')showReview();else if(savedStage==='attributes')editAttributes();else showIdentity();
}
els.continue.addEventListener('click',()=>{if(stage==='identity')saveIdentity();else if(stage==='attributes')confirmAttributes();else if(stage==='skills')confirmSkills();else if(stage==='talents')confirmTalents();else if(stage==='paladin')advanceFromPaladinFeatures();else if(stage==='magic')showEquipmentStage();else if(stage==='equipment')confirmEquipment();});
els.back.addEventListener('click',()=>{if(stage==='attributes')showIdentity();else if(stage==='skills')editAttributes();else if(stage==='talents')showSkillsStage();else if(stage==='paladin')showTalentsStage();else if(stage==='magic')showPaladinFeaturesStage();else if(stage==='equipment')showMagicStage();else if(stage==='review')showEquipmentStage();});
['name','alignment','age','age-category'].forEach(key=>{const field=document.getElementById('identity-'+key);field.addEventListener('input',()=>{clearError();readIdentity();if(key==='age-category')updateAgeControls();if(stage==='identity'){els.continue.disabled=false;els.continue.textContent='Avançar para atributos';}if(stage==='attributes')render();saveDraft();});field.addEventListener('change',()=>{if(key==='age-category')updateAgeControls();readIdentity();saveDraft();});});
document.getElementById('paladin-spell-search').addEventListener('input',renderPaladinSpellCatalog);document.getElementById('paladin-spell-detail-close').addEventListener('click',closePaladinSpellDetail);document.getElementById('paladin-spell-detail-modal').addEventListener('click',e=>{if(e.target.id==='paladin-spell-detail-modal')closePaladinSpellDetail();});document.getElementById('equipment-roll-gold').addEventListener('click',rollPaladinStartingGold);document.getElementById('equipment-outfit').addEventListener('change',e=>{equipment.outfit=e.target.value;equipmentConfirmed=false;renderEquipment();saveDraft();});document.getElementById('save-character-button').addEventListener('click',saveFinalCharacter);document.getElementById('feat-detail-close').addEventListener('click',closeFeatDetail);document.getElementById('feat-detail-modal').addEventListener('click',e=>{if(e.target.id==='feat-detail-modal')closeFeatDetail();});document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeFeatDetail();closePaladinSpellDetail();}});document.getElementById('add-craft-specialization').addEventListener('click',()=>addSkillSpecialization('oficio'));document.getElementById('add-profession-specialization').addEventListener('click',()=>addSkillSpecialization('profissao'));['craft-specialization-input','profession-specialization-input'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById(id==='craft-specialization-input'?'add-craft-specialization':'add-profession-specialization').click();}}));
init().catch(error=>{els.loading.hidden=false;els.loading.textContent=error&&error.message?error.message:'Não foi possível iniciar a criação.';els.loading.setAttribute('role','alert');});
})();