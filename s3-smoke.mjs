import { randomUUID, createHash } from 'node:crypto';
import {
  S3Client, PutObjectCommand, HeadObjectCommand, GetObjectCommand,
  ListObjectsV2Command, DeleteObjectCommand,
} from '@aws-sdk/client-s3';

// Run manually from the app Pod. No HTTP route, no permanent app changes.
const args = process.argv.slice(2);
const keep = args.includes('--keep');
if (args.some(arg => arg !== '--keep')) {
  console.error('Usage: npm run s3:smoke -- [--keep]');
  process.exit(2);
}

function config() {
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY || process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  const endpointValue = process.env.AWS_ENDPOINT_URL || process.env.S3_ENDPOINT;
  const missing = [
    ['S3_BUCKET', bucket], ['S3_ACCESS_KEY (or AWS_ACCESS_KEY_ID)', accessKeyId],
    ['S3_SECRET_KEY (or AWS_SECRET_ACCESS_KEY)', secretAccessKey],
    ['AWS_ENDPOINT_URL (or S3_ENDPOINT)', endpointValue],
  ].filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  const ssl = /^(true|1|yes)$/i.test(process.env.S3_USE_SSL || '');
  const raw = /^[a-z][a-z0-9+.-]*:\/\//i.test(endpointValue)
    ? endpointValue : `${ssl ? 'https' : 'http'}://${endpointValue}`;
  let endpoint;
  try { endpoint = new URL(raw); } catch { throw new Error('Invalid S3 endpoint URL'); }
  if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password ||
      endpoint.search || endpoint.hash || endpoint.pathname !== '/') {
    throw new Error('S3 endpoint must be an HTTP(S) origin without credentials, query or path');
  }
  return {
    bucket, endpoint: endpoint.origin,
    region: process.env.S3_REGION || process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'us-east-1',
    credentials: { accessKeyId, secretAccessKey, ...(process.env.AWS_SESSION_TOKEN ? { sessionToken: process.env.AWS_SESSION_TOKEN } : {}) },
  };
}

function safeError(error) {
  const name = /^[A-Za-z0-9_-]+$/.test(error?.name || '') ? error.name : 'Error';
  const status = error?.$metadata?.httpStatusCode;
  return `${name}${status ? ` (HTTP ${status})` : ''}`;
}

async function main() {
  let cfg;
  try { cfg = config(); } catch (error) { console.error(`CONFIG FAIL: ${error.message}`); process.exitCode = 1; return; }
  const { bucket, ...options } = cfg;
  const client = new S3Client({
    ...options, forcePathStyle: true, maxAttempts: 2,
    requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED',
  });
  const key = `usectl-s3-smoke/${randomUUID()}.txt`;
  const body = Buffer.from(`AutoAppraiser S3 smoke test\n${key}\n`);
  const hash = data => createHash('sha256').update(data).digest('hex');
  const object = { Bucket: bucket, Key: key };
  const send = command => client.send(command, { abortSignal: AbortSignal.timeout(20_000) });
  const list = () => send(new ListObjectsV2Command({ Bucket: bucket, Prefix: key, MaxKeys: 1 }));
  let attemptedPut = false;
  let passed = false;
  let cleanupFailed = false;
  let step = 'upload';
  console.log('S3 smoke test (credentials are not printed)');
  console.log(`Test object: ${key}`);
  try {
    attemptedPut = true;
    await send(new PutObjectCommand({ ...object, Body: body, ContentType: 'text/plain' }));
    console.log('PASS PUT object');
    step = 'metadata';
    const head = await send(new HeadObjectCommand(object));
    if (head.ContentLength !== body.length) throw new Error('LengthMismatch');
    console.log(`PASS HEAD object: ${body.length} bytes`);
    step = 'list';
    if (!(await list()).Contents?.some(item => item.Key === key)) throw new Error('MissingObject');
    console.log('PASS LIST exact test object');
    step = 'download';
    const response = await send(new GetObjectCommand(object));
    if (!response.Body) throw new Error('MissingBody');
    const downloaded = Buffer.from(await response.Body.transformToByteArray());
    if (!downloaded.equals(body)) throw new Error('ContentMismatch');
    console.log(`PASS GET + SHA256: ${hash(downloaded)}`);
    passed = true;
  } catch (error) {
    // Never print raw AWS errors, request headers, endpoint or credentials.
    console.error(`FAIL ${step}: ${safeError(error)}`);
  } finally {
    if (attemptedPut && (!keep || !passed)) {
      try {
        await send(new DeleteObjectCommand(object));
        if ((await list()).Contents?.some(item => item.Key === key)) throw new Error('ObjectStillPresent');
        console.log('PASS DELETE + verify absent');
      } catch (error) {
        cleanupFailed = true;
        console.error(`FAIL cleanup: ${safeError(error)}; check only test object ${key}`);
      }
    } else if (passed && keep) {
      console.log(`KEEP: inspect and remove only ${key} in the bucket browser when finished.`);
    }
    client.destroy();
  }
  if (!passed || cleanupFailed) { console.error('S3 SMOKE FAIL'); process.exitCode = 1; }
  else console.log('S3 SMOKE PASS');
}

await main();
