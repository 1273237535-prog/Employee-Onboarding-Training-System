'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Filter,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { getStatusLabel } from '@/src/lib/learning-model.mjs';

const statusOptions = [
  { value: 'all', label: '全部状态' },
  { value: 'completed', label: '已通关' },
  { value: 'in_progress', label: '学习中' },
  { value: 'needs_attention', label: '需跟进' },
  { value: 'not_started', label: '未开始' },
];

const moduleLabels = {
  culture: '企业文化',
  brand_business: '品牌业务',
  operating_principles: '做事原则',
  user_service: '用户服务',
  learning_ecosystem: '学习生态',
  final: '综合通关',
};

const reviewStatusLabels = {
  reviewed: '已审核',
  pending_source_confirmation: '待钉钉原文',
  pending_content_review: '待业务复核',
};

const publishStatusLabels = {
  pilot_ready: '试运行可用',
  blocked: '暂不上线',
};

function SummaryCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="metric-card kpi-card">
      <div className={`status-pill ${tone}`} style={{ width: 'fit-content', marginBottom: 10 }}>
        <Icon size={14} aria-hidden="true" />
        {label}
      </div>
      <strong>{value}</strong>
    </div>
  );
}

function LearnerDrawer({ learner, onClose }) {
  if (!learner) return null;

  return (
    <div className="drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="learner-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <p className="eyebrow">学员详情</p>
            <h2 className="task-title" id="learner-detail-title">
              {learner.name}
            </h2>
            <p className="page-copy">
              {learner.department} · 导师 {learner.mentor}
            </p>
          </div>
          <button className="icon-button" type="button" onClick={onClose} title="关闭详情" aria-label="关闭详情">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="metric-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginTop: 16 }}>
          <div className="metric-card">
            <strong>{learner.progressPercent}%</strong>
            <span>学习进度</span>
          </div>
          <div className="metric-card">
            <strong>{learner.averageScore ?? '-'}</strong>
            <span>平均分</span>
          </div>
        </div>

        <div className="drawer-checkpoints">
          {learner.checkpoints.map((checkpoint) => (
            <div className="drawer-checkpoint" key={checkpoint.checkpointId}>
              <div className="status-line">
                <strong>
                  {checkpoint.title}
                  <span className="drawer-module-label">{moduleLabels[checkpoint.moduleType]}</span>
                </strong>
                <span className={`status-pill ${checkpoint.status}`}>{getStatusLabel(checkpoint.status)}</span>
              </div>
              <p className="page-copy" style={{ marginTop: 8 }}>
                分数 {checkpoint.score ?? '-'} · 测验次数 {checkpoint.attempts}
              </p>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

export function AdminDashboard({ dashboard }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedLearner, setSelectedLearner] = useState(null);

  const filteredLearners = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return dashboard.learners.filter((learner) => {
      const matchesStatus = status === 'all' || learner.status === status;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${learner.name} ${learner.department} ${learner.mentor}`.toLowerCase().includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [dashboard.learners, query, status]);

  return (
    <main className="desktop-page admin-app-shell">
      <div className="admin-dashboard-layout">
        <aside className="admin-sidebar" aria-label="后台导航">
          <div className="admin-logo">
            <img src="/brand/zqf-icon-clean.png" alt="" />
            <span>醉清风培训后台</span>
          </div>
          <nav>
            <a className="is-active" href="#learner-table-title">
              数据看板
            </a>
            <a href="#learner-table-title">学员明细</a>
            <a href="#content-audit-title">内容审核</a>
            <a href="/learn">新人端预览</a>
          </nav>
        </aside>

        <div className="admin-main">
          <div className="desktop-shell">
        <header className="desktop-header">
          <div>
            <p className="eyebrow">管理端</p>
            <h1 className="page-title">学习结果看板</h1>
            <p className="page-copy">查看新人通关进度、测验成绩和需要跟进的人员。</p>
          </div>
          <a className="secondary-button" href="/learn">
            新人端预览
          </a>
        </header>

        <section className="summary-grid dashboard-grid" aria-label="学习结果摘要">
          <SummaryCard icon={Users} label="总人数" value={dashboard.summary.totalLearners} tone="" />
          <SummaryCard icon={CheckCircle2} label="已通关" value={dashboard.summary.completedLearners} tone="passed" />
          <SummaryCard icon={BarChart3} label="完成率" value={`${dashboard.summary.completionRate}%`} tone="in_progress" />
          <SummaryCard icon={UserCheck} label="平均分" value={`${dashboard.summary.averageScore} 分`} tone="" />
          <SummaryCard icon={AlertTriangle} label="需跟进" value={dashboard.summary.atRiskLearners} tone="needs_attention" />
        </section>

        <section className="admin-panel table-panel" aria-labelledby="learner-table-title">
          <div className="admin-toolbar">
            <div>
              <h2 className="section-title" id="learner-table-title" style={{ margin: 0 }}>
                学员名单
              </h2>
              <p className="page-copy">当前显示 {filteredLearners.length} 人</p>
            </div>
            <div className="task-topline">
              <label className="field">
                <Search size={17} aria-hidden="true" />
                <input
                  aria-label="搜索学员"
                  placeholder="姓名 / 部门 / 导师"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <label className="field">
                <Filter size={17} aria-hidden="true" />
                <select aria-label="筛选状态" value={status} onChange={(event) => setStatus(event.target.value)}>
                  {statusOptions.map((option) => (
                    <option value={option.value} key={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {filteredLearners.length > 0 ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>学员</th>
                    <th>状态</th>
                    <th>当前卡点</th>
                    <th>进度</th>
                    <th>最近分</th>
                    <th>尝试</th>
                    <th>跟进</th>
                    <th>最近学习</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLearners.map((learner) => (
                    <tr key={learner.id}>
                      <td>
                        <div className="learner-name">
                          <strong>{learner.name}</strong>
                          <span>
                            {learner.department} · 导师 {learner.mentor}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${learner.status}`}>{getStatusLabel(learner.status)}</span>
                      </td>
                      <td>
                        <div className="learner-name">
                          <strong>{learner.stuckCheckpointTitle}</strong>
                          <span>{learner.needsFollowUp ? '建议导师跟进' : '按计划推进'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="progress-cell">
                          <div className="progress-strip" aria-label={`${learner.name} 进度 ${learner.progressPercent}%`}>
                            <span style={{ width: `${learner.progressPercent}%` }} />
                          </div>
                          <span>{learner.progressPercent}%</span>
                        </div>
                      </td>
                      <td>{learner.latestScore ?? '-'}</td>
                      <td>{learner.totalAttempts}</td>
                      <td>
                        <span className={`status-pill ${learner.needsFollowUp ? 'needs_attention' : 'passed'}`}>
                          {learner.needsFollowUp ? '需跟进' : '正常'}
                        </span>
                      </td>
                      <td>{learner.lastActiveAt}</td>
                      <td>
                        <button className="secondary-button" type="button" onClick={() => setSelectedLearner(learner)}>
                          <UserCheck size={17} aria-hidden="true" />
                          查看
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">没有符合当前筛选条件的学员。</div>
          )}
        </section>

        <section className="admin-panel content-audit-panel table-panel" aria-labelledby="content-audit-title">
          <div className="admin-toolbar">
            <div>
              <h2 className="section-title" id="content-audit-title" style={{ margin: 0 }}>
                内容审核视角
              </h2>
              <p className="page-copy">
                已审核 {dashboard.contentAudit.summary.reviewedCount} 关 · 待确认{' '}
                {dashboard.contentAudit.summary.pendingCount} 关 · 暂不上线 {dashboard.contentAudit.summary.blockedCount} 关
              </p>
              <div className="coverage-strip" aria-label="内容覆盖维度">
                {dashboard.contentAudit.summary.coverageAreas.map((area) => (
                  <span className="status-pill current" key={area}>
                    {area}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table content-audit-table">
              <thead>
                <tr>
                  <th>关卡</th>
                  <th>来源</th>
                  <th>覆盖维度</th>
                  <th>审核状态</th>
                  <th>上线状态</th>
                  <th>题量</th>
                  <th>风险提示</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.contentAudit.checkpoints.map((item) => (
                  <tr key={item.checkpointId}>
                    <td>
                      <div className="learner-name">
                        <strong>{item.title}</strong>
                        <span>{moduleLabels[item.moduleType] ?? '学习模块'} · {item.version}</span>
                      </div>
                    </td>
                    <td>
                      <div className="learner-name">
                        <strong>{item.sourceTitle}</strong>
                        <span>{item.sourcePath}</span>
                      </div>
                    </td>
                    <td>
                      <div className="coverage-cell">
                        {item.coverageAreas.map((area) => (
                          <span className="status-pill" key={area}>
                            {area}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${item.riskLevel === 'clear' ? 'passed' : 'needs_attention'}`}>
                        {reviewStatusLabels[item.reviewStatus] ?? item.reviewStatus}
                      </span>
                      <p className="audit-meta">
                        {item.reviewer ? `审核人 ${item.reviewer}` : `待确认 ${item.pendingReviewer}`}
                      </p>
                    </td>
                    <td>
                      <span className={`status-pill ${item.publishStatus === 'blocked' ? 'failed' : 'passed'}`}>
                        {publishStatusLabels[item.publishStatus] ?? item.publishStatus}
                      </span>
                    </td>
                    <td>
                      {item.materialCount} 材料 / {item.questionCount} 题
                    </td>
                    <td>{item.riskHint}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
          </div>
        </div>
      </div>

      <LearnerDrawer learner={selectedLearner} onClose={() => setSelectedLearner(null)} />
    </main>
  );
}
