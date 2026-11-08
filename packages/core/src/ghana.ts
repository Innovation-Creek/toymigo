export const CARRIER_CODES = ['yango', 'speedaf', 'ghana_post_ems'] as const;
export type CarrierCode = (typeof CARRIER_CODES)[number];

export const CARRIER_LABELS: Readonly<Record<CarrierCode, string>> = {
  yango: 'Yango',
  speedaf: 'Speedaf Ghana',
  ghana_post_ems: 'EMS Ghana Post',
};

export const GHANA_REGIONS = [
  'Ahafo',
  'Ashanti',
  'Bono',
  'Bono East',
  'Central',
  'Eastern',
  'Greater Accra',
  'North East',
  'Northern',
  'Oti',
  'Savannah',
  'Upper East',
  'Upper West',
  'Volta',
  'Western',
  'Western North',
] as const;
export type GhanaRegion = (typeof GHANA_REGIONS)[number];

export const STAFF_ROLES = ['admin', 'catalogue_manager', 'content_editor', 'fulfilment', 'support'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
