import { ekonomi, penduduk, pendidikan, inflasi } from '../assets/icons';

export const indikatorStrategis = [
  { id: 'inflasi', label: 'Inflasi Tahunan', title: 'Inflasi Gresik (y-on-y)', categoryId: 'ekonomi', unit: '%', icon: inflasi },
  { id: 'ekonomi', label: 'Ekonomi (y-on-y)', title: 'Pertumbuhan Ekonomi Gresik', categoryId: 'ekonomi', unit: '%', icon: ekonomi },
  { id: 'ipm', label: 'IPM', title: 'Indeks Pembangunan Manusia (IPM)', categoryId: 'sosial', unit: '', icon: pendidikan },
  { id: 'penduduk', label: 'Jumlah Penduduk', title: 'Jumlah Penduduk Kabupaten Gresik', categoryId: 'kependudukan', unit: 'jiwa', icon: penduduk },
];

const integer = new Intl.NumberFormat('id-ID');
const decimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const year = new Intl.DateTimeFormat('id-ID', { year: 'numeric', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function formatIndikator(item, row) {
  const value = (item.unit === 'jiwa' ? integer : decimal).format(row.nilai);
  const date = new Date(row.periode + 'T00:00:00Z');
  return {
    value: item.unit === '%' ? value + '%' : value,
    period: (item.id === 'inflasi' ? month : year).format(date),
  };
}
