(function(){
const steps=['property','siting','economics','risk'];
const buttons=[...document.querySelectorAll('[data-stage]')],panels=[...document.querySelectorAll('[data-panel]')];
const $=id=>document.getElementById(id);
function context(){
 const current=$('sitingContext').textContent.trim(),outcome=$('sitingOutcome').textContent;
 $('workflowContext').textContent=current.startsWith('No parcel')?'No parcel selected':current.replace(' · user-supplied evidence required','');
 const badge=$('workflowStatus');
 badge.textContent=outcome.startsWith('Excluded')?'Constraint failed':outcome.startsWith('Evidence needed')?'Evidence needed':'Thresholds passed';
 badge.style.color=outcome.startsWith('Excluded')?'#a73c33':outcome.startsWith('Evidence needed')?'#825b24':'#17664c';
}
function show(stage,focus=true){
 if(!steps.includes(stage))stage='property';
 panels.forEach(p=>p.hidden=p.dataset.panel!==stage);
 buttons.forEach(b=>{if(b.dataset.stage===stage)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 history.replaceState(null,'','#'+stage);
 context();requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));if(focus){const h=document.querySelector('[data-panel="'+stage+'"] .stage-heading h2');h.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}});
}
buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.stage)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.go)));
$('finishExport').addEventListener('click',()=>$('exportEco').click());
const observer=new MutationObserver(context);
observer.observe($('sitingContext'),{childList:true,subtree:true,characterData:true});
observer.observe($('sitingOutcome'),{childList:true,subtree:true,characterData:true});
window.addEventListener('hashchange',()=>show(location.hash.slice(1),false));
let initial=location.hash.slice(1)|| (new URLSearchParams(location.search).get('demo')==='1'?'siting':'property');show(initial,false);
let printDetails=[];
window.addEventListener('beforeprint',()=>{printDetails=[...document.querySelectorAll('details:not([open])')];printDetails.forEach(d=>d.open=true);window.dispatchEvent(new Event('resize'))});
window.addEventListener('afterprint',()=>{printDetails.forEach(d=>d.open=false);window.dispatchEvent(new Event('resize'))});
})();
