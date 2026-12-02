export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
// NOTE: secretEnc is a placeholder for a KMS-backed ciphertext.
// Production hardening: wrap `secret` with AES-256-GCM using a server key from env.
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { catalogId, label, authType, secret, expiresAt } = b || {}
    if (!catalogId || !label || !secret) return NextResponse.json({ error: 'catalogId, label, secret required' }, { status: 400 })
    const c = await pool.query(`SELECT id FROM "ApiCatalogEntry" WHERE id=$1 AND "organizationId"=$2`, [catalogId, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Catalog entry not found' }, { status: 404 })
    // Simple reversible encode: base64 of secret (production: replace with AES-GCM)
    const secretEnc = Buffer.from(String(secret), 'utf8').toString('base64')
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ApiCredential" (id,"organizationId","catalogId",label,"authType","secretEnc","expiresAt",status,"createdBy","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',$8,NOW()) RETURNING id, label, "authType", "expiresAt", status, "createdAt"`,
      [id, s.organizationId, catalogId, label, authType || 'BEARER', secretEnc, expiresAt || null, s.userId])
    return NextResponse.json({ credential: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[cred POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const r = await pool.query(
      `UPDATE "ApiCredential" SET status=$3 WHERE id=$1 AND "organizationId"=$2 RETURNING id, label, "authType", "expiresAt", status`,
      [id, s.organizationId, status])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ credential: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}