'use client'

import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, Area, AreaChart } from 'recharts'

interface TrendData {
  predictedAqi: number
  forecastDate: string
  createdAt: string
  stationName: string
}

export default function TrendChart({ data }: { data: TrendData[] }) {
  const safeData = [...(data ?? [])]
    .reverse()
    .map((d: any, i: number) => {
      const date = d?.forecastDate ? new Date(d.forecastDate) : null
      return {
        index: i + 1,
        aqi: d?.predictedAqi ?? 0,
        date: date
          ? `${(date.getUTCMonth?.() ?? 0) + 1}/${date.getUTCDate?.() ?? 1}`
          : `#${i + 1}`,
        station: (d?.stationName ?? '').split('|')?.[1] ?? 'Unknown',
      }
    })

  const getColor = (val: number) => {
    if (val <= 50) return '#22c55e'
    if (val <= 100) return '#eab308'
    if (val <= 150) return '#f97316'
    if (val <= 200) return '#ef4444'
    return '#a855f7'
  }

  const latestAqi = safeData?.[safeData.length - 1]?.aqi ?? 0
  const lineColor = getColor(latestAqi)

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={safeData} margin={{ top: 10, right: 20, left: 0, bottom: 15 }}>
          <defs>
            <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={lineColor} stopOpacity={0.3} />
              <stop offset="95%" stopColor={lineColor} stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            tickLine={false}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            axisLine={false}
            label={{ value: 'Forecast Date', position: 'insideBottom', offset: -10, style: { textAnchor: 'middle', fontSize: 11, fill: '#94a3b8' } }}
          />
          <YAxis
            tickLine={false}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            axisLine={false}
            domain={[0, 'auto']}
            label={{ value: 'AQI', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: 11, fill: '#94a3b8' } }}
          />
          <Tooltip
            contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: 11 }}
          />
          <ReferenceLine y={50} stroke="#22c55e" strokeDasharray="3 3" strokeOpacity={0.5} />
          <ReferenceLine y={100} stroke="#eab308" strokeDasharray="3 3" strokeOpacity={0.5} />
          <ReferenceLine y={150} stroke="#f97316" strokeDasharray="3 3" strokeOpacity={0.3} />
          <Area
            type="monotone"
            dataKey="aqi"
            stroke={lineColor}
            strokeWidth={2.5}
            fill="url(#aqiGradient)"
            dot={{ fill: lineColor, strokeWidth: 0, r: 4 }}
            activeDot={{ r: 6, stroke: lineColor, strokeWidth: 2, fill: 'white' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
