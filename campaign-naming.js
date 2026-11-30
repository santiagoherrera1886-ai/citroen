/* Commercial groups follow the client's November 30 mapping.
 * Model comes from campaign; only verified Calle 13/26/72 dealer ad sets
 * can refine a Bogotá campaign into a branch. Never infer arbitrary cities.
 */
(function(root){
'use strict';
function campaignDimensions(name,adset=''){
 const original=String(name||'').trim();
 const s=original.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 // These source campaigns are service/test activity, not vehicle models.
 if(/^takata_traf_col_/.test(s))return {model:'Posventa · Takata',territory:'Colombia',label:'Posventa · Takata · Colombia'};
 if(/^derco_traf_tallerexpress_col_/.test(s))return {model:'Posventa · Taller Express',territory:'Colombia',label:'Posventa · Taller Express · Colombia'};
 if(s==='testt_wsp')return {model:'Pruebas · WhatsApp',territory:'Sin ubicación declarada',label:'Pruebas · WhatsApp'};
 const product=(s.match(/citroen_([^_]+)/)||[])[1]||'';
 const model=/berlingo/.test(product)?'BERLINGO':/basalt/.test(product)?'Basalt':/aircross-?max/.test(product)?'AIRCROSS MAX':/aircross/.test(product)?'Aircross':/c3-?max/.test(product)?'C3 MAX':/^c3(?:-|$)/.test(product)?'C3':'Sin clasificar';
 const segment=(s.match(/(?:always-on|seasonal-campaign)_(.*?)_on(?:_|$)/)||[])[1];
 const cleaned=segment==null?'':segment
  .replace(/^(?:c3-aircross|aircross|berlingo|basalt|c3|air)(?:-max)?-/,'')
  .replace(/(?:^|[-_])vitrinas?(?=[-_]|$)/g,' ')
  .replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim();
 const labels={bogota:'Bogotá',boyaca:'Boyacá',cordoba:'Córdoba',narino:'Nariño',medellin:'Medellín',cucuta:'Cúcuta',dgandino:'DG Andino',dgandina:'DG Andina',autoeuropa:'Autoeuropa',fersautos:'Fersautos',wsp:'WSP'};
 let territory=cleaned?cleaned.split(' ').map(word=>labels[word]||word.charAt(0).toUpperCase()+word.slice(1)).join(' '):'Sin etiqueta en campaña';
 // These are commercial reporting groups, not inferred physical geography.
 const commercial={colombia:'AON','colombia wsp':'País WSP',wsp:'País WSP',antioquia:'Medellín',boyaca:'Boyacá WSP',villavicencio:'Villavicencio WSP',cordoba:'Córdoba WSP',rionegro:'Eje Cafetero',paloquemao:'Paloquemao WSP',paloquemado:'Paloquemao',bulevar:'Bulevar WSP',ayura:'Ayura WSP','ayura motor':'Ayura WSP',autozen:'Autozen WSP','autozen medellin':'Autozen WSP',autamas:'Autamas WSP','autamas cali':'Autamas WSP','autamas calisur':'Autamas WSP','cali autopacifico':'Autopacífico WSP',florida:'Florida WSP',centromayor:'Centro Mayor',autoeuropa:'Autoeuropa',comagro:'Comagro 30',fersautos:'Fersautos',dgandino:'DG Andina',dgandina:'DG Andina'};
 if(commercial[cleaned])territory=commercial[cleaned];
 if(cleaned==='bogota'&&/vitrinas?/.test(segment||''))territory='Bogotá WSP';
 const branch=String(adset||'').toUpperCase().match(/^CONCESIONARIO_CALLE(13|26|72)_(C3MAX|AIRCROSSMAX|C3|AIRCROSS|BASALT)(?:_|$)/);
 const branchModels={C3MAX:'C3 MAX',AIRCROSSMAX:'AIRCROSS MAX',C3:'C3',AIRCROSS:'Aircross',BASALT:'Basalt'};
 if(branch&&cleaned==='bogota'&&/vitrinas?/.test(segment||'')&&branchModels[branch[2]]===model)territory='Calle '+branch[1]+' Bogotá';
 const airBranch=String(adset||'').toUpperCase().match(/^AIR_CALLE_(13|26|72)(?:_|$)/);
 if(airBranch&&model==='Aircross'&&cleaned==='bogota'&&/vitrinas?/.test(segment||''))territory='Calle '+airBranch[1]+' Bogotá';
 const label=model==='Sin clasificar'?original:model+' · '+territory;
 return {model,territory,label};
}
root.CITROEN_CAMPAIGN_NAMING={campaignDimensions,version:'commercial-location/v4'};
if(typeof module!=='undefined'&&module.exports)module.exports=root.CITROEN_CAMPAIGN_NAMING;
})(typeof window!=='undefined'?window:globalThis);
