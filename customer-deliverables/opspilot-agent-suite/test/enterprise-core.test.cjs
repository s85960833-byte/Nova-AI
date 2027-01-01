'use strict';

const assert=require('node:assert/strict');
const {resolveExecutionContext,buildAuditEvent}=require('../src/enterprise-core');
const {createApprovalRequest,signApproval,canExecuteExternalAction}=require('../src/approvals');

async function main(){
  const auth=async({agentId,requestedTenantId})=>({authorized:true,membershipActive:true,tenantId:requestedTenantId,userId:'user-operator-01',role:'operator',agentId});
  const access=await resolveExecutionContext(auth,'opspilot','tenant-01');
  assert.equal(access.tenantId,'tenant-01');
  assert.equal(access.role,'operator');
  await assert.rejects(()=>resolveExecutionContext(null,'opspilot','tenant-01'),/server_authorization_callback_required/);
  await assert.rejects(()=>resolveExecutionContext(auth,'opspilot',''),/tenant_id_required/);
  await assert.rejects(()=>resolveExecutionContext(async()=>({authorized:false}),'opspilot','tenant-01'),/agent_execution_forbidden/);
  await assert.rejects(()=>resolveExecutionContext(async()=>({authorized:true,membershipActive:true,tenantId:'tenant-02',userId:'u',role:'operator'}),'opspilot','tenant-01'),/tenant_scope_mismatch/);
  await assert.rejects(()=>resolveExecutionContext(async()=>({authorized:true,membershipActive:true,tenantId:'tenant-01',userId:'u',role:'viewer'}),'opspilot','tenant-01'),/agent_role_forbidden/);
  const event=buildAuditEvent({agentId:'marketing',access,startedAt:'2027-01-01T00:00:00.000Z',completedAt:'2027-01-01T00:00:01.000Z',model:'mock',promptTokens:12,completionTokens:8});
  assert.equal(event.tenantId,'tenant-01');
  assert.equal(event.actorId,'user-operator-01');
  assert.equal(Object.hasOwn(event,'prompt'),false);
  assert.equal(Object.hasOwn(event,'output'),false);
  assert.equal(event.externalActionsPerformed,false);

  const request=createApprovalRequest({
    id:'approval-01',tenantId:'tenant-01',action:'publish_campaign',resourceRef:'campaign-draft-01',
    requestedBy:{userId:'requester-01',role:'operator'},expiresAt:'2027-01-02T00:00:00.000Z'
  });
  const ownerSigned=signApproval(request,{userId:'owner-01',tenantId:'tenant-01',membershipActive:true,role:'owner'},'approved',Date.parse('2027-01-01T01:00:00.000Z'));
  assert.equal(ownerSigned.status,'pending');
  const approved=signApproval(ownerSigned,{userId:'manager-01',tenantId:'tenant-01',membershipActive:true,role:'manager'},'approved',Date.parse('2027-01-01T01:01:00.000Z'));
  assert.equal(approved.status,'approved');
  assert.equal(approved.signoffs.length,2);
  assert.equal(canExecuteExternalAction(approved,'publish_campaign'),false);
  await assert.rejects(()=>signApproval(request,{userId:'requester-01',tenantId:'tenant-01',membershipActive:true,role:'owner'},'approved'),/requester_cannot_approve_own_request/);
  await assert.rejects(()=>signApproval(request,{userId:'other-tenant-user',tenantId:'tenant-02',membershipActive:true,role:'owner'},'approved'),/approver_tenant_access_denied/);
  await assert.rejects(()=>signApproval(ownerSigned,{userId:'owner-02',tenantId:'tenant-01',membershipActive:true,role:'owner'},'approved'),/duplicate_approver_signoff/);
  await assert.rejects(()=>signApproval(request,{userId:'manager-01',tenantId:'tenant-01',membershipActive:true,role:'manager'},'approved',Date.parse('2027-01-03T00:00:00.000Z')),/approval_expired/);
  process.stdout.write('PASS prototype enterprise core: server-auth callback contract, tenant/role enforcement, metadata-only audit, distinct owner/manager approvals and no action executor.\\n');
}
main().catch(error=>{process.stderr.write(String(error.stack||error)+'\\n');process.exitCode=1;});
