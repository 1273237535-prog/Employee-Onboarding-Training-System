import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Clock3, ExternalLink, FileText, ListChecks, MessageSquareText } from 'lucide-react';
import { learningMap } from '@/src/lib/learning-model.mjs';
import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export const dynamic = 'force-dynamic';

const moduleLabels = {
  culture: '企业文化学习',
  brand_business: '品牌业务学习',
  operating_principles: '做事原则学习',
  user_service: '用户服务学习',
  learning_ecosystem: '学习生态学习',
  final: '综合通关',
};

export function generateStaticParams() {
  return learningMap.checkpoints.map((checkpoint) => ({ id: checkpoint.id }));
}

function MaterialBlock({ block }) {
  if (block.type === 'keypoints') {
    return (
      <article className="material-block content-card">
        <h3>{block.title}</h3>
        <ul>
          {block.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </article>
    );
  }

  if (block.type === 'steps') {
    return (
      <article className="material-block content-card">
        <h3>{block.title}</h3>
        <ol>
          {block.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </article>
    );
  }

  if (block.type === 'source') {
    return (
      <article className="material-block content-card">
        <h3>{block.title}</h3>
        {block.href ? (
          <a className="source-link" href={block.href} target="_blank" rel="noreferrer">
            <ExternalLink size={16} aria-hidden="true" />
            {block.body}
          </a>
        ) : (
          <div className="source-reference">
            <strong>{block.sourceTitle ?? block.body}</strong>
            <span>{block.dingtalkSource}</span>
            <code>{block.sourcePath}</code>
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="material-block content-card">
      <h3>{block.title}</h3>
      <p>{block.body}</p>
    </article>
  );
}

export default async function CheckpointPage({ params }) {
  const { id } = await params;
  let checkpoint;

  try {
    checkpoint = await getServerLearningService().getCheckpoint(id);
  } catch {
    notFound();
  }

  const isLocked = checkpoint.status === 'locked';
  const isContentBlocked = checkpoint.review?.publishStatus === 'blocked';

  return (
    <main className="mobile-page phone-shell">
      <div className="phone-status" aria-hidden="true">
        <span>9:41</span>
        <span className="phone-signal">● ●</span>
      </div>
      <div className="h5-topbar">
        <span className="h5-title">
          <img src="/brand/zqf-icon-clean.png" alt="" />
          关卡详情
        </span>
      </div>

      <header className="mobile-header">
        <Link className="ghost-button" href="/learn">
          <ArrowLeft size={18} aria-hidden="true" />
          学习地图
        </Link>
        <span className={`status-pill ${checkpoint.status}`}>
          第 {checkpoint.order} 关
        </span>
      </header>

      <section className="hero-card detail-hero">
        <div className="task-topline">
          <span className="status-pill current">{moduleLabels[checkpoint.moduleType] ?? '学习模块'}</span>
          <span className="status-pill">
            <Clock3 size={14} aria-hidden="true" />
            {checkpoint.estimatedMinutes} 分钟
          </span>
          <span className="status-pill">
            <ListChecks size={14} aria-hidden="true" />
            {checkpoint.passScore} 分达标
          </span>
        </div>
        <h1 className="task-title">{checkpoint.title}</h1>
        <p className="page-copy">{checkpoint.subtitle}</p>
      </section>

      {isContentBlocked ? (
        <section className="review-box" aria-live="polite">
          <strong>内容待业务确认</strong>
          <p className="page-copy" style={{ marginTop: 8 }}>
            本关内容已按当前资料整理，仍在等待正式原文或业务复核。请以导师和后续通知为准。
          </p>
        </section>
      ) : null}

      <section aria-labelledby="materials-title">
        <div className="section-title">
          <h2 id="materials-title">学习材料</h2>
          <span className="eyebrow">
            <FileText size={13} aria-hidden="true" /> 结构化图文
          </span>
        </div>
        <div className="material-list">
          {checkpoint.materials.length > 0 ? (
            checkpoint.materials.map((block) => <MaterialBlock block={block} key={block.id} />)
          ) : (
            <div className="empty-state">当前关卡还没有导入学习材料。</div>
          )}
        </div>
      </section>

      <section className="material-block content-card" style={{ marginTop: 14 }}>
        <h3>
          <MessageSquareText size={16} aria-hidden="true" /> 测验说明
        </h3>
        <p>学习完成后进入测验。系统会记录本次答题、分数和最终通关状态。</p>
      </section>

      <div className="sticky-action">
        <div className="sticky-action-inner">
          <Link className="secondary-button" href="/learn">
            返回
          </Link>
          {isLocked ? (
            <button className="primary-button" disabled type="button">
              未解锁
            </button>
          ) : (
            <Link className="primary-button" href={`/learn/checkpoints/${checkpoint.id}/quiz`}>
              开始测验
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
