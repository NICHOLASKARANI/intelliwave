export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const catalogId = req.nextUrl.searchParams.get('catalogId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (catalogId) { params.push(catalogId); where.push(`"catalogId"=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "ApiCallLog" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ calls: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { catalogId, endpointId, method, path, statusCode, durationMs, costKes, errorMessage } = b || {}
    if (!catalogId || !method || !path) return NextResponse.json({ error: 'catalogId, method, path required' }, { status: 400 })
    const c = await pool.query(`SELECT id FROM "ApiCatalogEntry" WHERE id=$1 AND "organizationId"=$2`, [catalogId, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Catalog entry not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ApiCallLog" (id,"organizationId","catalogId","endpointId",method,path,"statusCode","durationMs","costKes","errorMessage","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW()) RETURNING *`,
      [id, s.organizationId, catalogId, endpointId || null, method, path, statusCode ?? null, durationMs ?? null, costKes ?? null, errorMessage || null])
    return NextResponse.json({ call: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}