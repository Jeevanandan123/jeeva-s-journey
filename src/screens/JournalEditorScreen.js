import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Modal, PermissionsAndroid, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useRealm, useObject } from '@realm/react';
import { getImageTags } from '../services/tagging';
import { getCurrentPosition } from '../services/geolocation';
import { useJournalStore } from '../store/useJournalStore';

function useLoadEntry(realm, entryId) {
  const isNew = entryId === 'NEW';
  const entry = useObject('JournalEntry', isNew ? null : entryId);
  return { isNew, entry };
}

export default function JournalEditor({ entryId, onClose }) {
  const realm = useRealm();
  const { isNew, entry } = useLoadEntry(realm, entryId);
  const store = useJournalStore();

  const [title, setTitle] = useState(entry?.title || '');
  const [desc, setDesc] = useState(entry?.description || '');
  const [photos, setPhotos] = useState(entry?.photos?.map((p) => ({ uri: p.uri })) || []);
  const [busy, setBusy] = useState(false);
  const [tags, setTags] = useState(entry?.tags || []);

  useEffect(() => {
    if (!isNew && entry) {
      setTitle(entry.title);
      setDesc(entry.description || '');
      setPhotos(entry.photos.map((p) => ({ uri: p.uri })));
      setTags(entry.tags);
    }
  }, [entry, isNew]);

  async function addPhoto(fromCamera) {
    const res = await (fromCamera ? launchCamera({ mediaType: 'photo', quality: 0.8 }) : launchImageLibrary({ selectionLimit: 5 - photos.length, mediaType: 'photo', quality: 0.8 }));
    if (res.didCancel) return;
    const assets = res?.assets || [];
    const next = [...photos, ...assets.map((a) => ({ uri: a.uri, width: a.width, height: a.height }))].slice(0, 5);
    setPhotos(next);

    // Try AI tags for the first added photo (online + public URL only)
    if (assets[0]?.uri) {
      const newTags = await getImageTags(assets[0].uri);
      if (newTags.length) setTags((t) => Array.from(new Set([...(t || []), ...newTags])));
    }
  }

  async function save() {
    if (!title.trim()) return;
    setBusy(true);
    try {
      let latitude = entry?.latitude ?? null;
      let longitude = entry?.longitude ?? null;
      try {
        const pos = await getCurrentPosition();
        latitude = pos?.coords?.latitude ?? latitude;
        longitude = pos?.coords?.longitude ?? longitude;
      } catch {}

      if (isNew) {
        await store.createEntry({ title: title.trim(), description: desc.trim(), photos, dateTime: new Date(), latitude, longitude, tags });
      } else {
        await store.updateEntry(entryId, { title: title.trim(), description: desc.trim(), photos, latitude, longitude, tags });
      }
      onClose?.();
    } finally {
      setBusy(false);
    }
  }

  async function del() {
    if (!isNew) {
      setBusy(true);
      await store.deleteEntry(entryId);
      setBusy(false);
      onClose?.();
    } else {
      onClose?.();
    }
  }

  return (
    <Modal visible animationType="slide">
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.header}>{isNew ? 'New Entry' : 'Edit Entry'}</Text>
        <TextInput value={title} onChangeText={setTitle} placeholder="Title" style={styles.input} />
        <TextInput value={desc} onChangeText={setDesc} placeholder="Description" style={[styles.input, { height: 100 }]} multiline />

        <View style={styles.row}>
          <TouchableOpacity style={styles.action} onPress={() => addPhoto(true)}>
            <Text style={styles.actionText}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.action} onPress={() => addPhoto(false)}>
            <Text style={styles.actionText}>Gallery</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.photos}>
          {photos.map((p, idx) => (
            <Image key={idx} source={{ uri: p.uri }} style={styles.photo} />
          ))}
        </View>

        {!!tags?.length && (
          <View style={styles.tags}>
            {tags.map((t) => (
              <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>
            ))}
          </View>
        )}

        <View style={styles.footer}>
          {!isNew && (
            <TouchableOpacity style={[styles.button, styles.delete]} onPress={del}>
              <Text style={styles.buttonText}>Delete</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.button, styles.save]} onPress={save}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Save</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.cancel]} onPress={onClose}>
            <Text style={styles.cancelText}>Close</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  header: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 10, marginBottom: 12 },
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  action: { paddingVertical: 12, paddingHorizontal: 16, backgroundColor: '#f3f4f6', borderRadius: 8 },
  actionText: { fontWeight: '600' },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  photo: { width: 96, height: 96, borderRadius: 8, backgroundColor: '#e5e7eb' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  tag: { backgroundColor: '#e0f2fe', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999 },
  tagText: { color: '#0369a1', fontWeight: '600' },
  footer: { marginTop: 24, gap: 12 },
  button: { paddingVertical: 14, borderRadius: 8, alignItems: 'center' },
  save: { backgroundColor: '#10b981' },
  delete: { backgroundColor: '#ef4444' },
  cancel: { backgroundColor: '#f3f4f6' },
  buttonText: { color: '#fff', fontWeight: '700' },
  cancelText: { color: '#111827', fontWeight: '700' },
});