import { repo } from '../utils/store';

export async function getNotificationsFeed(userId: string | null, filters: { category?: string; portal?: string }) {
  const all = await repo('notifications').find({}, { sort: { publicationDate: -1, createdAt: -1 } });
  return all.filter((n) => {
    const belongsToUser = !n.userId || (userId && String(n.userId) === String(userId));
    if (!belongsToUser) return false;
    if (filters.category && filters.category !== 'All' && n.category !== filters.category) return false;
    if (filters.portal && filters.portal !== 'All' && !String(n.portalName || '').toLowerCase().includes(filters.portal.toLowerCase())) {
      return false;
    }
    return true;
  });
}

export async function getExamNotifications(filters: { portal?: string; type?: string }) {
  const all = await repo('exam_notifications').find({}, { sort: { publicationDate: -1 } });
  return all.filter((n) => {
    if (filters.portal && filters.portal !== 'All' && !n.portal.toLowerCase().includes(filters.portal.toLowerCase())) return false;
    if (filters.type && filters.type !== 'All' && n.type !== filters.type) return false;
    return true;
  });
}
