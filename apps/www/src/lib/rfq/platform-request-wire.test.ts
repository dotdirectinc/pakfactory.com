import {RFQ_REF_PATTERN} from '../request/contract.rules';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {describe, it} from 'node:test';

import {GENERIC_ERROR, firstError, readPlatformResponse, signBody, withoutAttachments} from './platform-request-wire';

describe('signBody (PLAT-259)', () => {
    it('signs `${unix seconds}.${body}` with HMAC-SHA256, as Business Services verifies it', () => {
        const {ts, sig} = signBody('{"a":1}', 'k'.repeat(64), 1_766_000_000_123);
        assert.equal(ts, '1766000000');
        assert.equal(sig, createHmac('sha256', 'k'.repeat(64)).update('1766000000.{"a":1}').digest('hex'));
        assert.match(sig, /^[0-9a-f]{64}$/);
    });
});

describe('readPlatformResponse (PLAT-259)', () => {
    it('returns the platform reference on 200 (AC 2)', () => {
        assert.deepEqual(readPlatformResponse(200, {reference: 'RQ-2026-000012', status: 'SUBMITTED', id: 'req_x'}, false),
            {ok: true, ref: 'RQ-2026-000012', signedIn: false});
        assert.deepEqual(readPlatformResponse(200, {reference: 'RQ-2026-000013'}, true),
            {ok: true, ref: 'RQ-2026-000013', signedIn: true});
    });

    it('a 200 without a reference is a failure, not a blank thank-you page', () => {
        assert.deepEqual(readPlatformResponse(200, {}, false), {ok: false, error: GENERIC_ERROR});
    });

    it('shows the first buyer-readable error for 422, 409, 413, 429 and a refused signed-in buyer (403)', () => {
        for (const status of [422, 409, 413, 429, 403]) {
            const json = {errors: [{field: 'contact.company', message: 'Company name is required'}, {field: 'x', message: 'later'}]};
            assert.deepEqual(readPlatformResponse(status, json, false), {ok: false, error: 'Company name is required'});
        }
    });

    it('gives a generic message for failures the buyer cannot fix: signature, gateway 403, 5xx, unreadable body', () => {
        assert.deepEqual(readPlatformResponse(401, {reason: 'BAD_SIGNATURE'}, false), {ok: false, error: GENERIC_ERROR});
        assert.deepEqual(readPlatformResponse(403, {message: 'Forbidden'}, false), {ok: false, error: GENERIC_ERROR});
        assert.deepEqual(readPlatformResponse(503, null, false), {ok: false, error: GENERIC_ERROR});
        assert.deepEqual(readPlatformResponse(422, {errors: []}, false), {ok: false, error: GENERIC_ERROR});
    });

    it('firstError ignores blank or non-string messages', () => {
        assert.equal(firstError({errors: [{message: '  '}]}), null);
        assert.equal(firstError({errors: [{message: 3}]}), null);
        assert.equal(firstError(null), null);
    });
});

describe('withoutAttachments (PLAT-259: the platform takes no files yet)', () => {
    it('drops request- and line-level attachments and keeps everything else', () => {
        const wire = {submissionId: 's', attachments: [{key: 'a'}], lines: [{id: 'l1', attachments: [{key: 'b'}], quantities: [500]}], services: []};
        assert.deepEqual(withoutAttachments(wire), {submissionId: 's', lines: [{id: 'l1', quantities: [500]}], services: []});
    });
    it('leaves a request without lines alone', () => {
        assert.deepEqual(withoutAttachments({submissionId: 's'}), {submissionId: 's'});
    });
});

describe('reference shown on the thank-you page (PLAT-259 AC 2)', () => {
    it('accepts the platform RQ- reference and the old RFQ- one, nothing else', () => {
        for (const ok of ['RQ-2026-00001', 'RQ-2026-123456', 'RFQ-2026-00042']) assert.ok(RFQ_REF_PATTERN.test(ok), ok);
        for (const bad of ['RQ-2026-0001', 'RFQ-2026-000042', 'Q-2026-0891', 'RQ-26-00001', '<script>']) assert.ok(!RFQ_REF_PATTERN.test(bad), bad);
    });
});
