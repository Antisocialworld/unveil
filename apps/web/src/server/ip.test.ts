import { describe, expect, it } from 'vitest';
import { deviceTypeFromUserAgent, shortenIp } from './ip';

describe('address reduction', () => {
  it('zeroes the last IPv4 part', () => {
    expect(shortenIp('192.0.2.128')).toBe('192.0.2.0');
  });

  it('keeps the first 48 IPv6 bits', () => {
    expect(shortenIp('2001:db8:abcd:12::1')).toBe('2001:db8:abcd::');
  });

  it('does not report a missing address', () => {
    expect(shortenIp(null)).toBe('unknown');
  });

  it('maps a device class without keeping the full user agent', () => {
    expect(deviceTypeFromUserAgent('mobile example')).toBe('phone');
    expect(deviceTypeFromUserAgent(null)).toBe('unknown');
  });
});
