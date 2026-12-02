import { ekonomi, penduduk, pendidikan, inflasi } from '../assets/icons';

export const indikator = [
{ id: 'ekonomi', label: 'Ekonomi (y-on-y)', value: '5,12%', badge: 'PDRB Rp 84,2 T', tone: 'info', icon: ekonomi },
{ id: 'penduduk', label: 'Kependudukan', value: '1,31 Juta', badge: 'Jiwa (+1,08%)', tone: 'info', icon: penduduk },
{ id: 'ipm', label: 'IPM Kualitas SDM', value: '76,85', badge: 'Kategori tertinggi', tone: 'info', icon: pendidikan },
{ id: 'inflasi', label: 'Inflasi Tahunan', value: '2,38%', badge: 'Terkendali', tone: 'success', icon: inflasi },
];