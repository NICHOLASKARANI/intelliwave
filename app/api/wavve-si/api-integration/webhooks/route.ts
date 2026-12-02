export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(
    `SELECT w.*, (SELECT COUNT(*)::int FROM "WebhookDelivery" d WHERE d."subscriptionId"=w.id AND d.status='FAILED') AS "failedDeliveries"
     FROM "WebhookSubscription" w WHERE w."organizationId"=$1 ORDER BY w."createdAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ subscriptions: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { name, targetUrl, events, secret } = b || {}
    if (!name || !targetUrl) return NextResponse.json({ error: 'name and targetUrl required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "WebhookSubscription" (id,"organizationId",name,"targetUrl",secret,events,status,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6::text[],'ACTIVE',$7,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, name, targetUrl, secret || null, Array.isArray(events) ? events : [], s.userId])
    return NextResponse.json({ subscription: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[wh POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const r = await pool.query(
      `UPDATE "WebhookSubscription" SET status=$3, "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2 RETURNING *`,
      [id, s.organizationId, status])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ subscription: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}