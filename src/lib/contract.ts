/**
 * Identifiers shared with the API and database schema (permission codes, transaction-type codes, and values the
 * schema pins with CHECK constraints). They are contract keys, not configurable data; labels come from /reference-data.
 */
export const PERMISSIONS = {
  dataRead: 'DATA_READ',
  operationsWrite: 'OPERATIONS_WRITE',
  masterDataManage: 'MASTER_DATA_MANAGE',
  recordsVoid: 'RECORDS_VOID',
  financeView: 'FINANCE_VIEW',
  financePost: 'FINANCE_POST',
  usersManage: 'USERS_MANAGE',
  auditView: 'AUDIT_VIEW',
  settingsManage: 'SETTINGS_MANAGE',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const TRANSACTION_TYPES = {
  customerAdvance: 'CUSTOMER_ADVANCE',
  customerPayment: 'CUSTOMER_PAYMENT',
} as const;

export const CUSTOMER_RECEIPT_TYPES: readonly string[] = [TRANSACTION_TYPES.customerAdvance, TRANSACTION_TYPES.customerPayment];

export const SCHEMA_VALUES = {
  ownershipRented: 'RENTED',
  expenseGroupVehicle: 'VEHICLE',
  expenseGroupGeneral: 'GENERAL',
  directionIn: 'IN',
  directionOut: 'OUT',
} as const;

/** Lookup table names returned under reference.lookups. */
export const LOOKUPS = {
  vehicleType: 'vehicle_type',
  vehicleStatus: 'vehicle_status',
  ownershipType: 'ownership_type',
  rentBasis: 'rent_basis',
  fuelType: 'fuel_type',
  documentType: 'document_type',
  contractType: 'contract_type',
  paymentTerm: 'payment_term',
  shift: 'shift',
  driverStatus: 'driver_status',
  deductionType: 'deduction_type',
  auditAction: 'audit_action',
  auditModule: 'audit_module',
} as const;

export type LookupTable = (typeof LOOKUPS)[keyof typeof LOOKUPS];
