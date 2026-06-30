import { currentLearner } from './learning-model.mjs';

export async function getCurrentUser() {
  return {
    ...currentLearner,
    dingtalkUserId: process.env.DINGTALK_OPERATOR_ID || '',
    unionId: process.env.DINGTALK_UNION_ID || '',
    corpId: process.env.DINGTALK_CORP_ID || '',
    authProvider: process.env.DINGTALK_OPERATOR_ID ? 'dingtalk' : 'local-dev',
  };
}
