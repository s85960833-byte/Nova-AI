'use strict';

const assert = require('node:assert/strict');
const opsIncidents = require('../api/ops-incidents');

const tenantId = '00000000-0000-4000-8000-000000000001';
const userId = '00000000-0000-4000-8000-000000000002';
const incidentId = '00000000-0000-4000-8000-000000000003';
const token = Buffer.from(JSON.stringify({access_token:'qa-access-token',refresh_token:'qa-refresh-token'})).toString('base64url');
process.env.NOVA_SUPABASE_URL = 'https://qa-project.supabase.co';
process.env.NOVA_SUPABASE_ANON_KEY = 'qa-anon-key';

function response(status, data) {
  return {ok:status>=200&&status<300,status,json:async()=>data};
}
function invoke(method, body, url='/api/ops-incidents') {
  const req = {
    method, url, body,
    headers: {
      host:'localhost:3000',
      origin:method==='GET' ? undefined : 'http://localhost:3000',
      cookie:'NOVA_SESSION='+token
    }
  };
  const res = {
    statusCode:200, headers:{}, payload:null,
    setHeader(name,value){this.headers[name]=value;},
    end(value){this.payload=value;}
  };
  return opsIncidents(req,res).then(()=>({status:res.statusCode,headers:res.headers,body:JSON.parse(res.payload)}));
}

async function main() {
  const calls=[];
  let incidentRow=null;
  let activeTenantId=tenantId;
  let memberRole='operator';
  global.fetch=async (url,options={})=>{
    calls.push({url:String(url),method:options.method||'GET',body:options.body?JSON.parse(options.body):null});
    const target=String(url);
    if(target.includes('/auth/v1/user')) return response(200,{id:userId});
    if(target.includes('/ops_pilot_tenants?')) return response(200, target.includes('id=eq.'+activeTenantId) ? [{id:activeTenantId,status:'active'}] : []);
    if(target.includes('/ops_pilot_tenant_memberships?')) return response(200,memberRole ? [{role:memberRole}] : []);
    if(target.includes('/ops_pilot_incidents?') && options.method==='POST') {
      incidentRow={id:incidentId,tenant_id:tenantId,severity:'P0',status:'awaiting_human'};
      return response(201,[incidentRow]);
    }
    if(target.includes('/ops_pilot_incidents?') && options.method==='PATCH') {
      incidentRow={...incidentRow,...JSON.parse(options.body)};
      // Simulate the database BEFORE UPDATE trigger deriving identity from auth.uid().
      if (incidentRow.status === 'resolved' && !incidentRow.human_confirmation_at) {
        incidentRow.resolved_by = userId;
        incidentRow.human_confirmation_at = '2026-12-27T04:00:00.000Z';
        incidentRow.human_confirmed_by = userId;
      }
      return response(200,[{id:incidentId,status:incidentRow.status,severity:'P0',
        human_confirmation_at:incidentRow.human_confirmation_at,
        human_confirmed_by:incidentRow.human_confirmed_by}]);
    }
    if(target.includes('/ops_pilot_incidents?')) return response(200,[incidentRow]);
    throw new Error('Unexpected Supabase request: '+target);
  };

  const created=await invoke('POST',{
    tenant_id:tenantId,assetId:'QA-ASSET-01',title:'Safety alert',
    summary:'Operator reports a safety-critical asset alert.',
    idempotencyKey:'qa-p0-incident-1',source:'customer_operator',
    occurredAt:'2026-12-25T15:00:00.000Z',severity:'P0',customerConsent:true
  });
  assert.equal(created.status,201);
  assert.equal(created.body.incident.status,'awaiting_human');
  assert.equal(created.body.externalActionsPerformed,false);
  const incidentInsert=calls.find(call=>call.method==='POST' && call.url.includes('/ops_pilot_incidents?'));
  assert.equal(incidentInsert.body.scope_verified_at,null,'manual operator reports must not be marked scope-verified');
  assert.ok(incidentInsert.body.customer_consent_at,'explicit customer consent timestamp must be retained');

  const spoofed=await invoke('POST',{
    tenant_id:tenantId,assetId:'QA-ASSET-02',title:'Spoofed source',
    summary:'Client attempts to claim gateway provenance.',
    idempotencyKey:'qa-spoof-1',source:'approved_gateway',
    occurredAt:'2026-12-25T15:00:00.000Z',severity:'P2',customerConsent:true
  });
  assert.equal(spoofed.status,400);
  assert.equal(spoofed.body.error,'connector_source_not_verified');

  const otherTenantId='00000000-0000-4000-8000-000000000099';
  activeTenantId=otherTenantId;
  const crossTenant=await invoke('POST',{
    tenant_id:tenantId,assetId:'QA-ASSET-X',title:'Cross-tenant attempt',
    summary:'Attempt against another tenant.',
    idempotencyKey:'qa-cross-tenant',source:'customer_operator',
    occurredAt:'2026-12-25T15:00:00.000Z',severity:'P2',customerConsent:true
  });
  assert.equal(crossTenant.status,403);
  assert.equal(crossTenant.body.error,'tenant_not_active_or_not_authorized');
  activeTenantId=tenantId;
  memberRole=null;
  const noMembership=await invoke('POST',{
    tenant_id:tenantId,assetId:'QA-ASSET-N',title:'No membership',
    summary:'Attempt without tenant membership.',
    idempotencyKey:'qa-no-membership',source:'customer_operator',
    occurredAt:'2026-12-25T15:00:00.000Z',severity:'P2',customerConsent:true
  });
  assert.equal(noMembership.status,403);
  assert.equal(noMembership.body.error,'tenant_membership_required');
  memberRole='viewer';
  const viewerWrite=await invoke('POST',{
    tenant_id:tenantId,assetId:'QA-ASSET-V',title:'Viewer write',
    summary:'Read-only member must not create incidents.',
    idempotencyKey:'qa-viewer-write',source:'customer_operator',
    occurredAt:'2026-12-25T15:00:00.000Z',severity:'P2',customerConsent:true
  });
  assert.equal(viewerWrite.status,403);
  assert.equal(viewerWrite.body.error,'tenant_operator_role_required');
  memberRole='operator';

  const withoutConfirmation=await invoke('PATCH',{
    tenant_id:tenantId,id:incidentId,status:'resolved',
    evidenceReviewed:true,humanConfirmed:false,
    verifiedAt:'2026-12-25T15:10:00.000Z',evidenceRef:'qa-technician-review'
  });
  assert.equal(withoutConfirmation.status,409);
  assert.equal(withoutConfirmation.body.error,'human_confirmation_required');

  const resolved=await invoke('PATCH',{
    tenant_id:tenantId,id:incidentId,status:'resolved',
    evidenceReviewed:true,humanConfirmed:true,
    verifiedAt:'2026-12-25T15:10:00.000Z',evidenceRef:'qa-technician-review'
  });
  assert.equal(resolved.status,200);
  assert.equal(resolved.body.incident.human_confirmed_by,userId);
  assert.ok(resolved.body.incident.human_confirmation_at);
  const patchCall=calls.find(call=>call.method==='PATCH');
  assert.equal(Object.hasOwn(patchCall.body,'human_confirmed_by'),false,
    'API must not be able to assert a caller-supplied confirmation identity');
  assert.equal(Object.hasOwn(patchCall.body,'human_confirmation_at'),false,
    'API must not be able to assert a caller-supplied confirmation timestamp');
  assert.equal(Object.hasOwn(patchCall.body,'resolved_by'),false,
    'API must not be able to assert a caller-supplied resolver identity');
  assert.equal(resolved.body.incident.human_confirmed_by,userId,
    'database trigger must derive confirmation identity from authenticated actor');

  process.stdout.write('PASS incident API runtime: tenant isolation, role-gated writes, P0 human confirmation persistence, and connector-source anti-spoofing.\\n');
}

main().catch(error=>{process.stderr.write(String(error.stack||error)+'\\n');process.exitCode=1;});
