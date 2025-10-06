import NetInfo from '@react-native-community/netinfo';
import { db, bucket } from './firebase';
import { getRealm } from './utilRealm';
import { Platform } from 'react-native';
import { getImageTags } from './tagging';

function toPlain(entry) {
  return {
    _id: entry._id,
    title: entry.title,
    description: entry.description ?? '',
    dateTime: entry.dateTime?.toISOString?.() ?? new Date().toISOString(),
    latitude: entry.latitude ?? null,
    longitude: entry.longitude ?? null,
    tags: [...entry.tags],
    createdAt: entry.createdAt?.toISOString?.() ?? new Date().toISOString(),
    updatedAt: entry.updatedAt?.toISOString?.() ?? new Date().toISOString(),
    deleted: !!entry.deleted,
  };
}

async function uploadPhoto(localUri, entryId, index) {
  try {
    // Firebase Storage supports content:// and file:// URIs via putFile
    const ref = bucket.ref(`entries/${entryId}/${index}`);
    const task = await ref.putFile(localUri);
    const url = await ref.getDownloadURL();
    return url;
  } catch (e) {
    return null;
  }
}

export async function pushUnsynced() {
  const realm = await getRealm();
  const unsynced = realm.objects('JournalEntry').filtered('synced == false AND deleted == false');

  for (const entry of unsynced) {
    const plain = toPlain(entry);
    // Upload photos
    const remotePhotos = [];
    let idx = 0;
    for (const p of entry.photos) {
      const url = await uploadPhoto(p.uri, entry._id, idx++);
      if (url) remotePhotos.push({ uri: url });
    }
    const payload = { ...plain, photos: remotePhotos };

    let docRef;
    if (entry.remoteId) {
      docRef = db.collection('entries').doc(entry.remoteId);
      await docRef.set(payload, { merge: true });
    } else {
      docRef = await db.collection('entries').add(payload);
    }

    // Try AI tagging using first remote photo URL
    let mergedTags = [...plain.tags];
    if (remotePhotos.length > 0 && remotePhotos[0]?.uri) {
      try {
        const aiTags = await getImageTags(remotePhotos[0].uri);
        if (aiTags?.length) {
          mergedTags = Array.from(new Set([...(mergedTags || []), ...aiTags]));
          await docRef.set({ tags: mergedTags }, { merge: true });
        }
      } catch {}
    }

    realm.write(() => {
      entry.synced = true;
      entry.remoteId = docRef.id;
      entry.tags = mergedTags;
    });
  }
}

export function startSync() {
  const unsubscribe = NetInfo.addEventListener((state) => {
    if (state.isConnected) {
      pushUnsynced().catch(() => {});
    }
  });
  return () => unsubscribe();
}