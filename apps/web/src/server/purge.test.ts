import { describe, expect, it } from 'vitest';
import { purgeExpired } from './purge';

describe('purgeExpired', () => {
  it('deletes records older than retention, expired tombstones and old rate limits', async () => {
    const calls: Row[] = [];
    type Row = Record<string, unknown>;
    const fake = {
      $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
      checkRecord: {
        deleteMany: async (args: Row) => {
          calls.push({ model: 'checkRecord', args });
          return { count: 2 };
        },
      },
      deletedAccount: {
        deleteMany: async (args: Row) => {
          calls.push({ model: 'deletedAccount', args });
          return { count: 1 };
        },
      },
      securityLog: {
        deleteMany: async (args: Row) => {
          calls.push({ model: 'securityLog', args });
          return { count: 3 };
        },
      },
      rateLimit: {
        deleteMany: async (args: Row) => {
          calls.push({ model: 'rateLimit', args });
          return { count: 4 };
        },
      },
      checkCache: {
        deleteMany: async (args: Row) => {
          calls.push({ model: 'checkCache', args });
          return { count: 6 };
        },
      },
      packData: {
        deleteMany: async (args: Row) => {
          calls.push({ model: 'packData', args });
          return { count: 5 };
        },
      },
    };

    const result = await purgeExpired(new Date('2027-11-30T00:00:00.000Z'), fake as never);

    expect(result).toEqual({ checkRecords: 2, deletedAccounts: 1, securityLogs: 3, rateLimits: 4, checkCache: 6, packData: 5 });
    expect(calls.map((call) => call.model)).toEqual(['checkRecord', 'deletedAccount', 'securityLog', 'rateLimit', 'checkCache', 'packData']);
    expect(calls[0]?.args).toEqual({ where: { checkedAt: { lt: new Date('2027-09-01T00:00:00.000Z') } } });
  });
});
