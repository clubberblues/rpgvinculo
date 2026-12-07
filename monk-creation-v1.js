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
const MONK_AUTO_FEAT_ID='srd35_feat_improved_unarmed_strike';
const MONK_BONUS_FEAT_IDS=['srd35_feat_improved_grapple','srd35_feat_stunning_fist'];
const FREE_CLOTHING_OUTFITS=['Traje de artesão','Traje de artista','Traje de explorador','Traje de monge','Traje de camponês','Traje de estudioso','Traje de viajante'];
const els={monkBonusGrid:document.getElementById('monk-bonus-feats-grid'),loading:document.getElementById('loading'),panel:document.getElementById('creation-panel'),race:document.getElementById('race-context'),error:document.getElementById('error'),attributes:document.getElementById('attributes'),budget:document.getElementById('budget-value'),fill:document.getElementById('budget-fill'),remaining:document.getElementById('remaining-label'),draft:document.getElementById('draft-status'),continue:document.getElementById('continue-button'),back:document.getElementById('back-button'),attributeStage:document.getElementById('attribute-stage'),reviewStage:document.getElementById('review-stage'),identityStage:document.getElementById('identity-stage'),title:document.getElementById('panel-title'),description:document.getElementById('panel-description'),heroTitle:document.querySelector('.hero h1'),heroIntro:document.querySelector('.hero .intro'),progressStep:document.getElementById('progress-step'),progressPercent:document.getElementById('progress-percent'),progressFill:document.getElementById('progress-fill'),stageDotAttributes:document.getElementById('stage-dot-attributes'),stageDotIdentity:document.getElementById('stage-dot-identity'),stageDotSkills:document.getElementById('stage-dot-skills'),stageAttributes:document.getElementById('stage-attributes'),stageIdentity:document.getElementById('stage-identity'),stageSkills:document.getElementById('stage-skills'),skillsStage:document.getElementById('skills-stage'),stageDotTalents:document.getElementById('stage-dot-talents'),stageTalents:document.getElementById('stage-talents'),talentsStage:document.getElementById('talents-stage'),stageDotMonk:document.getElementById('stage-dot-monk'),stageMonk:document.getElementById('stage-monk'),stageDotMagic:document.getElementById('stage-dot-magic'),stageMagic:document.getElementById('stage-magic'),monkStage:document.getElementById('monk-features-stage'),monkSelectionSummary:document.getElementById('monk-selection-summary'),magicStage:document.getElementById('magic-stage'),talentsGrid:document.getElementById('talents-grid'),talentsCount:document.getElementById('talents-count'),talentsSelected:document.getElementById('talents-selected')};
let client,user,race,klass,base={...(rules&&rules.DEFAULT_BASE_SCORES?rules.DEFAULT_BASE_SCORES:{FOR:8,DES:8,CON:8,INT:8,SAB:8,CAR:8})},confirmed=false,draftKey='',stage='identity',identity={},cropState=null,skillCatalog=[],skillRanks={},skillSpecializations={oficio:[],profissao:[]},skillSpecializationOrder=[],skillsConfirmed=false,skillBudget=0,featCatalog=[],trackFeatRecord=null,featSelections=[],monkBonusFeat={id:'',parameter:''},equipment={packageVersion:2,packageId:null,items:[],gold:null,goldRoll:null,outfit:'Traje de viajante'},equipmentConfirmed=false,createdCharacterId=null,characterSaved=false,isSavingCharacter=false;
const AGE_THRESHOLDS={
 'Humano':[15,35,53,70],'Anão':[40,125,188,250],'Elfo':[110,175,263,350],
 'Gnomo':[40,100,150,200],'Halfling':[20,50,75,100],'Meio-elfo':[20,62,93,125],'Meio-orc':[14,30,45,60]
};
function raceAgeThresholds(){const name=String(race&&race.nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const raceKey=Object.keys(AGE_THRESHOLDS).find(k=>k.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()===name);return raceKey?{raceKey,limits:AGE_THRESHOLDS[raceKey]}:null;}
function ageRange(category){const info=raceAgeThresholds();if(!info||!category)return null;const [adult,middle,old,venerable]=info.limits;return {Adulto:{min:adult,max:middle-1},'Meia-idade':{min:middle,max:old-1},Idoso:{min:old,max:venerable-1},Venerável:{min:venerable,max:null}}[category]||null;}
function updateAgeControls(){const category=document.getElementById('identity-age-category'),age=document.getElementById('identity-age'),hint=document.getElementById('age-range');if(!category||!age||!hint)return;const range=ageRange(category.value);age.disabled=!range;age.min=range?String(range.min):'1';age.max=range&&range.max!==null?String(range.max):'10000';if(!range){hint.textContent='Os limites de idade serão exibidos após escolher a faixa etária.';age.placeholder='Escolha primeiro a faixa etária';return;}hint.textContent=range.max===null?'A partir de '+range.min+' anos.':range.min+' a '+range.max+' anos.';age.placeholder='Informe a idade';if(age.value&&(Number(age.value)<range.min||(range.max!==null&&Number(age.value)>range.max)))age.value='';}
function ageInfo(){const age=Number(identity.age),category=String(identity.age_category||'');const info=raceAgeThresholds();if(!Number.isInteger(age)||age<1||!info)return null;const [adult,middle,old,venerable]=info.limits;const range=ageRange(category);if(!range||age<range.min||(range.max!==null&&age>range.max))return null;const adjustments={Adulto:[0,0],'Meia-idade':[-1,1],Idoso:[-2,1],Venerável:[-3,1]}[category];return {age,category,physical:adjustments[0],mental:adjustments[1],adult,middle,old,venerable,raceKey:info.raceKey};}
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
function isLawfulAlignment(value){return ['leal e bom','leal e neutro','leal e mau'].includes(String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());}
function updateMonkAlignmentOptions(){const field=document.getElementById('identity-alignment');if(!field)return;Array.from(field.options).forEach(option=>{option.disabled=!isLawfulAlignment(option.textContent)&&!!option.value;});if(identity.alignment&&!isLawfulAlignment(identity.alignment)){identity.alignment='';field.value='';}}
function readIdentity(){['name','alignment','age'].forEach(key=>{const field=document.getElementById('identity-'+key);if(field)identity[key]=field.value;});const category=document.getElementById('identity-age-category');if(category)identity.age_category=category.value;}
function writeIdentity(){if(identity.age&&!identity.age_category){const raw=Number(identity.age),info=raceAgeThresholds();if(info){const [adult,middle,old,venerable]=info.limits;identity.age_category=raw>=venerable?'Venerável':raw>=old?'Idoso':raw>=middle?'Meia-idade':'Adulto';}}['name','alignment','age'].forEach(key=>{const field=document.getElementById('identity-'+key);if(field)field.value=identity[key]||'';});const category=document.getElementById('identity-age-category');if(category)category.value=identity.age_category||'';updateAgeControls();renderPortrait();}
async function saveDraft(){if(!draftKey)return;try{if(els.identityStage&&!els.identityStage.hidden)readIdentity();const savedIdentity={...identity};if(identity.portrait){const portrait={...identity.portrait};delete portrait.dataUrl;savedIdentity.portrait=portrait;if(portraitDirty){await storePortrait(dataUrlToBlob(identity.portrait.dataUrl));portraitDirty=false;}}else if(portraitDirty){await removeStoredPortrait();portraitDirty=false;}localStorage.setItem(draftKey,JSON.stringify({version:3,base,confirmed,stage,identity:savedIdentity,skillRanks,skillSpecializations,skillSpecializationOrder,skillsConfirmed,featSelections,monkBonusFeat,equipment,equipmentConfirmed,createdCharacterId,characterSaved,updatedAt:new Date().toISOString()}));els.draft.textContent='Rascunho salvo neste dispositivo';}catch(error){els.draft.textContent='Não foi possível salvar a imagem neste navegador.';showError(error&&error.message?error.message:'Falha ao salvar a imagem no dispositivo.');}}
function setProgress(step,title,intro){
 window.scrollTo({top:0,behavior:'smooth'});const map={identity:1,attributes:2,skills:3,monk:4,talents:5,magic:6,review:6},n=map[step]||1;if(els.heroTitle)els.heroTitle.textContent=title;if(els.heroIntro)els.heroIntro.textContent=intro;if(els.progressStep)els.progressStep.textContent='ETAPA '+n+' DE 6';if(els.progressPercent)els.progressPercent.textContent=String(Math.round(n/6*100)).padStart(2,'0')+'%';if(els.progressFill)els.progressFill.style.width=(n/6*100)+'%';const active={identity:step==='identity',attributes:step==='attributes',skills:step==='skills',monk:step==='monk',talents:step==='talents',magic:step==='magic'};[['Identity','identity'],['Attributes','attributes'],['Skills','skills'],['Monk','monk'],['Talents','talents'],['Magic','magic']].forEach(([key,name])=>{const dot=els['stageDot'+key],label=els['stage'+key];if(dot)dot.classList.toggle('active',!!active[name]);if(label)label.classList.toggle('active',!!active[name]);});}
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
function monkUnarmedDamage(){const size=String(race&&race.tamanho||'').toLowerCase();if(size.includes('pequeno'))return '1d4';if(size.includes('grande'))return '1d8';return '1d6';}
function renderDerivedResults(calc){
 const root=document.getElementById('derived-results');if(!root)return;root.replaceChildren();const a=calc.abilities,size=rules.sizeEffects(race.tamanho),age=ageInfo();
 const groups=[['Defesa e combate',[['Pontos de vida',Math.max(1,8+a.CON.modifier)+' PV','Dado de Vida d8: máximo no 1º nível'],['Iniciativa',modifierLabel(a.DES.modifier),'Destreza'],['Classe de Armadura',10+a.DES.modifier+a.SAB.modifier+size.ac,'10 + Destreza + Sabedoria + porte (sem armadura/escudo e sem carga média ou pesada)'],['Ataque base','+0','Progressão média'],['Agarrar',modifierLabel(a.FOR.modifier+size.grapple),'BBA +0, Força e ajuste de porte'],['Ataque desarmado',monkUnarmedDamage(),'Dano base para o tamanho da raça'],['Rajada de Golpes','–2 / –2','Ataque total desarmado ou com arma especial de monge; sem armadura, escudo ou carga média/pesada']]],['Resistências',[['Fortitude',modifierLabel(2+a.CON.modifier+racialSaveBonus('fortitude')),'Bônus base +2 + Constituição'],['Reflexos',modifierLabel(2+a.DES.modifier+racialSaveBonus('reflexos')),'Bônus base +2 + Destreza'],['Vontade',modifierLabel(2+a.SAB.modifier+racialSaveBonus('vontade')),'Bônus base +2 + Sabedoria']]],['Classe',[['Bônus de CA','Sabedoria','Somado apenas sem armadura, escudo e carga média/pesada'],['Talento adicional',monkBonusFeat.id?(monkBonusCatalog().find(x=>x.id===monkBonusFeat.id)?.nome_pt||'Escolhido'):'Pendente','Agarrar Aprimorado ou Punho Atordoante; dispensa pré-requisitos'],['Talento automático','Ataque Desarmado Aprimorado','Recebido no 1º nível']]],['Características raciais',[['Faixa etária',age?age.category:'—',age?age.age+' anos':'Selecione uma idade válida'],['Porte',size.label,''],['Deslocamento',String(race.deslocamento||'—')+' m','']]]];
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
 const meta=reviewNode('div','sheet-identity-meta');[[race.nome,'Raça'],['Monge · Nível 1','Classe'],[identity.alignment||'Tendência não definida','Tendência'],[identity.age?identity.age+' anos · '+(age?age.category:''):'Idade não definida','Idade']].forEach(([v,l])=>{const b=reviewNode('div','sheet-meta-item');b.append(reviewNode('small','',l),reviewNode('strong','',v));meta.append(b);});header.append(meta);
 const hero=reviewNode('div','sheet-hero');hero.append(portraitPanel,header);sheet.append(hero);
 const hp=Math.max(1,8+a.CON.modifier),dex=a.DES.modifier,wis=a.SAB.modifier,grid=reviewNode('div','sheet-stat-grid'),stats=reviewSection('Combate e sobrevivência','Valores do Monge de 1º nível.');
 [['Dado de Vida','d8'],['PV',hp+' PV'],['CA',10+dex+wis+size.ac+'*'],['Iniciativa',modifierLabel(dex)],['Deslocamento',String(race.deslocamento||'—')],['Fortitude',modifierLabel(2+a.CON.modifier+racialSaveBonus('fortitude'))],['Reflexos',modifierLabel(2+dex+racialSaveBonus('reflexos'))],['Vontade',modifierLabel(2+wis+racialSaveBonus('vontade'))],['BBA','+0'],['Agarrar',modifierLabel(a.FOR.modifier+size.grapple)],['Ataque desarmado',monkUnarmedDamage()],['Rajada de Golpes','–2 / –2'],['Tamanho',size.label||race.tamanho],['Pontos de perícia',skillPointsSpent()+'/'+skillBudgetTotal()]].forEach(([l,v])=>{const x=reviewNode('div','sheet-stat');x.append(reviewNode('small','',l),reviewNode('strong','',v));grid.append(x);});stats.append(grid,reviewNode('p','sheet-muted','* A Sabedoria é somada à CA somente quando o Monge está sem armadura, sem escudo e sem carga média ou pesada.'));sheet.append(stats);
 const attr=reviewSection('Atributos','Valor final e modificador.'),ag=reviewNode('div','sheet-attribute-grid');keys.forEach(k=>{const x=reviewNode('div','sheet-attribute');x.append(reviewNode('small','',names[k]),reviewNode('strong','',a[k].final),reviewNode('span','',modifierLabel(a[k].modifier)));ag.append(x);});attr.append(ag);sheet.append(attr);
 const racial=reviewSection('Características raciais','Traços e benefícios da raça.'),rg=reviewNode('div','sheet-card-grid');(race.habilidades_raciais||[]).forEach((t,i)=>rg.append(reviewNode('article','sheet-detail-card',String(i+1).padStart(2,'0')+' · '+String(t))));racial.append(rg);sheet.append(racial);
 const skills=reviewSection('Perícias','Graduações e totais; perícias de classe destacadas.'),sg=reviewNode('div','sheet-skill-grid');allAllocatableSkills().forEach(sk=>{const p=skillBreakdown(sk),x=reviewNode('div','sheet-skill'+(skillIsClass(sk)?' is-class':''));x.append(reviewNode('span','sheet-skill-name',sk.nome),reviewNode('strong','sheet-skill-total',modifierLabel(p.total)));sg.append(x);});skills.append(sg);sheet.append(skills);
 const feats=reviewSection('Talentos','Talentos normais e características de talento do Monge.'),fg=reviewNode('div','sheet-card-grid');featSelections.forEach(s=>{const f=featCatalog.find(x=>x.id===s.id);if(f)fg.append(reviewNode('article','sheet-detail-card',f.nome_pt+(s.parameter?' ('+s.parameter+')':'')+' — '+f.descricao_pt));});const bonus=featCatalog.find(x=>x.id===monkBonusFeat.id),automatic=featCatalog.find(x=>x.id===MONK_AUTO_FEAT_ID);if(bonus)fg.append(reviewNode('article','sheet-detail-card','Talento adicional de Monge: '+bonus.nome_pt+' — '+bonus.descricao_pt));if(automatic)fg.append(reviewNode('article','sheet-detail-card','Recebido automaticamente: '+automatic.nome_pt+' — '+automatic.descricao_pt));feats.append(fg);sheet.append(feats);
 const features=reviewSection('Características do Monge','Benefícios e condições do 1º nível.'),cg=reviewNode('div','sheet-card-grid');cg.append(reviewNode('article','sheet-detail-card','Bônus na CA: soma o modificador de Sabedoria à CA quando está sem armadura, sem escudo e sem carga média ou pesada.'),reviewNode('article','sheet-detail-card','Rajada de Golpes: ao realizar um ataque total desarmado ou com arma especial de monge, pode fazer um ataque adicional; no 1º nível, todos os ataques da rajada sofrem –2.'),reviewNode('article','sheet-detail-card','Ataque Desarmado: dano base '+monkUnarmedDamage()+', pode causar dano letal ou não letal à escolha e aplica o modificador total de Força.'));features.append(cg);sheet.append(features);
 sheet.append(reviewSection('Proficiências do Monge','Clube, besta leve, besta pesada, adaga, machadinha, azagaia, kama, nunchaku, bordão, sai, shuriken, siangham e funda. Não possui proficiência com armaduras ou escudos.'));
 const gear=reviewSection('Riqueza inicial','Inventário livre para registro manual.'),gg=reviewNode('div','sheet-equipment-grid'),gold=reviewNode('div','sheet-gold');gold.append(reviewNode('small','','DINHEIRO INICIAL'),reviewNode('strong','',equipment.gold+' po'),reviewNode('span','',equipment.goldRoll.dice.join(' + ')+' = '+equipment.gold+' po'));gg.append(gold);gear.append(gg,reviewNode('p','sheet-muted','Traje gratuito: '+equipment.outfit+'.'));sheet.append(gear);
 sheet.append(reviewNode('footer','sheet-footer','Vínculo RPG · Ficha de criação · Nível 1'));root.append(sheet);
}
async function saveFinalCharacter(){
 if(isSavingCharacter)return;const note=document.getElementById('save-character-status'),reject=m=>{if(note)note.textContent=m;showError(m);return false;};
 try{if(characterSaved)return reject('Esta ficha já foi salva.');const blockers=[];if(!equipment.goldRoll)blockers.push('role o ouro inicial (5d4 PO)');if(!identity.name||identity.name.trim().length<2)blockers.push('informe um nome com pelo menos 2 caracteres');if(!isLawfulAlignment(identity.alignment))blockers.push('escolha uma tendência leal');if(!result().complete)blockers.push('complete a distribuição dos 25 pontos de atributo');if(featSelections.length!==featSlotCount())blockers.push('escolha '+featSlotCount()+' talento(s) normal(is)');if(!MONK_BONUS_FEAT_IDS.includes(monkBonusFeat.id))blockers.push('escolha Agarrar Aprimorado ou Punho Atordoante');if(featSelections.some(item=>{const f=featCatalog.find(x=>x.id===item.id);return !f||!featEligibility(f,item.parameter).eligible;}))blockers.push('revise os pré-requisitos dos talentos normais');if(skillPointsSpent()!==skillBudgetTotal())blockers.push('distribua todos os pontos de perícia ('+skillPointsSpent()+'/'+skillBudgetTotal()+')');if(blockers.length)return reject('Ainda falta: '+blockers.join('; ')+'.');}catch(e){return reject(e?.message||'Falha ao validar a ficha.');}
 const button=document.getElementById('save-character-button');isSavingCharacter=true;if(button){button.disabled=true;button.textContent='Salvando…';}
 try{
  if(!createdCharacterId){const {data,error}=await client.rpc('criar_personagem_srd',{p_nome:identity.name.trim(),p_raca_id:raceId,p_classe_id:classId,p_atributos:base});if(error)throw error;if(!data)throw Error('Banco não retornou o ID da ficha.');createdCharacterId=String(data);await saveDraft();}
  let portraitUrl=null;if(identity.portrait?.dataUrl){const blob=dataUrlToBlob(identity.portrait.dataUrl),mime=blob.type||'image/png',ext=mime==='image/jpeg'?'jpg':mime==='image/webp'?'webp':'png',path=user.id+'/'+createdCharacterId+'/portrait.'+ext;const {error}=await client.storage.from('character-portraits').upload(path,blob,{contentType:mime,upsert:true,cacheControl:'3600'});if(error)throw error;portraitUrl=client.storage.from('character-portraits').getPublicUrl(path).data.publicUrl;}
  const calc=result(),abilities={};keys.forEach(k=>abilities[k]={base:calc.abilities[k].base,ajuste_racial:racial(k),ajuste_etario:ageAdjustment(k),final:calc.abilities[k].final,modificador:calc.abilities[k].modifier});
  const skillRows=allAllocatableSkills().map(sk=>{const p=skillBreakdown(sk);return {id:sk.id,nome:sk.nome,atributo:sk.atributo,graduacoes:p.rank,modificador_atributo:p.attribute,bonus_racial:p.racial,bonus_tamanho:p.sizeBonus,bonus_talentos:p.talents,bonus_sinergia:p.synergy,bonus_equipamento:p.equipment,outros:p.other,total:p.total,pericia_de_classe:skillIsClass(sk)};});
  const gold=Number(equipment.gold||0),hp=Math.max(1,8+calc.abilities.CON.modifier),portraitMeta=identity.portrait?{...identity.portrait}:null;if(portraitMeta)delete portraitMeta.dataUrl;
  const identityData={nome:identity.name.trim(),tendencia:identity.alignment,idade:Number(identity.age),faixa_etaria:identity.age_category,raca:{id:race.id,nome:race.nome,ajustes_atributos:race.ajustes_atributos||{},tamanho:race.tamanho,deslocamento:race.deslocamento,habilidades_raciais:race.habilidades_raciais||[]},caracteristicas_raciais:race.habilidades_raciais||[],retrato:portraitMeta,retrato_url:portraitUrl,atributos_detalhados:abilities,talentos_detalhados:[...featSelections.map(x=>({id:x.id,parametro:x.parameter||null})),{id:monkBonusFeat.id,parametro:null,origem:'talento_adicional_de_classe',dispensa_pre_requisitos:true},{id:MONK_AUTO_FEAT_ID,parametro:null,origem:'recebido_automaticamente'}],caracteristicas_classe:{talento_adicional:{id:monkBonusFeat.id,origem:'talento_adicional_de_classe',dispensa_pre_requisitos:true},ataque_desarmado_aprimorado:{id:MONK_AUTO_FEAT_ID,origem:'recebido_automaticamente'},bonus_ca_sabedoria:{atributo:'SAB',condicao:'sem armadura, escudo e carga média ou pesada'},rajada_de_golpes:{ataques_adicionais:1,penalidade_por_ataque:-2,condicao:'ação de ataque total, sem armadura, escudo ou carga média/pesada; somente ataques desarmados ou armas especiais de monge'},ataque_desarmado:{dano:monkUnarmedDamage(),dano_letal_ou_nao_letal:true,modificador_forca:'integral'}},proficiencias:{armas:['Clube','Besta leve','Besta pesada','Adaga','Machadinha','Azagaia','Kama','Nunchaku','Bordão','Sai','Shuriken','Siangham','Funda'],armaduras:[],escudos:[]},conjuracao:{tipo:'nenhuma'},traje:equipment.outfit};
  const initialEquipment={versao:2,pacote:null,itens:[],ouro_inicial:gold,rolagem_ouro:equipment.goldRoll,formula:'5d4',traje:equipment.outfit},spellState={version:1,conhecidas:[],preparadas:[],usos:{},tipo_conjuracao:'nenhuma'};
  const {error,data}=await client.from('srd_character_sheets').update({atributos:Object.fromEntries(keys.map(k=>[k,calc.abilities[k].final])),pv_atual:hp,pv_max:hp,ouro:gold,talentos:[...featSelections.map(x=>x.id),monkBonusFeat.id,MONK_AUTO_FEAT_ID],magias_conhecidas:[],pericias_treinadas:skillRows.filter(x=>x.graduacoes>0).map(x=>x.id),pericias:{versao:1,pontos_gastos:skillPointsSpent(),pontos_disponiveis:skillBudgetTotal(),lista:skillRows},magias_preparadas:spellState,equipamento_inicial:initialEquipment,identidade:identityData}).eq('character_id',createdCharacterId).select('character_id').maybeSingle();if(error)throw error;if(!data)throw Error('Não foi possível confirmar os dados da ficha.');
  const characterUpdate={nome:identity.name.trim(),ouro:gold,retrato_url:portraitUrl};if(Number.isInteger(Number(identity.age))&&Number(identity.age)>0)characterUpdate.idade=Number(identity.age);
  const {error:charError,data:charData}=await client.from('characters').update(characterUpdate).eq('id',createdCharacterId).eq('user_id',user.id).select('id').maybeSingle();if(charError)throw charError;if(!charData)throw Error('A ficha foi criada, mas não foi possível confirmar a atualização do personagem. Tente salvar novamente.');
  characterSaved=true;if(note)note.textContent='Ficha salva com sucesso.';button.hidden=true;document.getElementById('review-stage').hidden=true;document.getElementById('creation-panel').hidden=true;window.setTimeout(()=>{if(history.length>1)history.back();else location.replace('index.html');},900);
 }catch(e){const detail=[e?.message,e?.details,e?.hint,e?.code?'Código '+e.code:null].filter(Boolean).join(' · ')||'Não foi possível salvar a ficha.';showError(detail);if(note)note.textContent=detail;if(button){button.disabled=false;button.textContent='Tentar salvar novamente';}}finally{isSavingCharacter=false;}
}
undefined
function monkBonusCatalog(){return featCatalog.filter(feat=>MONK_BONUS_FEAT_IDS.includes(feat.id));}
function monkBonusFeatEligibility(feat){return {eligible:MONK_BONUS_FEAT_IDS.includes(feat.id),reasons:[]};}
function renderMonkFeatures(){const root=els.monkBonusGrid;if(!root)return;root.replaceChildren();const catalog=monkBonusCatalog(),search=normalizeSkillName(document.getElementById('monk-bonus-search')?.value||'');catalog.filter(feat=>!search||normalizeSkillName([feat.nome_pt,feat.descricao_pt].join(' ')).includes(search)).forEach(feat=>{const chosen=monkBonusFeat.id===feat.id,card=document.createElement('article');card.className='feat-card'+(chosen?' is-selected':'');const head=document.createElement('div');head.className='feat-card-head';const title=document.createElement('h3');title.textContent=feat.nome_pt;const status=document.createElement('span');status.className='feat-status '+(chosen?'selected':'available');status.textContent=chosen?'Escolhido':'Disponível';head.append(title,status);card.append(head);const benefit=document.createElement('p');benefit.className='feat-card-benefit';benefit.textContent=feat.descricao_pt;card.append(benefit);const note=document.createElement('p');note.className='feat-card-prereq';note.textContent='Escolha permitida ao Monge no 1º nível mesmo que os pré-requisitos normais do talento não sejam atendidos.';card.append(note);const action=document.createElement('button');action.type='button';action.className='feat-select-button';action.textContent=chosen?'Remover seleção':'Escolher talento';action.addEventListener('click',event=>{event.stopPropagation();monkBonusFeat=chosen?{id:'',parameter:''}:{id:feat.id,parameter:''};clearError();saveDraft();renderMonkFeatures();});card.append(action);card.addEventListener('click',()=>openFeatDetail(feat));root.append(card);});const automatic=featCatalog.find(x=>x.id===MONK_AUTO_FEAT_ID),summary=document.getElementById('monk-selection-summary');if(summary)summary.textContent=(automatic?'Recebido automaticamente: '+automatic.nome_pt+'. ':'')+(monkBonusFeat.id?'Talento adicional escolhido: '+(catalog.find(x=>x.id===monkBonusFeat.id)?.nome_pt||'')+'.':'Escolha 1 talento adicional entre Agarrar Aprimorado e Punho Atordoante.');els.continue.disabled=!monkBonusFeat.id;els.continue.textContent=monkBonusFeat.id?'Confirmar características':'Escolha o talento adicional';}
function showMonkFeaturesStage(){stage='monk';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.monkStage.hidden=false;els.magicStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=true;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar às perícias';els.title.textContent='Características do Monge';els.description.textContent='Escolha o talento adicional do Monge e confira Ataque Desarmado Aprimorado, recebido automaticamente.';setProgress('monk','Características do Monge','Ataque Desarmado Aprimorado é automático; escolha Agarrar Aprimorado ou Punho Atordoante.');renderMonkFeatures();saveDraft();}
function advanceFromMonkFeatures(){if(!MONK_BONUS_FEAT_IDS.includes(monkBonusFeat.id)){showError('Escolha Agarrar Aprimorado ou Punho Atordoante.');return;}clearError();saveDraft();showTalentsStage();}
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
function monkSituationalSkillBonus(){return 0;}
function skillBreakdown(skill){
 const ability=result().abilities[skill.atributo];
 const rank=Number(skillRanks[skill.id]||0);
 const attribute=ability?ability.modifier:0;
 const racial=racialSkillBonus(skill);
 const sizeBonus=normalizeSkillName(skill.nome)==='esconder-se'?rules.sizeEffects(race.tamanho).hide:0;
 // These sources are shown separately; they remain zero until a verified
 // feat, synergy, equipment or situational rule is explicitly implemented.
 const talents=alertnessSkillBonus(skill),synergy=0,equipment=0,other=monkSituationalSkillBonus(skill);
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
function showSkillsStage(){stage='skills';skillsConfirmed=false;els.identityStage.hidden=true;els.attributeStage.hidden=true;els.reviewStage.hidden=true;els.monkStage.hidden=true;els.magicStage.hidden=true;els.talentsStage.hidden=true;els.skillsStage.hidden=false;document.getElementById('budget-box').hidden=false;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.continue.hidden=false;els.continue.textContent='Confirmar perícias';els.title.textContent='Perícias';els.description.textContent='Distribua os pontos de perícia do Monge. Todas as perícias estão disponíveis para escolha.';setProgress('skills','Distribua as perícias','Orçamento: 4 + modificador de Inteligência, multiplicado por 4 no 1º nível.');renderSkills();saveDraft();}

function confirmSkills(){const used=skillPointsSpent();if(used!==skillBudgetTotal()){showError('Distribua todos os pontos de perícia antes de avançar.');return;}clearError();skillsConfirmed=true;saveDraft();showMonkFeaturesStage();}

function featSlotCount(){const raceName=normalizeSkillName(race&&race.nome);return raceName==='humano'||raceName==='human'?2:1;}
function featParameterLabel(type){return ({school:'escola de magia',weapon:'arma',weapon_martial:'arma marcial',weapon_exotic:'arma exótica',crossbow:'tipo de besta'})[type]||'opção exigida pelo talento';}
function skillRankForRequirement(key){const names={cavalgar:'Cavalgar',ride:'Cavalgar',adestrar_animais:'Adestrar Animais','handle animal':'Adestrar Animais',sobrevivencia:'Sobrevivência',survival:'Sobrevivência',identificar_magia:'Identificar Magia',spellcraft:'Identificar Magia',concentracao:'Concentração',concentration:'Concentração',furtividade:'Furtividade',hide:'Esconder-se',acrobacia:'Acrobacia',tumble:'Acrobacia',saltar:'Saltar',jump:'Saltar'};const wanted=normalizeSkillName(names[key]||key);const skill=allAllocatableSkills().find(item=>normalizeSkillName(item.nome).replace(/^.*\((.*)\)$/,'$1')===wanted||normalizeSkillName(item.nome)===wanted);return skill?Number(skillRanks[skill.id]||0):0;}
function featParameterKey(value){
 const key=normalizeSkillName(value);
 const aliases={conjuracao:'conjuration',abjuracao:'abjuration',adivinhacao:'divination',encantamento:'enchantment',evocacao:'evocation',ilusao:'illusion',necromancia:'necromancy',transmutacao:'transmutation','bastard sword':'espada bastarda','dwarven waraxe':'machado de guerra anao'};
 return aliases[key]||key;
}
function monkWeaponProficient(weapon){return ['clube','besta leve','besta pesada','adaga','machadinha','azagaia','kama','nunchaku','bordao','sai','shuriken','siangham','funda','ataque desarmado','golpe desarmado'].includes(normalizeSkillName(weapon));}

function monkExoticWeapon(weapon){return ['kama','nunchaku','sai','shuriken','siangham'].includes(normalizeSkillName(weapon));}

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
 const schools=['abjuracao','adivinhacao','conjuracao','encantamento','evocacao','ilusao','necromancia','transmutacao'];
 const martial=['machado de arremesso','martelo leve','machadinha','kukri','picareta leve','porrete','espada curta','machado de batalha','mangual','espada longa','picareta pesada','rapieira','cimitarra','tridente','martelo de guerra','falchion','glaive','machado grande','clava grande','mangual pesado','espadão','guisarme','alabarda','lance','ranseur','gadanho','arco longo','arco longo composto','arco curto','arco curto composto'];
 const exotic=['kama','nunchaku','sai','siangham','espada bastarda','machado de guerra anao','chicote','machado duplo orc','corrente com cravos','mangual dire','martelo gancho gnomo','espada de duas laminas','urgrosh anao','bolas','besta de mao','besta repetidora pesada','besta repetidora leve','rede','shuriken'];
 if(type==='spell_school'&&!schools.includes(key))errors.push('Escolha uma das oito escolas de magia.');
 if(type==='skill'&&!visibleSkillCatalog().some(skill=>normalizeSkillName(skill.nome)===normalizeSkillName(parameter)))errors.push('Escolha uma perícia existente no catálogo.');
 if(type==='crossbow'){if(!['besta leve','besta pesada','light crossbow','heavy crossbow'].includes(key))errors.push('Escolha uma besta leve ou pesada.');if(klass&&klass.class_key==='druid')errors.push('O Druida não possui proficiência com bestas.');}
 if(type==='weapon_martial'&&!martial.includes(key))errors.push('Escolha uma arma marcial válida do D&D 3.5.');
 if(type==='weapon_exotic'&&!exotic.includes(key))errors.push('Escolha uma arma exótica válida do D&D 3.5.');
 if(req&&req.conditional_ability_min)Object.entries(req.conditional_ability_min).forEach(([ability,condition])=>{const params=Array.isArray(condition.parameters)?condition.parameters.map(featParameterKey):[];if(params.includes(key)&&Number(abilities&&abilities[ability]&&abilities[ability].final||0)<Number(condition.minimum||0))errors.push((ability==='FOR'?'Força':ability)+' '+condition.minimum+' para '+parameter);});
 return errors;
}
function featEligibility(feat,parameterValue,selectionType){
 const req=feat.requisitos&&typeof feat.requisitos==='object'?feat.requisitos:{},abilities=result().abilities||{},reasons=[];
 if(typeof automaticClassFeatRecords==='function'&&automaticClassFeatRecords().some(record=>record.id===feat.id))reasons.push('Este talento é concedido automaticamente pela classe e não precisa ser escolhido.');
 const parameter=String(parameterValue||'').trim(),parameterKey=featParameterKey(parameter),abilityFields={for_min:['FOR','Força'],des_min:['DES','Destreza'],con_min:['CON','Constituição'],int_min:['INT','Inteligência'],sab_min:['SAB','Sabedoria'],car_min:['CAR','Carisma']};
 Object.entries(abilityFields).forEach(([field,entry])=>{const [key,label]=entry;if(Number(req[field]||0)>Number(abilities[key]&&abilities[key].final||0))reasons.push(label+' '+req[field]);});
 const currentBab=klass&&klass.class_key==='monk'?0:0,currentCasterLevel=0;const repeatable=req.repeatable===true||String(req.repeatable||'').toLowerCase()==='true';if(feat.id===MONK_AUTO_FEAT_ID)reasons.push('Ataque Desarmado Aprimorado já é recebido automaticamente pela classe.');if(monkBonusFeat.id===feat.id&&(!repeatable||(parameter&&featParameterKey(monkBonusFeat.parameter)===parameterKey)))reasons.push('Este talento já foi escolhido como talento adicional de Monge.');
 if(Number(req.bab_min||0)>currentBab)reasons.push('Bônus Base de Ataque +'+req.bab_min);
 if(Number(req.caster_level_min||0)>currentCasterLevel)reasons.push('Nível de conjurador '+req.caster_level_min);
 if(Number(req.character_level_min||0)>1)reasons.push('Nível de personagem '+req.character_level_min);
 if(req.class_key_required&&req.class_key_required!==klass.class_key)reasons.push('Classe exigida: '+req.class_key_required);
 if(Number(req.class_level_min||0)>1)reasons.push('Nível de classe '+req.class_level_min);
 if(Array.isArray(req.feat_ids))req.feat_ids.forEach(id=>{if(!featSelections.some(item=>item.id===id)&&monkBonusFeat.id!==id&&MONK_AUTO_FEAT_ID!==id){const dependency=featCatalog.find(item=>item.id===id);reasons.push(dependency?dependency.nome_pt:'outro talento obrigatório');}});
 if(req.feat_parameters&&typeof req.feat_parameters==='object')Object.entries(req.feat_parameters).forEach(([id,requiredParameter])=>{if(!featSelections.some(item=>item.id===id&&featParameterKey(item.parameter)===featParameterKey(requiredParameter))&&!(monkBonusFeat.id===id&&featParameterKey(monkBonusFeat.parameter)===featParameterKey(requiredParameter))&&MONK_AUTO_FEAT_ID!==id){const dependency=featCatalog.find(item=>item.id===id);reasons.push((dependency?dependency.nome_pt:'Talento obrigatório')+' ('+requiredParameter+')');}});
 if(Array.isArray(req.feat_parameter_matches)&&parameter)req.feat_parameter_matches.forEach(id=>{if(!featSelections.some(item=>item.id===id&&featParameterKey(item.parameter)===parameterKey)&&!(monkBonusFeat.id===id&&featParameterKey(monkBonusFeat.parameter)===parameterKey)&&MONK_AUTO_FEAT_ID!==id){const dependency=featCatalog.find(item=>item.id===id);reasons.push('A mesma escolha de '+(dependency?dependency.nome_pt:'talento exigido'));}});
 if(req.skill_ranks&&typeof req.skill_ranks==='object'){const labels={cavalgar:'Cavalgar',ride:'Cavalgar',adestrar_animais:'Adestrar Animais','handle animal':'Adestrar Animais',sobrevivencia:'Sobrevivência',survival:'Sobrevivência',identificar_magia:'Identificar Magia',spellcraft:'Identificar Magia',concentracao:'Concentração',concentration:'Concentração'};Object.entries(req.skill_ranks).forEach(([key,minimum])=>{if(skillRankForRequirement(key)<Number(minimum))reasons.push('Graduações em '+(labels[key]||key.replace(/_/g,' '))+' '+minimum);});}
 if(req.special_ability_required){const missingAbility=specialAbilityRequirementMissing(req.special_ability_required);if(missingAbility)reasons.push(missingAbility);}
 if(req.weapon_proficiency_required&&parameter&&!monkWeaponProficient(parameter,req.parameter_type))reasons.push('O Monge não possui proficiência com '+parameter+'.');
 if(req.parameter_type==='weapon_exotic'&&parameter&&!monkExoticWeapon(parameter))reasons.push('Escolha uma arma exótica válida do catálogo D&D 3.5.');
 if(req.conditional_ability_min&&parameter){Object.entries(req.conditional_ability_min).forEach(([key,condition])=>{const params=Array.isArray(condition.parameters)?condition.parameters.map(featParameterKey):[];if(params.includes(parameterKey)&&Number(abilities[key]&&abilities[key].final||0)<Number(condition.minimum||0))reasons.push((key==='FOR'?'Força':key)+' '+condition.minimum+' para '+parameter);});}
 if(req.dynamic_prerequisites)reasons.push(String(req.dynamic_prerequisites));
 const supported=new Set(['raw','type','audit_status','source_url','source_url_primary','official_catalog_index','bab_min','caster_level_min','character_level_min','class_key_required','class_level_min','for_min','des_min','con_min','int_min','sab_min','car_min','feat_ids','skill_ranks','special_ability_required','weapon_proficiency_required','feat_parameters','feat_parameter_matches','dynamic_prerequisites','parameter_type','repeatable','repeatable_mode','conditional_ability_min']);
 if(Object.keys(req).some(key=>!supported.has(key)))reasons.push('Pré-requisito não interpretado automaticamente');
 const knownConstraint=Object.keys(req).some(key=>!['raw','type','audit_status','source_url','source_url_primary','official_catalog_index','parameter_type','repeatable','repeatable_mode'].includes(key));
 if(req.raw&&String(req.raw).trim()&&String(req.raw).trim().toLowerCase()!=='nenhum.'&&!knownConstraint)reasons.push('Pré-requisito textual precisa de conferência');
 featParameterTypeErrors(req,parameter,abilities).forEach(reason=>reasons.push(reason));
 return {eligible:reasons.length===0,reasons};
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
function featRequirementSummary(feat,eligibility){
 const req=feat&&feat.requisitos&&typeof feat.requisitos==='object'?feat.requisitos:{};
 const sections=featTextSections(feat&&feat.descricao_pt);
 const source=sections.find(section=>/^pré-requisitos?$/i.test(section.label));
 let requirement=source&&source.text?source.text:String(req.raw||'').trim();
 if(!requirement){
  const parts=[],abilities={for_min:'Força',des_min:'Destreza',con_min:'Constituição',int_min:'Inteligência',sab_min:'Sabedoria',car_min:'Carisma'};
  Object.entries(abilities).forEach(([key,label])=>{if(Number(req[key]||0)>0)parts.push(label+' '+req[key]);});
  if(Number(req.bab_min||0)>0)parts.push('BBA +'+req.bab_min);
  if(Number(req.caster_level_min||0)>0)parts.push('Nível de conjurador '+req.caster_level_min);
  if(Number(req.character_level_min||0)>0)parts.push('Nível de personagem '+req.character_level_min);
  if(Array.isArray(req.feat_ids))req.feat_ids.forEach(id=>{const dependency=featCatalog.find(item=>item.id===id);parts.push(dependency?dependency.nome_pt:String(id).replace(/_/g,' '));});
  if(req.skill_ranks&&typeof req.skill_ranks==='object')Object.entries(req.skill_ranks).forEach(([name,rank])=>parts.push('Graduações em '+name.replace(/_/g,' ')+' '+rank));
  if(req.special_ability_required)parts.push(specialAbilityRequirementLabel(req.special_ability_required));
  requirement=parts.join('; ');
 }
 requirement=String(requirement||'Nenhum pré-requisito adicional.').replace(/\bStr\b/gi,'Força').replace(/\bDex\b/gi,'Destreza').replace(/\bCon\b/gi,'Constituição').replace(/\bInt\b/gi,'Inteligência').replace(/\bWis\b/gi,'Sabedoria').replace(/\bCha\b/gi,'Carisma').replace(/Base attack bonus/gi,'Bônus Base de Ataque').replace(/\bBAB\b/gi,'BBA').replace(/Spell Focus for the selected school/gi,'Foco em Magia na escola escolhida').replace(/Proficiency with selected weapon/gi,'Proficiência com a arma escolhida').replace(/Proficient with selected weapon/gi,'Proficiência com a arma escolhida').replace(/Weapon Proficiency with the selected crossbow type/gi,'Proficiência com o tipo de besta escolhido').replace(/Caster level/gi,'Nível de conjurador').replace(/Wizard level/gi,'Nível de Mago').replace(/\s+/g,' ').trim();
 const notes=[];
 if(req.dynamic_prerequisites)notes.push(String(req.dynamic_prerequisites));
 const missing=eligibility&&Array.isArray(eligibility.reasons)?eligibility.reasons:[];
 if(missing.length)notes.push('Ainda não atende: '+missing.join('; '));
 return [requirement,...notes].filter(Boolean).join(' · ');
}
function renderFeatFullText(root,feat){
 root.replaceChildren();
 const sections=featTextSections(feat.descricao_pt);
 sections.forEach(section=>{
  const block=document.createElement('section');block.className='feat-detail-section';
  if(section.label){const heading=document.createElement('h3');heading.textContent=section.label;block.append(heading);}
  const lines=section.text.split(/\\n+/).map(line=>line.trim()).filter(Boolean);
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
 const normalFeats=featCatalog.filter(feat=>feat.id!==MONK_AUTO_FEAT_ID);const sorted=normalFeats.slice().sort((a,b)=>Number(featEligibility(b).eligible)-Number(featEligibility(a).eligible)||String(a.nome_pt).localeCompare(String(b.nome_pt),'pt-BR'));
 const visible=sorted;
 const available=normalFeats.filter(feat=>featEligibility(feat).eligible).length;
 if(els.talentsCount)els.talentsCount.textContent=available+' disponíveis · '+normalFeats.length+' talentos no catálogo';
 if(els.talentsSelected){const names=featSelections.map(item=>{const feat=featCatalog.find(entry=>entry.id===item.id);return feat?feat.nome_pt+(item.parameter?' ('+item.parameter+')':''):item.id;});els.talentsSelected.textContent=featSelections.length+' de '+slots+' talentos escolhidos'+(slots>1?' (inclui o talento adicional humano)':'')+(names.length?': '+names.join(' · '):'');}
 els.talentsGrid.replaceChildren();
 visible.forEach(feat=>{
  const eligibility=featEligibility(feat),chosen=selectedIds.includes(feat.id),card=document.createElement('article');card.className='feat-card'+(chosen?' is-selected':'')+(!eligibility.eligible?' is-locked':'');card.tabIndex=0;card.setAttribute('role','group');card.setAttribute('aria-label','Ver detalhes de '+feat.nome_pt);
  const head=document.createElement('div');head.className='feat-card-head';const title=document.createElement('h3');title.textContent=feat.nome_pt;const status=document.createElement('span');status.className='feat-status '+(chosen?'selected':eligibility.eligible?'available':'locked');status.textContent=chosen?'Escolhido':eligibility.eligible?'Disponível':'Bloqueado';head.append(title,status);card.append(head);
  const req=document.createElement('p');req.className='feat-card-prereq';const reqLabel=document.createElement('strong');reqLabel.textContent='Pré-requisito';req.append(reqLabel,document.createTextNode(featRequirementSummary(feat,eligibility)));card.append(req);
  const benefit=document.createElement('p');benefit.className='feat-card-benefit';const benefitLabel=document.createElement('strong');benefitLabel.textContent='Benefício';benefit.append(benefitLabel,document.createTextNode(featBenefitSummary(feat)));card.append(benefit);
  const parameterExisting=featSelections.find(item=>item.id===feat.id);
  let parameterInput=null;
  if(feat.exige_parametro){const label=document.createElement('label');label.className='feat-parameter-label';label.textContent='Escolha '+featParameterLabel(feat.requisitos&&feat.requisitos.parameter_type)+':';parameterInput=document.createElement('input');parameterInput.type='text';parameterInput.maxLength=60;parameterInput.className='feat-parameter-input';parameterInput.placeholder='Informe sua escolha';parameterInput.value=parameterExisting?parameterExisting.parameter:'';parameterInput.addEventListener('click',event=>event.stopPropagation());parameterInput.addEventListener('keydown',event=>event.stopPropagation());label.append(parameterInput);card.append(label);}
  const action=document.createElement('button');action.type='button';action.className='feat-select-button';action.textContent=chosen?'Remover seleção':eligibility.eligible?'Escolher talento':'Indisponível';action.disabled=!chosen&&(!eligibility.eligible||featSelections.length>=slots);action.addEventListener('click',event=>{event.stopPropagation();if(chosen){featSelections=featSelections.filter(item=>item.id!==feat.id);}else{if(featSelections.length>=slots){showError('Você já escolheu todos os talentos disponíveis.');return;}const parameter=parameterInput?parameterInput.value.trim():'';if(feat.exige_parametro&&!parameter){showError('Informe a opção exigida por este talento.');return;}const currentEligibility=featEligibility(feat,parameter);if(!currentEligibility.eligible){showError(currentEligibility.reasons.join(' · '));return;}featSelections.push({id:feat.id,parameter});}clearError();saveDraft();renderTalents();});card.append(action);
  card.addEventListener('click',()=>openFeatDetail(feat));card.addEventListener('keydown',event=>{if(event.target===card&&(event.key==='Enter'||event.key===' ')){event.preventDefault();openFeatDetail(feat);}});
  els.talentsGrid.append(card);
 });
 els.continue.disabled=featSelections.length!==slots;
 els.continue.textContent=featSelections.length===slots?'Confirmar talentos':'Escolha '+(slots-featSelections.length)+' talento(s)';
}

function showTalentsStage(){stage='talents';els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.monkStage.hidden=true;els.magicStage.hidden=true;els.reviewStage.hidden=true;els.talentsStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar às características do Monge';els.continue.hidden=false;els.title.textContent='Talentos';els.description.textContent='Escolha os talentos normais do personagem e o talento adicional racial, se houver.';setProgress('talents','Escolha os talentos','O talento adicional de classe e o talento automático já foram registrados.');renderTalents();saveDraft();}

function confirmTalents(){if(featSelections.length!==featSlotCount()){showError('Escolha todos os talentos normais disponíveis antes de avançar.');return;}const invalid=featSelections.filter(item=>{const feat=featCatalog.find(entry=>entry.id===item.id);return !feat||!featEligibility(feat,item.parameter).eligible;});if(invalid.length){showError('Um talento normal selecionado perdeu um pré-requisito. Revise as escolhas destacadas.');renderTalents();return;}clearError();saveDraft();showEquipmentStage();}

function renderEquipment(){const gold=document.getElementById('equipment-gold');if(gold)gold.textContent=equipment.goldRoll?equipment.gold+' po':'Aguardando rolagem';const roll=document.getElementById('equipment-gold-roll');if(roll)roll.textContent=equipment.goldRoll?'Dados: '+equipment.goldRoll.dice.join(' + ')+' = '+equipment.gold+' po':'Role 5d4 para obter as PO iniciais do Monge.';const button=document.getElementById('equipment-roll-gold');if(button){button.disabled=!!equipment.goldRoll;button.textContent=equipment.goldRoll?'Ouro registrado':'Rolar 5d4 PO';}}

function showEquipmentStage(){stage='magic';equipment.packageVersion=2;equipment.packageId=null;equipment.items=[];els.identityStage.hidden=true;els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.monkStage.hidden=true;els.magicStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('equipment-stage').hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos talentos';els.continue.hidden=false;els.title.textContent='Riqueza inicial';els.description.textContent='Role o ouro inicial previsto para o Monge. O inventário ficará vazio para você registrar seus itens depois.';setProgress('magic','Defina sua riqueza inicial','O Monge rola 5d4 PO. Não há kit inicial nesta etapa.');renderEquipment();saveDraft();}

function rollMonkStartingGold(){if(equipment.goldRoll)return;const dice=Array.from({length:5},()=>1+Math.floor(Math.random()*4)),total=dice.reduce((a,b)=>a+b,0),gold=total;equipment.gold=gold;equipment.goldRoll={dice,total,multiplier:1,gold,formula:'5d4'};renderEquipment();saveDraft();}

function confirmEquipment(){if(!equipment.goldRoll){showError('Role 5d4 para registrar o dinheiro inicial.');return;}clearError();equipmentConfirmed=true;saveDraft();showReview();}

function showReview(){stage='review';renderReview();els.attributeStage.hidden=true;els.identityStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.monkStage.hidden=true;els.magicStage.hidden=true;document.getElementById('equipment-stage').hidden=true;els.reviewStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar à riqueza inicial';els.continue.hidden=true;const b=document.getElementById('save-character-button');if(b){b.hidden=characterSaved;b.disabled=isSavingCharacter;b.textContent='Salvar ficha e concluir';}els.title.textContent='Ficha completa';els.description.textContent='Confira o personagem antes de salvar.';setProgress('review','Ficha completa','Todas as informações do Monge reunidas.');saveDraft();}

function confirmAttributes(){const calc=result();if(!calc.complete){showError('Distribua exatamente os 25 pontos para avançar.');return;}confirmed=true;saveDraft();showSkillsStage();}
function showIdentity(){stage='identity';els.attributeStage.hidden=true;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.monkStage.hidden=true;els.magicStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=false;document.getElementById('budget-box').hidden=true;els.back.hidden=false;els.back.textContent='Voltar aos atributos';els.continue.textContent='Avançar para atributos';els.continue.disabled=false;els.title.textContent='Identidade do personagem';els.description.textContent='Dê um nome ao personagem e registre os detalhes que quiser levar para a campanha.';setProgress('identity','Dê identidade ao seu personagem','Escolha um nome e acrescente detalhes narrativos se desejar. Raça, classe e nível já estão definidos.');writeIdentity();saveDraft();document.getElementById('identity-name').focus();}
function backFromIdentity(){readIdentity();stage='identity';els.identityStage.hidden=false;els.attributeStage.hidden=true;els.reviewStage.hidden=true;document.getElementById('budget-box').hidden=true;els.back.textContent='Editar atributos';els.continue.textContent='Continuar: identidade';els.continue.disabled=false;els.title.textContent='Atributos definidos';els.description.textContent='Confira os resultados calculados automaticamente antes de seguir.';setProgress('attributes','Confira os atributos do personagem','Os valores finais já incluem os ajustes raciais. Eles são calculados pelo sistema e não podem ser editados diretamente.');saveDraft();}
function editAttributes(){confirmed=false;stage='attributes';saveDraft();els.attributeStage.hidden=false;els.skillsStage.hidden=true;els.talentsStage.hidden=true;els.monkStage.hidden=true;els.magicStage.hidden=true;els.reviewStage.hidden=true;els.identityStage.hidden=true;document.getElementById('budget-box').hidden=false;document.getElementById('budget-caption').textContent='PONTOS UTILIZADOS';els.back.hidden=true;els.title.textContent='Distribuição de atributos';els.description.textContent='Cada atributo começa em 8. Use os controles para distribuir seu orçamento.';setProgress('attributes','Construa os atributos do seu personagem','Distribua os 25 pontos entre os seis atributos. Os ajustes da sua raça são aplicados automaticamente e não consomem pontos.');render();}
function saveIdentity(){readIdentity();if(!isLawfulAlignment(identity.alignment)){showError('Escolha uma tendência leal para o Monge.');document.getElementById('identity-alignment').focus();return;}if(!String(identity.name||'').trim()){showError('Informe o nome do personagem.');document.getElementById('identity-name').focus();return;}if(!ageInfo()){showError('Informe uma idade válida para a raça.');document.getElementById('identity-age').focus();return;}clearError();saveDraft();editAttributes();}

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
 if(raceResult.error)throw raceResult.error;if(classResult.error)throw classResult.error;const [skillsResult,featsResult]=await Promise.all([client.from('srd_skills').select('id,nome,atributo,treinada_apenas,penalidade_armadura,descricao,dados_tecnicos,source_status').eq('source_status','verified_srd').order('nome'),client.from('srd_feats').select('id,nome_pt,descricao_pt,requisitos,exige_parametro').order('nome_pt')]);if(skillsResult.error)throw skillsResult.error;if(featsResult.error)throw featsResult.error;skillCatalog=skillsResult.data||[];featCatalog=(featsResult.data||[]).filter(x=>x.nome_pt&&x.descricao_pt&&x.id!=='srd35_feat_track');trackFeatRecord=null;
 race=raceResult.data;klass=classResult.data;
 if(!race||!klass)throw new Error('Não foi possível recuperar a raça ou classe selecionada anteriormente.');
 if(klass.class_key!=='monk')throw new Error('Esta ficha é exclusiva da classe Monge.');
 els.race.textContent=race.nome;document.getElementById('class-context').textContent=klass.nome+' · Nível 1';
 draftKey='vinculo:dnd35:creation:v3:'+user.id+':'+raceId+':'+classId;
 const saved=localStorage.getItem(draftKey);let savedStage='identity';
 if(saved){try{const parsed=JSON.parse(saved);if(parsed.version===3&&parsed.base){const candidate=rules.calculateAbilityDistribution(parsed.base,race.ajustes_atributos||{});if(candidate.valid){base={...parsed.base};confirmed=!!parsed.confirmed&&candidate.complete;identity=parsed.identity&&typeof parsed.identity==='object'?parsed.identity:{};skillRanks=parsed.skillRanks&&typeof parsed.skillRanks==='object'?parsed.skillRanks:{};skillSpecializations=parsed.skillSpecializations&&typeof parsed.skillSpecializations==='object'?{oficio:Array.isArray(parsed.skillSpecializations.oficio)?parsed.skillSpecializations.oficio:[],profissao:Array.isArray(parsed.skillSpecializations.profissao)?parsed.skillSpecializations.profissao:[]}: {oficio:[],profissao:[]};skillSpecializationOrder=Array.isArray(parsed.skillSpecializationOrder)?parsed.skillSpecializationOrder:[];['oficio','profissao'].forEach(kind=>(skillSpecializations[kind]||[]).forEach(name=>{const key=specializationOrderKey(kind,name);if(!skillSpecializationOrder.includes(key))skillSpecializationOrder.push(key);}));skillsConfirmed=!!parsed.skillsConfirmed;featSelections=Array.isArray(parsed.featSelections)?parsed.featSelections.filter(item=>item&&typeof item.id==='string').map(item=>({id:item.id,parameter:String(item.parameter||'')})):[];monkBonusFeat=parsed.monkBonusFeat&&typeof parsed.monkBonusFeat==='object'?{id:String(parsed.monkBonusFeat.id||''),parameter:String(parsed.monkBonusFeat.parameter||'')}:{id:'',parameter:''};equipment=parsed.equipment&&typeof parsed.equipment==='object'?{packageVersion:2,packageId:null,items:[],gold:parsed.equipment.gold===null||parsed.equipment.gold===undefined?null:Number(parsed.equipment.gold),goldRoll:parsed.equipment.goldRoll||null,outfit:FREE_CLOTHING_OUTFITS.includes(parsed.equipment.outfit)?parsed.equipment.outfit:'Traje de viajante'}:{packageVersion:2,packageId:null,items:[],gold:null,goldRoll:null,outfit:'Traje de viajante'};equipmentConfirmed=!!parsed.equipmentConfirmed&&!!equipment.goldRoll;createdCharacterId=parsed.createdCharacterId?String(parsed.createdCharacterId):null;characterSaved=!!parsed.characterSaved;savedStage=parsed.stage||'attributes';if(savedStage==='wizard'||savedStage==='sorcerer')savedStage='monk';if(savedStage==='spellbook'||savedStage==='known-spells')savedStage='magic';if(identity.portrait&&identity.portrait.dataUrl){portraitDirty=true;await storePortrait(dataUrlToBlob(identity.portrait.dataUrl));delete identity.portrait.dataUrl;}}}}catch(error){if(identity.portrait)throw error;localStorage.removeItem(draftKey);}}
 if(identity.portrait&&!identity.portrait.dataUrl){const stored=await readStoredPortrait();if(stored)identity.portrait.dataUrl=await blobToDataUrl(stored);}els.loading.hidden=true;els.panel.hidden=false;setupPortraitTools();render();
 updateMonkAlignmentOptions();document.getElementById('budget-caption').textContent='PONTOS UTILIZADOS';if(savedStage==='talents')showTalentsStage();else if(savedStage==='skills')showSkillsStage();else if(savedStage==='monk')showMonkFeaturesStage();else if(savedStage==='magic'||savedStage==='equipment')showEquipmentStage();else if(savedStage==='review')showReview();else if(savedStage==='attributes')editAttributes();else showIdentity();
}
els.continue.addEventListener('click',()=>{if(stage==='identity')saveIdentity();else if(stage==='attributes')confirmAttributes();else if(stage==='skills')confirmSkills();else if(stage==='monk')advanceFromMonkFeatures();else if(stage==='talents')confirmTalents();else if(stage==='magic')confirmEquipment();});
els.back.addEventListener('click',()=>{if(stage==='attributes')showIdentity();else if(stage==='skills')editAttributes();else if(stage==='monk')showSkillsStage();else if(stage==='talents')showMonkFeaturesStage();else if(stage==='magic')showTalentsStage();else if(stage==='review')showEquipmentStage();});
['name','alignment','age','age-category'].forEach(key=>{const field=document.getElementById('identity-'+key);field.addEventListener('input',()=>{clearError();readIdentity();if(key==='age-category')updateAgeControls();if(stage==='identity'){els.continue.disabled=false;els.continue.textContent='Avançar para atributos';}if(stage==='attributes')render();saveDraft();});field.addEventListener('change',()=>{if(key==='age-category')updateAgeControls();readIdentity();saveDraft();});});
document.getElementById('monk-bonus-search').addEventListener('input',renderMonkFeatures);document.getElementById('equipment-roll-gold').addEventListener('click',rollMonkStartingGold);document.getElementById('equipment-outfit').addEventListener('change',e=>{equipment.outfit=e.target.value;equipmentConfirmed=false;renderEquipment();saveDraft();});document.getElementById('save-character-button').addEventListener('click',saveFinalCharacter);document.getElementById('feat-detail-close').addEventListener('click',closeFeatDetail);document.getElementById('feat-detail-modal').addEventListener('click',e=>{if(e.target.id==='feat-detail-modal')closeFeatDetail();});document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeFeatDetail();}});document.getElementById('add-craft-specialization').addEventListener('click',()=>addSkillSpecialization('oficio'));document.getElementById('add-profession-specialization').addEventListener('click',()=>addSkillSpecialization('profissao'));['craft-specialization-input','profession-specialization-input'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById(id==='craft-specialization-input'?'add-craft-specialization':'add-profession-specialization').click();}}));
init().catch(error=>{els.loading.hidden=false;els.loading.textContent=error&&error.message?error.message:'Não foi possível iniciar a criação.';els.loading.setAttribute('role','alert');});
})();