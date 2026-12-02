import useBpsQuery from './useBpsQuery';
import { getPublikasiBps } from '../services/publikasiBps';

export default function usePublikasiBps(bookId, enabled = true) {
  const { items: books, ...result } = useBpsQuery(getPublikasiBps, bookId, enabled);
  return { ...result, books };
}
