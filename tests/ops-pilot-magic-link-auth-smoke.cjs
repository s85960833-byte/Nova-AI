'use strict';

const assert = require('node:assert/strict');

const originalFetch = global.fetch;
const originalEnv = {
  NOVA_SUPABASE_URL: process.env.NOVA_SUPABASE_URL,
  NOVA_SUPABASE_ANON_KEY: process.env.NOVA_SUPABASE_ANON_KEY,
  OPS_PILOT_AUTH_REDIRECT_URL: process.env.OPS_PILOT_AUTH_REDIRECT_URL,
  OPS_PILOT_AUTH_REDIRECT_URLS: process.env.OPS_PILOT_AUTH_REDIRECT_URLS
};
process.env.NOVA_SUPABASE_URL = 'https://project.example.supabase.co';
process.env.NOVA_SUPABASE_ANON_KEY = 'test-anon-key';
process.env.OPS_PILOT_AUTH_REDIRECT_URL = 'https://app.example.com/auth-callback.html';
delete process.env.OPS_PILOT_AUTH_REDIRECT_URLS;

function response(status, data) {
  return new Response(JSON.stringify(data), { status, headers:{'Content-Type':'application/json'} });
}
async function invoke(body, fetchMock, origin='https://app.example.com') {
  global.fetch = fetchMock;
  const res = { statusCode:200, headers:{}, body:'', setHeader(k,v){this.headers[k]=v;}, end(v){this.body=v||'';} };
  await require('../api/auth')({
    method:'POST',
    headers:{host:'app.example.com',origin,'content-length':String(Buffer.byteLength(JSON.stringify(body)))},
    body
  },res);
  return {status:res.statusCode,headers:res.headers,body:JSON.parse(res.body||'{}')};
}
async function main() {
  let sentUrl='', sentBody='';
  let result = await invoke({action:'request_magic_link',email:' Test@Example.com '}, async (url, options={}) => {
    sentUrl=url; sentBody=options.body;
    return response(200,{});
  });
  assert.equal(result.status,202);
  assert.equal(result.body.sent,true);
  assert.match(sentUrl,/\/auth\/v1\/otp\?redirect_to=/);
  assert.equal(JSON.parse(sentBody).email,'test@example.com');
  assert.equal(JSON.parse(sentBody).create_user,true);
  assert.equal(decodeURIComponent(sentUrl.split('redirect_to=')[1]),'https://app.example.com/auth-callback.html');

  result = await invoke({action:'request_magic_link',email:'user@example.com'}, async () => response(429,{msg:'rate limit'}));
  assert.equal(result.status,429);
  assert.equal(result.body.error,'email_rate_limited');

  result = await invoke({action:'request_magic_link',email:'user@example.com'}, async () => response(200,{}),'https://attacker.example');
  assert.equal(result.status,403);
  assert.equal(result.body.error,'same_origin_required');

  result = await invoke({action:'verify_magic_link_session',access_token:'valid-access-token-123456',refresh_token:'valid-refresh-token-123456',expires_in:3600}, async (url) => {
    assert.match(url,/\/auth\/v1\/user$/);
    return response(200,{id:'user-1',email:'user@example.com',email_confirmed_at:'2026-12-28T00:00:00Z'});
  });
  assert.equal(result.status,200);
  assert.equal(result.body.authenticated,true);
  assert.match(result.headers['Set-Cookie'],/HttpOnly/);
  assert.match(result.headers['Set-Cookie'],/Secure/);

  result = await invoke({action:'verify_magic_link_session',access_token:'valid-access-token-123456',refresh_token:'valid-refresh-token-123456'}, async () =>
    response(200,{id:'user-1',email:'user@example.com',email_confirmed_at:null}));
  assert.equal(result.status,403);
  assert.equal(result.body.error,'email_not_verified');

  result = await invoke({action:'verify_magic_link_session',access_token:'expired-access-token-123456',refresh_token:'expired-refresh-token-123456'}, async () =>
    response(401,{msg:'invalid token'}));
  assert.equal(result.status,401);
  assert.equal(result.body.error,'email_verification_invalid_or_expired');

  process.stdout.write('PASS OpsPilot email magic-link auth smoke tests.\\n');
}
main().finally(() => {
  global.fetch = originalFetch;
  for (const [name,value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}).catch(error => { process.stderr.write(String(error.stack||error)+'\\n'); process.exitCode=1; });
