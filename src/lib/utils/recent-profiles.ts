export interface RecentProfile {
  username: string
  lastLogin: string
}

const KEY = 'nexsales_recent_profiles'
const MAX = 2

export function getRecentProfiles(): RecentProfile[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as RecentProfile[]) : []
  } catch {
    return []
  }
}

export function saveProfile(username: string): void {
  const profiles = getRecentProfiles().filter((p) => p.username !== username)
  profiles.unshift({ username, lastLogin: new Date().toISOString() })
  localStorage.setItem(KEY, JSON.stringify(profiles.slice(0, MAX)))
}

export function removeProfile(username: string): void {
  const profiles = getRecentProfiles().filter((p) => p.username !== username)
  localStorage.setItem(KEY, JSON.stringify(profiles))
}

export function getInitials(username: string): string {
  const parts = username.trim().split(/[\s._@-]+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return username.slice(0, 2).toUpperCase()
}


