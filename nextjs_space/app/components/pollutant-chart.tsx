'use client'

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts'

interface PollutantData {
  name: string
  value: number
  unit: string
  color: string
  icon: any
}

export default function PollutantChart({ data }: { data: PollutantData[] }) {
  const safeData = (data ?? []).map((d: any) => ({
    name: d?.name ?? '',
    value: d?.value ?? 0,
    unit: d?.unit ?? '',
    color: d?.color ?? '#ccc',
  }))

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={safeData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
          <XAxis
            dataKey="name"
            tickLine={false}
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
          />
          <YAxis
            tickLine={false}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            axisLine={false}
            width={50}
            label={{ value: 'Concentration', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: 11, fill: '#94a3b8' } }}
          />
          <Tooltip
            contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: 11 }}
            formatter={(value: any, name: any, props: any) => [
              `${(value as number)?.toFixed?.(4) ?? '0'} ${props?.payload?.unit ?? ''}`,
              props?.payload?.name ?? ''
            ]}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={50}>
            {safeData.map((entry: any, index: number) => (
              <Cell key={`cell-${index}`} fill={entry?.color ?? '#ccc'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
