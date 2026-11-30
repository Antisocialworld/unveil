import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = () => NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
