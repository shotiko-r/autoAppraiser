# S3 QA smoke test

This branch extends the verified Dockerfile-free AutoAppraiser deployment. The app itself is unchanged.
Run the smoke test manually, inside the AutoAppraiser Pod; it never runs during npm start and adds no HTTP routes.

## usectl

1. On the test Machine add S3 Object Storage and attach it to the AutoAppraiser Pod.
2. Deploy this branch (`feature/s3-smoke-test`) with port 3000. If the addon was attached after deploying, redeploy to receive its runtime environment variables.
3. Keep S3 CDN disabled: no public bucket policy is needed.
4. From the app's Terminal run:

    npm run s3:smoke

Expected: PUT, HEAD, LIST, GET + SHA256, DELETE + verification, and S3 SMOKE PASS.

To leave the generated harmless object temporarily for the dashboard file browser:

    npm run s3:smoke -- --keep

The script prints its exact `usectl-s3-smoke/<uuid>.txt` object key; remove only that test object after inspection.
On failure the script attempts cleanup of its own unique test object and prints a nonzero exit status.
It never prints credentials, creates/deletes buckets, or touches existing application data.

## Variables

Usectl injects S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY, S3_ENDPOINT, S3_REGION, S3_USE_SSL; AWS_ENDPOINT_URL, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_DEFAULT_REGION aliases are supported.
Do not copy actual credentials into GitHub or chat. No build-time secret exposure is needed.

## Local regression test (mock S3)

    npm ci --omit=dev
    npm run s3:smoke:mock

The local test uses a temporary loopback HTTP mock and fake credentials; it does not contact real S3.
