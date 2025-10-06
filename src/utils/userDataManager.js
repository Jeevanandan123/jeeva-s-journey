import { JournalService } from '../services/journalService';
import { clearSession } from '../auth/SessionService';

/**
 * User Data Management Utility
 * Handles user-specific data operations and account switching
 */

export class UserDataManager {
  /**
   * Get summary of user's data
   * @param {string} userId - User ID
   * @returns {Object} Data summary
   */
  static async getUserDataSummary(userId) {
    if (!userId) {
      return {
        totalEntries: 0,
        totalPhotos: 0,
        totalTags: 0,
        countriesVisited: 0,
        lastActivityDate: null,
      };
    }

    try {
      const entries = await JournalService.getAllEntries(userId);
      const tags = await JournalService.getAllTags(userId);

      const totalPhotos = entries.reduce(
        (total, entry) => total + (entry.photos?.length || 0),
        0,
      );

      const countries = new Set(
        entries
          .filter(entry => entry.location?.country)
          .map(entry => entry.location.country),
      );

      const lastActivityDate = entries.length > 0 ?
        entries.reduce((latest, entry) => {
          const entryDate = new Date(entry.updatedAt || entry.createdAt);
          return entryDate > latest ? entryDate : latest;
        }, new Date(0)) : null;

      return {
        totalEntries: entries.length,
        totalPhotos,
        totalTags: tags.length,
        countriesVisited: countries.size,
        lastActivityDate,
      };
    } catch (error) {
      console.error('Failed to get user data summary:', error);
      return {
        totalEntries: 0,
        totalPhotos: 0,
        totalTags: 0,
        countriesVisited: 0,
        lastActivityDate: null,
      };
    }
  }

  /**
   * Check if user has any data in the app
   * @param {string} userId - User ID
   * @returns {boolean} True if user has data
   */
  static async userHasData(userId) {
    if (!userId) return false;

    try {
      const entries = await JournalService.getAllEntries(userId);
      return entries.length > 0;
    } catch (error) {
      console.error('Failed to check if user has data:', error);
      return false;
    }
  }

  /**
   * Get list of all users who have data in the app (for debugging)
   * @returns {Array} List of user IDs with data count
   */
  static async getAllUsersWithData() {
    try {
      await JournalService.initialize();
      const realm = JournalService.getRealm();

      const allEntries = realm.objects('JournalEntry').filtered('deleted == false');
      const userMap = new Map();

      allEntries.forEach(entry => {
        const userId = entry.userId || 'unknown';
        if (!userMap.has(userId)) {
          userMap.set(userId, {
            userId,
            entryCount: 0,
            lastActivity: null,
          });
        }

        const userData = userMap.get(userId);
        userData.entryCount++;

        const entryDate = new Date(entry.updatedAt || entry.createdAt);
        if (!userData.lastActivity || entryDate > userData.lastActivity) {
          userData.lastActivity = entryDate;
        }
      });

      return Array.from(userMap.values()).sort((a, b) => b.entryCount - a.entryCount);
    } catch (error) {
      console.error('Failed to get users with data:', error);
      return [];
    }
  }

  /**
   * Prepare for account switch - ensure current user data is preserved
   * @param {string} currentUserId - Current user ID
   */
  static async prepareAccountSwitch(currentUserId) {
    try {
      console.log('Preparing account switch for user:', currentUserId);

      if (currentUserId) {
        const summary = await this.getUserDataSummary(currentUserId);
        console.log('Current user data summary:', summary);

        // Log the data preservation
        console.log(`User ${currentUserId} has ${summary.totalEntries} entries preserved`);
      }

      // Clear session but preserve all Realm data
      await clearSession();
      console.log('Session cleared, user data preserved in database');

    } catch (error) {
      console.error('Error preparing account switch:', error);
      throw error;
    }
  }

  /**
   * Validate user ID format
   * @param {string} userId - User ID to validate
   * @returns {boolean} True if valid
   */
  static isValidUserId(userId) {
    return typeof userId === 'string' && userId.length > 0 && userId !== 'undefined' && userId !== 'null';
  }

  /**
   * Get safe user ID (returns null for invalid IDs)
   * @param {any} userId - User ID to validate
   * @returns {string|null} Valid user ID or null
   */
  static getSafeUserId(userId) {
    return this.isValidUserId(userId) ? userId : null;
  }

  /**
   * Migrate legacy entries to a user ID (for existing data)
   * @param {string} newUserId - User ID to assign to legacy entries
   * @returns {number} Number of entries migrated
   */
  static async migrateLegacyEntries(newUserId) {
    if (!this.isValidUserId(newUserId)) {
      throw new Error('Valid user ID required for migration');
    }

    try {
      await JournalService.initialize();
      const realm = JournalService.getRealm();

      const legacyEntries = realm.objects('JournalEntry')
        .filtered('userId == "legacy_user" OR userId == null OR userId == ""');

      if (legacyEntries.length === 0) {
        console.log('No legacy entries to migrate');
        return 0;
      }

      let migratedCount = 0;
      realm.write(() => {
        legacyEntries.forEach(entry => {
          entry.userId = newUserId;
          entry.updatedAt = new Date();
          migratedCount++;
        });
      });

      console.log(`Migrated ${migratedCount} legacy entries to user ${newUserId}`);
      return migratedCount;

    } catch (error) {
      console.error('Failed to migrate legacy entries:', error);
      throw error;
    }
  }

  /**
   * Get storage usage statistics
   * @returns {Object} Storage statistics
   */
  static async getStorageStats() {
    try {
      await JournalService.initialize();
      const realm = JournalService.getRealm();

      const totalEntries = realm.objects('JournalEntry').length;
      const activeEntries = realm.objects('JournalEntry').filtered('deleted == false').length;
      const deletedEntries = totalEntries - activeEntries;

      const totalPhotos = realm.objects('JournalEntry')
        .filtered('deleted == false')
        .reduce((total, entry) => total + (entry.photos?.length || 0), 0);

      return {
        totalEntries,
        activeEntries,
        deletedEntries,
        totalPhotos,
        databaseSize: realm.path ? 'Available' : 'Unknown',
      };
    } catch (error) {
      console.error('Failed to get storage stats:', error);
      return {
        totalEntries: 0,
        activeEntries: 0,
        deletedEntries: 0,
        totalPhotos: 0,
        databaseSize: 'Error',
      };
    }
  }
}

export default UserDataManager;
