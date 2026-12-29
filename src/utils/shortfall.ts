import { blrDeliveries } from './mockData';
import type { BLRDelivery } from '../types';

/** Cancelled trips never count towards pay. */
export const paidTrips = blrDeliveries.filter(d => d.status !== 'cancelled');
export const shortBy = (d: BLRDelivery) => (d.underpaid ? Math.max(0, d.expectedFare - d.fare) : 0);
export const underpaidTrips = paidTrips.filter(d => shortBy(d) > 0);
export const totalShort = underpaidTrips.reduce((sum, d) => sum + shortBy(d), 0);
