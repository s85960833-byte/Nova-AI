const demoLeads=[
{id:1,name:"Demo Buyer A",project:"Lakeview Residences",budget:"₹80–95 lakh",need:"3 BHK",source:"Website",stage:"qualified",timeline:"30 days",score:90,next:"Share the verified floor plan and confirm a preferred site-visit slot.",reason:["Budget and requirement are recorded.","Buying timeline is within 30 days.","Contact channel and project are known."]},
{id:2,name:"Demo Buyer B",project:"Orchid Heights",budget:"₹55–65 lakh",need:"2 BHK",source:"Instagram",stage:"new",timeline:"60 days",score:78,next:"Confirm possession preference and preferred contact channel.",reason:["Budget range is available.","Property requirement is specified.","Timeline should be reconfirmed."]},
{id:3,name:"Demo Buyer C",project:"Lakeview Residences",budget:"₹1.2–1.4 crore",need:"Penthouse",source:"Referral",stage:"negotiation",timeline:"14 days",score:96,next:"Prepare an approved cost sheet for the sales manager to review.",reason:["Near-term timeline is recorded.","Clear budget and premium requirement.","Referral source is documented."]},
{id:4,name:"Demo Buyer D",project:"Orchid Heights",budget:"₹40–50 lakh",need:"1 BHK",source:"Property portal",stage:"new",timeline:"6 months",score:43,next:"Qualify the enquiry before assigning a high priority.",reason:["Initial enquiry only.","Several qualification details are missing."]},
{id:5,name:"Demo Buyer E",project:"Maple County",budget:"₹70–80 lakh",need:"3 BHK",source:"Website",stage:"visit_planned",timeline:"90 days",score:84,next:"Confirm visit date and record the buyer's consent for follow-up.",reason:["Site visit is planned.","Budget and requirement are available.","Next step needs confirmation."]},
{id:6,name:"Demo Buyer F",project:"Maple County",budget:"₹60–70 lakh",need:"2 BHK",source:"Instagram",stage:"contacted",timeline:"45 days",score:73,next:"Record comparison criteria and agree the next follow-up.",reason:["Initial conversation recorded.","Budget and property type are known."]}
];
let demoSelected=1;
const demo$=id=>document.getElementById(id);
function demoEsc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function demoRenderList(){
 const query=demo$("demoSearch").value.toLowerCase();
 const stage=demo$("demoStage").value;
 const rows=demoLeads.filter(x=>(stage==="all"||x.stage===stage)&&[x.name,x.project,x.source].join(" ").toLowerCase().includes(query));
 demo$("demoLeads").innerHTML=rows.length?rows.map(x=>'<button class="demo-card '+(x.id===demoSelected?"active":"")+'" data-demo-id="'+x.id+'"><span class="leadhead"><strong>'+demoEsc(x.name)+'</strong><span class="demo-score">'+x.score+'/100</span></span><span class="muted small">'+demoEsc(x.project)+' · '+demoEsc(x.need)+' · '+demoEsc(x.source)+'</span><br><span class="tag">'+demoEsc(x.stage.replace("_"," "))+'</span><span class="tag">'+demoEsc(x.budget)+'</span></button>').join(""):'<div class="empty">No matching sample leads.</div>';
 document.querySelectorAll("[data-demo-id]").forEach(el=>el.onclick=()=>{demoSelected=Number(el.dataset.demoId);demoRender();});
}
function demoRenderDetail(){
 const x=demoLeads.find(item=>item.id===demoSelected);
 if(!x){demo$("demoDetail").innerHTML='<h2>Lead overview</h2><div class="empty">Select a sample lead.</div>';return;}
 demo$("demoDetail").innerHTML='<div class="rowline"><h2>Lead overview</h2><span class="tag">SAMPLE ONLY</span></div><div class="leadhead"><strong>'+demoEsc(x.name)+'</strong><span class="demo-score">'+x.score+'/100</span></div><p class="muted small">'+demoEsc(x.project)+'</p><div class="grid2"><div class="metric"><small>Budget</small>'+demoEsc(x.budget)+'</div><div class="metric"><small>Requirement</small>'+demoEsc(x.need)+'</div><div class="metric"><small>Timeline</small>'+demoEsc(x.timeline)+'</div><div class="metric"><small>Lead source</small>'+demoEsc(x.source)+'</div></div><div class="demo-explain"><strong class="small">Why this lead is prioritized</strong><ul class="small muted">'+x.reason.map(r=>'<li>'+demoEsc(r)+'</li>').join("")+'</ul></div><div class="demo-next"><strong class="small">Suggested next action</strong><p class="small">'+demoEsc(x.next)+'</p></div><p class="muted small">No action has been sent. The sales team reviews every customer-facing step.</p>';
}
function demoRender(){
 demoRenderList();demoRenderDetail();
}
demo$("demoSearch").addEventListener("input",demoRenderList);
demo$("demoStage").addEventListener("change",demoRenderList);
demoRender();
