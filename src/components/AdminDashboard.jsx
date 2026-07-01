'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Filter,
  LoaderCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

const reviewStatusOptions = [
  { value: 'pending_manual_review', label: '待人工复核' },
  { value: 'approved', label: '已通过' },
  { value: 'returned', label: '已退回' },
  { value: 'all', label: '全部记录' },
];

const reviewStatusLabels = {
  pending_manual_review: '待人工复核',
  approved: '已通过',
  returned: '已退回',
};

function scoreValue(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback ?? 0;
  return Math.max(0, Math.round(parsed));
}

function ReviewCard({ review, comment, score, reviewing, onCommentChange, onScoreChange, onReview }) {
  const canReview = review.status === 'pending_manual_review';
  return (
    <article className="manual-review-admin-card content-card">
      <div className="task-topline">
        <div className="learner-name">
          <strong>{review.learnerName}</strong>
          <span>
            {review.checkpointTitle} · {review.submittedAt}
          </span>
        </div>
        <span className={`status-pill ${review.status}`}>{reviewStatusLabels[review.status] ?? review.status}</span>
      </div>

      <div className="manual-question-box">
        <span className="status-pill">{review.maxScore} 分题</span>
        <h3>{review.prompt}</h3>
        <p>{review.answerText}</p>
      </div>

      {Array.isArray(review.rubric) && review.rubric.length > 0 ? (
        <div className="rubric-panel">
          <strong>评分要点</strong>
          <ul>
            {review.rubric.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {review.reviewComment ? <p className="audit-meta">历史评语：{review.reviewComment}</p> : null}

      {canReview ? (
        <div className="review-form-grid">
          <label className="field stacked">
            <span>给分</span>
            <input
              type="number"
              min="0"
              max={review.maxScore}
              value={score ?? review.maxScore}
              onChange={(event) => onScoreChange(review.id, event.target.value)}
            />
          </label>
          <label className="field stacked wide">
            <span>复核意见</span>
            <textarea
              value={comment ?? ''}
              onChange={(event) => onCommentChange(review.id, event.target.value)}
              placeholder="通过时可补充亮点；退回时说明需要补充的场景、依据或行动。"
              rows={3}
            />
          </label>
          <div className="manual-review-actions">
            <button
              className="primary-button"
              type="button"
              disabled={reviewing}
              onClick={() =>
                onReview(review, {
                  status: 'approved',
                  scoreAwarded: scoreValue(score, review.maxScore),
                  reviewComment: comment || '',
                })
              }
            >
              <CheckCircle2 size={17} aria-hidden="true" />
              通过
            </button>
            <button
              className="secondary-button danger-button"
              type="button"
              disabled={reviewing}
              onClick={() =>
                onReview(review, {
                  status: 'returned',
                  scoreAwarded: scoreValue(score, 0),
                  reviewComment: comment || '请补充具体工作场景、判断依据和后续行动。',
                })
              }
            >
              <XCircle size={17} aria-hidden="true" />
              退回
            </button>
          </div>
        </div>
      ) : (
        <div className="reviewed-summary">
          <span className="status-pill">得分 {review.scoreAwarded ?? '-'} / {review.maxScore}</span>
          <span className="status-pill">复核人 {review.reviewerName || '-'}</span>
          <span className="status-pill">复核时间 {review.reviewedAt || '-'}</span>
        </div>
      )}
    </article>
  );
}

export function AdminDashboard() {
  const [status, setStatus] = useState('pending_manual_review');
  const [query, setQuery] = useState('');
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [comments, setComments] = useState({});
  const [scores, setScores] = useState({});
  const [reviewingId, setReviewingId] = useState('');

  async function loadReviews(nextStatus = status) {
    setLoading(true);
    setError('');
    try {
      const search = nextStatus === 'all' ? '' : `?status=${encodeURIComponent(nextStatus)}`;
      const response = await fetch(`/api/formal/admin/manual-reviews${search}`, { cache: 'no-store' });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || '人工复核队列加载失败。');
      setReviews(payload.reviews ?? []);
    } catch (loadError) {
      setError(loadError.message);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews(status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const filteredReviews = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return reviews;
    return reviews.filter((review) =>
      `${review.learnerName} ${review.checkpointTitle} ${review.prompt}`.toLowerCase().includes(normalized),
    );
  }, [query, reviews]);

  const summary = useMemo(
    () => ({
      total: reviews.length,
      pending: reviews.filter((review) => review.status === 'pending_manual_review').length,
      approved: reviews.filter((review) => review.status === 'approved').length,
      returned: reviews.filter((review) => review.status === 'returned').length,
    }),
    [reviews],
  );

  async function reviewItem(review, body) {
    setReviewingId(review.id);
    setError('');
    try {
      const response = await fetch(`/api/formal/admin/manual-reviews/${review.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || '人工复核提交失败。');
      await loadReviews(status);
    } catch (reviewError) {
      setError(reviewError.message);
    } finally {
      setReviewingId('');
    }
  }

  return (
    <main className="desktop-page admin-app-shell">
      <aside className="admin-sidebar" aria-label="后台导航">
        <div className="admin-logo">
          <span className="brand-dot">ZQF</span>
          <span>正式题库后台</span>
        </div>
        <nav>
          <a className="is-active" href="#manual-review-title">
            人工复核
          </a>
          <a href="/learn">学员端预览</a>
        </nav>
      </aside>

      <section className="admin-main">
        <header className="desktop-header">
          <div>
            <p className="eyebrow">M7 管理端 / formal API</p>
            <h1 className="page-title" id="manual-review-title">
              主观题人工复核
            </h1>
            <p className="page-copy">
              当前页面接入 `/api/formal/admin/manual-reviews`，支持通过、退回、给分和复核评语。
            </p>
          </div>
          <button className="secondary-button" type="button" onClick={() => loadReviews(status)} disabled={loading}>
            <RotateCcw size={17} aria-hidden="true" />
            刷新
          </button>
        </header>

        <section className="summary-grid dashboard-grid" aria-label="人工复核摘要">
          <div className="metric-card kpi-card">
            <span className="status-pill current">
              <ClipboardList size={14} aria-hidden="true" />
              当前列表
            </span>
            <strong>{summary.total}</strong>
          </div>
          <div className="metric-card kpi-card">
            <span className="status-pill homework_pending">
              <AlertTriangle size={14} aria-hidden="true" />
              待复核
            </span>
            <strong>{summary.pending}</strong>
          </div>
          <div className="metric-card kpi-card">
            <span className="status-pill passed">
              <ShieldCheck size={14} aria-hidden="true" />
              已通过
            </span>
            <strong>{summary.approved}</strong>
          </div>
          <div className="metric-card kpi-card">
            <span className="status-pill failed">
              <XCircle size={14} aria-hidden="true" />
              已退回
            </span>
            <strong>{summary.returned}</strong>
          </div>
        </section>

        <section className="admin-panel table-panel">
          <div className="admin-toolbar">
            <label className="field">
              <Search size={17} aria-hidden="true" />
              <input
                aria-label="搜索复核记录"
                placeholder="姓名 / checkpoint / 题干"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <label className="field">
              <Filter size={17} aria-hidden="true" />
              <select aria-label="筛选复核状态" value={status} onChange={(event) => setStatus(event.target.value)}>
                {reviewStatusOptions.map((option) => (
                  <option value={option.value} key={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error ? (
            <div className="review-box" role="alert">
              <strong>接口返回错误</strong>
              <p className="page-copy">{error}</p>
              {error.includes('Admin permission required') ? (
                <p className="audit-meta">本地联调请使用 admin / training_admin / hr_admin 角色或配置 FORMAL_ADMIN_USER_IDS。</p>
              ) : null}
            </div>
          ) : null}

          {loading ? (
            <div className="empty-state">
              <LoaderCircle className="spin-icon" size={22} aria-hidden="true" />
              正在加载人工复核队列。
            </div>
          ) : null}

          {!loading && filteredReviews.length === 0 && !error ? (
            <div className="empty-state">当前没有符合条件的人工复核记录。</div>
          ) : null}

          <div className="manual-review-admin-list">
            {filteredReviews.map((review) => (
              <ReviewCard
                review={review}
                key={review.id}
                comment={comments[review.id]}
                score={scores[review.id] ?? review.maxScore}
                reviewing={reviewingId === review.id}
                onCommentChange={(id, value) => setComments((current) => ({ ...current, [id]: value }))}
                onScoreChange={(id, value) => setScores((current) => ({ ...current, [id]: value }))}
                onReview={reviewItem}
              />
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
