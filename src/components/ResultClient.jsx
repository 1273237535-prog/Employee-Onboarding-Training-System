'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock3, LoaderCircle, RotateCcw, ShieldCheck, Trophy } from 'lucide-react';

const statusCopy = {
  passed: {
    label: '已通过',
    title: '本关已通过',
    copy: '系统已记录本次正式题库成绩，并按后端规则推进解锁。',
    tone: 'passed',
  },
  not_passed: {
    label: '未达标',
    title: '客观题未达标',
    copy: '请回到学习地图复习本关内容，再重新提交正式测验。',
    tone: 'failed',
  },
  failed: {
    label: '未达标',
    title: '客观题未达标',
    copy: '请回到学习地图复习本关内容，再重新提交正式测验。',
    tone: 'failed',
  },
  manual_review_pending: {
    label: '待人工复核',
    title: '主观题等待人工复核',
    copy: '客观题已达标，主观题已进入管理员人工复核队列。复核通过后本关才算完成。',
    tone: 'homework_pending',
  },
  homework_pending: {
    label: '待人工复核',
    title: '主观题等待人工复核',
    copy: '客观题已达标，主观题已进入管理员人工复核队列。复核通过后本关才算完成。',
    tone: 'homework_pending',
  },
  manual_review_returned: {
    label: '复核退回',
    title: '主观题已退回',
    copy: '请根据复核意见补充具体场景、判断依据或行动，再重新提交本关测验。',
    tone: 'homework_returned',
  },
  homework_returned: {
    label: '复核退回',
    title: '主观题已退回',
    copy: '请根据复核意见补充具体场景、判断依据或行动，再重新提交本关测验。',
    tone: 'homework_returned',
  },
  pending_manual_review: {
    label: '待人工复核',
    title: '主观题等待人工复核',
    copy: '该主观题已进入管理员人工复核队列。',
    tone: 'homework_pending',
  },
  approved: {
    label: '已通过',
    title: '主观题复核通过',
    copy: '该主观题已通过人工复核。',
    tone: 'passed',
  },
  returned: {
    label: '已退回',
    title: '主观题复核退回',
    copy: '该主观题需要补充后重新提交。',
    tone: 'homework_returned',
  },
};

function resolveStatus(attempt) {
  return attempt?.assessmentStatus || attempt?.progressStatus || (attempt?.passed ? 'passed' : 'not_passed');
}

function optionSummary(answer) {
  if (answer.type === 'fill_blank') return answer.selectedText || '未填写';
  if (Array.isArray(answer.selected)) return answer.selected.join('、') || '未选择';
  return '-';
}

function correctSummary(answer) {
  if (answer.type === 'fill_blank') return answer.correctAnswerText || '-';
  if (Array.isArray(answer.correctAnswer)) return answer.correctAnswer.join('、') || '-';
  return '-';
}

export function ResultClient({ attemptId, initialAttempt = null }) {
  const [attempt, setAttempt] = useState(initialAttempt);
  const [loading, setLoading] = useState(!initialAttempt);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialAttempt || !attemptId) return;
    let active = true;
    setLoading(true);
    setError('');

    fetch(`/api/formal/attempts/${attemptId}`, { cache: 'no-store' })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || '结果加载失败。');
        return payload;
      })
      .then((payload) => {
        if (active) setAttempt(payload);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attemptId, initialAttempt]);

  const status = resolveStatus(attempt);
  const statusInfo = statusCopy[status] ?? statusCopy.not_passed;
  const scoreStyle = { '--score': `${attempt?.score ?? 0}%` };
  const manualItems = attempt?.manualReviewItems ?? [];
  const canRetry = ['not_passed', 'failed', 'manual_review_returned', 'homework_returned'].includes(status);
  const objectiveFeedback = useMemo(() => attempt?.answers ?? [], [attempt]);

  if (loading) {
    return (
      <main className="mobile-page formal-page-shell">
        <section className="state-panel">
          <LoaderCircle className="spin-icon" size={24} aria-hidden="true" />
          <h1>正在读取测验结果</h1>
          <p>系统正在调用 `/api/formal/attempts/{attemptId}`。</p>
        </section>
      </main>
    );
  }

  if (error || !attempt) {
    return (
      <main className="mobile-page formal-page-shell">
        <section className="state-panel">
          <h1>结果暂不可用</h1>
          <p>{error || '未找到该 attempt。'}</p>
          <Link className="primary-button" href="/learn">
            返回学习地图
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mobile-page formal-page-shell result-mobile-shell">
      <header className="mobile-header">
        <Link className="ghost-button" href="/learn">
          <ArrowLeft size={18} aria-hidden="true" />
          学习地图
        </Link>
        <span className={`status-pill ${statusInfo.tone}`}>{statusInfo.label}</span>
      </header>

      <section className="result-card result-panel">
        <div className="result-summary">
          <div>
            <p className="eyebrow">{attempt.checkpointTitle}</p>
            <h1 className="task-title">{statusInfo.title}</h1>
            <p className="page-copy">{statusInfo.copy}</p>
          </div>
          <div className="result-score" style={scoreStyle} aria-label={`本次客观得分 ${attempt.score} 分`}>
            <div>
              <strong>{attempt.score}</strong>
              <div className="eyebrow">/100</div>
            </div>
          </div>
        </div>
        <div className="metric-grid result-metric-grid">
          <div className="metric-card stat-card">
            <strong>{attempt.passScore}</strong>
            <span>达标线</span>
          </div>
          <div className="metric-card stat-card">
            <strong>{attempt.objectivePassed ? '达标' : '未达标'}</strong>
            <span>客观题</span>
          </div>
          <div className="metric-card stat-card">
            <strong>{manualItems.length}</strong>
            <span>人工复核题</span>
          </div>
          <div className="metric-card stat-card">
            <strong>{attempt.submittedAt}</strong>
            <span>提交时间</span>
          </div>
        </div>
      </section>

      {manualItems.length > 0 ? (
        <section aria-labelledby="manual-review-title">
          <div className="section-title">
            <h2 id="manual-review-title">人工复核状态</h2>
            <span className="eyebrow">{manualItems.length} 题</span>
          </div>
          <div className="manual-review-list">
            {manualItems.map((item) => (
              <article className="content-card manual-review-card" key={item.id || item.questionId}>
                <div className="task-topline">
                  <span className={`status-pill ${item.status}`}>{statusCopy[item.status]?.label ?? item.status}</span>
                  <span className="status-pill">{item.scoreAwarded ?? '-'} / {item.maxScore} 分</span>
                </div>
                <h3>{item.prompt}</h3>
                <p className="page-copy">{item.answerText}</p>
                {item.reviewComment ? <p className="audit-meta">复核意见：{item.reviewComment}</p> : null}
                {Array.isArray(item.rubric) && item.rubric.length > 0 ? (
                  <ul className="rubric-list">
                    {item.rubric.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="objective-feedback-title">
        <div className="section-title">
          <h2 id="objective-feedback-title">客观题反馈</h2>
          <span className="eyebrow">{objectiveFeedback.length} 题</span>
        </div>
        {objectiveFeedback.length > 0 ? (
          <div className="question-feedback-list">
            {objectiveFeedback.map((answer) => (
              <article className={`question-feedback-card ${answer.correct ? 'passed' : 'failed'}`} key={answer.questionId}>
                <div className="task-topline">
                  <span className={`status-pill ${answer.correct ? 'passed' : 'failed'}`}>
                    {answer.correct ? '正确' : '需复习'}
                  </span>
                  <span className="status-pill">{answer.scoreAwarded} / {answer.maxScore} 分</span>
                </div>
                <h3>{answer.prompt}</h3>
                <dl className="feedback-detail">
                  <div>
                    <dt>你的答案</dt>
                    <dd>{optionSummary(answer)}</dd>
                  </div>
                  <div>
                    <dt>参考答案</dt>
                    <dd>{correctSummary(answer)}</dd>
                  </div>
                  <div>
                    <dt>依据说明</dt>
                    <dd>{answer.explanation}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        ) : (
          <div className="material-block content-card">
            <h3>
              {status === 'passed' ? <Trophy size={17} aria-hidden="true" /> : <Clock3 size={17} aria-hidden="true" />}
              {status === 'passed' ? '本关已完成' : '等待人工复核'}
            </h3>
            <p>{statusInfo.copy}</p>
          </div>
        )}
      </section>

      <div className="sticky-action">
        <div className="sticky-action-inner">
          <Link className="secondary-button" href={`/learn/checkpoints/${attempt.checkpointId}/quiz`}>
            <RotateCcw size={18} aria-hidden="true" />
            {canRetry ? '重新提交' : '查看测验'}
          </Link>
          <Link className="primary-button" href="/learn">
            {status === 'passed' ? <CheckCircle2 size={18} aria-hidden="true" /> : <ShieldCheck size={18} aria-hidden="true" />}
            返回地图
          </Link>
        </div>
      </div>
    </main>
  );
}
