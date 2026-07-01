import { currentLearner } from './learning-model.mjs';

function splitCsv(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function isAdminUser(user, env = process.env) {
  if (user?.isAdmin === true) return true;

  const adminRoles = new Set(splitCsv(env.FORMAL_ADMIN_ROLES || env.ADMIN_ROLES || 'admin,training_admin,hr_admin'));
  const role = String(user?.role || '').trim().toLowerCase();
  if (role && adminRoles.has(role)) return true;

  const adminIds = new Set(splitCsv(env.FORMAL_ADMIN_USER_IDS || env.ADMIN_USER_IDS));
  const identifiers = [user?.id, user?.dingtalkUserId, user?.unionId].map((item) => String(item || '').trim()).filter(Boolean);
  return identifiers.some((identifier) => adminIds.has(identifier));
}

export function assertAdminUser(user, env = process.env) {
  if (isAdminUser(user, env)) return user;

  const error = new Error('Admin permission required.');
  error.status = 403;
  throw error;
}

export async function getCurrentUser(env = process.env) {
  const user = {
    ...currentLearner,
    role: env.APP_ROLE || env.DINGTALK_ROLE || currentLearner.role,
    dingtalkUserId: env.DINGTALK_OPERATOR_ID || '',
    unionId: env.DINGTALK_UNION_ID || '',
    corpId: env.DINGTALK_CORP_ID || '',
    authProvider: env.DINGTALK_OPERATOR_ID ? 'dingtalk' : 'local-dev',
  };

  return {
    ...user,
    isAdmin: isAdminUser(user, env),
  };
}
