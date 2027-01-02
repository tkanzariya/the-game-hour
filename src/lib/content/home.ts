import homeJson from '@/data/content/home.json'
import type { HomePageContent } from '@/data/types'

const homeData = homeJson as HomePageContent

export function getHomeContent(): HomePageContent {
  return homeData
}
