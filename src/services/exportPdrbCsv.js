import { Platform } from 'react-native';
import {
  StorageAccessFramework,
  deleteAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy';

function escapeCsv(value) {
  return '"' + String(value).replace(/"/g, '""') + '"';
}

function toCsvNumber(formattedValue) {
  return formattedValue.replace(/[^0-9,-]/g, '').replace(',', '.');
}

export async function exportPdrbCsv(history) {
  if (Platform.OS !== 'android') {
    throw new Error('Pemilihan folder untuk ekspor tersedia di Android.');
  }

  if (history.length === 0) {
    throw new Error('Tabel historis belum memiliki data untuk diekspor.');
  }

  const rows = [
    ['Periode', 'PDRB ADHB (miliar rupiah)', 'Pertumbuhan YoY (%)', 'Sumber'],
    ...history.map((item) => [
      item.period,
      toCsvNumber(item.value),
      toCsvNumber(item.growth),
      'Contoh desain Figma',
    ]),
  ];

  const csv = '\uFEFF' + rows.map((row) => row.map(escapeCsv).join(',')).join('\r\n') + '\r\n';

  const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();

  if (!permission.granted) {
    return null;
  }

  const baseName = `PDRB_ADHB_Gresik_Contoh_${Date.now()}`;
  const fileUri = await StorageAccessFramework.createFileAsync(
    permission.directoryUri,
    baseName,
    'text/csv',
  );

  try {
    await writeAsStringAsync(fileUri, csv);
  } catch (error) {
    await deleteAsync(fileUri, { idempotent: true }).catch(() => {});
    throw error;
  }

  return `${baseName}.csv`;
}