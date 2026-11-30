import { describe, expect, it } from 'vitest';
import { deleteAccountForUser } from './delete-account';

type Row = Record<string, unknown>;

const createFakePrisma = (state: {
  users: Row[];
  sessions: Row[];
  resets: Row[];
  history: Row[];
  rateLimits: Row[];
  tombstones: Row[];
}) => ({
  rateLimit: {
    deleteMany: async ({ where }: { where: { key: { in: string[] } } }) => {
      const before = state.rateLimits.length;
      state.rateLimits = state.rateLimits.filter((row) => !where.key.in.includes(String(row.key)));
      return { count: before - state.rateLimits.length };
    },
  },
  deletedAccount: {
    create: async ({ data }: { data: Row }) => {
      state.tombstones.push({ id: 'tomb-1', ...data });
      return state.tombstones[state.tombstones.length - 1];
    },
  },
  user: {
    delete: async ({ where }: { where: { id: string } }) => {
      const index = state.users.findIndex((row) => row.id === where.id);
      if (index < 0) throw new Error('missing user');
      const [user] = state.users.splice(index, 1);
      state.sessions = state.sessions.filter((row) => row.userId !== where.id);
      state.resets = state.resets.filter((row) => row.userId !== where.id);
      state.history = state.history.filter((row) => row.userId !== where.id);
      return user;
    },
  },
  $transaction: async (fn: (tx: unknown) => Promise<void>) => fn(createFakePrisma(state)),
});

describe('deleteAccountForUser', () => {
  it('removes user-owned data and creates a tombstone without email', async () => {
    const now = new Date('2026-11-30T00:00:00.000Z');
    const state = {
      users: [{ id: 'user-1', email: 'person@example.test' }],
      sessions: [{ id: 's1', userId: 'user-1' }],
      resets: [{ id: 'r1', userId: 'user-1' }],
      history: [{ id: 'h1', userId: 'user-1' }],
      rateLimits: [
        { key: 'reset:account:person@example.test' },
        { key: 'login:account:person@example.test' },
        { key: 'login:ip:127.0.0.1' },
      ],
      tombstones: [] as Row[],
    };
    const fake = createFakePrisma(state);
    await deleteAccountForUser({ userId: 'user-1', email: 'person@example.test', now, prismaClient: fake as never });

    expect(state.users).toHaveLength(0);
    expect(state.sessions).toHaveLength(0);
    expect(state.resets).toHaveLength(0);
    expect(state.history).toHaveLength(0);
    expect(state.rateLimits.map((row) => row.key)).toEqual(['login:ip:127.0.0.1']);
    expect(state.tombstones).toHaveLength(1);
    expect(state.tombstones[0]).toMatchObject({
      formerUserId: 'user-1',
      deletedAt: now,
    });
    expect(JSON.stringify(state.tombstones[0])).not.toContain('person@example.test');
  });
});
