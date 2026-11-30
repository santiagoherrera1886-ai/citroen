/* Campaign names are the only source of model and commercial location labels.
 * Mirrors Query 2025 U:X: extract model + campaign segment, remove technical
 * model codes / vitrina, then concatenate. Ad-set names never supply a city.
 */
(function(root){
'use strict';
function campaignDimensions(name){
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
 const territory=cleaned?cleaned.split(' ').map(word=>labels[word]||word.charAt(0).toUpperCase()+word.slice(1)).join(' '):'Sin etiqueta en campaña';
 const label=model==='Sin clasificar'?original:model+' · '+territory;
 return {model,territory,label};
}
root.CITROEN_CAMPAIGN_NAMING={campaignDimensions,version:'campaign-name/v3'};
if(typeof module!=='undefined'&&module.exports)module.exports=root.CITROEN_CAMPAIGN_NAMING;
})(typeof window!=='undefined'?window:globalThis);
