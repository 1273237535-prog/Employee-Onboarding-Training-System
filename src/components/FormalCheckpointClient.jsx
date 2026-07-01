'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, FileText, LoaderCircle, RotateCcw } from 'lucide-react';

const typeLabels = {
  fill_blank: '填空题',
  single_choice: '单选题',
  multiple_choice: '多选题',
  subjective: '主观题',
};

export function FormalCheckpointClient({ checkpointId }) {
  const [checkpoint, setCheckpoint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadCheckpoint() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/formal/checkpoints/${checkpointId}/quiz`, { cache: 'no-store' });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'checkpoint 加载失败。');
      setCheckpoint(payload);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCheckpoint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkpointId]);

  const typeSummary = useMemo(() => {
    const counts = new Map();
    for (const question of checkpoint?.questions ?? []) {
      counts.set(question.type, (counts.get(question.type) ?? 0) + 1);
    }
    return [...counts.entries()].map(([type, count]) => ({ type, count }));
  }, [checkpoint]);

  if (loading) {
    return (
      <main className="mobile-page formal-page-shell">
        <section className="state-panel">
          <LoaderCircle className="spin-icon" size={24} aria-hidden="true" />
          <h1>正在加载 checkpoint</h1>
          <p>系统正在读取正式题库公开题目。</p>
        </section>
      </main>
    );
  }

  if (error || !checkpoint) {
    return (
      <main className="mobile-page formal-page-shell">
        <section className="state-panel">
          <h1>checkpoint 暂不可用</h1>
          <p>{error || '未找到该 checkpoint。'}</p>
          <div className="action-row">
            <button className="secondary-button" type="button" onClick={loadCheckpoint}>
              <RotateCcw size={17} aria-hidden="true" />
              重试
            </button>
            <Link className="primary-button" href="/learn">
              返回学习地图
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mobile-page formal-page-shell">
      <header className="mobile-header">
        <Link className="ghost-button" href="/learn">
          <ArrowLeft size={18} aria-hidden="true" />
          学习地图
        </Link>
        <span className="status-pill">{checkpoint.questions.length} 题</span>
      </header>

      <section className="task-panel hero-card">
        <span className="status-pill current">
          <FileText size={14} aria-hidden="true" />
          正式 checkpoint
        </span>
        <h1 className="task-title">{checkpoint.title}</h1>
        <p className="page-copy">
          达标线 {checkpoint.passScore} 分。题目已由后端隐藏 answer、explanation、source、review 等敏感字段。
        </p>
        <div className="coverage-cell">
          {typeSummary.map((item) => (
            <span className="status-pill" key={item.type}>
              {typeLabels[item.type] ?? item.type} {item.count}
            </span>
          ))}
        </div>
        <Link className="primary-button" href={`/learn/checkpoints/${checkpoint.id}/quiz`}>
          开始正式测验
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </section>

      <section aria-labelledby="question-preview-title">
        <div className="section-title">
          <h2 id="question-preview-title">题型预览</h2>
          <span className="eyebrow">不展示答案</span>
        </div>
        <div className="question-list">
          {checkpoint.questions.slice(0, 5).map((question, index) => (
            <article className="content-card question-preview-card" key={question.id}>
              <div className="task-topline">
                <span className="status-pill">第 {index + 1} 题</span>
                <span className="status-pill">{typeLabels[question.type] ?? question.type}</span>
                <span className="status-pill">{question.score} 分</span>
              </div>
              <h3>{question.prompt}</h3>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
