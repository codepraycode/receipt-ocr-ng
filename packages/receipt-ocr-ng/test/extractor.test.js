// Tests run against the compiled package (dist/), with the Groq client mocked:
// no API key and no network. Run with: pnpm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { ReceiptExtractor, DEFAULT_MODEL, createExtractor } = require('../dist/index.js');

const IMG = 'aGVsbG8='; // "hello": not a real image, the client is mocked

/** An extractor whose Groq client records requests and returns `reply`. */
function mockExtractor(config, reply) {
    const calls = [];
    const ex = new ReceiptExtractor({ groqApiKey: 'test-key', ...config });
    ex.client = {
        chat: {
            completions: {
                create: async (args) => {
                    calls.push(args);
                    return typeof reply === 'function' ? reply(args) : reply;
                },
            },
        },
    };
    return { ex, calls };
}

const completion = (content, usage) => ({
    choices: [{ message: { content } }],
    ...(usage ? { usage } : {}),
});
const GOOD = JSON.stringify({ amount: 2000, status: 'SUCCESSFUL', platform: 'OPay', direction: 'Debit' });

test('constructor requires an API key', () => {
    assert.throws(() => new ReceiptExtractor({ groqApiKey: '' }), /API key is required/);
});

test('uses the default model when none is configured', async () => {
    const { ex, calls } = mockExtractor({}, completion(GOOD));
    const res = await ex.extractFromBase64(IMG);
    assert.equal(calls[0].model, DEFAULT_MODEL);
    assert.equal(res.model, DEFAULT_MODEL);
});

test('a blank model string falls back to the default', async () => {
    const { ex, calls } = mockExtractor({ model: '   ' }, completion(GOOD));
    await ex.extractFromBase64(IMG);
    assert.equal(calls[0].model, DEFAULT_MODEL);
});

test('a configured model is sent and reported back', async () => {
    const { ex, calls } = mockExtractor({ model: 'some/other-vision-model' }, completion(GOOD));
    const res = await ex.extractFromBase64(IMG);
    assert.equal(calls[0].model, 'some/other-vision-model');
    assert.equal(res.model, 'some/other-vision-model');
});

test('qwen models keep the reasoning options (behaviour unchanged for the default)', async () => {
    const { ex, calls } = mockExtractor({}, completion(GOOD));
    await ex.extractFromBase64(IMG);
    assert.equal(calls[0].reasoning_format, 'hidden');
    assert.equal(calls[0].reasoning_effort, 'none');
});

test('non-qwen models do not get reasoning options', async () => {
    const { ex, calls } = mockExtractor({ model: 'meta-llama/llama-4-scout-17b-16e-instruct' }, completion(GOOD));
    await ex.extractFromBase64(IMG);
    assert.equal('reasoning_format' in calls[0], false);
    assert.equal('reasoning_effort' in calls[0], false);
});

test('token usage is mapped to camelCase', async () => {
    const { ex } = mockExtractor({}, completion(GOOD, { prompt_tokens: 1200, completion_tokens: 80, total_tokens: 1280 }));
    const res = await ex.extractFromBase64(IMG);
    assert.deepEqual(res.usage, { promptTokens: 1200, completionTokens: 80, totalTokens: 1280 });
});

test('usage is undefined, not zeros, when the API omits it', async () => {
    const { ex } = mockExtractor({}, completion(GOOD));
    const res = await ex.extractFromBase64(IMG);
    assert.equal(res.usage, undefined);
});

test('a total is derived when the API omits total_tokens', async () => {
    const { ex } = mockExtractor({}, completion(GOOD, { prompt_tokens: 10, completion_tokens: 5 }));
    const res = await ex.extractFromBase64(IMG);
    assert.equal(res.usage.totalTokens, 15);
});

test('a parse failure still reports model and usage (the call was paid for)', async () => {
    const { ex } = mockExtractor({}, completion('not json at all', { prompt_tokens: 7, completion_tokens: 3, total_tokens: 10 }));
    const res = await ex.extractFromBase64(IMG);
    assert.equal(res.transaction, null);
    assert.match(res.error, /Failed to parse/);
    assert.equal(res.rawResponse, 'not json at all');
    assert.equal(res.model, DEFAULT_MODEL);
    assert.equal(res.usage.totalTokens, 10);
});

test('API failures throw (they are not parse failures)', async () => {
    const { ex } = mockExtractor({}, () => {
        throw new Error('429 rate limited');
    });
    await assert.rejects(ex.extractFromBase64(IMG), /429/);
});

test('empty content throws', async () => {
    const { ex } = mockExtractor({}, completion(''));
    await assert.rejects(ex.extractFromBase64(IMG), /No response content/);
});

test('existing parsing: enums lowercased, amount coerced to a number', async () => {
    const { ex } = mockExtractor({}, completion(JSON.stringify({ amount: '5000.50', fee: 'abc', status: 'FAILED', direction: 'CREDIT' })));
    const { transaction } = await ex.extractFromBase64(IMG);
    assert.equal(transaction.amount, 5000.5);
    assert.equal(transaction.fee, null); // NaN becomes null, never a misleading 0
    assert.equal(transaction.status, 'failed');
    assert.equal(transaction.direction, 'credit');
});

test('a data-URL prefix on the base64 input is stripped', async () => {
    const { ex, calls } = mockExtractor({}, completion(GOOD));
    await ex.extractFromBase64(`data:image/png;base64,${IMG}`, 'image/png');
    const url = calls[0].messages[0].content[1].image_url.url;
    assert.equal(url, `data:image/png;base64,${IMG}`);
});

test('createExtractor passes the model through', () => {
    const ex = createExtractor({ groqApiKey: 'test-key', model: 'x/y' });
    assert.equal(ex.model, 'x/y');
});
