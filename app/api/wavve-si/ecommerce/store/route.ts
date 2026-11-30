export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(`SELECT * FROM "ecom_store" WHERE "organizationId" = $1 LIMIT 1`, [session.organizationId])
    return NextResponse.json({ store: res.rows[0] || null })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { name, slug, logo, banner, description, currency, taxPercent, deliveryFee, freeDeliveryAbove, paymentMethods, isActive } = b || {}
    if (!name || !slug) return NextResponse.json({ error: 'name and slug required' }, { status: 400 })
    const existing = await pool.query(`SELECT id FROM "ecom_store" WHERE "organizationId" = $1`, [session.organizationId])
    if (existing.rows.length) {
      await pool.query(
        `UPDATE "ecom_store" SET name=$1, slug=$2, logo=$3, banner=$4, description=$5, currency=$6,
          "taxPercent"=$7, "deliveryFee"=$8, "freeDeliveryAbove"=$9, "paymentMethods"=$10, "isActive"=$11, "updatedAt"=NOW()
         WHERE "organizationId"=$12`,
        [name, slug, logo||null, banner||null, description||null, currency||'KES',
         Number(taxPercent)||0, Number(deliveryFee)||0, freeDeliveryAbove!=null?Number(freeDeliveryAbove):null,
         paymentMethods||null, isActive!==false, session.organizationId])
    } else {
      await pool.query(
        `INSERT INTO "ecom_store"
         (id, "organizationId", name, slug, logo, banner, description, currency, "taxPercent",
          "deliveryFee", "freeDeliveryAbove", "paymentMethods", "isActive", "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW(),NOW())`,
        [require('crypto').randomUUID(), session.organizationId, name, slug, logo||null, banner||null,
         description||null, currency||'KES', Number(taxPercent)||0, Number(deliveryFee)||0,
         freeDeliveryAbove!=null?Number(freeDeliveryAbove):null, paymentMethods||null, isActive!==false])
    }
    const res = await pool.query(`SELECT * FROM "ecom_store" WHERE "organizationId" = $1 LIMIT 1`, [session.organizationId])
    return NextResponse.json({ store: res.rows[0] })
  } catch (e: any) {
    console.error('[store POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}