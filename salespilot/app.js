
const state={user:null,workspaces:[],tenantId:null,leads:[],followups:[],members:[],assignableMembers:[],consents:[],auditEvents:[],selectedId:null,search:"",stage:"all",mode:new URLSearchParams(location.search).get("signup")==="1"?"signup":"login",recoveryToken:null,inviteToken:new URLSearchParams(location.search).get("invite")||new URLSearchParams(location.hash.replace(/^#/,"")).get("invite")||null};
const $=id=>document.getElementById(id);
function esc(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function params(obj){const p=new URLSearchParams();for(const [k,v] of Object.entries(obj||{}))if(v!==undefined&&v!==null&&v!=="")p.set(k,v);return p.toString();}
async function api(action,method="GET",body=null,query={}){
  const qs=params({action,...query});const res=await fetch("/api?"+qs,{method,credentials:"same-origin",headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined});
  const data=await res.json().catch(()=>({error:"Unexpected server response."}));
  if(!res.ok){const error=new Error(data.error||"Request failed.");error.status=res.status;throw error;}return data;
}
function showError(id,message){const node=$(id);if(node)node.textContent=message||"";}
function renderAuth(){
 $("topActions").classList.add("hidden");
 const mode=state.mode;
 const heading=mode==="login"?"Welcome back":mode==="signup"?"Create your SalesPilot account":"Recover your account";
 const description=mode==="login"?"Sign in to your company's private workspace.":mode==="signup"?"Create your user account. You will verify your email before signing in.":"Enter your account email to receive a secure password-recovery link.";
 const notice=state.loginNotice;
 state.loginNotice=null;
 $("root").innerHTML=`<section class="panel auth"><h2>${heading}</h2><div class="muted small">${description}</div>
 ${notice?'<p class="success small">'+esc(notice)+'</p>':""}
 <form id="authForm" autocomplete="on">
 ${mode==="signup"?'<div class="field"><label for="fullName">Your name</label><input id="fullName" name="name" autocomplete="name" required maxlength="120"></div>':""}
 <div class="field"><label for="email">Work email</label><input id="email" name="email" type="email" autocomplete="username" required maxlength="254"></div>
 ${mode!=="recover"?'<div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="'+(mode==="login"?"current-password":"new-password")+'" minlength="12" maxlength="128" required></div>':""}
 <p id="authError" class="error small" role="status"></p><div class="auth-actions"><button class="primary" id="authSubmit" type="submit">${mode==="login"?"Sign in":mode==="signup"?"Create account":"Send recovery link"}</button><button id="modeToggle" type="button">${mode==="login"?"Create account":"Back to sign in"}</button>${mode==="login"?'<button id="forgotToggle" type="button">Forgot password?</button>':""}<a class="button-link" href="/demo.html">Explore demo</a><a class="button-link" href="/quickstart.html">Quickstart</a></div>
 </form><p class="muted small">A company workspace is private to its authorized members. Use a unique password for this account.</p></section>`;
 $("modeToggle").onclick=()=>{state.mode=mode==="login"?"signup":"login";renderAuth();};
 const forgot=$("forgotToggle");if(forgot)forgot.onclick=()=>{state.mode="recover";renderAuth();};
 $("authForm").onsubmit=async e=>{e.preventDefault();const btn=$("authSubmit");btn.disabled=true;showError("authError","");
   try{
     const body={email:$("email").value};
     if(mode==="signup"){body.password=$("password").value;body.full_name=$("fullName").value;if(state.inviteToken)body.invite_token=state.inviteToken;await api("auth.signup","POST",body);$("authError").className="success small";showError("authError","Account request received. Confirm the email, then sign in.");}
     else if(mode==="recover"){await api("auth.recover","POST",body);$("authError").className="success small";showError("authError","If the account exists, recovery instructions will be sent.");}
     else{body.password=$("password").value;await api("auth.login","POST",body);await loadSession();}
   }catch(err){showError("authError",err.message);}finally{btn.disabled=false;}
 };
}
function renderPasswordReset(){
 $("topActions").classList.add("hidden");
 $("root").innerHTML=`<section class="panel auth"><h2>Set a new password</h2><p class="muted small">Choose a new unique password for your SalesPilot account.</p><form id="resetForm"><div class="field"><label for="newPassword">New password</label><input id="newPassword" type="password" minlength="12" maxlength="128" required autocomplete="new-password"></div><div class="field"><label for="confirmPassword">Confirm new password</label><input id="confirmPassword" type="password" minlength="12" maxlength="128" required autocomplete="new-password"></div><p id="resetError" class="error small"></p><button class="primary" id="resetSubmit" type="submit">Update password</button></form></section>`;
 $("resetForm").onsubmit=async e=>{e.preventDefault();const password=$("newPassword").value;if(password!==$("confirmPassword").value)return showError("resetError","The passwords do not match.");const btn=$("resetSubmit");btn.disabled=true;try{await api("auth.password.update","POST",{password,access_token:state.recoveryToken});state.recoveryToken=null;state.loginNotice="Password updated. Sign in with your new password.";state.mode="login";history.replaceState(null,"",location.pathname);renderAuth();}catch(err){showError("resetError",err.message);}finally{btn.disabled=false;}};
}
function renderWorkspaceSetup(){
 $("topActions").classList.remove("hidden");$("topActions").innerHTML='<span class="muted small">'+esc(state.user.email)+'</span><button id="signOut">Sign out</button>';
 $("signOut").onclick=signOut;
 $("root").innerHTML=`<section class="panel auth"><h2>Create your company workspace</h2><p class="muted small">Your leads, follow-ups and team records will be scoped to this workspace.</p><form id="workspaceForm"><div class="field"><label for="companyName">Company name</label><input id="companyName" required minlength="2" maxlength="120" placeholder="Example Realty Pvt Ltd"></div><p id="workspaceError" class="error small"></p><button class="primary" type="submit">Create workspace</button></form></section>`;
 $("workspaceForm").onsubmit=async e=>{e.preventDefault();try{await api("tenant.create","POST",{name:$("companyName").value});await loadSession();}catch(err){showError("workspaceError",err.message);}};
}
function activeWorkspace(){return state.workspaces.find(w=>w.tenant_id===state.tenantId)||state.workspaces[0];}
function renderShell(){
 const active=activeWorkspace();if(!active){renderWorkspaceSetup();return;}
 state.tenantId=active.tenant_id;
 $("topActions").classList.remove("hidden");
 $("topActions").innerHTML=`<span class="muted small">${esc(state.user.email)}</span><select id="workspaceSelect" aria-label="Company workspace">${state.workspaces.map(w=>'<option value="'+esc(w.tenant_id)+'" '+(w.tenant_id===state.tenantId?"selected":"")+'>'+esc(w.tenant?.name||"Company workspace")+'</option>').join("")}</select>${["owner","admin"].includes(active?.role)?'<button id="inviteToggle">Invite member</button>':""}<button id="signOut">Sign out</button>`;
 $("workspaceSelect").onchange=async e=>{state.tenantId=e.target.value;state.selectedId=null;await loadDashboard();};
 $("signOut").onclick=signOut;
 renderDashboard();
}
function filteredLeads(){return state.leads.filter(l=>(state.stage==="all"||l.stage===state.stage)&&[l.full_name,l.project_name,l.email,l.phone].join(" ").toLowerCase().includes(state.search.toLowerCase()));}
function renderLeadList(){
 const rows=filteredLeads();
 $("leadList").innerHTML=rows.length?rows.map(l=>'<button class="lead '+(l.id===state.selectedId?"active":"")+'" data-lead="'+esc(l.id)+'"><span class="leadhead"><strong>'+esc(l.full_name)+'</strong><span class="score">'+Number(l.priority_score||0)+'/100</span></span><span class="muted small">'+esc(l.project_name)+' · '+esc(l.property_type||"Requirement not specified")+'</span><br><span class="tag">'+esc(l.stage.replace("_"," "))+'</span><span class="tag">'+esc(l.source)+'</span></button>').join(""):'<div class="empty">No leads match this filter.</div>';
 document.querySelectorAll("[data-lead]").forEach(el=>el.onclick=()=>{state.selectedId=el.dataset.lead;renderDashboard();});
}
function renderDashboard(){
 const active=activeWorkspace();const leads=filteredLeads();const selected=state.leads.find(l=>l.id===state.selectedId);
 const due=state.followups.filter(f=>f.status==="open"&&new Date(f.due_at).toDateString()===new Date().toDateString()).length;
 const qualified=state.leads.filter(l=>["qualified","visit_planned","negotiation"].includes(l.stage)).length;

 const invitePanel=["owner","admin"].includes(active?.role)?`
 <section class="panel" id="invitePanel" hidden>
  <h2>Invite a team member</h2>
  <form id="inviteForm">
   <div class="grid2">
    <div class="field"><label for="inviteEmail">Work email</label><input id="inviteEmail" type="email" required maxlength="254"></div>
    <div class="field"><label for="inviteRole">Role</label><select id="inviteRole">${active.role==="owner"?'<option value="admin">Admin</option>':""}<option value="manager">Manager</option><option value="agent">Sales agent</option><option value="read_only">Read only</option></select></div>
   </div>
   <button class="primary" type="submit">Generate secure invite link</button>
   <p id="inviteError" class="error small"></p>
   <div id="inviteResult" class="subpanel hidden"></div>
  </form>
 </section>`:"";

 const memberCards=state.members.map(m=>{
   const canManage=["owner","admin"].includes(active?.role) &&
     !(active?.role==="admin" && ["owner","admin"].includes(m.role)) &&
     m.user_id!==state.user.id;
   const roleControls=canManage?`
    <div class="actions">
     <select aria-label="Member role" data-member-role="${esc(m.user_id)}">
      ${["owner","admin","manager","agent","read_only"].filter(role=>active.role==="owner"||!["owner","admin"].includes(role)).map(role=>`<option value="${role}" ${m.role===role?"selected":""}>${role}</option>`).join("")}
     </select>
     <button data-member-save="${esc(m.user_id)}">Save role</button>
     <button class="danger" data-member-remove="${esc(m.user_id)}">Remove</button>
    </div>`:"";
   return `<div class="metric">
    <div class="rowline"><span class="small">${esc(m.full_name||m.email||m.user_id.slice(0,8)+"…"+m.user_id.slice(-4))}</span><span class="tag">${esc(m.role)}</span></div>
    <div class="muted small">${esc(m.email||"")} · Joined ${esc(new Date(m.joined_at).toLocaleDateString())}</div>
    ${roleControls}
   </div>`;
 }).join("")||'<div class="empty">No team members yet.</div>';
 const teamPanel=["owner","admin"].includes(active?.role)?`
 <section class="panel" id="membersPanel">
  <h2>Team members</h2>
  <div id="memberList" class="stack">${memberCards}</div>
  <p id="memberError" class="error small"></p>
 </section>`:"";

 const auditPanel=["owner","admin","manager"].includes(active?.role)?`
 <section class="panel">
  <h2>Audit trail</h2>
  <div class="stack">${state.auditEvents.length?state.auditEvents.map(e=>`
   <div class="metric">
    <div class="rowline"><strong>${esc(e.entity_type)} · ${esc(e.action)}</strong><span class="muted small">${new Date(e.created_at).toLocaleString()}</span></div>
    <div class="muted small">Record: ${esc(e.entity_id||"—")} · Actor: ${esc(e.actor_id||"system")}</div>
    <div class="muted small">${esc(JSON.stringify(e.metadata||{}))}</div>
   </div>`).join(""):'<div class="empty">No audit events yet.</div>'}</div>
 </section>`:"";

 const dangerPanel=active?.role==="owner"?`
 <section class="panel">
  <h2>Danger zone</h2>
  <p class="muted small">Permanently delete this workspace and its leads, follow-ups, invitations, consent records and audit history. Export any records you need before continuing.</p>
  <form id="deleteWorkspaceForm">
   <div class="field"><label for="deleteWorkspaceName">Type the exact company name to confirm</label><input id="deleteWorkspaceName" required autocomplete="off" placeholder="${esc(active.tenant?.name||"Company workspace")}"></div>
   <button class="danger" type="submit">Delete workspace and all data</button>
   <p id="deleteWorkspaceError" class="error small"></p>
  </form>
 </section>`:"";

 $("root").innerHTML=`<div class="rowline"><div><h2 class="zero-margin">${esc(active?.tenant?.name||"Company workspace")}</h2><div class="muted small">Role: ${esc(active?.role||"member")} · Your team's leads and follow-ups</div></div><span class="tag">PRIVATE WORKSPACE</span></div>
 <section class="stats"><div class="stat"><span class="muted small">Active leads</span><strong>${state.leads.length}</strong></div><div class="stat"><span class="muted small">Qualified pipeline</span><strong>${qualified}</strong></div><div class="stat"><span class="muted small">Follow-ups due today</span><strong>${due}</strong></div><div class="stat"><span class="muted small">Open follow-ups</span><strong>${state.followups.filter(f=>f.status==="open").length}</strong></div></section>
 <div class="layout">
 <section class="panel"><div class="rowline"><h2>Lead pipeline</h2><div class="actions">${["owner","admin","manager","agent"].includes(active?.role)?'<button class="primary" id="newLeadBtn">+ Add lead</button>':""}${["owner","admin"].includes(active?.role)?'<button id="exportLeadsBtn">Export CSV</button>':""}</div></div>
 <div class="toolbar"><input id="searchLeads" placeholder="Search leads…" value="${esc(state.search)}" aria-label="Search leads"><select id="stageFilter" aria-label="Filter by stage"><option value="all">All stages</option>${["new","contacted","qualified","visit_planned","negotiation","won","lost"].map(x=>'<option value="'+x+'" '+(state.stage===x?"selected":"")+'>'+x.replace("_"," ")+'</option>').join("")}</select></div>
 <div id="leadList">${leads.length?leads.map(l=>'<button class="lead '+(l.id===state.selectedId?"active":"")+'" data-lead="'+esc(l.id)+'"><span class="leadhead"><strong>'+esc(l.full_name)+'</strong><span class="score">'+Number(l.priority_score||0)+'/100</span></span><span class="muted small">'+esc(l.project_name)+' · '+esc(l.property_type||"Requirement not specified")+'</span><br><span class="tag">'+esc(l.stage.replace("_"," "))+'</span><span class="tag">'+esc(l.source)+'</span></button>').join(""):'<div class="empty">No leads yet. Add your first lead to start the pipeline.</div>'}</div>
 </section>
 <aside class="panel" id="detailPanel">${selected?renderLeadDetail(selected):'<h2>Lead workspace</h2><div class="empty">Select a lead to see its details, update its stage and schedule a follow-up.</div>'}</aside>
 </div>
 ${invitePanel}
 ${teamPanel}
 ${auditPanel}
 ${dangerPanel}
 <div class="notice">Priority scores are transparent rule-based indicators, not an AI prediction. SalesPilot does not send messages or contact customers automatically. Record channel-specific consent and require human approval before any customer communication.</div>`;
 $("searchLeads").oninput=e=>{state.search=e.target.value;renderLeadList();};
 $("stageFilter").onchange=e=>{state.stage=e.target.value;renderLeadList();};
 renderLeadList();
 const newLeadButton=$("newLeadBtn");if(newLeadButton)newLeadButton.onclick=()=>showLeadForm();
 const exportButton=$("exportLeadsBtn");if(exportButton)exportButton.onclick=async()=>{exportButton.disabled=true;try{const response=await fetch("/api?"+params({action:"leads.export",tenant_id:state.tenantId}),{credentials:"same-origin"});if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body.error||"Could not export leads.");}const blob=await response.blob();const objectUrl=URL.createObjectURL(blob);const link=document.createElement("a");link.href=objectUrl;link.download="salespilot-leads.csv";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);}catch(err){alert(err.message);}finally{exportButton.disabled=false;}};
 const inviteToggle=$("inviteToggle");if(inviteToggle)inviteToggle.onclick=()=>{$("invitePanel").hidden=!$("invitePanel").hidden;};
 const memberSave=[...document.querySelectorAll("[data-member-save]")];memberSave.forEach(btn=>btn.onclick=async()=>{const id=btn.dataset.memberSave;const role=document.querySelector('[data-member-role="'+id+'"]').value;try{await api("members.role","POST",{user_id:id,role},{tenant_id:state.tenantId});await loadDashboard();}catch(err){showError("memberError",err.message);}});
 const memberRemove=[...document.querySelectorAll("[data-member-remove]")];memberRemove.forEach(btn=>btn.onclick=async()=>{const id=btn.dataset.memberRemove;if(!confirm("Remove this member from the workspace?"))return;try{await api("members.remove","DELETE",null,{tenant_id:state.tenantId,user_id:id});await loadDashboard();}catch(err){showError("memberError",err.message);}});
 const inviteForm=$("inviteForm");if(inviteForm)inviteForm.onsubmit=async e=>{e.preventDefault();try{
   const result=await api("tenant.invite","POST",{email:$("inviteEmail").value,role:$("inviteRole").value},{tenant_id:state.tenantId});
   $("inviteResult").classList.remove("hidden");
   $("inviteResult").innerHTML='<label for="inviteLink">One-time invitation link · expires '+esc(new Date(result.expires_at).toLocaleString())+'</label><input id="inviteLink" readonly value="'+esc(result.invitation_url)+'"><div class="actions"><button id="copyInviteLink" type="button">Copy invite link</button><span id="copyInviteStatus" class="muted small"></span></div><p class="muted small">Share this link only with '+esc(result.email)+'. The invited person must create or sign into an account using that exact verified email.</p>';
   $("copyInviteLink").onclick=async()=>{try{await navigator.clipboard.writeText(result.invitation_url);$("copyInviteStatus").textContent="Copied";}catch{$("inviteLink").focus();$("inviteLink").select();$("copyInviteStatus").textContent="Select and copy the link.";}};
   showError("inviteError","");
 }catch(err){showError("inviteError",err.message);}};
 const deleteWorkspaceForm=$("deleteWorkspaceForm");if(deleteWorkspaceForm)deleteWorkspaceForm.onsubmit=async e=>{e.preventDefault();if(!confirm("This permanently deletes the entire company workspace. Continue?"))return;try{const result=await api("tenant.delete","POST",{confirmation:$("deleteWorkspaceName").value},{tenant_id:state.tenantId});if(!result.deleted)throw new Error("Workspace was not deleted.");state.workspaces=state.workspaces.filter(w=>w.tenant_id!==state.tenantId);state.tenantId=state.workspaces[0]?.tenant_id||null;state.selectedId=null;if(state.workspaces.length){renderShell();await loadDashboard();}else{renderWorkspaceSetup();}}catch(err){showError("deleteWorkspaceError",err.message);}};
 if(selected)wireLeadDetail(selected);
}
function renderLeadDetail(l){
 const followups=state.followups.filter(f=>f.lead_id===l.id);
 const recommendation=window.SalesPilotRecommendations.recommendLeadAction(l,followups);
 const role=activeWorkspace()?.role;
 const canWrite=["owner","admin","manager","agent"].includes(role);
 const canManage=["owner","admin"].includes(role);
 const canAssign=["owner","admin","manager"].includes(role);
 const assigneeOptions=state.assignableMembers.map(m=>'<option value="'+esc(m.user_id)+'" '+(l.assigned_to===m.user_id?"selected":"")+'>'+esc(m.full_name||"Team member")+' · '+esc(m.role)+'</option>').join("");
 const assignmentField=canAssign
  ? '<div class="field"><label for="leadAssignee">Assigned to</label><select id="leadAssignee"><option value="">Unassigned</option>'+assigneeOptions+'</select></div>'
  : '<div class="metric"><small>Assigned to</small>'+(esc(state.assignableMembers.find(m=>m.user_id===l.assigned_to)?.full_name||"Not assigned"))+'</div>';
 const editSection=canWrite
  ? `<form id="editLeadForm">
      <div class="field"><label for="leadStage">Pipeline stage</label><select id="leadStage">${["new","contacted","qualified","visit_planned","negotiation","won","lost"].map(x=>'<option value="'+x+'" '+(l.stage===x?"selected":"")+'>'+x.replace("_"," ")+'</option>').join("")}</select></div>
      ${assignmentField}
      <div class="field"><label for="leadNotes">Team notes</label><textarea id="leadNotes" maxlength="5000">${esc(l.notes||"")}</textarea></div>
      <div class="actions"><button class="primary" type="submit">Save changes</button>${canManage?'<button class="danger" id="archiveLead" type="button">Archive lead</button><button class="danger" id="purgeLead" type="button">Permanently delete</button>':""}</div>
      <p id="editError" class="error small"></p>
    </form>`
  : '<div class="subpanel"><p class="muted small">Read-only access: lead details cannot be changed.</p><strong class="small">Team notes</strong><p class="muted small">'+esc(l.notes||"No notes")+'</p></div>';
 const consentForm=canWrite
  ? `<form id="consentForm">
      <div class="grid2"><div class="field"><label for="consentChannel">Channel</label><select id="consentChannel"><option value="email">Email</option><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option></select></div><div class="field"><label for="consentStatus">Status</label><select id="consentStatus"><option value="granted">Granted</option><option value="revoked">Revoked</option></select></div></div>
      <div class="field"><label for="consentPurpose">Purpose</label><input id="consentPurpose" maxlength="300" required placeholder="Property updates for the selected project"></div>
      <div class="field"><label for="consentEvidence">Evidence reference</label><input id="consentEvidence" maxlength="500" required placeholder="CRM note / form record / timestamp"></div>
      <button type="submit">Record consent</button><p id="consentError" class="error small"></p>
    </form>`
  : '<p class="muted small">Read-only access: consent records cannot be changed.</p>';
 const followupItems=followups.map(f=>'<div class="metric"><div class="rowline"><strong>'+esc(f.title)+'</strong><span class="tag">'+esc(f.status)+'</span></div><span class="muted small">'+new Date(f.due_at).toLocaleString()+'</span>'+(canWrite&&f.status==="open"?'<div class="actions"><button data-followup-complete="'+esc(f.id)+'">Mark complete</button><button data-followup-cancel="'+esc(f.id)+'">Cancel</button></div>':"")+'</div>').join("");
 const followupForm=canWrite
  ? `<form id="followupForm"><div class="field"><label for="followTitle">Next action</label><input id="followTitle" required maxlength="180" placeholder="Call to confirm a site visit"></div><div class="field"><label for="followDate">Due date and time</label><input id="followDate" type="datetime-local" required></div><button type="submit">Schedule follow-up</button><p id="followError" class="error small"></p></form>`
  : '<p class="muted small">Read-only access: follow-ups cannot be changed.</p>';
 return `<h2>Lead details</h2>
 <div class="leadhead"><strong>${esc(l.full_name)}</strong><span class="score">${Number(l.priority_score||0)}/100</span></div>
 <p class="muted small">${esc(l.project_name)}</p>
 <div class="grid2">
   <div class="metric"><small>Budget range</small>${esc([l.budget_min,l.budget_max].filter(v=>v!==null&&v!==undefined).join(" – ")||"Not supplied")} ${esc(l.currency||"INR")}</div>
   <div class="metric"><small>Timeline</small>${l.timeline_days===null?"Not supplied":esc(l.timeline_days)+" days"}</div>
   <div class="metric"><small>Contact</small>${esc(l.email||l.phone||"Not supplied")}</div>
   <div class="metric"><small>Source</small>${esc(l.source)}</div>
 </div>
 <div class="subpanel"><strong class="small">Priority indicators</strong><ul class="small muted">${(l.score_reasons||[]).map(r=>'<li>'+esc(r.description)+'</li>').join("")||"<li>No additional signals.</li>"}</ul></div>
 <div class="subpanel"><div class="rowline"><strong class="small">Suggested next step</strong><span class="tag">Rule-based guidance</span></div><p class="next-action-title">${esc(recommendation.title)}</p><p class="muted small">${esc(recommendation.reason)}</p><p class="muted small">Review before acting. No customer message is sent.</p></div>
 ${editSection}
 <div class="subpanel"><div class="rowline"><strong class="small">Communication consent</strong><span class="tag">Human-recorded</span></div>
 <div class="stack compact-top">${state.consents.filter(c=>c.lead_id===l.id).map(c=>'<div class="metric"><div class="rowline"><strong>'+esc(c.channel)+'</strong><span class="tag">'+esc(c.consent_status)+'</span></div><div class="muted small">'+esc(c.purpose)+' · '+new Date(c.recorded_at).toLocaleString()+'</div><div class="muted small">Evidence: '+esc(c.evidence_reference||"Not supplied")+'</div></div>').join("")||'<span class="muted small">No consent records. Do not contact this lead until consent has been verified.</span>'}</div>
 ${consentForm}
 <p class="muted small">This records consent evidence only. It does not send a message or make a call.</p></div>
 <div class="subpanel"><div class="rowline"><strong class="small">Follow-ups</strong><span class="tag">${followups.length} total</span></div>
 <div class="stack compact-top">${followupItems||'<span class="muted small">No follow-ups scheduled.</span>'}</div>
 ${followupForm}</div>`;
}
function wireLeadDetail(l){
 const editForm=$("editLeadForm");
 if(editForm)editForm.onsubmit=async e=>{e.preventDefault();const patch={id:l.id,stage:$("leadStage").value,notes:$("leadNotes").value};if($("leadAssignee"))patch.assigned_to=$("leadAssignee").value||null;try{await api("leads.update","PATCH",patch,{tenant_id:state.tenantId});await loadDashboard();}catch(err){showError("editError",err.message);}};
 const archive=$("archiveLead");if(archive)archive.onclick=async()=>{if(!confirm("Archive this lead from the active pipeline?"))return;try{await api("leads.delete","DELETE",null,{tenant_id:state.tenantId,id:l.id});state.selectedId=null;await loadDashboard();}catch(err){showError("editError",err.message);}};
 const purge=$("purgeLead");if(purge)purge.onclick=async()=>{if(!confirm("Permanently delete this lead and its follow-ups and consent records? This cannot be undone."))return;try{await api("leads.purge","POST",{id:l.id},{tenant_id:state.tenantId});state.selectedId=null;await loadDashboard();}catch(err){showError("editError",err.message);}};
 const consentForm=$("consentForm");
 if(consentForm)consentForm.onsubmit=async e=>{e.preventDefault();try{await api("consents.record","POST",{lead_id:l.id,channel:$("consentChannel").value,consent_status:$("consentStatus").value,purpose:$("consentPurpose").value,evidence_reference:$("consentEvidence").value},{tenant_id:state.tenantId});await loadDashboard();}catch(err){showError("consentError",err.message);}};
 document.querySelectorAll("[data-followup-complete]").forEach(btn=>btn.onclick=async()=>{try{await api("followups.update","PATCH",{id:btn.dataset.followupComplete,status:"completed"},{tenant_id:state.tenantId});await loadDashboard();}catch(err){showError("followError",err.message);}});
 document.querySelectorAll("[data-followup-cancel]").forEach(btn=>btn.onclick=async()=>{try{await api("followups.update","PATCH",{id:btn.dataset.followupCancel,status:"cancelled"},{tenant_id:state.tenantId});await loadDashboard();}catch(err){showError("followError",err.message);}});
 const followupForm=$("followupForm");
 if(followupForm)followupForm.onsubmit=async e=>{e.preventDefault();const date=new Date($("followDate").value);if(!Number.isFinite(date.getTime()))return showError("followError","Choose a valid due date.");try{await api("followups.create","POST",{lead_id:l.id,title:$("followTitle").value,due_at:date.toISOString()},{tenant_id:state.tenantId});await loadDashboard();}catch(err){showError("followError",err.message);}};
}
function showLeadForm(){
 const panel=$("detailPanel");
 panel.innerHTML=`<h2>Add a lead</h2><form id="newLeadForm">
 <div class="field"><label for="newName">Full name *</label><input id="newName" required minlength="2" maxlength="120"></div>
 <div class="field"><label for="newProject">Project *</label><input id="newProject" required minlength="2" maxlength="160"></div>
 <div class="grid2"><div class="field"><label for="newEmail">Email</label><input id="newEmail" type="email" maxlength="254"></div><div class="field"><label for="newPhone">Phone</label><input id="newPhone" maxlength="32"></div></div>
 <div class="grid2"><div class="field"><label for="budgetMin">Budget min (INR)</label><input id="budgetMin" type="number" min="0" step="1000"></div><div class="field"><label for="budgetMax">Budget max (INR)</label><input id="budgetMax" type="number" min="0" step="1000"></div></div>
 <div class="grid2"><div class="field"><label for="newType">Property type</label><input id="newType" maxlength="80" placeholder="2 BHK"></div><div class="field"><label for="newTimeline">Buying timeline (days)</label><input id="newTimeline" type="number" min="0" max="3650"></div></div>
 <div class="field"><label for="newSource">Lead source</label><select id="newSource"><option value="manual">Manual</option><option value="website">Website</option><option value="instagram">Instagram</option><option value="referral">Referral</option><option value="property_portal">Property portal</option><option value="campaign">Campaign</option><option value="other">Other</option></select></div>
 <div class="field"><label for="newNotes">Notes</label><textarea id="newNotes" maxlength="5000"></textarea></div>
 <p id="newLeadError" class="error small"></p><div class="actions"><button class="primary" type="submit">Save lead</button><button id="cancelNewLead" type="button">Cancel</button></div></form>`;
 $("cancelNewLead").onclick=()=>renderDashboard();
 $("newLeadForm").onsubmit=async e=>{e.preventDefault();const num=id=>$(id).value===""?null:Number($(id).value);const body={full_name:$("newName").value,project_name:$("newProject").value,email:$("newEmail").value,phone:$("newPhone").value,budget_min:num("budgetMin"),budget_max:num("budgetMax"),property_type:$("newType").value,timeline_days:num("newTimeline"),source:$("newSource").value,notes:$("newNotes").value};try{const result=await api("leads.create","POST",body,{tenant_id:state.tenantId});state.selectedId=result.lead?.id||null;await loadDashboard();}catch(err){showError("newLeadError",err.message);}};
}
async function loadSession(){
 $("root").innerHTML='<div class="loading">Checking your secure session…</div>';
 try{let data=await api("session");state.user=data.user;
   if(state.inviteToken){await api("invitation.accept","POST",{token:state.inviteToken});state.inviteToken=null;history.replaceState(null,"",location.pathname);data=await api("session");}
   state.workspaces=data.workspaces||[];state.tenantId=state.tenantId&&state.workspaces.some(w=>w.tenant_id===state.tenantId)?state.tenantId:state.workspaces[0]?.tenant_id||null;
   if(!state.workspaces.length){renderWorkspaceSetup();return;}renderShell();await loadDashboard();
 }catch(err){if(err.status===401){state.user=null;state.workspaces=[];renderAuth();}else{$("root").innerHTML='<div class="panel"><p class="error">'+esc(err.message)+'</p><button id="retrySession">Retry</button></div>';const retry=$("retrySession");if(retry)retry.onclick=()=>location.reload();}}
}
async function loadDashboard(){
 $("root").innerHTML='<div class="loading">Loading your company workspace…</div>';
 try{const canAudit=["owner","admin","manager"].includes(activeWorkspace()?.role);const canManageTeam=["owner","admin"].includes(activeWorkspace()?.role);const canAssign=["owner","admin","manager"].includes(activeWorkspace()?.role);const [l,f,m,c,a,am]=await Promise.all([api("leads.list","GET",null,{tenant_id:state.tenantId}),api("followups.list","GET",null,{tenant_id:state.tenantId}),canManageTeam?api("members.list","GET",null,{tenant_id:state.tenantId}):Promise.resolve({members:[]}),api("consents.list","GET",null,{tenant_id:state.tenantId}),canAudit?api("audit.list","GET",null,{tenant_id:state.tenantId}):Promise.resolve({events:[]}),canAssign?api("members.assignable","GET",null,{tenant_id:state.tenantId}):Promise.resolve({members:[]})]);state.leads=l.leads||[];state.followups=f.followups||[];state.members=m.members||[];state.assignableMembers=am.members||[];state.consents=c.consents||[];state.auditEvents=a.events||[];if(state.selectedId&&!state.leads.some(x=>x.id===state.selectedId))state.selectedId=null;renderDashboard();}
 catch(err){$("root").innerHTML='<div class="panel"><p class="error">'+esc(err.message)+'</p><button id="retryLoad">Retry</button></div>';const b=$("retryLoad");if(b)b.onclick=loadDashboard;}
}
async function signOut(){try{await api("auth.logout","POST",{});}finally{state.user=null;state.workspaces=[];state.leads=[];state.followups=[];state.tenantId=null;renderAuth();}}
(async()=>{
 const authFragment=new URLSearchParams(location.hash.replace(/^#/,""));
 if(authFragment.get("type")==="recovery" && authFragment.get("access_token")){
   state.recoveryToken=authFragment.get("access_token");
   history.replaceState(null,"",location.pathname+"?recover=1");
   renderPasswordReset();
   return;
 }
 try{
   await api("health");
   if(authFragment.get("type")==="signup" && authFragment.get("access_token") && authFragment.get("refresh_token")){
     await api("auth.session.create","POST",{
       access_token:authFragment.get("access_token"),
       refresh_token:authFragment.get("refresh_token"),
       expires_in:authFragment.get("expires_in")
     });
     history.replaceState(null,"",location.pathname+location.search);
   } else if(location.search.includes("recover=1")){
     state.mode="login";
     state.loginNotice="The recovery link was opened without a valid reset token. Request a new recovery email.";
     renderAuth();
     return;
   }
   await loadSession();
 }catch(err){
   $("root").innerHTML='<section class="panel"><h2>SalesPilot setup incomplete</h2><p class="error">'+esc(err.message||"The secure backend is not configured yet.")+'</p></section>';
 }
})();

