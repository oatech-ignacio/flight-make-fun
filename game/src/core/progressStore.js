const KEY = 'skyhaven-flight-v1';
export function loadProgress() {
  try { const value = JSON.parse(localStorage.getItem(KEY)); if (value && typeof value === 'object') return { medals: value.medals || {}, scores: value.scores || {}, settings: { audio: true, assist: true, sensitivity: 1, ...value.settings } }; } catch { /* Private browsing may reject storage. */ }
  return { medals: {}, scores: {}, settings: { audio: true, assist: true, sensitivity: 1 } };
}
export function saveProgress(progress) { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* Flight remains playable without storage. */ } }
export function recordMedal(progress, missionId, result) {
  if (!result.success) return;
  const rank = { none: 0, bronze: 1, silver: 2, gold: 3 };
  if (rank[result.medal] > (rank[progress.medals[missionId]] || 0)) progress.medals[missionId] = result.medal;
  progress.scores[missionId] = Math.max(progress.scores[missionId] || 0, result.score); saveProgress(progress);
}
export function completedCount(progress) { return Object.values(progress.medals).filter(m => m !== 'none').length; }
