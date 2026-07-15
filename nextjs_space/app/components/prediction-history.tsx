'use client'

import { motion } from 'framer-motion'
import { MapPin, Calendar } from 'lucide-react'

interface HistoryItem {
  id: string
  o3Mean: number
  coMean: number
  so2Mean: number
  no2Mean: number
  stationName: string
  forecastDate: string
  predictedAqi: number
  aqiCategory: string
  createdAt: string
}

function getAqiBgColor(aqi: number): string {
  if (aqi <= 50) return 'bg-green-100 text-green-800'
  if (aqi <= 100) return 'bg-yellow-100 text-yellow-800'
  if (aqi <= 150) return 'bg-orange-100 text-orange-800'
  if (aqi <= 200) return 'bg-red-100 text-red-800'
  if (aqi <= 300) return 'bg-purple-100 text-purple-800'
  return 'bg-rose-100 text-rose-900'
}

export default function PredictionHistory({ data }: { data: HistoryItem[] }) {
  const safeData = data ?? []

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100">
            <th className="text-left py-2 px-3 text-xs font-medium text-slate-500">Station</th>
            <th className="text-left py-2 px-3 text-xs font-medium text-slate-500">Date</th>
            <th className="text-center py-2 px-3 text-xs font-medium text-slate-500">O₃</th>
            <th className="text-center py-2 px-3 text-xs font-medium text-slate-500">CO</th>
            <th className="text-center py-2 px-3 text-xs font-medium text-slate-500">SO₂</th>
            <th className="text-center py-2 px-3 text-xs font-medium text-slate-500">NO₂</th>
            <th className="text-center py-2 px-3 text-xs font-medium text-slate-500">AQI</th>
            <th className="text-center py-2 px-3 text-xs font-medium text-slate-500">Category</th>
          </tr>
        </thead>
        <tbody>
          {safeData.slice(0, 15).map((item: HistoryItem, i: number) => {
            const parts = (item?.stationName ?? '').split('|')
            const city = parts?.[1] ?? 'Unknown'
            const state = parts?.[2] ?? ''
            const fDate = item?.forecastDate ? new Date(item.forecastDate) : null
            const dateStr = fDate
              ? `${(fDate.getUTCMonth?.() ?? 0) + 1}/${fDate.getUTCDate?.() ?? 1}/${fDate.getUTCFullYear?.() ?? 2024}`
              : 'N/A'

            return (
              <motion.tr
                key={item?.id ?? i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="border-b border-slate-50 hover:bg-sky-50/50 transition"
              >
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="truncate max-w-[150px]" title={item?.stationName ?? ''}>
                      {city}{state ? `, ${state}` : ''}
                    </span>
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {dateStr}
                  </div>
                </td>
                <td className="py-2.5 px-3 text-center font-mono text-xs">{item?.o3Mean?.toFixed?.(4) ?? '0'}</td>
                <td className="py-2.5 px-3 text-center font-mono text-xs">{item?.coMean?.toFixed?.(3) ?? '0'}</td>
                <td className="py-2.5 px-3 text-center font-mono text-xs">{item?.so2Mean?.toFixed?.(2) ?? '0'}</td>
                <td className="py-2.5 px-3 text-center font-mono text-xs">{item?.no2Mean?.toFixed?.(2) ?? '0'}</td>
                <td className="py-2.5 px-3 text-center">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${getAqiBgColor(item?.predictedAqi ?? 0)}`}>
                    {item?.predictedAqi?.toFixed?.(1) ?? '0'}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-center text-xs text-slate-500">{item?.aqiCategory ?? ''}</td>
              </motion.tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
