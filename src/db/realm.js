import Realm, { ObjectSchema } from 'realm';

export const PhotoSchema = {
  name: 'Photo',
  embedded: true,
  properties: {
    id: 'string',
    uri: 'string',
    fileName: 'string?',
    fileSize: 'int?',
    width: 'int?',
    height: 'int?',
    order: { type: 'int', default: 0 },
    tags: { type: 'list', objectType: 'string', default: [] },
    createdAt: { type: 'date', default: new Date() },
  },
};

export const LocationSchema = {
  name: 'Location',
  embedded: true,
  properties: {
    latitude: 'double',
    longitude: 'double',
    address: 'string?',
    city: 'string?',
    country: 'string?',
    isManual: { type: 'bool', default: false },
    timestamp: { type: 'date', default: new Date() },
  },
};

export const JournalEntrySchema = {
  name: 'JournalEntry',
  primaryKey: '_id',
  properties: {
    _id: 'string', // uuid
    userId: 'string', // User ID to associate entries with specific users
    title: 'string',
    description: 'string',
    photos: { type: 'list', objectType: 'Photo', default: [] },
    location: 'Location?',
    dateTime: 'date',
    tags: { type: 'list', objectType: 'string', default: [] },
    createdAt: { type: 'date', default: new Date() },
    updatedAt: { type: 'date', default: new Date() },
    deleted: { type: 'bool', default: false },
    synced: { type: 'bool', default: false },
    remoteId: 'string?',
  },
};

export const SyncQueueSchema = {
  name: 'SyncQueue',
  primaryKey: '_id',
  properties: {
    _id: 'string',
    operation: 'string', // 'CREATE', 'UPDATE', 'DELETE'
    entityType: 'string', // 'JournalEntry'
    entityId: 'string',
    data: 'string?', // JSON stringified data
    createdAt: { type: 'date', default: new Date() },
    retryCount: { type: 'int', default: 0 },
  },
};

export const realmConfig = {
  schema: [PhotoSchema, LocationSchema, JournalEntrySchema, SyncQueueSchema],
  schemaVersion: 4, // Incremented version for userId property
  migration: (oldRealm, newRealm) => {
    // Migration for schema version 3 (isManual property)
    if (oldRealm.schemaVersion < 3) {
      console.log(
        'Migrating Realm from version',
        oldRealm.schemaVersion,
        'to version 3',
      );

      // Get all JournalEntry objects from the old realm
      const oldObjects = oldRealm.objects('JournalEntry');
      const newObjects = newRealm.objects('JournalEntry');

      // Add isManual property to existing locations
      for (let i = 0; i < oldObjects.length; i++) {
        const oldObject = oldObjects[i];
        const newObject = newObjects[i];

        if (newObject.location) {
          newObject.location.isManual = false; // Default value for existing locations
        }
      }

      console.log('Migration to version 3 completed successfully');
    }

    // Migration for schema version 4 (userId property)
    if (oldRealm.schemaVersion < 4) {
      console.log(
        'Migrating Realm from version',
        oldRealm.schemaVersion,
        'to version 4',
      );

      // Get all JournalEntry objects
      const newObjects = newRealm.objects('JournalEntry');

      // Add userId to existing entries (set to 'legacy' for existing entries)
      for (let i = 0; i < newObjects.length; i++) {
        const newObject = newObjects[i];
        newObject.userId = 'legacy_user'; // Default for existing entries
      }

      console.log('Migration to version 4 completed successfully');
    }
  },
};

let realm;

export async function openRealm() {
  if (realm && !realm.isClosed) {
    console.log('Realm already initialized and open');
    return realm;
  }

  try {
    console.log('Opening Realm database...');
    console.log('Schema version:', realmConfig.schemaVersion);
    realm = await Realm.open(realmConfig);
    console.log('Realm opened successfully');
    console.log('Realm path:', realm.path);
    return realm;
  } catch (error) {
    console.error('Failed to open Realm:', error);
    console.error('Error details:', error.message);
    if (error.name === 'SchemaValidationError') {
      console.error(
        'Schema validation error - you may need to increment schema version or delete the realm file',
      );
    }
    throw error;
  }
}

export function getRealm() {
  if (!realm) {
    throw new Error('Realm not initialized. Call openRealm() first.');
  }
  if (realm.isClosed) {
    throw new Error('Realm database is closed. Please reinitialize.');
  }
  return realm;
}

export async function closeRealm() {
  if (realm && !realm.isClosed) {
    realm.close();
    realm = null;
  }
}
