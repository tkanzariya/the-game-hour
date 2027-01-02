import statsJson from '@/data/content/stats.json'
import { getCmsMetricValue, isCmsContentReachable, METRIC_IDS } from '@/lib/cms-content'
import type { SiteMetric, SiteMetricId, SiteStatsData } from '@/data/types'

const statsData = statsJson as SiteStatsData

function bundledMetric(id: SiteMetricId): SiteMetric | undefined {
  return statsData.metrics.find((metric) => metric.id === id)
}

export function getSiteMetrics(): SiteMetric[] {
  if (isCmsContentReachable()) {
    return METRIC_IDS.map((id) => ({
      id,
      label: bundledMetric(id)?.label ?? '',
      value: getCmsMetricValue(id) ?? bundledMetric(id)?.value ?? '',
    }))
  }
  return statsData.metrics
}

export function getSiteMetric(id: SiteMetricId): SiteMetric | undefined {
  if (isCmsContentReachable()) {
    const value = getCmsMetricValue(id) ?? bundledMetric(id)?.value
    if (value === undefined) return undefined
    return { id, label: bundledMetric(id)?.label ?? '', value }
  }
  return statsData.metrics.find((metric) => metric.id === id)
}

export function getStatsMeta() {
  return statsData.meta
}
