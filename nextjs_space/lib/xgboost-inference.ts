/**
 * TypeScript XGBoost inference engine
 * Implements tree traversal for gradient-boosted trees with categorical feature support
 */

import fs from 'fs'
import path from 'path'

interface TreeNode {
  split_indices: number[]
  split_conditions: number[]
  left_children: number[]
  right_children: number[]
  default_left: number[]
  split_type: number[] // 0 = numerical, 1 = categorical
  base_weights: number[]
  categories_nodes: number[]
  categories_segments: number[]
  categories_sizes: number[]
  categories: number[]
}

interface XGBoostModel {
  learner: {
    learner_model_param: {
      base_score: string
      num_feature: string
    }
    gradient_booster: {
      model: {
        trees: TreeNode[]
      }
    }
    feature_names: string[]
  }
}

let cachedModel: XGBoostModel | null = null
let baseScore: number = 0

function loadModel(): XGBoostModel {
  if (cachedModel) return cachedModel

  // Try multiple paths for model file
  const possiblePaths = [
    path.join(process.cwd(), 'data', 'xgboost_cleaned_model.json'),
    path.join(__dirname, '..', 'data', 'xgboost_cleaned_model.json'),
    '/home/ubuntu/aqi_forecasting_dashboard/nextjs_space/data/xgboost_cleaned_model.json',
  ]

  let modelData: string = ''
  for (const p of possiblePaths) {
    try {
      modelData = fs.readFileSync(p, 'utf-8')
      break
    } catch {
      continue
    }
  }

  if (!modelData) {
    throw new Error('Could not load XGBoost model file')
  }

  cachedModel = JSON.parse(modelData) as XGBoostModel

  // Parse base score - format is "[4.2716248E1]" 
  const bsStr = cachedModel?.learner?.learner_model_param?.base_score ?? '0'
  const cleaned = bsStr.replace(/[\[\]]/g, '')
  baseScore = parseFloat(cleaned)
  if (isNaN(baseScore)) baseScore = 42.716248

  return cachedModel!
}

function traverseTree(tree: TreeNode, features: number[]): number {
  let nodeIdx = 0

  while (true) {
    const leftChild = tree.left_children?.[nodeIdx] ?? -1
    if (leftChild === -1) {
      // Leaf node
      return tree.base_weights?.[nodeIdx] ?? 0
    }

    const featureIdx = tree.split_indices?.[nodeIdx] ?? 0
    const splitType = tree.split_type?.[nodeIdx] ?? 0
    const featureVal = features?.[featureIdx] ?? 0
    const rightChild = tree.right_children?.[nodeIdx] ?? -1
    const defaultLeft = tree.default_left?.[nodeIdx] ?? 0

    if (splitType === 1) {
      // Categorical split
      const catNodeIdx = tree.categories_nodes?.indexOf(nodeIdx) ?? -1
      if (catNodeIdx === -1) {
        // Shouldn't happen, go default
        nodeIdx = defaultLeft ? leftChild : rightChild
        continue
      }

      const segStart = tree.categories_segments?.[catNodeIdx] ?? 0
      const segSize = tree.categories_sizes?.[catNodeIdx] ?? 0
      const catSet = tree.categories?.slice(segStart, segStart + segSize) ?? []

      // If the feature value (station category code) is in the set, go LEFT
      const intVal = Math.round(featureVal)
      if (catSet.includes(intVal)) {
        nodeIdx = leftChild
      } else {
        nodeIdx = rightChild
      }
    } else {
      // Numerical split
      const splitCondition = tree.split_conditions?.[nodeIdx] ?? 0

      if (isNaN(featureVal) || featureVal === null || featureVal === undefined) {
        nodeIdx = defaultLeft ? leftChild : rightChild
      } else if (featureVal < splitCondition) {
        nodeIdx = leftChild
      } else {
        nodeIdx = rightChild
      }
    }
  }
}

export interface PredictionInput {
  o3Mean: number
  coMean: number
  so2Mean: number
  no2Mean: number
  year: number
  month: number
  day: number
  dayOfWeek: number
  dayOfYear: number
  weekOfYear: number
  quarter: number
  isWeekend: number
  stationCategoryCode: number
}

export function predict(input: PredictionInput): number {
  const model = loadModel()

  // Feature order must match model: O3 Mean, CO Mean, SO2 Mean, NO2 Mean,
  // year, month, day, day_of_week, day_of_year, week_of_year, quarter, is_weekend, station_id
  const features: number[] = [
    input.o3Mean,
    input.coMean,
    input.so2Mean,
    input.no2Mean,
    input.year,
    input.month,
    input.day,
    input.dayOfWeek,
    input.dayOfYear,
    input.weekOfYear,
    input.quarter,
    input.isWeekend,
    input.stationCategoryCode,
  ]

  const trees = model?.learner?.gradient_booster?.model?.trees ?? []
  let sum = baseScore

  for (const tree of trees) {
    sum += traverseTree(tree, features)
  }

  return Math.max(0, Math.round(sum * 100) / 100)
}

export function getAqiCategory(aqi: number): { label: string; color: string; bgColor: string; textColor: string } {
  if (aqi <= 50) return { label: 'Good', color: '#00E400', bgColor: '#dcfce7', textColor: '#166534' }
  if (aqi <= 100) return { label: 'Moderate', color: '#FFFF00', bgColor: '#fef9c3', textColor: '#854d0e' }
  if (aqi <= 150) return { label: 'Unhealthy for Sensitive Groups', color: '#FF7E00', bgColor: '#ffedd5', textColor: '#9a3412' }
  if (aqi <= 200) return { label: 'Unhealthy', color: '#FF0000', bgColor: '#fecaca', textColor: '#991b1b' }
  if (aqi <= 300) return { label: 'Very Unhealthy', color: '#8F3F97', bgColor: '#f3e8ff', textColor: '#6b21a8' }
  return { label: 'Hazardous', color: '#7E0023', bgColor: '#fce7f3', textColor: '#9d174d' }
}

export function getTemporalFeatures(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00Z')
  const year = d.getUTCFullYear()
  const month = d.getUTCMonth() + 1
  const day = d.getUTCDate()
  const dayOfWeek = (d.getUTCDay() + 6) % 7 // Convert Sunday=0 to Monday=0 format
  
  // Day of year
  const startOfYear = new Date(Date.UTC(year, 0, 1))
  const diffMs = d.getTime() - startOfYear.getTime()
  const dayOfYear = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1
  
  // ISO week number
  const jan4 = new Date(Date.UTC(year, 0, 4))
  const startOfWeek1 = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 86400000)
  const weekOfYear = Math.max(1, Math.ceil((d.getTime() - startOfWeek1.getTime()) / (7 * 86400000) + 1))
  
  const quarter = Math.ceil(month / 3)
  const isWeekend = dayOfWeek >= 5 ? 1 : 0

  return { year, month, day, dayOfWeek, dayOfYear, weekOfYear, quarter, isWeekend }
}
