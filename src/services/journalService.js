import { getRealm, openRealm } from '../db/realm';
import { nanoid } from 'nanoid/non-secure';

export class JournalService {
  static _initializationPromise = null;

  static async initialize() {
    // Return existing promise if initialization is already in progress
    if (this._initializationPromise) {
      return this._initializationPromise;
    }

    // Start initialization and cache the promise
    this._initializationPromise = this._performInitialization();
    return this._initializationPromise;
  }

  static async _performInitialization() {
    try {
      await openRealm();
      console.log('Journal Service initialized');
    } catch (error) {
      console.error('Failed to initialize Journal Service:', error);
      // Reset the promise on error so it can be retried
      this._initializationPromise = null;
      throw error;
    }
  }

  // Create a new journal entry
  static async createEntry(entryData, userId) {
    try {
      console.log(
        'JournalService.createEntry called with:',
        entryData,
        'for user:',
        userId,
      );
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();
      const entryId = nanoid();
      console.log('Generated entry ID:', entryId);

      if (!userId) {
        throw new Error('userId is required to create journal entry');
      }

      const newEntry = {
        _id: entryId,
        userId: userId,
        title: entryData.title || '',
        description: entryData.description || '',
        dateTime: entryData.dateTime || new Date(),
        photos: entryData.photos || [],
        location: entryData.location || null,
        tags: entryData.tags || [],
        createdAt: new Date(),
        updatedAt: new Date(),
        synced: false,
        deleted: false,
        remoteId: null,
      };

      realm.write(() => {
        console.log('Creating journal entry in realm...');
        realm.create('JournalEntry', newEntry);

        // Add to sync queue
        realm.create('SyncQueue', {
          _id: nanoid(),
          operation: 'CREATE',
          entityType: 'JournalEntry',
          entityId: entryId,
        });
        console.log('Journal entry created successfully');
      });

      return this.getEntryById(entryId);
    } catch (error) {
      console.error('Failed to create journal entry:', error);
      console.error('Error details:', error.name, error.message);
      console.error(
        'Entry data that failed:',
        JSON.stringify(entryData, null, 2),
      );
      throw error;
    }
  }

  // Get all journal entries for a specific user
  static async getAllEntries(userId) {
    try {
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();

      if (!userId) {
        throw new Error('userId is required to get journal entries');
      }

      console.log('Realm ready, querying entries for user:', userId);
      const entries = realm
        .objects('JournalEntry')
        .filtered('deleted == false AND userId == $0', userId)
        .sorted('createdAt', true);

      console.log(`Found ${entries.length} journal entries for user ${userId}`);
      return Array.from(entries);
    } catch (error) {
      console.error('Failed to get journal entries:', error);
      throw error;
    }
  }

  // Get entry by ID
  static async getEntryById(id) {
    try {
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();

      const entry = realm.objectForPrimaryKey('JournalEntry', id);
      return entry && !entry.deleted ? entry : null;
    } catch (error) {
      console.error('Failed to get journal entry:', error);
      throw error;
    }
  }

  // Update an existing entry
  static async updateEntry(id, updates) {
    try {
      console.log('JournalService.updateEntry called with ID:', id);
      console.log('Updates:', updates);
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();

      const entry = realm.objectForPrimaryKey('JournalEntry', id);
      if (!entry || entry.deleted) {
        console.error('Entry not found for ID:', id);
        throw new Error('Entry not found');
      }
      console.log('Found entry to update:', entry.title);

      realm.write(() => {
        console.log('Updating entry fields...');
        // Update fields
        Object.keys(updates).forEach(key => {
          if (key !== '_id' && key !== 'createdAt') {
            console.log(`Updating ${key}:`, updates[key]);
            entry[key] = updates[key];
          }
        });
        entry.updatedAt = new Date();
        entry.synced = false;

        // Add to sync queue
        realm.create('SyncQueue', {
          _id: nanoid(),
          operation: 'UPDATE',
          entityType: 'JournalEntry',
          entityId: id,
          data: JSON.stringify(updates),
        });
        console.log('Entry updated successfully');
      });

      return this.getEntryById(id);
    } catch (error) {
      console.error('Failed to update journal entry:', error);
      console.error('Update ID:', id);
      console.error('Updates that failed:', JSON.stringify(updates, null, 2));
      console.error('Error details:', error.name, error.message);
      throw error;
    }
  }

  // Delete an entry (soft delete)
  static async deleteEntry(id) {
    try {
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();

      const entry = realm.objectForPrimaryKey('JournalEntry', id);
      if (!entry) {
        throw new Error('Entry not found');
      }

      realm.write(() => {
        entry.deleted = true;
        entry.updatedAt = new Date();
        entry.synced = false;

        // Add to sync queue
        realm.create('SyncQueue', {
          _id: nanoid(),
          operation: 'DELETE',
          entityType: 'JournalEntry',
          entityId: id,
        });
      });

      return true;
    } catch (error) {
      console.error('Failed to delete journal entry:', error);
      throw error;
    }
  }

  // Search entries
  // Search journal entries for a specific user
  static async searchEntries(
    { query, dateFrom, dateTo, tags, location },
    userId,
  ) {
    try {
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();

      if (!userId) {
        throw new Error('userId is required to search journal entries');
      }

      let filter = 'deleted == false AND userId == $0';
      const filterParams = [userId];

      // Text search in title and description
      if (query) {
        filter += ` AND (title CONTAINS[c] "${query}" OR description CONTAINS[c] "${query}")`;
      }

      // Date range filter
      if (dateFrom) {
        filter += ` AND createdAt >= $${filterParams.length}`;
        filterParams.push(new Date(dateFrom));
      }
      if (dateTo) {
        filter += ` AND createdAt <= $${filterParams.length}`;
        filterParams.push(new Date(dateTo));
      }

      // Tag filter
      if (tags && tags.length > 0) {
        const tagFilter = tags
          .map(tag => `tags CONTAINS[c] "${tag}"`)
          .join(' OR ');
        filter += ` AND (${tagFilter})`;
      }

      const entries = realm
        .objects('JournalEntry')
        .filtered(filter, ...filterParams)
        .sorted('createdAt', true);

      let results = Array.from(entries);

      // Location proximity filter (if provided)
      if (location && location.latitude && location.longitude) {
        const maxDistance = location.radius || 10; // km
        results = results.filter(entry => {
          if (!entry.location) return false;
          const distance = this.calculateDistance(
            location.latitude,
            location.longitude,
            entry.location.latitude,
            entry.location.longitude,
          );
          return distance <= maxDistance;
        });
      }

      return results;
    } catch (error) {
      console.error('Failed to search journal entries:', error);
      throw error;
    }
  }

  // Get all unique tags for a specific user
  static async getAllTags(userId) {
    try {
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();

      if (!userId) {
        throw new Error('userId is required to get tags');
      }

      const entries = realm
        .objects('JournalEntry')
        .filtered('deleted == false AND userId == $0', userId);

      const tagSet = new Set();
      entries.forEach(entry => {
        entry.tags.forEach(tag => tagSet.add(tag));
      });

      return Array.from(tagSet).sort();
    } catch (error) {
      console.error('Failed to get tags:', error);
      throw error;
    }
  }

  // Get sync queue items
  static async getSyncQueue() {
    try {
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();

      const queueItems = realm.objects('SyncQueue').sorted('createdAt');

      return Array.from(queueItems);
    } catch (error) {
      console.error('Failed to get sync queue:', error);
      throw error;
    }
  }

  // Remove item from sync queue
  static async removeSyncQueueItem(id) {
    try {
      // Ensure realm is initialized before attempting to access it
      await this.initialize();
      const realm = getRealm();

      realm.write(() => {
        const item = realm.objectForPrimaryKey('SyncQueue', id);
        if (item) {
          realm.delete(item);
        }
      });
    } catch (error) {
      console.error('Failed to remove sync queue item:', error);
      throw error;
    }
  }

  // Calculate distance between two coordinates (Haversine formula)
  static calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}

// Initialize the service
JournalService.initialize().catch(console.error);
