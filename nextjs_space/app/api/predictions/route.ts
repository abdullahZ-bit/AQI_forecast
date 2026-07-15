export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const limit = parseInt(url.searchParams.get('limit') ?? '20')
    const stationName = url.searchParams.get('station') ?? undefined

    const where = stationName ? { stationName } : {}

    const predictions = await prisma.prediction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100),
    })

    return NextResponse.json({ predictions })
  } catch (err: any) {
    console.error('Fetch predictions error:', err?.message)
    return NextResponse.json({ predictions: [] })
  }
}
