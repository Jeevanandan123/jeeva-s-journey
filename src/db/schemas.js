import Realm from 'realm';

// Photo schema
export class Photo extends Realm.Object {
  static schema = {
    name: 'Photo',
    primaryKey: 'id',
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
}

// Location schema
export class Location extends Realm.Object {
  static schema = {
    name: 'Location',
    properties: {
      latitude: 'double',
      longitude: 'double',
      address: 'string?',
      city: 'string?',
      country: 'string?',
      timestamp: { type: 'date', default: new Date() },
    },
  };
}

// Journal Entry schema
export class JournalEntry extends Realm.Object {
  static schema = {
    name: 'JournalEntry',
    primaryKey: 'id',
    properties: {
      id: 'string',
      title: 'string',
      description: 'string',
      photos: { type: 'list', objectType: 'Photo', default: [] },
      location: 'Location?',
      tags: { type: 'list', objectType: 'string', default: [] },
      createdAt: { type: 'date', default: new Date() },
      updatedAt: { type: 'date', default: new Date() },
      synced: { type: 'bool', default: false },
      deleted: { type: 'bool', default: false },
    },
  };
}

// Sync Queue schema for offline operations
export class SyncQueue extends Realm.Object {
  static schema = {
    name: 'SyncQueue',
    primaryKey: 'id',
    properties: {
      id: 'string',
      operation: 'string', // 'CREATE', 'UPDATE', 'DELETE'
      entityType: 'string', // 'JournalEntry'
      entityId: 'string',
      data: 'string?', // JSON stringified data
      createdAt: { type: 'date', default: new Date() },
      retryCount: { type: 'int', default: 0 },
    },
  };
}

export const SCHEMA_VERSION = 1;
export const SCHEMAS = [Photo, Location, JournalEntry, SyncQueue];