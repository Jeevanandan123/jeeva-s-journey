import Realm from 'realm';
import { realmConfig } from '../db/realm';

let _realmPromise = null;
export function getRealm() {
  if (!_realmPromise) {
    _realmPromise = Realm.open(realmConfig);
  }
  return _realmPromise;
}