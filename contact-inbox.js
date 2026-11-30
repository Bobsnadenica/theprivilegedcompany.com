import './portal/config.js';

const inboxConfig = window.__PORTAL_CONFIG__;
const inboxEncoder = new TextEncoder();
const sha256Hex = async data => {
    const buf = await crypto.subtle.digest('SHA-256', typeof data === 'string' ? inboxEncoder.encode(data) : data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
};
const hmacSha256 = async (key, data) => {
    const cryptoKey = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, inboxEncoder.encode(data)));
};

const fetchGuestCredentials = async signal => {
    const call = async (target, payload) => {
        const response = await fetch(`https://cognito-identity.${inboxConfig.region}.amazonaws.com/`, {
            method: 'POST',
            signal,
            headers: { 'Content-Type': 'application/x-amz-json-1.1', 'X-Amz-Target': `AWSCognitoIdentityService.${target}` },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`${target} returned ${response.status}`);
        return response.json();
    };
    const { IdentityId } = await call('GetId', { IdentityPoolId: inboxConfig.identityPoolId });
    const { Credentials } = await call('GetCredentialsForIdentity', { IdentityId });
    return Credentials;
};

// Minimal SigV4 signer for a single S3 PUT (WebCrypto; no SDK — CSP is 'self').
export const putBriefInInbox = async (id, brief) => {
    const signal = AbortSignal.timeout(20000);
    const creds = await fetchGuestCredentials(signal);
    const { region, bucket } = inboxConfig;
    const host = `${bucket}.s3.${region}.amazonaws.com`;
    const key = `inbox/new/${id}.json`;
    const body = JSON.stringify(brief);
    const amzDate = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = await sha256Hex(body);
    const headers = {
        'content-type': 'application/json',
        host,
        'if-none-match': '*',
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        'x-amz-security-token': creds.SessionToken
    };
    const signedHeaderNames = Object.keys(headers).sort();
    const canonicalRequest = [
        'PUT',
        `/${key}`,
        '',
        signedHeaderNames.map(name => `${name}:${headers[name]}\n`).join(''),
        signedHeaderNames.join(';'),
        payloadHash
    ].join('\n');
    const scope = `${dateStamp}/${region}/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, await sha256Hex(canonicalRequest)].join('\n');
    let signingKey = await hmacSha256(inboxEncoder.encode(`AWS4${creds.SecretKey}`), dateStamp);
    for (const part of [region, 's3', 'aws4_request']) signingKey = await hmacSha256(signingKey, part);
    const signature = [...await hmacSha256(signingKey, stringToSign)].map(b => b.toString(16).padStart(2, '0')).join('');

    const response = await fetch(`https://${host}/${key}`, {
        method: 'PUT',
        signal,
        headers: {
            'If-None-Match': '*',
            'Content-Type': 'application/json',
            'X-Amz-Content-Sha256': payloadHash,
            'X-Amz-Date': amzDate,
            'X-Amz-Security-Token': creds.SessionToken,
            Authorization: `AWS4-HMAC-SHA256 Credential=${creds.AccessKeyId}/${scope}, SignedHeaders=${signedHeaderNames.join(';')}, Signature=${signature}`
        },
        body
    });
    // A retry of the same immutable request may find the first write already committed.
    if (!response.ok && response.status !== 412) throw new Error(`Inbox delivery returned ${response.status}`);
    return key;
};
