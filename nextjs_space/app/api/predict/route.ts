export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server'
import { predict, getAqiCategory, getTemporalFeatures } from '@/lib/xgboost-inference'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { o3Mean, coMean, so2Mean, no2Mean, stationCode, stationName, forecastDate } = body ?? {}

    if (o3Mean === undefined || coMean === undefined || so2Mean === undefined || no2Mean === undefined) {
      return NextResponse.json({ error: 'All pollutant values are required' }, { status: 400 })
    }
    if (stationCode === undefined || stationCode === null) {
      return NextResponse.json({ error: 'Station selection is required' }, { status: 400 })
    }
    if (!forecastDate) {
      return NextResponse.json({ error: 'Forecast date is required' }, { status: 400 })
    }

    const temporal = getTemporalFeatures(forecastDate)

    const predictedAqi = predict({
      o3Mean: parseFloat(o3Mean) || 0,
      coMean: parseFloat(coMean) || 0,
      so2Mean: parseFloat(so2Mean) || 0,
      no2Mean: parseFloat(no2Mean) || 0,
      ...temporal,
      stationCategoryCode: parseInt(stationCode),
    })

    const category = getAqiCategory(predictedAqi)

    // Save to database
    try {
      await prisma.prediction.create({
        data: {
          o3Mean: parseFloat(o3Mean) || 0,
          coMean: parseFloat(coMean) || 0,
          so2Mean: parseFloat(so2Mean) || 0,
          no2Mean: parseFloat(no2Mean) || 0,
          stationId: parseInt(stationCode),
          stationName: stationName ?? '',
          forecastDate: new Date(forecastDate + 'T00:00:00Z'),
          predictedAqi,
          aqiCategory: category.label,
        },
      })
    } catch (dbErr: any) {
      console.error('DB save error:', dbErr?.message)
    }

    return NextResponse.json({
      predictedAqi,
      category: category.label,
      color: category.color,
      bgColor: category.bgColor,
      textColor: category.textColor,
      temporal,
    })
  } catch (err: any) {
    console.error('Prediction error:', err?.message)
    return NextResponse.json({ error: 'Prediction failed: ' + (err?.message ?? 'Unknown error') }, { status: 500 })
  }
}
