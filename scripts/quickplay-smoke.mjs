import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? process.env.API_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.PUBLISHABLE_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SERVICE_ROLE_KEY;
const appUrl = process.env.ONLINE_TEST_BASE_URL ?? 'http://127.0.0.1:3000';

if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
  throw new Error('Set Supabase URL, publishable key and service role before running the online smoke test');
}

function makeClient() {
  return createClient(supabaseUrl, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function createGuest(client) {
  const { data, error } = await client.auth.signInAnonymously();
  assert.ifError(error);
  assert(data.session);
  return data.session;
}

async function request(path, session, init = {}) {
  const response = await fetch(`${appUrl}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${session.access_token}`, ...init.headers },
  });
  const body = response.status === 204 ? null : await response.json();
  return { response, body };
}

async function successfulRequest(path, session, init = {}) {
  const result = await request(path, session, init);
  assert(result.response.ok, `${result.response.status}:${JSON.stringify(result.body)}`);
  return result.body;
}

const playerAClient = makeClient();
const playerBClient = makeClient();
const outsiderClient = makeClient();
const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
const { error: queueCleanupError } = await adminClient.from('quickplay_queue').delete().gte('enqueued_at', '1970-01-01T00:00:00Z');
assert.ifError(queueCleanupError);
const [playerA, playerB, outsider] = await Promise.all([
  createGuest(playerAClient),
  createGuest(playerBClient),
  createGuest(outsiderClient),
]);

const directRead = await outsiderClient.from('matches').select('id');
assert(directRead.error, 'Canonical match tables must not be readable by clients');

const waiting = await successfulRequest('/api/quickplay', playerA, { method: 'POST', body: JSON.stringify({ nickname: 'Smoke A' }) });
assert.deepEqual(waiting, { status: 'waiting', matchId: null });
const paired = await successfulRequest('/api/quickplay', playerB, { method: 'POST', body: JSON.stringify({ nickname: 'Smoke B' }) });
assert.equal(paired.status, 'matched');
assert(paired.matchId);
assert.equal((await successfulRequest('/api/quickplay', playerA, { method: 'POST', body: JSON.stringify({ nickname: 'Smoke A' }) })).matchId, paired.matchId);

let viewA = await successfulRequest(`/api/matches/${paired.matchId}`, playerA);
let viewB = await successfulRequest(`/api/matches/${paired.matchId}`, playerB);
assert.equal(viewA.private.hand.length, 4);
assert.equal(viewB.private.hand.length, 4);
assert.deepEqual(viewA.public, viewB.public);

for (const view of [viewA, viewB]) {
  const serialized = JSON.stringify(view);
  for (const forbidden of ['enemyHand', 'enemySelectedCard', 'futureDraw', '"state"']) assert(!serialized.includes(forbidden));
}

assert.equal((await request(`/api/matches/${paired.matchId}`, outsider)).response.status, 403);
const invalidCard = await request(`/api/matches/${paired.matchId}/select`, playerA, {
  method: 'POST',
  body: JSON.stringify({ cardId: 'not-a-card', expectedStateVersion: 1, idempotencyKey: crypto.randomUUID() }),
});
assert.equal(invalidCard.response.status, 422);

const receivedA = [];
const receivedB = [];
const channelA = playerAClient.channel(`player:${playerA.user.id}`, { config: { private: true } }).on('broadcast', { event: '*' }, (event) => receivedA.push(event));
const channelB = playerBClient.channel(`player:${playerB.user.id}`, { config: { private: true } }).on('broadcast', { event: '*' }, (event) => receivedB.push(event));
const subscribe = (channel) => new Promise((resolve, reject) => channel.subscribe((status) => {
  if (status === 'SUBSCRIBED') resolve();
  if (status === 'CHANNEL_ERROR') reject(new Error('Private Realtime subscription failed'));
}));
await Promise.all([subscribe(channelA), subscribe(channelB)]);

const cardA = viewA.private.hand[0];
const idempotencyKey = crypto.randomUUID();
const selectionA = { cardId: cardA, expectedStateVersion: 1, idempotencyKey };
viewA = await successfulRequest(`/api/matches/${paired.matchId}/select`, playerA, { method: 'POST', body: JSON.stringify(selectionA) });
assert.equal(viewA.private.selectedCardId, cardA);
assert.equal(viewA.public.players.find((player) => player.playerId === playerB.user.id).hasSelected, false);
assert.equal((await successfulRequest(`/api/matches/${paired.matchId}/select`, playerA, { method: 'POST', body: JSON.stringify(selectionA) })).private.selectedCardId, cardA);
assert.equal((await request(`/api/matches/${paired.matchId}/select`, playerA, {
  method: 'POST',
  body: JSON.stringify({ ...selectionA, idempotencyKey: crypto.randomUUID() }),
})).response.status, 409);

viewB = await successfulRequest(`/api/matches/${paired.matchId}/select`, playerB, {
  method: 'POST',
  body: JSON.stringify({ cardId: viewB.private.hand[0], expectedStateVersion: 1, idempotencyKey: crypto.randomUUID() }),
});
assert.equal(viewB.public.stateVersion, 2);
assert.equal(viewB.public.history.length, 1);
await new Promise((resolve) => setTimeout(resolve, 750));
viewA = await successfulRequest(`/api/matches/${paired.matchId}`, playerA);
assert.deepEqual(viewA.public, viewB.public);
assert(receivedA.some((event) => ['round_resolved', 'match_finished'].includes(event.event)));
assert(receivedB.some((event) => ['round_resolved', 'match_finished'].includes(event.event)));

await Promise.all([playerAClient.removeChannel(channelA), playerBClient.removeChannel(channelB)]);
console.log(`Quickplay smoke passed: version ${viewA.public.stateVersion}, rounds ${viewA.public.history.length}`);
