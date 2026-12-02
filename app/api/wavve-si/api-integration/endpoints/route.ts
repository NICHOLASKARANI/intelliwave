export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { catalogId, method, path, description, rateLimitRpm, costKesPerCall } = b || {}
    if (!catalogId || !path) return NextResponse.json({ error: 'catalogId and path required' }, { status: 400 })
    const c = await pool.query(`SELECT id FROM "ApiCatalogEntry" WHERE id=$1 AND "organizationId"=$2`, [catalogId, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Catalog entry not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ApiEndpoint" (id,"organizationId","catalogId",method,path,description,"rateLimitRpm","costKesPerCall",status,"createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',NOW()) RETURNING *`,
      [id, s.organizationId, catalogId, method || 'GET', path, description || null, rateLimitRpm ?? 60, costKesPerCall ?? null])
    return NextResponse.json({ endpoint: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}