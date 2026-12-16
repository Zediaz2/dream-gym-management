import type { Role } from '../types/schema';

export const STRINGS = {
  appName: 'Dream Gym',
  appSubtitle: 'Counter & Owner System',
  offlineBadge: 'Offline-ready',
  logout: 'Log out (Labas)',
  loading: 'Loading...',

  roles: {
    owner: 'Owner (May-ari)',
    staff: 'Staff (Bantay)',
    relief: 'Relief (Kapalit)',
  } satisfies Record<Role, string>,

  nav: {
    counter: 'Counter',
    members: 'Members',
    shifts: 'Shift',
    expenses: 'Expenses',
    reports: 'Reports',
    settings: 'Settings',
  },

  setup: {
    title: 'First-Time Setup (Unang Setup)',
    subtitle: 'Create the Owner account and PIN to secure Dream Gym.',
    ownerNameLabel: 'Owner Name (Pangalan)',
    ownerNamePlaceholder: 'e.g. Kuya Orlie',
    pinLabel: '4–6 Digit PIN',
    confirmPinLabel: 'Confirm PIN (Ulitin ang PIN)',
    createOwnerBtn: 'Create Owner Account',
    pinMismatch: 'PINs do not match.',
  },

  login: {
    title: 'Dream Gym Login',
    subtitle: 'Select your name and enter your PIN.',
    selectUser: 'Who is on duty? (Sino ang naka-duty?)',
    pinLabel: 'Enter PIN (Ilagay ang PIN)',
    loginBtn: 'Unlock (Buksan)',
    wrongPin: 'Wrong PIN. Please try again.',
    lockedOutPrefix: 'Too many wrong tries. Wait',
    lockedOutSuffix: 'seconds.',
    noActiveUsers: 'No active users found.',
  },

  settings: {
    title: 'Owner Settings (Mga Setting)',
    accessDenied: 'Owner access only. Staff and Relief cannot edit settings.',
    ratesHeading: 'Rates & Rules (Presyo at Patakaran)',
    walkinRegularLabel: 'Walk-in Regular (₱)',
    walkinStudentLabel: 'Walk-in Student (₱)',
    membershipPriceLabel: 'Monthly Membership (₱) — 0 if TBD',
    expiringDaysLabel: 'Expiring Soon Warning (Days)',
    mayaLabel: 'Enable Maya as payment option',
    saveRatesBtn: 'Save Rates (I-save)',
    savedNotice: 'Settings saved.',

    productsHeading: 'Products (Paninda / Sachet)',
    productNamePlaceholder: 'e.g. Whey Protein Sachet',
    productPricePlaceholder: 'Price (₱)',
    addProductBtn: 'Add Product',
    activeLabel: 'Active',
    inactiveLabel: 'Inactive',
    noProducts: 'No products added yet.',

    usersHeading: 'Staff & Relief Accounts',
    userNamePlaceholder: 'Name (e.g. Kuya Dick)',
    userPinPlaceholder: '4–6 digit PIN',
    addUserBtn: 'Add User',
    deactivateBtn: 'Deactivate',
    activateBtn: 'Activate',

    auditHeading: 'Recent Audit Log',
    noAudit: 'No audit entries yet.',
  },

  placeholders: {
    comingInPhase: 'Coming in the next phase.',
    counterDesc: 'Walk-ins, member check-in, and product sales will appear here in Phases 2 & 3.',
    membersDesc: 'Member lookup, renewal, and check-in will appear here in Phase 2.',
    shiftsDesc: 'Open shift, cash count, and variance will appear here in Phase 4.',
    expensesDesc: 'Expense recording will appear here in Phase 5.',
    reportsDesc: 'Daily sales, monthly profit, and exports will appear here in Phase 5.',
  },
} as const;
