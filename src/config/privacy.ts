export const PRIVACY_POLICY_VERSION = '2026-05-30';
export const PERSONAL_DATA_CONSENT_VERSION = 'pd-consent-2026-05-30';
export const COOKIE_CONSENT_VERSION = 'cookie-consent-2026-05-30';

export const privacyOperator = {
  name: import.meta.env.VITE_OPERATOR_NAME || 'ФокусУма',
  address: import.meta.env.VITE_OPERATOR_ADDRESS || 'Российская Федерация',
  email: import.meta.env.VITE_PRIVACY_EMAIL || 'privacy@focusuma.local',
};

export const privacyContactsText = `${privacyOperator.name}, ${privacyOperator.address}, ${privacyOperator.email}`;
