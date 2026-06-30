import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Clock3, LockKeyhole, Map, ShieldCheck } from 'lucide-react';
import { brandUi, getStatusLabel } from '@/src/lib/learning-model.mjs';
import { getServerLearningService } from '@/src/lib/server-learning-service.mjs';

export const dynamic = 'force-dynamic';

const moduleLabels = {
  culture: '企业文化',
  brand_business: '品牌业务',
  operating_principles: '做事原则',
  user_service: '用户服务',
  learning_ecosystem: '学习生态',
  final: '综合通关',
};

function CheckpointIcon({ status }) {
  if (status === 'passed') return <CheckCircle2 size={18} aria-hidden="true" />;
  if (status === 'in_progress') return <BookOpen size={18} aria-hidden="true" />;
  if (status === 'locked') return <LockKeyhole size={18} aria-hidden="true" />;
  return <Map size={18} aria-hidden="true" />;
}

export default async function LearnPage() {
  const home = await getServerLearningService().getLearningHome();
  const next = home.nextCheckpoint;

  return (
    <main className="mobile-page">
      <header className="mobile-header">
        <div>
          <p className="eyebrow">钉钉 H5 微应用</p>
          <p className="brand-slogan">{brandUi.slogan}</p>
          <h1 className="page-title">今天的学习任务</h1>
          <p className="page-copy">
            {home.learner.name} · {home.learner.department} · 导师 {home.learner.mentor}
          </p>
        </div>
        <Link className="icon-button" href="/admin" title="管理端" aria-label="打开管理端">
          <ShieldCheck size={19} aria-hidden="true" />
        </Link>
      </header>

      <section className="task-panel" aria-labelledby="next-task-title">
        <div className="task-topline">
          <span className="status-pill current">
            <BookOpen size={14} aria-hidden="true" />
            下一关
          </span>
          <span className="status-pill">
            <Clock3 size={14} aria-hidden="true" />
            {next.estimatedMinutes} 分钟
          </span>
        </div>
        <h2 className="task-title" id="next-task-title">
          {next.title}
        </h2>
        <p className="page-copy">{next.subtitle}</p>
        <div className="section-title">
          <span className="eyebrow">总进度 {home.progress.percent}%</span>
          <span className="eyebrow">
            {home.progress.completedCount}/{home.progress.totalCount} 已通关
          </span>
        </div>
        <div className="progress-strip" aria-label={`总进度 ${home.progress.percent}%`}>
          <span style={{ width: `${home.progress.percent}%` }} />
        </div>
        <div style={{ marginTop: 16 }}>
          <Link className="primary-button" href={`/learn/checkpoints/${next.id}`}>
            继续学习
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="metric-grid" aria-label="学习摘要">
        <div className="metric-card">
          <strong>{home.progress.completedCount}</strong>
          <span>已通关</span>
        </div>
        <div className="metric-card">
          <strong>{home.progress.totalCount - home.progress.completedCount}</strong>
          <span>待完成</span>
        </div>
        <div className="metric-card">
          <strong>{next.passScore}</strong>
          <span>本关达标线</span>
        </div>
      </section>

      <section aria-labelledby="map-title">
        <div className="section-title">
          <h2 id="map-title">学习地图</h2>
          <span className="eyebrow">按顺序通关</span>
        </div>
        <div className="checkpoint-list">
          {home.progress.checkpoints.map((item) => {
            const progress = item.progress;
            const isLocked = progress.status === 'locked';
            const content = (
              <>
                <div className={`checkpoint-marker ${progress.status}`}>
                  <CheckpointIcon status={progress.status} />
                </div>
                <div>
                  <h3 className="checkpoint-title">
                    第 {item.order} 关 · {item.title}
                  </h3>
                  <p className="checkpoint-copy">{item.subtitle}</p>
                  <div className="meta-row" style={{ justifyContent: 'flex-start', marginTop: 8 }}>
                    <span className="status-pill">{moduleLabels[item.moduleType] ?? '学习模块'}</span>
                    <span className={`status-pill ${progress.status}`}>{getStatusLabel(progress.status)}</span>
                    <span className="status-pill">{item.estimatedMinutes} 分钟</span>
                  </div>
                </div>
                <ChevronRight size={18} color={isLocked ? '#8b9692' : '#18211f'} aria-hidden="true" />
              </>
            );

            return isLocked ? (
              <div className="checkpoint-item" key={item.id} aria-disabled="true">
                {content}
              </div>
            ) : (
              <Link className="checkpoint-item" href={`/learn/checkpoints/${item.id}`} key={item.id}>
                {content}
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
