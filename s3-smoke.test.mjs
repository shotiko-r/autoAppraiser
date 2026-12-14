import http from 'node:http';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const objects=new Map();
let corrupt=false;
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost');
  assert.match(req.headers.authorization||'',/^AWS4-HMAC-SHA256 Credential=qa-test-key\//);
  const key=decodeURIComponent(u.pathname.replace(/^\/qa-test-bucket\//,''));
  if(req.method==='PUT') { const chunks=[]; for await(const c of req) chunks.push(c); objects.set(key,Buffer.concat(chunks)); res.setHeader('ETag','"test"'); res.end(); }
  else if(u.searchParams.has('list-type')) {const p=u.searchParams.get('prefix');const hits=[...objects.keys()].filter(k=>k.startsWith(p));res.setHeader('Content-Type','application/xml'); res.end('<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><IsTruncated>false</IsTruncated>'+hits.map(k=>'<Contents><Key>'+k+'</Key><Size>'+objects.get(k).length+'</Size></Contents>').join('')+'</ListBucketResult>');}
  else if(req.method==='DELETE'){objects.delete(key);res.statusCode=204;res.end();}
  else if(!objects.has(key)){res.statusCode=404;res.end();}
  else {const body=corrupt&&req.method==='GET'?Buffer.from('bad'):objects.get(key);res.setHeader('Content-Length',body.length);res.setHeader('Content-Type','text/plain');res.end(req.method==='HEAD'?undefined:body);}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let env={PATH:process.env.PATH,S3_BUCKET:'qa-test-bucket',S3_ACCESS_KEY:'qa-test-key',S3_SECRET_KEY:'fake-test-secret',S3_ENDPOINT:'127.0.0.1:'+server.address().port,S3_REGION:'us-east-1',S3_USE_SSL:'false'};
async function run(args=[],override=env){return await new Promise(resolve=>{const c=spawn(process.execPath,['s3-smoke.mjs',...args],{env:override});let out='';c.stdout.on('data',b=>out+=b);c.stderr.on('data',b=>out+=b);c.on('close',code=>resolve({code,out}));});}
try{
 let r=await run();assert.equal(r.code,0,r.out);assert.equal(objects.size,0);assert.match(r.out,/PASS DELETE/);assert.doesNotMatch(r.out,/fake-test-secret|qa-test-key/);console.log('PASS default lifecycle, signed SDK requests, checksum and cleanup');
 r=await run(['--keep']);assert.equal(r.code,0,r.out);assert.equal(objects.size,1);assert.match(r.out,/KEEP:/);objects.clear();console.log('PASS keep mode');
 corrupt=true;r=await run();assert.equal(r.code,1);assert.equal(objects.size,0);assert.match(r.out,/FAIL download/);console.log('PASS failed-content cleanup');
 r=await run([],{PATH:process.env.PATH});assert.equal(r.code,1);assert.match(r.out,/CONFIG FAIL/);console.log('PASS missing config fail-closed');
}finally{server.close();}
