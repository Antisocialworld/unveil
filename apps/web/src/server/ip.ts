const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

const shortenIpv4 = (value: string): string | null => {
  const match = ipv4.exec(value);
  if (!match) return null;
  return `${match[1]}.${match[2]}.${match[3]}.0`;
};

const expandIpv6 = (value: string): string[] | null => {
  const body = value.replace(/^\[|\]$/g, '').split('%')[0];
  const halves = body.split('::');
  if (halves.length > 2) return null;

  const left = halves[0] === '' ? [] : halves[0].split(':');
  const right = halves[1] === undefined || halves[1] === '' ? [] : halves[1].split(':');
  const groups = halves.length === 1 ? [...left] : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right];
  if (groups.length !== 8 || groups.some((group) => !/^[0-9a-f]{1,4}$/i.test(group))) return null;
  return groups;
};

export const shortenIp = (header: string | null): string => {
  const first = header?.split(',')[0]?.trim();
  if (!first) return 'unknown';

  const direct = shortenIpv4(first);
  if (direct) return direct;

  const embedded = ipv4.exec(first.slice(first.lastIndexOf(':') + 1));
  if (embedded && first.includes(':')) {
    const high = (Number(embedded[1]) * 256 + Number(embedded[2])).toString(16).padStart(4, '0');
    const low = (Number(embedded[3]) * 256 + Number(embedded[4])).toString(16).padStart(4, '0');
    const head = first.slice(0, first.lastIndexOf(':') + 1);
    const groups = expandIpv6(`${head}${high}:${low}`);
    return groups ? `${groups.slice(0, 3).join(':')}::` : 'unknown';
  }

  const groups = expandIpv6(first);
  return groups ? `${groups.slice(0, 3).join(':')}::` : 'unknown';
};

export const deviceTypeFromUserAgent = (header: string | null): string => {
  if (!header) return 'unknown';
  if (/tablet|ipad/i.test(header)) return 'tablet';
  if (/mobile|iphone|android/i.test(header)) return 'phone';
  return 'desktop';
};
