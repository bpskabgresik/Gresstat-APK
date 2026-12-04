import { Platform, Share } from 'react-native';
import { StorageAccessFramework, deleteAsync, writeAsStringAsync } from 'expo-file-system/legacy';

function escapeCsv(value) {
  return '"' + String(value ?? '').replace(/"/g, '""') + '"';
}

export function keCsv(rows) {
  return '﻿' + rows.map((row) => row.map(escapeCsv).join(',')).join('\r\n') + '\r\n';
}

// Simpan CSV ke folder pilihan pengguna (Android, Storage Access Framework).
// Di platform lain, isi CSV dibagikan lewat lembar bagikan. Mengembalikan nama berkas, atau null bila dibatalkan.
export async function exportCsv(baseName, rows) {
  if (!rows.length) throw new Error('Tabel belum memiliki data untuk diekspor.');
  const csv = keCsv(rows);
  const name = baseName.replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 80) + '_' + Date.now();

  if (Platform.OS !== 'android') {
    await Share.share({ title: name + '.csv', message: csv });
    return null;
  }

  const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!permission.granted) return null;
  const fileUri = await StorageAccessFramework.createFileAsync(permission.directoryUri, name, 'text/csv');
  try {
    await writeAsStringAsync(fileUri, csv);
  } catch (error) {
    await deleteAsync(fileUri, { idempotent: true }).catch(() => {});
    throw error;
  }
  return name + '.csv';
}
