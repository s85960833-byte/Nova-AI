(() => {
  "use strict";
  const KEY = "nova_ai_rfq_desk_beta_v1";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));
  const today = () => { const d=new Date(); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10); };
  const shiftDate = (days) => { const d=new Date(today()+"T00:00:00"); d.setDate(d.getDate()+days); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10); };
  const uid = (prefix) => prefix + "-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2,5).toUpperCase();
  const money = (n) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n||0));
  const csvCell = (v) => { const raw=String(v??""); const safe=/^[=+@-]/.test(raw.trimStart())?"'"+raw:raw; return '"'+safe.replace(/"/g,'""')+'"'; };
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dateText = (v) => v ? new Date(v+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "Not set";
  const titleCase = (s) => String(s||"").replace(/-/g," ").replace(/\b\w/g, c=>c.toUpperCase());
  const demo = {
    products:[
      {id:"p1",name:"Mild Steel Hex Bolt",sku:"MS-HB-08",spec:"M8 × 40 mm · IS 1364",unit:"Nos",price:12.5,gst:18},
      {id:"p2",name:"Stainless Steel Washer",sku:"SS-W-10",spec:"SS304 · 10 mm",unit:"Nos",price:4.75,gst:18},
      {id:"p3",name:"Industrial Bearing",sku:"IB-6204",spec:"6204-2RS · Standard duty",unit:"Nos",price:185,gst:18}
    ],
    rfqs:[
      {id:"RFQ-2601",company:"Apex Engineering Works",contact:"Rohit Sharma",email:"purchase@example.com",product:"Mild Steel Hex Bolt",spec:"M8 × 40 mm, zinc plated",qty:2500,unit:"Nos",needBy:shiftDate(8),delivery:"Pune, Maharashtra",notes:"Share lead time and packing details.",followUpDate:shiftDate(2),status:"Awaiting Approval",created:shiftDate(-2)},
      {id:"RFQ-2602",company:"Northline Process Systems",contact:"Neha Verma",email:"neha@example.com",product:"Industrial Bearing",spec:"6204-2RS, branded",qty:120,unit:"Nos",needBy:shiftDate(12),delivery:"Noida, Uttar Pradesh",notes:"Brand preference to be confirmed.",followUpDate:shiftDate(1),status:"Needs Information",created:shiftDate(-1)},
      {id:"RFQ-2603",company:"Pragati Fabricators",contact:"Amit Singh",email:"amit@example.com",product:"Stainless Steel Washer",spec:"SS304, 10 mm",qty:5000,unit:"Nos",needBy:shiftDate(5),delivery:"Indore, Madhya Pradesh",notes:"",followUpDate:shiftDate(-1),status:"New",created:today()}
    ],
    quotes:[
      {id:"QT-2601",rfqId:"RFQ-2601",company:"Apex Engineering Works",product:"Mild Steel Hex Bolt",spec:"M8 × 40 mm, zinc plated",qty:2500,unit:"Nos",rate:12.5,gst:18,validity:15,delivery:"Pune, Maharashtra",status:"Awaiting Approval",created:shiftDate(-1),notes:"Freight to be confirmed."}
    ]
  };
  function load(){
    try { const raw=localStorage.getItem(KEY); if(raw){const data=JSON.parse(raw); if(data&&Array.isArray(data.rfqs)&&Array.isArray(data.products)&&Array.isArray(data.quotes))return data;} }
    catch(e){ console.warn("Local data could not be read",e); }
    return JSON.parse(JSON.stringify(demo));
  }
  let db=load(), view="overview", searchTerm="", statusFilter="all", lastAgentResult=null;
  function save(){ try{localStorage.setItem(KEY,JSON.stringify(db));updateNavCount();return true;}catch(e){console.error("Could not persist RFQ Desk data",e);toast("Could not save. Export a backup and free browser storage before continuing.");return false;} }
  function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600);}
  function missing(r){return ["company","product","spec","qty","unit","needBy","delivery"].filter(k=>!String(r[k]??"").trim());}
  function statusClass(s){return "status status-"+String(s).toLowerCase().replace(/[^a-z]+/g,"-").replace(/^-|-$/g,"");}
  function statusPill(s){return '<span class="'+statusClass(s)+'">'+esc(s)+'</span>';}
  function updateNavCount(){$("#nav-enquiries").textContent=db.rfqs.length;}
  function setView(v){view=v;searchTerm="";statusFilter="all";$$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===v));render();}
  function headings(){
    const map={
      overview:["YOUR OPERATIONS, AT A GLANCE","Overview","A clear view of incoming RFQs and quotation work."],
      enquiries:["INCOMING CUSTOMER REQUESTS","Enquiries","Capture requirements, identify missing information and track every RFQ."],
      quotations:["COMMERCIAL DOCUMENTS","Quotations","Prepare quotation drafts and keep approval in human hands."],
      products:["APPROVED COMMERCIAL DATA","Products & pricing","Maintain the product details and prices you have approved."],
      followups:["KEEP ENQUIRIES MOVING","Follow-ups","See the customer follow-ups due and update them after action."]
    };
    const h=map[view];$("#eyebrow").textContent=h[0];$("#heading").textContent=h[1];$("#page-name").textContent=h[1];$("#subheading").textContent=h[2];
    $("#heading-actions").innerHTML = view==="enquiries" ? '<button class="btn btn-primary" data-action="new-rfq">＋ Add enquiry</button>' :
      view==="quotations" ? '<button class="btn btn-primary" data-action="new-quote">＋ Create quotation</button>' :
      view==="products" ? '<button class="btn btn-primary" data-action="new-product">＋ Add product</button>' :
      view==="overview" ? '<button class="btn btn-primary" data-action="new-rfq">＋ Add enquiry</button><button class="btn btn-secondary" data-action="new-quote">Create quotation</button>' : '';
  }
  function metric(label,value,note,icon){return '<article class="metric"><div class="metric-top"><span>'+label+'</span><span class="metric-icon">'+icon+'</span></div><div class="metric-value">'+value+'</div><div class="metric-note">'+note+'</div></article>';}
  function dashboard(){
    const open=db.rfqs.filter(r=>!["Won","Lost"].includes(r.status)).length;
    const waiting=db.quotes.filter(q=>q.status==="Awaiting Approval").length;
    const overdue=db.rfqs.filter(r=>r.followUpDate&&r.followUpDate<today()&&!["Won","Lost"].includes(r.status)).length;
    const approved=db.quotes.filter(q=>["Approved","Sent","Won"].includes(q.status)).length;
    const attention=db.rfqs.filter(r=>missing(r).length|| (r.followUpDate&&r.followUpDate<=today()&&!["Won","Lost"].includes(r.status))).slice(0,5);
    const pipeline=["New","Needs Information","Drafting","Awaiting Approval","Approved","Sent","Won","Lost"];
    const bars=pipeline.map(s=>{const n=db.rfqs.filter(r=>r.status===s).length;const w=db.rfqs.length?Math.max(4,Math.round(n/db.rfqs.length*100)):0;return '<div class="bar-row"><span>'+s+'</span><div class="bar-track"><div class="bar-fill" style="width:'+w+'%"></div></div><b>'+n+'</b></div>';}).join("");
    const recent=[...db.rfqs].sort((a,b)=>(b.created||"").localeCompare(a.created||"")).slice(0,5);
    return '<div class="metrics">'+metric("Open enquiries",open,"Active customer requests","▤")+metric("Awaiting approval",waiting,"Quotation drafts to review","▧")+metric("Follow-ups overdue",overdue,overdue?"Needs attention":"No overdue follow-ups","◷")+metric("Quotes approved / sent",approved,"Human-approved quotations","✓")+'</div>'+
    '<div class="grid-two"><section class="panel"><div class="panel-head"><div><h2>Recent enquiries</h2><p>Latest customer requests added to the workspace</p></div><button class="text-link" data-view="enquiries">View all →</button></div><div class="table-wrap">'+rfqTable(recent,true)+'</div></section>'+
    '<section class="panel"><div class="panel-head"><div><h2>Needs attention</h2><p>Missing details or follow-up dates reached</p></div><span class="status status-needs-information">'+attention.length+' items</span></div><div class="panel-body"><div class="attention-list">'+(attention.length?attention.map(r=>'<div class="attention-item"><span class="attention-icon">!</span><div><strong>'+esc(r.company)+'</strong><small>'+ (missing(r).length?missing(r).length+' required details missing':'Follow-up due '+dateText(r.followUpDate))+'</small></div></div>').join(""):'<div class="empty">Nothing needs attention right now.</div>')+'</div></div></section></div>'+
    '<div class="grid-two" style="margin-top:16px"><section class="panel"><div class="panel-head"><div><h2>Enquiry pipeline</h2><p>Current distribution by status</p></div></div><div class="panel-body"><div class="bar-list">'+bars+'</div></div></section><section class="panel"><div class="panel-head"><div><h2>Beta workspace notes</h2><p>Important operating boundaries</p></div></div><div class="panel-body attention-list"><div class="attention-item"><span class="attention-icon">✓</span><div><strong>Human approval required</strong><small>Every quotation must be checked and approved before it is sent.</small></div></div><div class="attention-item"><span class="attention-icon">₹</span><div><strong>Use your approved rates</strong><small>The app never invents supplier prices. Confirm tax and freight separately.</small></div></div><div class="attention-item"><span class="attention-icon">⌂</span><div><strong>Data stays in this browser</strong><small>This beta has no server, login, cloud sync or access control.</small></div></div></div></section></div>';
  }
  function rfqTable(rows,compact=false){
    if(!rows.length)return '<div class="empty"><strong>No enquiries yet</strong>Add an RFQ to start tracking customer requirements.</div>';
    return '<table><thead><tr><th>BUYER / ENQUIRY</th><th>PRODUCT & QTY</th><th>REQUIRED BY</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><div class="primary-cell">'+esc(r.company)+'</div><div class="secondary-cell">'+esc(r.id)+' · '+esc(r.contact||"No contact")+'</div></td><td><div class="primary-cell">'+esc(r.product)+'</div><div class="secondary-cell">'+esc(r.qty||"—")+' '+esc(r.unit||"")+'</div></td><td>'+dateText(r.needBy)+'</td><td>'+statusPill(r.status)+'</td><td><div class="row-actions"><button class="btn btn-xs btn-quiet" data-action="edit-rfq" data-id="'+esc(r.id)+'">Edit</button><button class="btn btn-xs btn-quiet" data-action="quote-rfq" data-id="'+esc(r.id)+'">Quote</button></div></td></tr>').join("")+'</tbody></table>';
  }
  function enquiries(){
    let rows=db.rfqs.filter(r=>[r.company,r.id,r.contact,r.product,r.spec].join(" ").toLowerCase().includes(searchTerm));
    if(statusFilter!=="all")rows=rows.filter(r=>r.status===statusFilter);
    rows.sort((a,b)=>(b.created||"").localeCompare(a.created||""));
    return '<div class="toolbar"><div class="toolbar-left"><input id="search" class="search" placeholder="Search buyer, product or RFQ…" value="'+esc(searchTerm)+'"><select id="status-filter" class="filter-select"><option value="all">All statuses</option>'+["New","Needs Information","Drafting","Awaiting Approval","Approved","Sent","Won","Lost"].map(s=>'<option '+(statusFilter===s?'selected':'')+'>'+s+'</option>').join("")+'</select></div><div class="toolbar-right"><button class="btn btn-secondary" data-action="export-rfqs">Export CSV</button></div></div><section class="panel"><div class="table-wrap">'+rfqTable(rows)+'</div></section>';
  }
  function quotes(){
    if(!db.quotes.length)return '<section class="panel"><div class="empty"><strong>No quotations created</strong>Create a draft from an enquiry and use your approved product rates.</div></section>';
    const rows=[...db.quotes].sort((a,b)=>(b.created||"").localeCompare(a.created||""));
    return '<div class="toolbar"><div class="toolbar-right"><button class="btn btn-secondary" data-action="export-quotes">Export quotations CSV</button></div></div><div class="section-note">All quotations start as drafts awaiting review. The app does not email or send quotations to customers. Mark a quote as Sent only after you have sent it yourself.</div><section class="panel"><div class="table-wrap"><table><thead><tr><th>QUOTE</th><th>CUSTOMER</th><th>VALUE</th><th>CREATED</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>'+rows.map(q=>'<tr><td><div class="primary-cell">'+esc(q.id)+'</div><div class="secondary-cell">'+esc(q.product)+'</div></td><td><div class="primary-cell">'+esc(q.company)+'</div><div class="secondary-cell">'+esc(q.rfqId)+'</div></td><td><span class="primary-cell">'+money(total(q))+'</span></td><td>'+dateText(q.created)+'</td><td>'+statusPill(q.status)+'</td><td><div class="row-actions">'+(q.status==="Awaiting Approval"?'<button class="btn btn-xs btn-quiet" data-action="edit-quote" data-id="'+esc(q.id)+'">Edit</button>':'')+'<button class="btn btn-xs btn-quiet" data-action="view-quote" data-id="'+esc(q.id)+'">View</button>'+(q.status==="Awaiting Approval"?'<button class="btn btn-xs btn-success" data-action="approve-quote" data-id="'+esc(q.id)+'">Approve</button>':q.status==="Approved"?'<button class="btn btn-xs btn-secondary" data-action="mark-sent" data-id="'+esc(q.id)+'">Mark sent</button>':'')+'</div></td></tr>').join("")+'</tbody></table></div></section>';
  }
  function total(q){const sub=Number(q.qty||0)*Number(q.rate||0);return sub+(sub*Number(q.gst||0)/100);}
  function products(){
    return '<div class="section-note">Only enter prices that your business has approved. GST is an editable reference value; confirm the correct HSN/SAC classification and tax treatment with your accountant before use.</div><section class="panel"><div class="table-wrap"><table><thead><tr><th>PRODUCT</th><th>SKU</th><th>SPECIFICATION</th><th>UNIT</th><th>APPROVED RATE</th><th>GST %</th><th>ACTIONS</th></tr></thead><tbody>'+(db.products.length?db.products.map(p=>'<tr><td class="primary-cell">'+esc(p.name)+'</td><td>'+esc(p.sku||"—")+'</td><td>'+esc(p.spec||"—")+'</td><td>'+esc(p.unit)+'</td><td class="primary-cell">'+money(p.price)+'</td><td>'+Number(p.gst||0)+'%</td><td><button class="btn btn-xs btn-quiet" data-action="edit-product" data-id="'+esc(p.id)+'">Edit</button></td></tr>').join(""):'<tr><td colspan="7"><div class="empty">Add products and approved prices to prepare quotations.</div></td></tr>')+'</tbody></table></div></section>';
  }
  function followups(){
    const rows=db.rfqs.filter(r=>r.followUpDate&&!["Won","Lost"].includes(r.status)).sort((a,b)=>a.followUpDate.localeCompare(b.followUpDate));
    return '<div class="section-note">Follow-up dates are reminders only. No email, WhatsApp message or phone call is sent by this beta.</div><section class="panel"><div class="panel-head"><div><h2>Upcoming and overdue</h2><p>Based on the follow-up date saved on each enquiry</p></div><span class="status status-new">'+rows.length+' active</span></div>'+(rows.length?rows.map(r=>'<div class="follow-card"><div><strong>'+esc(r.company)+' · '+esc(r.product)+'</strong><small>'+esc(r.id)+' · '+statusPill(r.status)+'</small></div><div style="text-align:right"><div class="follow-date">'+(r.followUpDate<today()?'Overdue · ':'Due · ')+dateText(r.followUpDate)+'</div><button class="btn btn-xs btn-quiet" style="margin-top:6px" data-action="edit-rfq" data-id="'+esc(r.id)+'">Update reminder</button></div></div>').join(""):'<div class="empty">No follow-ups scheduled. Add a follow-up date to an enquiry.</div>')+'</section>';
  }
  function render(){
    headings();updateNavCount();
    const content=$("#content");
    content.innerHTML=view==="overview"?dashboard():view==="enquiries"?enquiries():view==="quotations"?quotes():view==="products"?products():followups();
  }
  function showModal(title,subtitle,body,buttons,wide=false){
    const modal=$("#modal");modal.innerHTML='<div class="modal-card '+(wide?'wide':'')+'"><div class="modal-head"><div><h2>'+title+'</h2><p>'+subtitle+'</p></div><button class="close" data-action="close-modal" aria-label="Close">×</button></div><div class="modal-body">'+body+'</div><div class="modal-foot">'+buttons+'</div></div>';modal.classList.add("open");modal.setAttribute("aria-hidden","false");
  }
  function closeModal(){const m=$("#modal");m.classList.remove("open");m.setAttribute("aria-hidden","true");m.innerHTML="";}
  const field=(name,label,value="",type="text",opts={})=>'<div class="field '+(opts.full?'full':'')+'"><label for="'+name+'">'+label+(opts.required?' <span>*</span>':'')+'</label>'+(type==="textarea"?'<textarea id="'+name+'" name="'+name+'" '+(opts.required?'required':'')+'>'+esc(value)+'</textarea>':type==="select"?'<select id="'+name+'" name="'+name+'" '+(opts.required?'required':'')+'>'+opts.options.map(o=>'<option value="'+esc(o)+'" '+(String(value)===String(o)?'selected':'')+'>'+esc(o)+'</option>').join("")+'</select>':'<input id="'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(opts.required?'required':'')+' '+(opts.min!==undefined?'min="'+opts.min+'"':'')+' '+(opts.step?'step="'+opts.step+'"':'')+' '+(opts.placeholder?'placeholder="'+esc(opts.placeholder)+'"':'')+'>' )+(opts.help?'<small>'+opts.help+'</small>':'')+'</div>';
  function openRfq(id,prefill){
    const blank={company:"",contact:"",email:"",product:"",spec:"",qty:"",unit:"Nos",needBy:"",delivery:"",notes:"",followUpDate:"",status:"New"};
    const r=db.rfqs.find(x=>x.id===id)||Object.assign(blank,prefill||{});
    const isEdit=!!id;
    const body='<form id="rfq-form"><input type="hidden" name="id" value="'+esc(isEdit?id:"")+'"><div class="form-grid">'+
      field("company","Buyer / company",r.company,"text",{required:true})+field("contact","Contact person",r.contact)+field("email","Contact email",r.email,"email")+
      field("product","Product / item",r.product,"text",{required:true})+field("spec","Specification",r.spec,"text",{required:true})+
      field("qty","Quantity",r.qty,"number",{required:true,min:"0.01",step:"any"})+field("unit","Unit",r.unit||"Nos","select",{required:true,options:["Nos","Kg","MT","Set","Lot","Meter","Litre","Box","Other"]})+
      field("needBy","Required by",r.needBy,"date")+field("delivery","Delivery location",r.delivery)+field("followUpDate","Next follow-up",r.followUpDate,"date")+(isEdit?field("status","Enquiry status",r.status||"New","select",{options:["New","Needs Information","Drafting","Awaiting Approval","Approved","Sent","Won","Lost"]}):"")+
      field("notes","Additional notes",r.notes,"textarea",{full:true})+'</div><p class="muted" style="font-size:9px;margin:12px 0 0">Fields marked * are required. Missing specification, quantity or delivery information will be flagged for review.</p></form>';
    showModal(isEdit?"Edit enquiry":"Add customer enquiry",isEdit?"Update the captured RFQ details.":"Capture the requirement from an incoming customer RFQ.",body,'<button class="btn btn-secondary" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-rfq">'+(isEdit?"Save changes":"Save enquiry")+'</button>');
  }
  function parseAgentDate(text){
    if(!text)return "";
    const iso=text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
    if(iso)return iso[1]+"-"+String(iso[2]).padStart(2,"0")+"-"+String(iso[3]).padStart(2,"0");
    const numeric=text.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})\b/);
    if(numeric){
      const day=Number(numeric[1]),month=Number(numeric[2]),year=Number(numeric[3]);
      if(day>=1&&day<=31&&month>=1&&month<=12)return year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
    }
    const named=text.match(/\b(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(20\d{2})\b/i);
    if(named){
      const months=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
      const month=months.indexOf(named[2].slice(0,3).toLowerCase())+1;
      return named[3]+"-"+String(month).padStart(2,"0")+"-"+String(Number(named[1])).padStart(2,"0");
    }
    return "";
  }
  function extractRfq(text){
    const raw=String(text||"").slice(0,12000);
    const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const label=(names)=>{
      const rx=new RegExp("^(?:"+names+")\\s*[:=-]\\s*(.+)$","i");
      const line=lines.find(x=>rx.test(x));
      return line?line.replace(rx,"$1").trim():"";
    };
    const email=(raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0]||"";
    const contact=label("contact|contact person|attn|attention");
    const company=label("buyer|company|customer|organisation|organization|supplier name");
    let product=label("product|item|material|part|description");
    let spec=label("spec|specification|grade|standard");
    let qtyText=label("qty|quantity|order quantity");
    let unit=label("unit|uom");
    let qty=0;
    const qMatch=(qtyText||raw).match(/\b(\d[\d,]*(?:\.\d+)?)\s*(nos?|pcs?|pieces?|units?|kg|kgs?|kilograms?|mt|tonnes?|meters?|metres?|m|litres?|liters?|sets?|boxes?|lots?)\b/i);
    if(qMatch){
      qty=Number(qMatch[1].replace(/,/g,""));
      const u=qMatch[2].toLowerCase();
      unit=/^(kg|kgs?|kilograms?)$/.test(u)?"Kg":/^(mt|tonnes?)$/.test(u)?"MT":/^(m|meters?|metres?)$/.test(u)?"Meter":/^(litres?|liters?)$/.test(u)?"Litre":/^sets?$/.test(u)?"Set":/^boxes?$/.test(u)?"Box":/^lots?$/.test(u)?"Lot":"Nos";
    }else{
      const numeric=(qtyText||"").match(/\b\d[\d,]*(?:\.\d+)?\b/);
      if(numeric)qty=Number(numeric[0].replace(/,/g,""));
    }
    const dateLine=label("required by|need by|delivery date|due date|deadline");
    const needBy=parseAgentDate(dateLine||raw);
    const delivery=label("deliver to|delivery location|ship to|destination|delivery address");
    if(!product){
      const candidate=lines.find(x=>/^(?:re|subject|rfq)\s*[:#-]/i.test(x)===false && db.products.some(p=>x.toLowerCase().includes(p.name.toLowerCase())||(p.sku&&x.toLowerCase().includes(p.sku.toLowerCase()))));
      if(candidate)product=candidate;
    }
    const catalogMatches=db.products.filter(p=>{
      const hay=(raw+" "+product).toLowerCase();
      return hay.includes(p.name.toLowerCase())||(p.sku&&hay.includes(p.sku.toLowerCase()));
    });
    const match=catalogMatches.length===1?catalogMatches[0]:null;
    if(match){
      product=match.name;
      if(!spec)spec=match.spec||"";
      if(!unit)unit=match.unit||"";
    }
    const parsed={company,contact,email,product,spec,qty:qty||"",unit:unit||"Nos",needBy,delivery,followUpDate:"",notes:"Captured by RFQ Intake Agent. Verify all fields against the original customer request.",status:"New"};
    const missingFields=missing(parsed);
    return {parsed,missing:missingFields,match:match?{name:match.name,sku:match.sku,unit:match.unit,price:match.price,gst:match.gst}:null,ambiguous:catalogMatches.length>1,sourceLength:raw.length};
  }
  function openRfqAgent(){
    lastAgentResult=null;
    const body='<div class="agent-intro"><strong>Turn a pasted customer RFQ into a structured enquiry.</strong><p>Paste the customer email or request below. The agent extracts labelled details, checks your saved product catalogue and highlights what still needs confirmation.</p></div><label class="agent-label" for="agent-rfq-text">Customer RFQ text</label><textarea id="agent-rfq-text" class="agent-input" rows="10" placeholder="Buyer: Example Engineering\\nContact: Purchase Team\\nEmail: purchase@example.com\\nProduct: Mild Steel Hex Bolt\\nSpecification: M8 x 40 mm\\nQuantity: 2500 Nos\\nRequired by: 15 Jan 2027\\nDelivery location: Pune, Maharashtra"></textarea><div id="agent-results" class="agent-results"><div class="empty">Analysis results will appear here. The original pasted text is not saved automatically.</div></div>';
    showModal("RFQ Intake Agent","Local structured extraction · human review required",body,'<button class="btn btn-secondary" data-action="close-modal">Close</button><button class="btn btn-primary" data-action="analyze-rfq">Analyze RFQ</button>',true);
  }
  function analyzeRfq(){
    const text=$("#agent-rfq-text")?.value||"";
    if(text.trim().length<12){toast("Paste the customer RFQ text first.");return;}
    const result=extractRfq(text);
    lastAgentResult=result;
    const fields=[["Buyer",result.parsed.company],["Contact",result.parsed.contact],["Email",result.parsed.email],["Product",result.parsed.product],["Specification",result.parsed.spec],["Quantity",result.parsed.qty?result.parsed.qty+" "+result.parsed.unit:""],["Required by",result.parsed.needBy?dateText(result.parsed.needBy):""],["Delivery",result.parsed.delivery]];
    const rows=fields.map(([label,value])=>'<div class="agent-field"><small>'+label+'</small><strong>'+esc(value||"Not detected")+'</strong></div>').join("");
    const match=result.match?'<div class="agent-match"><strong>Catalogue match: '+esc(result.match.name)+'</strong><span>Saved approved rate: '+money(result.match.price)+' / '+esc(result.match.unit)+' · GST reference '+Number(result.match.gst)+'%</span><small>The rate is displayed for review only. A quotation still requires manual creation and approval.</small></div>': '<div class="agent-warning">'+(result.ambiguous?"More than one catalogue item matched. Select the correct item manually.":"No exact catalogue item match. No price has been added.")+'</div>';
    const missingText=result.missing.length?'<div class="agent-warning"><strong>Needs confirmation:</strong> '+result.missing.map(esc).join(", ")+'. Ask the customer for these details before quoting.</div>':'<div class="agent-match"><strong>Required enquiry fields detected.</strong> Review each value against the original RFQ.</div>';
    $("#agent-results").innerHTML='<div class="agent-grid">'+rows+'</div>'+match+missingText+'<div class="agent-actions"><button class="btn btn-primary" data-action="agent-create-enquiry">Review and create enquiry</button></div><p class="agent-footnote">The agent does not send messages, approve quotes, infer unknown prices or store the raw pasted RFQ.</p>';
  }
  function openProduct(id){
    const p=db.products.find(x=>x.id===id)||{name:"",sku:"",spec:"",unit:"Nos",price:"",gst:18};
    const body='<form id="product-form"><input type="hidden" name="id" value="'+esc(id||"")+'"><div class="form-grid">'+field("pname","Product name",p.name,"text",{required:true})+field("sku","SKU / item code",p.sku)+field("pspec","Specification",p.spec)+field("punit","Unit",p.unit||"Nos","select",{options:["Nos","Kg","MT","Set","Lot","Meter","Litre","Box","Other"]})+field("price","Approved unit price (₹)",p.price,"number",{required:true,min:"0",step:"any"})+field("gst","GST reference (%)",p.gst,"number",{required:true,min:"0",max:"100",step:"any"})+'</div></form>';
    showModal(id?"Edit product and rate":"Add product and approved rate","Do not enter market estimates; use only a rate approved by your business.",body,'<button class="btn btn-secondary" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-product">Save product</button>');
  }
  function openQuote(rfqId,quoteId){
    const existing=quoteId?db.quotes.find(x=>x.id===quoteId):null;
    if(quoteId&&(!existing||existing.status!=="Awaiting Approval")){toast("Only unapproved draft quotations can be edited.");return;}
    const r=(existing&&db.rfqs.find(x=>x.id===existing.rfqId))||db.rfqs.find(x=>x.id===rfqId)||db.rfqs.find(x=>!["Won","Lost"].includes(x.status));
    if(!r){toast("Add an enquiry first.");return;}
    const value=(key,fallback="")=>existing&&existing[key]!==undefined?existing[key]:fallback;
    const p=db.products.find(x=>x.name.trim().toLowerCase()===String(value("product",r.product)).trim().toLowerCase());
    const productOptions='<option value="">Choose a saved product…</option>'+db.products.map(x=>'<option value="'+esc(x.id)+'" '+(p&&x.id===p.id?'selected':'')+'>'+esc(x.name)+(x.sku?' · '+esc(x.sku):'')+' · '+money(x.price)+' / '+esc(x.unit)+'</option>').join("");
    const body='<form id="quote-form"><input type="hidden" name="rfqId" value="'+esc(r.id)+'"><input type="hidden" name="quoteId" value="'+esc(quoteId||"")+'"><div class="form-grid">'+
      field("buyer","Customer",value("company",r.company),"text",{required:true})+field("qproduct","Product / item",value("product",p?p.name:r.product),"text",{required:true})+
      '<div class="field"><label for="product-ref">Use product rate</label><select id="product-ref">'+productOptions+'</select><small>Selecting a saved product fills its approved price and product details.</small></div>'+
      field("qspec","Specification",value("spec",r.spec),"text",{required:true})+field("qqty","Quantity",value("qty",r.qty),"number",{required:true,min:"0.01",step:"any"})+
      field("qunit","Unit",value("unit",r.unit),"text",{required:true})+field("qrate","Unit price (₹)",value("rate",p?p.price:""),"number",{required:true,min:"0",step:"any"})+
      field("qgst","GST reference (%)",value("gst",p?p.gst:""),"number",{required:true,min:"0",max:"100",step:"any",help:"Enter the confirmed rate; do not assume a default."})+field("validity","Validity (days)",value("validity",15),"number",{required:true,min:"1",step:"1"})+
      field("qdelivery","Delivery location",value("delivery",r.delivery))+field("qnotes","Commercial notes",value("notes","Freight / transport terms to be confirmed."),"textarea",{full:true})+
      '</div><p class="muted" style="font-size:9px;margin:12px 0 0">This creates an approval draft only. Review price, tax, freight, delivery terms and customer details before approving.</p></form>';
    showModal(quoteId?"Edit quotation draft":"Create quotation draft","For "+esc(r.company)+" · linked to "+esc(r.id),body,'<button class="btn btn-secondary" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-quote">'+(quoteId?"Save draft changes":"Create draft for approval")+'</button>',true);
    const ref=$("#product-ref"),rate=$("#qrate"),gst=$("#qgst"),productName=$("#qproduct"),spec=$("#qspec"),unit=$("#qunit");
    ref.addEventListener("change",()=>{const item=db.products.find(x=>x.id===ref.value);if(item){rate.value=item.price;gst.value=item.gst;productName.value=item.name;spec.value=item.spec;unit.value=item.unit;}});
  }
  function quotePaper(q){
    const sub=Number(q.qty)*Number(q.rate), tax=sub*Number(q.gst)/100;
    return '<div class="quote-paper" id="quote-print"><div style="display:flex;justify-content:space-between;gap:18px"><div><div style="font-size:9px;letter-spacing:1.5px;color:#5870c9;font-weight:800">NOVA-AI · RFQ DESK BETA</div><h3>QUOTATION</h3><p style="font-size:10px;color:#7a8799;margin:5px 0">Commercial draft · Review before issue</p></div><div style="text-align:right;font-size:10px;color:#68768b"><b>'+esc(q.id)+'</b><br>Date: '+dateText(q.created)+'<br>Valid for: '+esc(q.validity)+' days</div></div><div class="quote-meta"><div><b style="color:#28364d">PREPARED FOR</b><br>'+esc(q.company)+'<br>'+esc(q.delivery||"Delivery location to confirm")+'</div><div><b style="color:#28364d">REFERENCE</b><br>'+esc(q.rfqId)+'<br>Status: '+esc(q.status)+'</div></div><table><thead><tr><th>DESCRIPTION</th><th>QTY</th><th>RATE</th><th>AMOUNT</th></tr></thead><tbody><tr><td><b>'+esc(q.product)+'</b><div class="secondary-cell">'+esc(q.spec)+'</div></td><td>'+esc(q.qty)+' '+esc(q.unit)+'</td><td>'+money(q.rate)+'</td><td>'+money(sub)+'</td></tr></tbody></table><div class="quote-total"><div><span>Subtotal</span><b>'+money(sub)+'</b></div><div><span>GST reference ('+Number(q.gst)+'%)</span><b>'+money(tax)+'</b></div><div class="grand"><span>Total</span><b>'+money(sub+tax)+'</b></div></div><div style="margin-top:24px;border-top:1px solid #edf0f4;padding-top:12px;font-size:9px;color:#7f8b9c;line-height:1.65"><b style="color:#48566d">Notes & terms</b><br>'+esc(q.notes||"Terms to be confirmed.")+'<br>Taxes, HSN classification, freight, delivery schedule and commercial terms must be verified before issue.</div></div>';
  }
  function viewQuote(id){
    const q=db.quotes.find(x=>x.id===id);if(!q)return;
    let actions='<button class="btn btn-secondary" data-action="close-modal">Close</button><button class="btn btn-secondary" data-action="print-quote" data-id="'+esc(id)+'">Print / Save PDF</button>';
    if(q.status==="Awaiting Approval")actions+='<button class="btn btn-secondary" data-action="edit-quote" data-id="'+esc(id)+'">Edit draft</button><button class="btn btn-success" data-action="approve-quote" data-id="'+esc(id)+'">Approve quote</button>';
    if(q.status==="Approved")actions+='<button class="btn btn-primary" data-action="mark-sent" data-id="'+esc(id)+'">Mark sent manually</button>';
    showModal("Quotation · "+esc(q.id),"Review every detail before the document is issued.",quotePaper(q),actions,true);
  }
  function handleAction(action,id){
    if(action==="new-rfq")openRfq();
    if(action==="open-rfq-agent")openRfqAgent();
    if(action==="analyze-rfq")analyzeRfq();
    if(action==="agent-create-enquiry"&&lastAgentResult)openRfq(undefined,lastAgentResult.parsed);
    if(action==="edit-rfq")openRfq(id);
    if(action==="new-product")openProduct();
    if(action==="edit-product")openProduct(id);
    if(action==="new-quote")openQuote();
    if(action==="quote-rfq")openQuote(id);
    if(action==="edit-quote")openQuote(undefined,id);
    if(action==="view-quote")viewQuote(id);
    if(action==="close-modal")closeModal();
    if(action==="save-rfq")saveRfq();
    if(action==="save-product")saveProduct();
    if(action==="save-quote")saveQuote();
    if(action==="approve-quote")approveQuote(id);
    if(action==="mark-sent")markSent(id);
    if(action==="export-rfqs")exportCsv();
    if(action==="export-quotes")exportQuoteCsv();
    if(action==="print-quote"){window.print();}
  }
  function saveRfq(){
    const form=$("#rfq-form");if(!form.reportValidity())return;
    const d=Object.fromEntries(new FormData(form).entries());const id=d.id||uid("RFQ");delete d.id;
    d.qty=Number(d.qty||0);d.created=db.rfqs.find(x=>x.id===id)?.created||today();
    const old=db.rfqs.find(x=>x.id===id);d.status=d.status||old?.status||"New";
    if(missing(d).length&&!["Won","Lost"].includes(d.status))d.status="Needs Information";
    const at=db.rfqs.findIndex(x=>x.id===id);if(at>=0)db.rfqs[at]={...db.rfqs[at],...d};else db.rfqs.unshift({id,...d});
    if(!save())return;closeModal();render();toast("Enquiry saved.");
  }
  function saveProduct(){
    const form=$("#product-form");if(!form.reportValidity())return;const d=Object.fromEntries(new FormData(form).entries());const id=d.id||uid("PRD");delete d.id;
    d.price=Number(d.price);d.gst=Number(d.gst);
    if(!Number.isFinite(d.price)||d.price<0||!Number.isFinite(d.gst)||d.gst<0||d.gst>100){toast("Enter a valid approved rate and GST reference.");return;}
    const duplicate=db.products.find(x=>x.id!==id&&(x.name.trim().toLowerCase()===d.pname.trim().toLowerCase()||(d.sku&&x.sku&&x.sku.trim().toLowerCase()===d.sku.trim().toLowerCase())));
    if(duplicate){toast("A product with this name or SKU already exists.");return;}
    const item={id,name:d.pname.trim(),sku:d.sku.trim(),spec:d.pspec.trim(),unit:d.punit,price:d.price,gst:d.gst};
    const at=db.products.findIndex(x=>x.id===id);if(at>=0)db.products[at]=item;else db.products.push(item);
    if(!save())return;closeModal();render();toast("Product and approved rate saved.");
  }
  function saveQuote(){
    const form=$("#quote-form");if(!form.reportValidity())return;const d=Object.fromEntries(new FormData(form).entries());
    const r=db.rfqs.find(x=>x.id===d.rfqId);if(!r){toast("The linked enquiry could not be found.");return;}
    const quoteId=d.quoteId;delete d.quoteId;
    const q={rfqId:r.id,company:d.buyer.trim(),product:d.qproduct.trim(),spec:d.qspec.trim(),qty:Number(d.qqty),unit:d.qunit.trim(),rate:Number(d.qrate),gst:Number(d.qgst),validity:Number(d.validity),delivery:d.qdelivery.trim(),notes:d.qnotes,status:"Awaiting Approval"};
    if(!Number.isFinite(q.qty)||q.qty<=0||!Number.isFinite(q.rate)||q.rate<0||!Number.isFinite(q.gst)||q.gst<0||q.gst>100||!Number.isInteger(q.validity)||q.validity<1){toast("Check the quantity, rate, GST and quote validity.");return;}
    if(quoteId){const existing=db.quotes.find(x=>x.id===quoteId);if(!existing||existing.status!=="Awaiting Approval"){toast("This quotation can no longer be edited.");return;}Object.assign(existing,q);}
    else db.quotes.unshift({...q,id:uid("QT"),created:today()});
    r.status="Awaiting Approval";if(!save())return;closeModal();setView("quotations");toast(quoteId?"Draft updated. Approval is still required.":"Draft created. Approval is still required.");
  }
  function approveQuote(id){
    const q=db.quotes.find(x=>x.id===id);if(!q)return;if(!confirm("Approve "+id+"? Check the price, tax, freight and terms first."))return;
    q.status="Approved";const r=db.rfqs.find(x=>x.id===q.rfqId);if(r)r.status="Approved";if(!save())return;closeModal();render();toast("Quotation approved. It has not been sent.");
  }
  function markSent(id){
    const q=db.quotes.find(x=>x.id===id);if(!q)return;if(!confirm("Confirm you have sent this quotation to the customer outside this app?"))return;
    q.status="Sent";const r=db.rfqs.find(x=>x.id===q.rfqId);if(r)r.status="Sent";if(!save())return;closeModal();render();toast("Marked as sent manually.");
  }
  function exportCsv(){
    const header=["RFQ ID","Company","Contact","Email","Product","Specification","Quantity","Unit","Required by","Delivery","Follow-up","Status"];
    const rows=db.rfqs.map(r=>[r.id,r.company,r.contact,r.email,r.product,r.spec,r.qty,r.unit,r.needBy,r.delivery,r.followUpDate,r.status]);
    const csv=[header,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n");
    download("nova-rfq-enquiries.csv",csv,"text/csv");toast("Enquiry CSV exported.");
  }
  function exportQuoteCsv(){
    const header=["Quote ID","RFQ ID","Customer","Product","Specification","Quantity","Unit","Unit Rate INR","Subtotal INR","GST Reference %","GST INR","Total INR","Validity Days","Delivery","Status","Created"];
    const rows=db.quotes.map(q=>{const sub=Number(q.qty)*Number(q.rate),tax=sub*Number(q.gst)/100;return [q.id,q.rfqId,q.company,q.product,q.spec,q.qty,q.unit,q.rate,sub,q.gst,tax,sub+tax,q.validity,q.delivery,q.status,q.created];});
    const csv=[header,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n");
    download("nova-rfq-quotations.csv",csv,"text/csv");toast("Quotation CSV exported.");
  }
  function exportBackup(){
    const payload=JSON.stringify({exportedAt:new Date().toISOString(),format:"nova-ai-rfq-beta-backup-v1",data:db},null,2);
    download("nova-rfq-beta-backup.json",payload,"application/json");toast("Browser data backup exported.");
  }
  function validateBackup(data){
    const allowedRfq=["New","Needs Information","Drafting","Awaiting Approval","Approved","Sent","Won","Lost"];
    const allowedQuote=["Awaiting Approval","Approved","Sent"];
    if(!data||!Array.isArray(data.rfqs)||!Array.isArray(data.products)||!Array.isArray(data.quotes))throw new Error("Backup must contain enquiries, products and quotations.");
    if(data.rfqs.length>10000||data.products.length>10000||data.quotes.length>10000)throw new Error("Backup contains too many records.");
    const ids=(items,label)=>{const seen=new Set();for(const x of items){if(!x||typeof x.id!=="string"||!x.id.trim()||seen.has(x.id))throw new Error("Invalid or duplicate "+label+" ID.");seen.add(x.id);}return seen;};
    const rfqIds=ids(data.rfqs,"enquiry"),productIds=ids(data.products,"product"),quoteIds=ids(data.quotes,"quotation");
    const safeText=(v,max=500)=>v===undefined||v===null||(typeof v==="string"&&v.length<=max);
    for(const r of data.rfqs){
      if(!safeText(r.company)||!safeText(r.product)||!safeText(r.spec)||!safeText(r.contact)||!safeText(r.email)||!safeText(r.delivery)||!safeText(r.notes)||!safeText(r.status,40)||!allowedRfq.includes(r.status||"New"))throw new Error("An enquiry has invalid text or status.");
      if(!Number.isFinite(Number(r.qty||0))||Number(r.qty||0)<0)throw new Error("An enquiry has an invalid quantity.");
    }
    for(const p of data.products){
      if(!safeText(p.name)||!p.name||!safeText(p.sku)||!safeText(p.spec)||!safeText(p.unit,40)||!Number.isFinite(Number(p.price))||Number(p.price)<0||!Number.isFinite(Number(p.gst))||Number(p.gst)<0||Number(p.gst)>100)throw new Error("A product has invalid pricing or details.");
    }
    for(const q of data.quotes){
      if(!safeText(q.company)||!safeText(q.product)||!safeText(q.spec)||!safeText(q.unit,40)||!allowedQuote.includes(q.status)||!rfqIds.has(q.rfqId))throw new Error("A quotation has invalid details, status or enquiry link.");
      if(!Number.isFinite(Number(q.qty))||Number(q.qty)<=0||!Number.isFinite(Number(q.rate))||Number(q.rate)<0||!Number.isFinite(Number(q.gst))||Number(q.gst)<0||Number(q.gst)>100)throw new Error("A quotation has invalid quantity, price or GST.");
    }
    return {rfqs:data.rfqs,products:data.products,quotes:data.quotes};
  }
  function importBackup(file){
    if(!file)return;
    if(file.size>2*1024*1024){toast("Backup file is larger than 2 MB.");return;}
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const parsed=JSON.parse(String(reader.result||""));
        if(parsed.format!=="nova-ai-rfq-beta-backup-v1")throw new Error("This file is not an RFQ Desk backup.");
        const incoming=validateBackup(parsed.data);
        if(!confirm("Replace the RFQ Desk data in this browser with "+incoming.rfqs.length+" enquiries, "+incoming.products.length+" products and "+incoming.quotes.length+" quotations? Export the current backup first if you need to keep it."))return;
        const previous=db;db=JSON.parse(JSON.stringify(incoming));
        if(!save()){db=previous;return;}
        setView("overview");toast("Backup imported successfully.");
      }catch(error){toast(error&&error.message?error.message:"Could not import this backup.");}
      finally{$("#import-backup-file").value="";}
    };
    reader.onerror=()=>{toast("The selected backup file could not be read.");$("#import-backup-file").value="";};
    reader.readAsText(file);
  }
  function download(name,data,type){const blob=new Blob([data],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  document.addEventListener("click",e=>{
    const viewBtn=e.target.closest("[data-view]");if(viewBtn){setView(viewBtn.dataset.view);return;}
    const btn=e.target.closest("[data-action]");if(btn){e.preventDefault();handleAction(btn.dataset.action,btn.dataset.id);return;}
    if(e.target.id==="modal")closeModal();
  });
  document.addEventListener("change",e=>{
    if(e.target.id==="status-filter"){statusFilter=e.target.value;render();}
  });
  document.addEventListener("input",e=>{
    if(e.target.id==="search"){searchTerm=e.target.value.toLowerCase();const pos=e.target.selectionStart;render();const input=$("#search");input.focus();input.setSelectionRange(pos,pos);}
  });
  $("#export-backup").addEventListener("click",exportBackup);
  $("#import-backup").addEventListener("click",()=>$("#import-backup-file").click());
  $("#import-backup-file").addEventListener("change",e=>importBackup(e.target.files&&e.target.files[0]));
  updateNavCount();render();

  // Progressive Web App install and offline shell support.
  let installPrompt = null;
  const installButton = $("#install-app");
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    if (installButton) installButton.hidden = false;
  });
  if (installButton) {
    installButton.addEventListener("click", async () => {
      if (!installPrompt) {
        toast("Use your browser menu to install this app.");
        return;
      }
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      installButton.hidden = true;
    });
  }
  window.addEventListener("appinstalled", () => {
    if (installButton) installButton.hidden = true;
    toast("RFQ Desk installed on this device.");
  });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(error => {
        console.warn("Offline app shell could not be registered:", error);
      });
    });
  }
})();