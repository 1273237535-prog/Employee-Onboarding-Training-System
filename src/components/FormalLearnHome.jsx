'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  LoaderCircle,
  LockKeyhole,
  Map,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';

const statusLabels = {
  locked: '未解锁',
  in_progress: '进行中',
  failed: '未达标',
  homework_pending: '待人工复核',
  homework_returned: '复核退回',
  passed: '已通过',
  not_started: '未开始',
};

function statusIcon(status) {
  if (status === 'passed') return <CheckCircle2 size={17} aria-hidden="true" />;
  if (status === 'locked') return <LockKeyhole size={17} aria-hidden="true" />;
  if (status === 'homework_pending') return <Clock3 size={17} aria-hidden="true" />;
  return <FileText size={17} aria-hidden="true" />;
}

function canEnter(checkpoint) {
  const status = checkpoint.progress?.status;
  return checkpoint.examRequired && !['locked', 'homework_pending', 'passed'].includes(status);
}

function CheckpointRow({ checkpoint }) {
  const status = checkpoint.progress?.status ?? 'not_started';
  const content = (
    <>
      <div className={`checkpoint-marker ${status}`}>{statusIcon(status)}</div>
      <div className="checkpoint-row-main">
        <div className="task-topline">
          <h3>{checkpoint.title}</h3>
          <span className={`status-pill ${status}`}>{statusLabels[status] ?? status}</span>
        </div>
        <p className="page-copy">
          {checkpoint.examRequired ? `${checkpoint.questionCount} 题 · 达标线 ${checkpoint.passScore}` : '说明节点 · 无需考试'}
          {checkpoint.manualQuestionCount > 0 ? ` · 主观题 ${checkpoint.manualQuestionCount}` : ''}
        </p>
        <div className="coverage-cell">
          {checkpoint.submissionRequired ? <span className="status-pill">含人工复核</span> : null}
          {typeof checkpoint.progress?.score === 'number' ? <span className="status-pill">最高分 {checkpoint.progress.score}</span> : null}
          {checkpoint.progress?.attempts > 0 ? <span className="status-pill">提交 {checkpoint.progress.attempts} 次</span> : null}
        </div>
      </div>
      {canEnter(checkpoint) ? <ArrowRight size={18} aria-hidden="true" /> : null}
    </>
  );

  if (canEnter(checkpoint)) {
    return (
      <Link className="checkpoint-item content-card" href={`/learn/checkpoints/${checkpoint.id}/quiz`}>
        {content}
      </Link>
    );
  }

  return (
    <div className="checkpoint-item content-card" aria-disabled={status === 'locked' ? 'true' : undefined}>
      {content}
    </div>
  );
}

export function FormalLearnHome() {
  const [home, setHome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadHome() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/formal/learn/home', { cache: 'no-store' });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || '正式学习地图加载失败。');
      setHome(payload);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHome();
  }, []);

  const statusCounts = useMemo(() => {
    const counts = new Map();
    for (const progress of home?.progress?.checkpoints ?? []) {
      counts.set(progress.status, (counts.get(progress.status) ?? 0) + 1);
    }
    return counts;
  }, [home]);

  if (loading) {
    return (
      <main className="mobile-page formal-page-shell">
        <section className="state-panel">
          <LoaderCircle className="spin-icon" size={24} aria-hidden="true" />
          <h1>正在加载学习地图</h1>
          <p>系统正在读取 `/api/formal/learn/home`。</p>
        </section>
      </main>
    );
  }

  if (error || !home) {
    return (
      <main className="mobile-page formal-page-shell">
        <section className="state-panel">
          <h1>学习地图暂不可用</h1>
          <p>{error || '未读取到正式学习地图。'}</p>
          <button className="primary-button" type="button" onClick={loadHome}>
            <RotateCcw size={17} aria-hidden="true" />
            重试
          </button>
        </section>
      </main>
    );
  }

  const next = home.nextCheckpoint;

  return (
    <main className="mobile-page formal-page-shell learn-mobile-shell">
      <header className="formal-hero">
        <div className="brand-lockup">
          <span className="brand-dot">ZQF</span>
          <span>醉清风学习通关</span>
        </div>
        <h1>{home.map.title}</h1>
        <p>
          欢迎 {home.learner.name}。正式题库共 {home.map.summary.examCheckpointCount} 个考试 checkpoint，
          {home.map.summary.totalQuestionCount} 道题。
        </p>
      </header>

      <section className="task-panel hero-card">
        <div className="task-topline">
          <span className="status-pill current">
            <Map size={14} aria-hidden="true" />
            当前进度
          </span>
          <span className="status-pill">{home.progress.percent}%</span>
        </div>
        <div className="progress-strip" aria-label={`正式题库进度 ${home.progress.percent}%`}>
          <span style={{ width: `${home.progress.percent}%` }} />
        </div>
        <div className="metric-grid stat-grid">
          <div className="metric-card stat-card">
            <strong>{home.progress.completedCount}</strong>
            <span>已通过</span>
          </div>
          <div className="metric-card stat-card">
            <strong>{home.progress.totalCount}</strong>
            <span>考试关</span>
          </div>
          <div className="metric-card stat-card">
            <strong>{statusCounts.get('homework_pending') ?? 0}</strong>
            <span>待复核</span>
          </div>
        </div>
        {next && canEnter(next) ? (
          <Link className="primary-button" href={`/learn/checkpoints/${next.id}/quiz`}>
            继续：{next.title}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        ) : next ? (
          <div className="review-box">
            <strong>当前 checkpoint 正在等待人工复核</strong>
            <p className="page-copy">
              {next.title} 需要管理员复核完成后才能继续推进。请关注学习地图状态。
            </p>
          </div>
        ) : (
          <div className="review-box success">
            <strong>已完成全部可考试 checkpoint</strong>
            <p className="page-copy">如仍有主观题，请等待管理端人工复核完成。</p>
          </div>
        )}
      </section>

      <section className="quick-actions" aria-label="状态摘要">
        <span className="quick-action-card">
          <ShieldCheck size={17} aria-hidden="true" />
          {statusCounts.get('passed') ?? 0} 已通过
        </span>
        <span className="quick-action-card">
          <Clock3 size={17} aria-hidden="true" />
          {statusCounts.get('homework_pending') ?? 0} 待复核
        </span>
        <span className="quick-action-card">
          <FileText size={17} aria-hidden="true" />
          {statusCounts.get('failed') ?? 0} 未达标
        </span>
      </section>

      <section aria-labelledby="formal-map-title">
        <div className="section-title">
          <h2 id="formal-map-title">正式学习地图</h2>
          <span className="eyebrow">6 阶段 · 21 checkpoint</span>
        </div>
        <div className="stage-list">
          {home.map.stages.map((stage) => (
            <article className="stage-card" key={stage.id}>
              <div className="stage-card-header">
                <div>
                  <p className="eyebrow">Stage {stage.order}</p>
                  <h2>{stage.title}</h2>
                  <p>{stage.description}</p>
                </div>
                <span className="status-pill">{stage.checkpoints.length} 节点</span>
              </div>
              <div className="checkpoint-list">
                {stage.checkpoints.map((checkpoint) => (
                  <CheckpointRow checkpoint={checkpoint} key={checkpoint.id} />
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
