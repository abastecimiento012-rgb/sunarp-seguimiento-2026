(function(){'use strict';const api=window.sunSchedule2026,$=id=>document.getElementById(id);if(!api||!$('scRecord'))return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).split('/').reverse().join('-');
function peruToday(){const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),m=Object.fromEntries(parts.map(x=>[x.type,x.value]));return m.year+'-'+m.month+'-'+m.day;}
const fmt=s=>{const d=api.date(s);return d?d.toLocaleDateString('es-PE',{timeZone:'UTC',day:'2-digit',month:'2-digit',year:'numeric'}):'Sin fecha';};
const records=()=>typeof data!=='undefined'&&Array.isArray(data)?data:[];
const actualFields={directPrepared:'Expediente aprobado y bases listas',directVerified:'Verificación y sustento concluidos',directApproved:'Resolución emitida',queries:'Fin de consultas y observaciones',integration:'Integración de bases',elevationRequest:'Solicitud de elevación',elevationRegister:'Registro de elevación',definitive:'Integración definitiva OECE',offers:'Presentación de ofertas',award:'Notificación de buena pro',consent:'Registro efectivo del consentimiento',documents:'Presentación de requisitos',observation:'Notificación de observaciones',corrected:'Subsanación presentada',signature:'Contrato suscrito',appealFiled:'Apelación interpuesta',appealNotice:'Traslado de apelación',hearing:'Audiencia TCP',appealInfo:'Cierre de información adicional TCP'};
$('scActualFields').innerHTML=Object.entries(actualFields).map(([k,v])=>'<label>'+esc(v)+'<input type="date" min="2026-01-01" data-sc-actual="'+k+'"></label>').join('');
$('scInternalFields').innerHTML=api.templates['LP-CP ABREV.'].filter(r=>r.row<=28).map(r=>'<label>'+esc(r.label.split('\n')[0])+'<input type="number" min="0" max="365" value="'+r.days+'" data-sc-duration="'+r.row+'"><small>'+esc(r.owner)+' · '+esc(r.source)+'</small></label>').join('')+'<label>Absolución e integración de bases<input type="number" min="0" max="120" value="2" data-sc-duration="integration"></label><label>Calificación y evaluación de ofertas<input type="number" min="0" max="120" value="2" data-sc-duration="evaluation"></label>';
$('scInternalFields').insertAdjacentHTML('beforeend','<label>Planificación de la convocatoria<input type="number" min="0" max="120" value="1" data-sc-duration="call"></label><label>Gestión del otorgamiento de buena pro<input type="number" min="0" max="120" value="1" data-sc-duration="award"></label>');
for(const [key,label] of Object.entries({"directPrep":"Completar y aprobar el expediente y preparar bases","directOffer":"Recepción de oferta","directCheck":"Verificación de requisitos y sustento técnico-legal","directApproval":"Trámite de la resolución","directAward":"Comunicación y registro de la adjudicación","directDocs":"Recepción de requisitos para la firma","directSign":"Firma del contrato"})){
 $('scInternalFields').insertAdjacentHTML('beforeend','<label>'+esc(label)+'<input type="number" min="0" max="120" value="'+api.directDurations[key]+'" data-sc-duration="'+key+'"></label>');
}
const directOnly=(key)=>key.startsWith('direct');
const directActual=new Set(['directPrepared','offers','directVerified','directApproved','award','documents','signature']);
const directAnchors=new Set(['prep','call','award','documents']);
const directLabels={call:'Invitación al proveedor',award:'Adjudicación comunicada'};
const fieldLabel=(id,value)=>{const n=$(id).parentElement.firstChild;if(n.nodeType===3)n.textContent=value;};
function syncMode(){
 const direct=$('scType').value==='direct', anchors=$('scAnchor');
 for(const opt of anchors.options){opt.disabled=direct&&!directAnchors.has(opt.value);opt.hidden=opt.disabled;}
 anchors.querySelector('[value="call"]').textContent=direct?'Invitación al proveedor prevista o cursada':'Convocatoria publicada o prevista';
 anchors.querySelector('[value="award"]').textContent=direct?'Adjudicación comunicada al proveedor':'Buena pro notificada';
 if(direct&&anchors.selectedOptions[0]?.disabled){anchors.value='call';}
 $('scFromCall').textContent=direct?'Ya tengo fecha de invitación':'Ya tengo fecha de convocatoria';
 fieldLabel('scDate',anchors.value==='call'?(direct?'3. Fecha de invitación':'3. Fecha de convocatoria'):'3. Fecha prevista de inicio');
 for(const e of $('scInternalFields').querySelectorAll('[data-sc-duration]'))e.parentElement.hidden=direct!==directOnly(e.dataset.scDuration);
 for(const e of $('scActualFields').querySelectorAll('[data-sc-actual]')){
  const k=e.dataset.scActual;e.parentElement.hidden=direct?!directActual.has(k):directOnly(k); if(k==='award'&&e.parentElement.firstChild.nodeType===3)e.parentElement.firstChild.textContent=direct?'Comunicación de adjudicación':'Notificación de buena pro';
 }
 for(const id of ['scSingle','scGuarantee','scElevation','scPrepObs','scContractObs','scExtension','scAppeal','scAppealSub','scAppealInfo'])$(id).parentElement.hidden=direct;
 $('scDirectHelp').hidden=!direct;$('scMarketInactive').parentElement.querySelector('.sc-market-grid').hidden=direct;$('scMarketInactive').parentElement.querySelector('.sc-market-controls').hidden=direct;$('scMarketHelp').hidden=direct;
 $('scGeneralAnchorHelp').hidden=direct;
}
function anchorCaption(type,anchor){return type==='direct'&&directLabels[anchor]||api.stages[anchor]||anchor;}
const defaults=Object.fromEntries([...document.querySelectorAll('[data-sc-duration]')].map(e=>[e.dataset.scDuration,Number(e.value)]));
let profile='standard';
function durationInput(key){return [...document.querySelectorAll('[data-sc-duration]')].find(e=>e.dataset.scDuration===String(key));}
function durationKey(r){if(r.durationKey)return r.durationKey;return r.id.startsWith('prep-')?r.id.slice(5):['integration','evaluation','call','award'].includes(r.id)?r.id:null;}
function syncQuick(){const input=durationInput(16),n=Number(input.value);$('scMarketDays').value=String(n);$('scMarketRange').max=String(Math.max(20,n));$('scMarketRange').value=String(n);$('scMarketValue').textContent=n===0?'Mismo día hábil':n+' día(s) hábil(es)';
 const active=['cmn','prep','review'].includes($('scAnchor').value)&&['lp','cp','lpa','cpa'].includes($('scType').value);
 for(const id of ['scMarketDays','scMarketRange','scMarketTool'])$(id).disabled=!active;
 document.querySelectorAll('[data-sc-market-step]').forEach(b=>b.disabled=!active);$('scMarketInactive').hidden=active||$('scType').value==='direct';
 document.querySelectorAll('[data-sc-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scPreset===profile)));
 $('scProfileHint').textContent=profile==='standard'?'Duraciones originales del cronograma. Puedes ajustar cada actividad.':profile==='priority'?'Atención prioritaria: reduce solo tiempos internos. Confirma su viabilidad con los responsables.':profile==='urgent'?'Atención urgente: usa tiempos internos breves. Confirma su viabilidad con los responsables.':'Ajuste personalizado: las fechas se recalculan con los días que indiques.';
}
function showSavings(cfg){if(!result||result.unsupported){$('scSavings').textContent='Selecciona un procedimiento cubierto para comparar fechas.';return;}try{const baseline=api.plan({...cfg,durations:defaults});const pairs=result.rows.map(r=>({r,key:durationKey(r)})).filter(x=>x.key&&x.r.category==='Estimación interna');const adjusted=pairs.filter(x=>Number(cfg.durations[x.key])!==Number(defaults[x.key]));let text=adjusted.length?adjusted.length+' actividad(es) interna(s) ajustada(s). ':'Sin ajustes sobre el cronograma base. ';
 for(const [id,title] of [['call','Convocatoria'],['signature','Firma']]){const now=result.rows.find(r=>r.id===id),before=baseline.rows.find(r=>r.id===id);if(now&&before){const delta=Math.round((api.date(before.date)-api.date(now.date))/86400000);text+=title+': '+fmt(before.date)+' → '+fmt(now.date)+(delta>0?' ('+delta+' días calendario antes). ':delta<0?' ('+Math.abs(delta)+' días calendario después). ':' (sin cambio). ');}}
 $('scSavings').textContent=text+'Los días normativos se conservan.';
}catch(e){$('scSavings').textContent='Ajustes aplicados. La comparación con la base requiere revisar las fechas efectivas ingresadas.';}}
function setDuration(key,value){const el=durationInput(key);if(!el)return;el.value=String(value);profile='custom';render();}
let result=null,choiceSignature='';
function populate(){const selected=$('scRecord').value;const rows=records();const sig=rows.map(r=>r.id+'|'+r.descripcion+'|'+r.procedimiento).join('\n');if(sig===choiceSignature)return;choiceSignature=sig;$('scRecord').innerHTML='<option value="">＋ Nueva contratación desde cero</option>'+rows.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.descripcion)+' · '+esc(r.procedimiento||'Sin tipo registrado')+'</option>').join('');if(rows.some(r=>String(r.id)===selected))$('scRecord').value=selected;}
const searchInput=$('scRecordSearch'),searchResults=$('scRecordResults'),selectionHint=$('scRecordSelected');
let searchMatches=[],searchFocus=0;
const fold=v=>api.norm(String(v??'')).replace(/\s+/g,' ').trim();
function closeRecordResults(){searchResults.hidden=true;searchInput.setAttribute('aria-expanded','false');}
function drawRecordResults(){
 const query=fold(searchInput.value);
 const candidates=records().filter(r=>!query||fold([r.descripcion,r.procedimiento,r.especialista,r.pac,r.id].join(' ')).includes(query));
 searchMatches=candidates.slice(0,60);searchFocus=query&&searchMatches.length?1:0;
 let html='<button type="button" role="option" class="sc-record-choice" data-sc-choice=""><b>＋ Nueva contratación desde cero</b></button>';
 html+=searchMatches.map((r,j)=>'<button type="button" role="option" class="sc-record-choice" data-sc-choice="'+esc(String(r.id))+'"><b>'+esc(r.descripcion||'Sin descripción')+'</b><small>'+esc(r.procedimiento||'Sin número')+' · PAC: '+esc(r.pac||'—')+' · '+esc(r.especialista||'Sin especialista')+'</small></button>').join('');
 if(!candidates.length)html+='<div class="sc-record-empty">No hay procedimientos coincidentes. Puedes crear una contratación nueva.</div>';
 if(candidates.length>60)html+='<div class="sc-record-empty">Mostrando 60 resultados. Escribe más caracteres para filtrar.</div>';
 searchResults.innerHTML=html;
 searchResults.hidden=false;searchInput.setAttribute('aria-expanded','true');
}
function setRecordSearch(id){
 const r=records().find(x=>String(x.id)===String(id));
 searchInput.value=r?(r.descripcion||''):'';
 selectionHint.textContent=r?'Seleccionado: '+(r.procedimiento||'sin número')+' · '+(r.especialista||'Sin asignar'):'Nueva contratación desde cero (sin registro del Excel).';
 closeRecordResults();
}
searchInput.addEventListener('input',()=>{drawRecordResults();});
searchInput.addEventListener('focus',()=>drawRecordResults());
searchInput.addEventListener('keydown',e=>{
 const opts=[...searchResults.querySelectorAll('[data-sc-choice]')];
 if(e.key==='Escape'){closeRecordResults();return;}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();
  if(searchResults.hidden)drawRecordResults();
  const choices=[...searchResults.querySelectorAll('[data-sc-choice]')];
  searchFocus=(searchFocus+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length;
  choices.forEach((node,j)=>node.classList.toggle('is-focused',j===searchFocus));
  choices[searchFocus]?.scrollIntoView({block:'nearest'});
 }else if(e.key==='Enter'&&!searchResults.hidden){
  e.preventDefault();const choices=[...searchResults.querySelectorAll('[data-sc-choice]')];
  const chosen=choices[searchFocus];if(chosen)applyRecord(chosen.dataset.scChoice);
 }
});
searchResults.addEventListener('click',e=>{const btn=e.target.closest('[data-sc-choice]');if(btn)applyRecord(btn.dataset.scChoice);});
document.addEventListener('click',e=>{if(!e.target.closest('.sc-record-search'))closeRecordResults();});
function config(){const actual=Object.fromEntries([...document.querySelectorAll('[data-sc-actual]')].filter(e=>e.value&&!e.parentElement.hidden).map(e=>[e.dataset.scActual,e.value]));const durations=Object.fromEntries([...document.querySelectorAll('[data-sc-duration]')].map(e=>[e.dataset.scDuration,Number(e.value)]));return {marketTool:$('scMarketTool').value,type:$('scType').value,anchor:$('scAnchor').value,date:$('scDate').value,singleOffer:$('scSingle').value==='one',guarantee:$('scGuarantee').value==='yes',elevation:$('scElevation').value==='yes',prepObservations:$('scPrepObs').value==='yes',contractObservations:$('scContractObs').value==='yes',guaranteeExtension:$('scExtension').value==='yes',appeal:$('scAppeal').value,appealSubsanation:$('scAppealSub').value==='yes',appealInformation:$('scAppealInfo').value==='yes',place:$('scPlace').value,extra:$('scExtra').value.split(/[;,\s]+/).filter(Boolean),actual,durations};}
function simpleMilestones(res){
 if(res.unsupported)return '';
 const targets=res.type==='direct'?[['Invitación','call'],['Oferta','offers'],['Resolución','directApproved'],['Buena pro','award'],['Firma','signature']]:[['Requerimiento','12'],['Interacción con el mercado','19'],['Convocatoria','call'],['Consultas y observaciones','queries'],['Presentación de ofertas','offers'],['Buena pro','award'],['Consentimiento','consent'],['Contrato','signature']];
 const ids=new Set();
 const cards=targets.map(([label,id])=>{
  let r=id==='12'?res.rows.find(x=>/Remisi[oó]n del Requerimiento/i.test(x.label)):id==='19'?res.rows.find(x=>/Informe de interacci[oó]n con el mercado/i.test(x.label)):res.rows.find(x=>x.id===id);
  if(!r&&id==='call')r=res.rows.find(x=>/convocatoria$/i.test(x.label));
  if(!r||!r.date||ids.has(r.id))return '';
  ids.add(r.id);
  return '<div class="sc-simple-step '+(r.actual?'is-recorded':'is-forecast')+'"><small>'+esc(label)+'</small><strong>'+fmt(r.date)+'</strong><em>'+(r.actual?'Fecha registrada':r.category==='Estimación interna'?'Estimación de gestión':'Fecha proyectada')+'</em></div>';
 }).filter(Boolean);
 return cards.length?'<h3>Fechas principales del procedimiento</h3><div class="sc-simple-steps">'+cards.join('')+'</div><p class="sc-help">Las fechas proyectadas se calculan a partir del hito inicial. No acreditan que una etapa se haya realizado.</p>':'';
}
function render(){const expanded=!!$('scResult').querySelector('.sc-result-advanced[open]');syncMode();syncQuick();let hint=$('scTypeHint');if(!hint){hint=document.createElement('small');hint.id='scTypeHint';hint.style.cssText='display:block;margin-top:8px;line-height:1.5';$('scType').after(hint);}hint.textContent=$('scType').value==='direct'?'Simulación de gestión: ingresa la fecha de invitación o del hito que ya tienes.':['lp','cp','lpa','cpa'].includes($('scType').value)?'Cronograma automático disponible para esta opción.':'Opción del catálogo normativo. Su cronograma específico todavía no tiene cálculo automático.';try{const cfg=config();for(const x of cfg.extra)if(!api.date(x))throw Error('Día no laborable inválido: '+x+'. Usa AAAA-MM-DD.');result=api.plan(cfg);const heading=esc($('scName').value.trim()||'Nueva contratación sin nombre (simulación)');let html='<div class="sc-outcome"><span>'+heading+'</span><strong>'+(result.signature?'Firma proyectada: '+fmt(result.signature):result.unsupported?'Modalidad seleccionada · cálculo específico pendiente':'Contrato pendiente del resultado de apelación')+'</strong><small>'+esc(api.types[result.type]||cfg.type)+' · Desde '+esc(anchorCaption(cfg.type,cfg.anchor))+' del '+fmt(cfg.date)+'.</small></div>';
if(!result.unsupported){const target=$('scDeadline').value||cfg.date.slice(0,4)+'-12-31';const prize=result.rows.find(r=>r.id==='award')?.date||(cfg.anchor==='award'?result.start:'');const check=(label,d)=>d?'<li>'+label+': <b>'+ (d<=target?'dentro del plazo objetivo':'después del plazo objetivo')+'</b> ('+fmt(d)+').</li>':'';
html+=simpleMilestones(result)+(prize||result.signature?'<div class="sc-notice"><b>Fecha objetivo: '+fmt(target)+'</b><ul>'+check('Buena pro',prize)+check('Firma',result.signature)+'</ul></div>':'')+'<details class="sc-result-advanced"'+(expanded?' open':'')+'><summary>Ver todas las actividades y plazos del cronograma</summary>';let phase='';html+='<div class="sc-tablewrap"><table class="sc-table"><thead><tr><th>Actividad y responsable</th><th>Inicio / fecha base</th><th>Fecha final o límite</th><th>Plazo y carácter</th></tr></thead><tbody>';
for(const r of result.rows){const editable=r.category==='Estimación interna'&&durationKey(r);const editor=editable?'<div class="sc-inline-edit"><button type="button" data-sc-step="-1" data-sc-key="'+editable+'" aria-label="Reducir días de '+esc(r.label)+'">−</button><input type="number" min="0" max="'+(/^[0-9]+$/.test(editable)?365:120)+'" value="'+r.days+'" data-sc-inline="'+editable+'" aria-label="Días internos de '+esc(r.label)+'"><button type="button" data-sc-step="1" data-sc-key="'+editable+'" aria-label="Aumentar días de '+esc(r.label)+'">＋</button></div>':'<small class="sc-locked">'+(r.category.includes('legal')||r.category==='Normativo'?'🔒 Regla normativa':'')+'</small>';if(r.phase!==phase){phase=r.phase;html+='<tr class="sc-phase"><th colspan="4">'+esc(phase)+'</th></tr>';}
html+='<tr><td><b>'+esc(r.label)+'</b>'+(r.owner?'<small>'+esc(r.owner)+'</small>':'')+'<small>'+esc(r.basis)+'</small>'+(r.source?'<small>Excel: '+esc(r.source)+'</small>':'')+(r.note?'<small>'+esc(r.note)+'</small>':'')+'</td><td>'+fmt(r.start)+'</td><td><b>'+fmt(r.date)+'</b></td><td>'+(r.actual?'Fecha efectiva':r.days===null?'Plazo paralelo':r.days===0?'Mismo día':r.days+' día(s) hábil(es)')+editor+'<br><span class="sc-tag '+(r.category==='Estimación interna'?'internal':r.actual?'actual':'')+'">'+esc(r.category)+'</span></td></tr>';}
html+='</tbody></table></div></details>';}
html+='<div class="sc-warning"><b>Condiciones del cálculo</b><ul>'+(result.unsupported||result.type==='direct'?'':'<li>Los tiempos internos del Excel son estimaciones editables. Los plazos mínimos permiten fechas posteriores; los máximos permiten atención anterior.</li><li>El registro de participantes y las ramas de apelación tienen actividades paralelas; no se suman todas las filas para obtener una fecha.</li><li>Las fechas efectivas ingresadas sustituyen la proyección. Si existe postergación, suspensión o desierto, ajusta los hitos y el tipo de la nueva convocatoria.</li>')+result.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>';$('scResult').innerHTML=html;showSavings(cfg);answer();}catch(e){result=null;$('scSavings').textContent='Revisa el valor ingresado: se requieren días enteros dentro del rango indicado.';$('scResult').innerHTML='<p class="sc-error">'+esc(e.message)+'</p>';$('scAnswer').textContent='Revisa la fecha, el tipo y las condiciones para consultar el cronograma.';}}
function answer(){const q=$('scQuery').value.trim();if(!q){$('scAnswer').textContent='';return;}if(!result||result.unsupported){$('scAnswer').textContent='La modalidad seleccionada requiere su cronograma específico. Consulta el aviso mostrado; todavía no tiene proyección automática.';return;}
const hits=api.search(result,q);if(hits.length){$('scAnswer').innerHTML=hits.map(r=>'<article><h4>'+esc(r.label)+'</h4><p><b>'+fmt(r.date)+'</b> · '+(r.days===null?'Ventana paralela':r.days===0?'Mismo día':r.days+' día(s) hábil(es)')+' · '+esc(r.category)+'</p><p>'+esc(r.basis)+'</p>'+(r.source?'<p>Fuente: cronograma aportado, '+esc(r.source)+'.</p>':'')+'<p>Escenario: '+esc(api.types[result.type])+'; '+esc(anchorCaption(result.type,result.anchor))+' el '+fmt(result.start)+'.</p></article>').join('');return;}
const query=api.norm(q);
if(result.type==='direct'){$('scAnswer').textContent='Busca un hito de este escenario: invitación, oferta, resolución, buena pro, requisitos o firma. Las etapas y plazos del concurso no se trasladan a la contratación directa.';return;}
let explanation='No encuentro esa actividad en el escenario calculado. Prueba con consultas, ofertas, consentimiento, requisitos, subsanación o firma.';
if(/SUBSAN|OBSERV/.test(query)&&!config().contractObservations)explanation='Para calcular la subsanación contractual activa “Con observaciones y subsanación”. El plazo máximo de subsanación es de 4 días hábiles desde el día siguiente de la notificación (art. 90.3).';
else if(/APEL/.test(query))explanation='Para consultar el trámite de apelación selecciona la rama ante la entidad o el TCP en “Condiciones del procedimiento”.';
else if(/ELEV|OECE/.test(query))explanation='Activa la elevación al OECE en las condiciones del LP/CP ordinario para calcular sus hitos.';
else if(/MERCADO|INDAG|REQUERIMIENTO|PREPARATOR/.test(query))explanation='Para ver las actividades previas a la convocatoria selecciona el hito “Inicio de actuaciones preparatorias” o “Inicio de programación / CMN”. Sus duraciones provienen del cronograma aportado.';
$('scAnswer').textContent=explanation;}
function applyRecord(id){populate();$('scRecord').value=id||'';setRecordSearch(id);const r=records().find(x=>String(x.id)===String(id));$('scAdjust').open=false;document.querySelectorAll('[data-sc-actual]').forEach(e=>e.value='');if(!r){$('scName').value='';$('scDeadline').value='';$('scDate').value=peruToday();$('scAnchor').value='prep';$('scType').value='cp';$('scRecordHint').textContent='Contratación nueva: ingresa el objeto, selecciona el tipo y ajusta la fecha de inicio. No se necesita registrarla en el Excel.';render();return;}
$('scType').value=api.inferType(r.procedimiento);$('scName').value=r.descripcion||'';const call=api.date(r.fechaConvocatoria);$('scAnchor').value=call?'call':'prep';$('scDate').value=call?api.iso(call):peruToday();const limit=api.date(r.vencimiento);$('scDeadline').value=limit&&limit.getUTCFullYear()>=2026?api.iso(limit):'';
$('scRecordHint').textContent='✓ Datos cargados automáticamente · Especialista: '+(r.especialista||'Sin asignar')+' · '+(r.procedimiento||'Sin tipo registrado')+'. '+(call?'La fecha de convocatoria proviene del Excel.':'Sin convocatoria fechada: estimación a partir de hoy.')+(r.fechaConsentimiento?' Consentimiento referencial del Excel: '+r.fechaConsentimiento+'.':'')+(/CANCELADO|DESIERTO/.test(api.norm(r.estado)+' '+api.norm(r.estadoNueva))?' ATENCIÓN: procedimiento cancelado o desierto; el cálculo es solo referencial y no implica una convocatoria activa.':'');render();}
function openRecord(id){for(const d of document.querySelectorAll('dialog[open]'))d.close();const nav=document.querySelector('[data-sun-route="simulador"]');if(nav)nav.click();else{document.body.dataset.sunPage='simulador';window.dispatchEvent(new CustomEvent('sunarp:pagechange',{detail:{page:'simulador'}}));const url=new URL(location.href);url.searchParams.set('pagina','simulador');history.replaceState(null,'',url);}
applyRecord(id);$('sunTimelineSimulator').scrollIntoView({behavior:'smooth',block:'start'});}
function injectLinks(){for(const b of document.querySelectorAll('[data-sun-open-new],[data-sun-proc-contract]')){if(b.closest('.sun-proc2026-row'))continue;const i=Number(b.dataset.sunOpenNew??b.dataset.sunProcContract);const r=records()[i];if(!r||!b.parentElement||b.parentElement.querySelector('[data-sc-record]'))continue;const el=document.createElement('button');el.type='button';el.className='sun-proc-linked';el.dataset.scRecord=String(r.id);el.textContent='📅 Consultar plazos';b.parentElement.appendChild(el);}}
$('scDate').value=peruToday();$('scAnchor').value='prep';populate();setRecordSearch('');
const params=new URLSearchParams(location.search);
if(params.get('pagina')==='simulador'&&params.has('fecha')){
 const d=api.date(params.get('fecha')),type=params.get('tipo');
 if(d&&d.getUTCFullYear()>=2026&&Object.prototype.hasOwnProperty.call(api.types,type)){
  const h=params.get('desde');
  $('scType').value=type;$('scDate').value=api.iso(d);
  $('scAnchor').value=Object.prototype.hasOwnProperty.call(api.stages,h)?h:'call';
  $('scName').value=(params.get('objeto')||'').slice(0,180);
  $('scAdjust').open=true;
 }
}
render();
$('scFromCall').addEventListener('click',()=>{$('scAnchor').value='call';$('scDate').focus();render();});
$('scMarketDays').addEventListener('input',()=>setDuration(16,$('scMarketDays').value));
$('scMarketRange').addEventListener('input',()=>setDuration(16,$('scMarketRange').value));
$('scStartPrep').addEventListener('click',()=>{$('scAnchor').value='prep';$('scDate').value=peruToday();render();});
$('sunTimelineSimulator').addEventListener('input',e=>{if(e.target.matches('[data-sc-duration]')){profile='custom';render();}});
$('scResult').addEventListener('input',e=>{if(!e.target.matches('[data-sc-inline]'))return;const key=e.target.dataset.scInline,raw=e.target.value,n=Number(raw),max=/^[0-9]+$/.test(key)?365:120;if(raw===''||!Number.isInteger(n)||n<0||n>max){e.target.setCustomValidity('Ingresa días enteros entre 0 y '+max+'.');return;}e.target.setCustomValidity('');setDuration(key,n);$('scResult').querySelector('[data-sc-inline="'+key+'"]')?.focus({preventScroll:true});});
$('sunTimelineSimulator').addEventListener('click',e=>{const preset=e.target.closest('[data-sc-preset]');if(preset){profile=preset.dataset.scPreset;for(const [key,base] of Object.entries(defaults)){durationInput(key).value=String(profile==='standard'?base:base===0?0:Math.max(1,Math.ceil(base*(profile==='urgent'?0.25:0.5))));}render();return;}const quick=e.target.closest('[data-sc-market-step]');if(quick){setDuration(16,Math.min(365,Math.max(0,Number(durationInput(16).value)+Number(quick.dataset.scMarketStep))));return;}const step=e.target.closest('[data-sc-step]');if(step){const key=step.dataset.scKey,max=/^[0-9]+$/.test(key)?365:120;setDuration(key,Math.min(max,Math.max(0,Number(durationInput(key).value)+Number(step.dataset.scStep))));}});
$('scRecord').addEventListener('change',()=>applyRecord($('scRecord').value));$('scRun').onclick=render;
$('sunTimelineSimulator').addEventListener('change',e=>{if(e.target.id!=='scRecord')render();});
$('scName').addEventListener('input',render);
$('scQueryForm').onsubmit=e=>{e.preventDefault();render();};document.addEventListener('click',e=>{const ex=e.target.closest('[data-sc-query]');if(ex){$('scQuery').value=ex.dataset.scQuery;render();}const link=e.target.closest('[data-sc-record]');if(link){e.preventDefault();openRecord(link.dataset.scRecord);}});
$('scPrint').onclick=()=>{render();if(result&&!result.unsupported)window.print();};
$('scCsv').onclick=()=>{render();if(!result||result.unsupported)return;const cfg=config(),rows=[['Objeto',$('scName').value],['Tipo',api.types[result.type]],['Hito',anchorCaption(cfg.type,cfg.anchor)],['Fecha base',cfg.date],[],['Fase','Actividad','Responsable','Inicio','Fin','Días hábiles','Carácter','Sustento','Referencia Excel'],...result.rows.map(r=>[r.phase,r.label,r.owner,fmt(r.start),fmt(r.date),r.days,r.category,r.basis,r.source])];const cell=v=>{let t=String(v??'');if(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cronograma_sunarp_'+cfg.date+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);};
let queued=false;const scheduleLinks=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;injectLinks();});};
for(const id of ['pacVisualNuevo','sunProcedures2026Panel']){const p=$(id);if(p)new MutationObserver(scheduleLinks).observe(p,{childList:true,subtree:true});}
window.addEventListener('sunarp:pagechange',()=>{populate();scheduleLinks();});window.addEventListener('focus',populate);injectLinks();window.openSunSchedule2026=openRecord;
})();
