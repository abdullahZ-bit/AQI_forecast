'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

interface AqiGaugeProps {
  aqi: number
  category: string
  color: string
}

export default function AqiGauge({ aqi, category, color }: AqiGaugeProps) {
  const [displayAqi, setDisplayAqi] = useState(0)

  // Count-up animation
  useEffect(() => {
    const target = aqi ?? 0
    const duration = 1500
    const steps = 60
    const increment = target / steps
    let current = 0
    let step = 0

    const timer = setInterval(() => {
      step++
      current = Math.min(target, increment * step)
      setDisplayAqi(Math.round(current * 100) / 100)
      if (step >= steps) clearInterval(timer)
    }, duration / steps)

    return () => clearInterval(timer)
  }, [aqi])

  // Gauge arc calculation
  const maxAqi = 500
  const percentage = Math.min((aqi ?? 0) / maxAqi, 1)
  const radius = 80
  const circumference = Math.PI * radius
  const offset = circumference * (1 - percentage)

  const getGradientColors = () => {
    if ((aqi ?? 0) <= 50) return ['#22c55e', '#4ade80']
    if ((aqi ?? 0) <= 100) return ['#eab308', '#facc15']
    if ((aqi ?? 0) <= 150) return ['#f97316', '#fb923c']
    if ((aqi ?? 0) <= 200) return ['#ef4444', '#f87171']
    if ((aqi ?? 0) <= 300) return ['#a855f7', '#c084fc']
    return ['#be123c', '#f43f5e']
  }

  const [c1, c2] = getGradientColors()

  return (
    <div className="flex flex-col items-center justify-center py-4">
      <div className="relative w-48 h-28">
        <svg viewBox="0 0 200 110" className="w-full h-full">
          <defs>
            <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={c1} />
              <stop offset="100%" stopColor={c2} />
            </linearGradient>
          </defs>
          {/* Background arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Value arc */}
          <motion.path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="url(#gaugeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
          />
        </svg>
        {/* Center value */}
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <span className="font-mono text-4xl font-bold" style={{ color: color ?? '#333' }}>
            {displayAqi?.toFixed?.(1) ?? '0.0'}
          </span>
        </div>
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-3 px-4 py-1.5 rounded-full text-sm font-semibold"
        style={{ backgroundColor: color ? color + '20' : '#f0f0f0', color: color ?? '#333' }}
      >
        {category ?? 'Unknown'}
      </motion.div>
    </div>
  )
}
