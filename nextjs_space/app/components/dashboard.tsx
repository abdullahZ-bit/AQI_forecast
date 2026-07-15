'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Wind, Droplets, CloudSun, Factory, MapPin, Calendar, Activity, TrendingUp, BarChart3, Gauge, History, Search, X, ChevronDown, AlertTriangle, Loader2, Info } from 'lucide-react'
import pakistanCities from '@/data/pakistan-cities.json'
import { DEFAULT_STATION_CODE, getPm25SubIndex, getPm10SubIndex } from '@/lib/pm-utils'
import AqiGauge from './aqi-gauge'
import PollutantChart from './pollutant-chart'
import TrendChart from './trend-chart'
import PredictionHistory from './prediction-history'

interface PredictionResult {
  predictedAqi: number
  category: string
  color: string
  bgColor: string
  textColor: string
  temporal: any
}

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

export default function Dashboard() {
  const [o3, setO3] = useState('0.03')
  const [co, setCo] = useState('0.5')
  const [so2, setSo2] = useState('3.0')
  const [no2, setNo2] = useState('15.0')
  const [pm25, setPm25] = useState('')
  const [pm10, setPm10] = useState('')
  const [selectedCity, setSelectedCity] = useState<string | null>(null)
  const [citySearch, setCitySearch] = useState('')
  const [showCityDropdown, setShowCityDropdown] = useState(false)
  const [forecastDate, setForecastDate] = useState('')
  const [prediction, setPrediction] = useState<PredictionResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<HistoryItem[]>([])
  const cityDropdownRef = useRef<HTMLDivElement>(null)

  // Set default date to tomorrow
  useEffect(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    setForecastDate(tomorrow.toISOString().split('T')[0])
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (cityDropdownRef?.current && !cityDropdownRef.current.contains(e.target as Node)) {
        setShowCityDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/predictions?limit=30')
      const data = await res?.json()
      setHistory(data?.predictions ?? [])
    } catch {
      // silent
    }
  }, [])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const filteredCities = (pakistanCities ?? []).filter((c: any) => {
    const search = citySearch?.toLowerCase() ?? ''
    if (!search) return true
    return (c?.name?.toLowerCase()?.includes(search) ||
            c?.province?.toLowerCase()?.includes(search))
  })

  const selectedCityData = selectedCity !== null
    ? (pakistanCities ?? []).find((c: any) => c?.value === selectedCity)
    : null

  const handlePredict = async () => {
    if (selectedCity === null) {
      setError('Please select a city')
      return
    }
    if (!forecastDate) {
      setError('Please select a forecast date')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          o3Mean: parseFloat(o3) || 0,
          coMean: parseFloat(co) || 0,
          so2Mean: parseFloat(so2) || 0,
          no2Mean: parseFloat(no2) || 0,
          // The model was never trained on any Pakistani station, so we send a
          // fixed valid station code and keep the real city name only for
          // display/history — see lib/pm-utils.ts for why.
          stationCode: DEFAULT_STATION_CODE,
          stationName: selectedCityData?.name ?? '',
          forecastDate,
        }),
      })

      const data = await res?.json()
      if (!res?.ok) {
        setError(data?.error ?? 'Prediction failed')
      } else {
        setPrediction(data)
        fetchHistory()
      }
    } catch (err: any) {
      setError('Network error: ' + (err?.message ?? 'Unknown'))
    } finally {
      setLoading(false)
    }
  }

  const pollutantData = [
    { name: 'O₃', value: parseFloat(o3) || 0, unit: 'ppm', color: '#60B5FF', icon: CloudSun },
    { name: 'CO', value: parseFloat(co) || 0, unit: 'ppm', color: '#FF9149', icon: Factory },
    { name: 'SO₂', value: parseFloat(so2) || 0, unit: 'ppb', color: '#FF9898', icon: Droplets },
    { name: 'NO₂', value: parseFloat(no2) || 0, unit: 'ppb', color: '#80D8C3', icon: Wind },
  ]

  const pm25Value = parseFloat(pm25) || 0
  const pm10Value = parseFloat(pm10) || 0
  const pm25Index = getPm25SubIndex(pm25Value)
  const pm10Index = getPm10SubIndex(pm10Value)

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-cyan-50">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-sky-100">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 flex items-center justify-center">
              <Wind className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-slate-800">AQI Forecast</h1>
              <p className="text-xs text-slate-500">ML-Powered Air Quality Predictions</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
              <Activity className="w-3.5 h-3.5" />
              <span>{pakistanCities?.length ?? 0} PK Cities</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 text-sky-700 text-xs font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>1000 Trees</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-4"
        >
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-800">
            Air Quality Index <span className="text-sky-500">Forecasting</span>
          </h2>
          <p className="text-slate-500 mt-1 text-sm max-w-xl mx-auto">
            Enter pollutant readings, pick your city, and get an instant AQI prediction powered by an ensemble of 1,000 gradient-boosted trees.
          </p>
        </motion.div>

        {/* Input Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pollutant Inputs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-md"
          >
            <h3 className="font-display font-semibold text-slate-700 mb-1 flex items-center gap-2">
              <Droplets className="w-5 h-5 text-sky-500" />
              Pollutant Readings
            </h3>
            <p className="text-xs text-slate-400 mb-4 flex items-start gap-1">
              <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              Enter your current O₃, CO, SO₂ and NO₂ readings — the model was trained on daily mean values, so single-point readings closest to a daily average will be most accurate.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'O₃', value: o3, set: setO3, color: 'sky', icon: CloudSun, hint: 'ppm' },
                { label: 'CO', value: co, set: setCo, color: 'orange', icon: Factory, hint: 'ppm' },
                { label: 'SO₂', value: so2, set: setSo2, color: 'rose', icon: Droplets, hint: 'ppb' },
                { label: 'NO₂', value: no2, set: setNo2, color: 'teal', icon: Wind, hint: 'ppb' },
              ].map((p: any) => (
                <div key={p.label} className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 flex items-center gap-1">
                    <p.icon className="w-3.5 h-3.5" />
                    {p.label}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      value={p.value}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => p.set(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-300 transition"
                      placeholder="0.0"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{p.hint}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* PM2.5 / PM10 — display-only, NOT sent to the ML model */}
            <div className="mt-5 pt-4 border-t border-dashed border-slate-200">
              <p className="text-xs font-medium text-slate-600 mb-1">PM2.5 / PM10 (optional)</p>
              <p className="text-[11px] text-slate-400 mb-3 flex items-start gap-1">
                <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                The trained model has no PM2.5/PM10 input — these values are shown as their own EPA sub-index for reference and are not blended into the model's predicted AQI below.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">PM2.5 (µg/m³)</label>
                  <input
                    type="number"
                    step="any"
                    value={pm25}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPm25(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-300 transition"
                    placeholder="0.0"
                  />
                  {pm25Value > 0 && (
                    <p className="text-[11px] text-slate-400">EPA sub-index: <span className="font-semibold text-slate-600">{pm25Index}</span></p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600">PM10 (µg/m³)</label>
                  <input
                    type="number"
                    step="any"
                    value={pm10}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPm10(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-300 transition"
                    placeholder="0.0"
                  />
                  {pm10Value > 0 && (
                    <p className="text-[11px] text-slate-400">EPA sub-index: <span className="font-semibold text-slate-600">{pm10Index}</span></p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Station & Date */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl p-6 shadow-md space-y-4"
          >
            {/* City Search */}
            <div>
              <label className="text-xs font-medium text-slate-600 flex items-center gap-1 mb-1.5">
                <MapPin className="w-3.5 h-3.5" />
                City
              </label>
              <div ref={cityDropdownRef} className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={citySearch}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      setCitySearch(e.target.value)
                      setShowCityDropdown(true)
                    }}
                    onFocus={() => setShowCityDropdown(true)}
                    placeholder={selectedCityData ? selectedCityData?.name + ', ' + (selectedCityData?.province ?? '') : 'Search Pakistani cities...'}
                    className="w-full pl-9 pr-8 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-300 transition"
                  />
                  {selectedCity !== null && (
                    <button
                      onClick={() => { setSelectedCity(null); setCitySearch('') }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  {selectedCity === null && (
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  )}
                </div>

                <AnimatePresence>
                  {showCityDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      className="absolute z-50 mt-1 w-full max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg"
                    >
                      {filteredCities?.length === 0 ? (
                        <div className="p-3 text-sm text-slate-400 text-center">No cities found</div>
                      ) : (
                        (filteredCities ?? []).map((c: any) => (
                          <button
                            key={c?.value}
                            onClick={() => {
                              setSelectedCity(c?.value)
                              setCitySearch('')
                              setShowCityDropdown(false)
                            }}
                            className={`w-full text-left px-3 py-2 text-sm hover:bg-sky-50 transition flex flex-col ${
                              selectedCity === c?.value ? 'bg-sky-50 text-sky-700' : 'text-slate-700'
                            }`}
                          >
                            <span className="font-medium truncate">{c?.name ?? ''}</span>
                            <span className="text-xs text-slate-400 truncate">{c?.province ?? ''}</span>
                          </button>
                        ))
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              {selectedCityData && (
                <p className="text-xs text-sky-600 mt-1 truncate">
                  {selectedCityData?.name ?? ''}, {selectedCityData?.province ?? ''} — model uses a reference station internally (see note below results)
                </p>
              )}
            </div>

            {/* Date Picker */}
            <div>
              <label className="text-xs font-medium text-slate-600 flex items-center gap-1 mb-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Forecast Date
              </label>
              <input
                type="date"
                value={forecastDate}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForecastDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-300 transition"
              />
            </div>

            {/* Predict Button */}
            <button
              onClick={handlePredict}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-sky-500 to-cyan-500 text-white font-semibold rounded-xl hover:from-sky-600 hover:to-cyan-600 transition shadow-md hover:shadow-lg disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Predicting...</>
              ) : (
                <><Gauge className="w-4 h-4" /> Predict AQI</>
              )}
            </button>

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </motion.div>
        </div>

        {/* Results Section */}
        <AnimatePresence mode="wait">
          {prediction && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* AQI Result + Gauge */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 shadow-md">
                  <h3 className="font-display font-semibold text-slate-700 mb-4 flex items-center gap-2">
                    <Gauge className="w-5 h-5 text-sky-500" />
                    Predicted AQI
                  </h3>
                  <AqiGauge
                    aqi={prediction?.predictedAqi ?? 0}
                    category={prediction?.category ?? ''}
                    color={prediction?.color ?? '#ccc'}
                  />
                  <p className="text-[11px] text-slate-400 mt-3 flex items-start gap-1">
                    <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    This model was trained on U.S. monitoring stations only, so the station signal for {selectedCityData?.name ?? 'this city'} is a fixed reference, not real local station data. Retraining on Pakistani station data would make this location-specific.
                  </p>
                </div>

                {/* Pollutant Breakdown */}
                <div className="bg-white rounded-2xl p-6 shadow-md">
                  <h3 className="font-display font-semibold text-slate-700 mb-4 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-sky-500" />
                    Pollutant Levels
                  </h3>
                  <PollutantChart data={pollutantData} />
                </div>
              </div>

              {/* EPA Scale */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-2xl p-6 shadow-md"
              >
                <h3 className="font-display font-semibold text-slate-700 mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-sky-500" />
                  EPA AQI Scale
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { range: '0-50', label: 'Good', bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-300' },
                    { range: '51-100', label: 'Moderate', bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-300' },
                    { range: '101-150', label: 'Sensitive Groups', bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300' },
                    { range: '151-200', label: 'Unhealthy', bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-300' },
                    { range: '201-300', label: 'Very Unhealthy', bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300' },
                    { range: '301-500', label: 'Hazardous', bg: 'bg-rose-100', text: 'text-rose-900', border: 'border-rose-300' },
                  ].map((item: any) => {
                    const aqiVal = prediction?.predictedAqi ?? 0
                    const [lo, hi] = (item?.range ?? '0-0').split('-').map(Number)
                    const isActive = aqiVal >= lo && aqiVal <= hi
                    return (
                      <div
                        key={item?.range}
                        className={`px-3 py-2 rounded-lg border text-xs font-medium transition ${
                          isActive ? `${item?.bg} ${item?.text} ${item?.border} ring-2 ring-offset-1 ring-current scale-105` : `${item?.bg} ${item?.text} ${item?.border} opacity-50`
                        }`}
                      >
                        <span className="font-bold">{item?.range}</span> {item?.label}
                      </div>
                    )
                  })}
                </div>
              </motion.div>

              {/* Trend Chart */}
              {(history?.length ?? 0) > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white rounded-2xl p-6 shadow-md"
                >
                  <h3 className="font-display font-semibold text-slate-700 mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-sky-500" />
                    Prediction Trend
                  </h3>
                  <TrendChart data={history} />
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* History */}
        {(history?.length ?? 0) > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl p-6 shadow-md"
          >
            <h3 className="font-display font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <History className="w-5 h-5 text-sky-500" />
              Recent Predictions
            </h3>
            <PredictionHistory data={history} />
          </motion.div>
        )}

        {/* Footer */}
        <footer className="text-center py-6 text-xs text-slate-400">
          AQI Forecasting Dashboard · Powered by XGBoost ML Model · {pakistanCities?.length ?? 0} Pakistani Cities
        </footer>
      </main>
    </div>
  )
}
