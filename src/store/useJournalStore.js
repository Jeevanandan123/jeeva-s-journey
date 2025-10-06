import create from 'zustand';
import { nanoid } from 'nanoid/non-secure';
import { getRealm } from '../services/utilRealm';

function now() { return new Date(); }

export const useJournalStore = create((set, get) => ({
  filters: { q: '', tags: [], start: null, end: null, center: null, radiusKm: null },
  setFilters: (partial) => set((s) => ({ filters: { ...s.filters, ...partial } })),

  async createEntry({ title, description, photos, dateTime, latitude, longitude, tags }) {
    const realm = await getRealm();
    const _id = nanoid();
    realm.write(() => {
      realm.create('JournalEntry', {
        _id,
        title,
        description: description ?? '',
        photos: (photos ?? []).map((p) => ({ uri: p.uri, width: p.width ?? null, height: p.height ?? null })),
        dateTime: dateTime ?? now(),
        latitude: latitude ?? null,
        longitude: longitude ?? null,
        tags: tags ?? [],
        createdAt: now(),
        updatedAt: now(),
        deleted: false,
        synced: false,
        remoteId: null,
      });
    });
    return _id;
  },

  async updateEntry(_id, patch) {
    const realm = await getRealm();
    const entry = realm.objectForPrimaryKey('JournalEntry', _id);
    if (!entry) return;
    realm.write(() => {
      Object.keys(patch).forEach((k) => {
        if (k === 'photos' && Array.isArray(patch.photos)) {
          entry.photos = patch.photos.map((p) => ({ uri: p.uri, width: p.width ?? null, height: p.height ?? null }));
        } else {
          entry[k] = patch[k];
        }
      });
      entry.updatedAt = now();
      entry.synced = false;
    });
  },

  async deleteEntry(_id) {
    const realm = await getRealm();
    const entry = realm.objectForPrimaryKey('JournalEntry', _id);
    if (!entry) return;
    realm.write(() => {
      entry.deleted = true;
      entry.synced = false;
    });
  },
}));