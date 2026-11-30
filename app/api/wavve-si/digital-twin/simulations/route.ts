export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const twinId = req.nextUrl.searchParams.get('twinId')
    const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
    if (twinId) { params.push(twinId); where.push(`"twinId"=$${params.length}`) }
    const r = await pool.query(
      `SELECT m.*, t.name AS "twinName", sc.name AS "scenarioName"
       FROM "TwinSimulation" m
       LEFT JOIN "DigitalTwin" t ON t.id = m."twinId"
       LEFT JOIN "TwinScenario" sc ON sc.id = m."scenarioId"
       WHERE ${where.map(w => 'm.' + w).join(' AND ')}
       ORDER BY m."startedAt" DESC LIMIT 100`, params)
    return NextResponse.json({ simulations: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { twinId, scenarioId } = body || {}
    if (!twinId) return NextResponse.json({ error: 'twinId required' }, { status: 400 })
    const twin = await pool.query(`SELECT id FROM "DigitalTwin" WHERE id=$1 AND "organizationId"=$2`, [twinId, s.organizationId])
    if (twin.rows.length === 0) return NextResponse.json({ error: 'Twin not found' }, { status: 404 })

    let changes: any[] = []
    let costDeltaKes: number | null = null
    if (scenarioId) {
      const sc = await pool.query(`SELECT * FROM "TwinScenario" WHERE id=$1 AND "organizationId"=$2`, [scenarioId, s.organizationId])
      if (sc.rows.length === 0) return NextResponse.json({ error: 'Scenario not found' }, { status: 404 })
      changes = sc.rows[0].changes || []
      costDeltaKes = sc.rows[0].costDeltaKes
    }

    // Fetch latest reading per sensor for baseline
    const sensors = await pool.query(
      `SELECT s.id, s.name, s.unit,
        (SELECT r.value FROM "TwinReading" r WHERE r."sensorId" = s.id ORDER BY r."recordedAt" DESC LIMIT 1) AS "lastValue"
       FROM "TwinSensor" s WHERE s."twinId"=$1 AND s."organizationId"=$2`, [twinId, s.organizationId])

    const delta: any[] = []
    let baselineSum = 0, simulatedSum = 0
    for (const sen of sensors.rows) {
      const baseline = sen.lastValue == null ? null : Number(sen.lastValue)
      if (baseline === null) continue
      baselineSum += baseline
      const change = (changes as any[]).find(c => c.sensorId === sen.id)
      let simulated = baseline
      if (change) {
        if (change.absolute !== undefined) simulated = Number(change.absolute)
        else if (change.multiplier !== undefined) simulated = baseline * Number(change.multiplier)
        else if (change.offset !== undefined) simulated = baseline + Number(change.offset)
      }
      simulatedSum += simulated
      delta.push({ sensorId: sen.id, sensorName: sen.name, unit: sen.unit, baseline, simulated, change: simulated - baseline, pct: baseline ? ((simulated - baseline) / baseline) * 100 : 0 })
    }

    const simId = require('crypto').randomUUID()
    const summary = {
      sensorCount: delta.length,
      baselineSum: +baselineSum.toFixed(3),
      simulatedSum: +simulatedSum.toFixed(3),
      overallDeltaPct: baselineSum ? +(((simulatedSum - baselineSum) / baselineSum) * 100).toFixed(3) : 0,
      runBy: s.name || s.email,
    }
    await pool.query(
      `INSERT INTO "TwinSimulation"
       (id,"organizationId","twinId","scenarioId",status,summary,delta,"costDeltaKes","runBy","startedAt","completedAt")
       VALUES ($1,$2,$3,$4,'COMPLETED',$5::jsonb,$6::jsonb,$7,$8,NOW(),NOW())`,
      [simId, s.organizationId, twinId, scenarioId || null,
       JSON.stringify(summary), JSON.stringify(delta), costDeltaKes, s.userId])

    const out = await pool.query(`SELECT * FROM "TwinSimulation" WHERE id=$1`, [simId])
    return NextResponse.json({ simulation: out.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[sim POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}