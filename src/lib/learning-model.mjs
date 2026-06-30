const SOURCES = {
  cultureHandbook: {
    type: 'local-obsidian',
    title: '醉清风企业文化手册全文251223',
    path: 'obsidian-export/钉钉文档导入/01 醉清风企业文化手册全文251223.md',
    dingtalkSource: '钉钉主文档阅读整理',
  },
  brandIntro: {
    type: 'local-obsidian',
    title: '醉清风公司及品牌标准简介251218',
    path: 'obsidian-export/钉钉文档导入/02 醉清风公司及品牌标准简介251218.md',
    dingtalkSource: '钉钉附件文档',
  },
  cultureStandard: {
    type: 'local-obsidian',
    title: '醉清风企业文化标准解析2511',
    path: 'obsidian-export/钉钉文档导入/03 醉清风企业文化标准解析2511.md',
    dingtalkSource: '钉钉附件文档',
  },
  oldYangQuestions: {
    type: 'local-obsidian',
    title: '问老杨-关于醉清风的52个问题',
    path: 'obsidian-export/钉钉文档导入/05 问老杨-关于醉清风的52个问题.md',
    dingtalkSource: '钉钉文档阅读整理',
  },
  userCases: {
    type: 'local-obsidian',
    title: '醉清风用户说-红黑榜',
    path: 'obsidian-export/钉钉文档导入/08 用户说-醉清风的红黑榜.md',
    dingtalkSource: '钉钉文档阅读整理',
  },
  noList: {
    type: 'local-obsidian',
    title: '附录：宣言与不做清单',
    path: 'obsidian-export/钉钉文档导入/09 附录-宣言与不做清单.md',
    dingtalkSource: '钉钉主文档附录',
  },
  projectSummary: {
    type: 'local-project-doc',
    title: '内部学习通关系统项目讨论总结',
    path: 'docs/内部学习通关系统项目讨论总结.md',
    dingtalkSource: '项目基线文档',
  },
  weeklyReview: {
    type: 'local-obsidian',
    title: '老杨的周报分享',
    path: 'obsidian-export/钉钉文档导入/11 老杨的周报分享.md',
    dingtalkSource: '钉钉附件文档',
  },
};

function makeReview(source, overrides = {}) {
  return {
    sourceTitle: source.title,
    sourcePath: source.path,
    status: 'reviewed',
    reviewer: '产品验收内容复核',
    version: 'content-v1-2026-06-30',
    updatedAt: '2026-06-30',
    publishStatus: 'pilot_ready',
    ...overrides,
  };
}

function reviewForCheckpoint(checkpoint) {
  if (checkpoint.id === 'learning-ecosystem') {
    return makeReview(checkpoint.source, {
      status: 'pending_source_confirmation',
      reviewer: undefined,
      pendingReviewer: '业务负责人',
      updatedAt: undefined,
      pendingReason: '缺正式学习生态手册/学习地图原文，待业务确认',
      publishStatus: 'blocked',
      version: 'draft-2026-06-30',
    });
  }

  if (checkpoint.id === 'final-gate') {
    return makeReview(checkpoint.source, {
      status: 'pending_content_review',
      reviewer: undefined,
      pendingReviewer: '业务负责人',
      updatedAt: undefined,
      pendingReason: '综合通关包含待确认学习生态内容，需业务复核后上线',
      publishStatus: 'blocked',
      version: 'draft-2026-06-30',
    });
  }

  return makeReview(checkpoint.source);
}

function withReviewMetadata(map) {
  return {
    ...map,
    checkpoints: map.checkpoints.map((checkpoint) => {
      const checkpointReview = reviewForCheckpoint(checkpoint);
      return {
        ...checkpoint,
        review: checkpoint.review ?? checkpointReview,
        materials: checkpoint.materials.map((material) => ({
          ...material,
          review: material.review ?? checkpointReview,
        })),
        quiz: {
          ...checkpoint.quiz,
          questions: checkpoint.quiz.questions.map((question) => ({
            ...question,
            review: question.review ?? checkpointReview,
            answerReview: question.answerReview ?? checkpointReview,
            explanationReview: question.explanationReview ?? checkpointReview,
          })),
        },
      };
    }),
  };
}

function sourceBlock(id, source) {
  return {
    id,
    type: 'source',
    title: '资料来源',
    body: source.title,
    sourceTitle: source.title,
    sourcePath: source.path,
    dingtalkSource: source.dingtalkSource,
  };
}

export const learningMap = withReviewMetadata({
  id: 'zuiqingfeng-onboarding-2026',
  title: '醉清风新人学习通关',
  description:
    '围绕醉清风企业文化、学习生态、测验通关和失败复习，完成新人第一阶段学习闭环。',
  checkpoints: [
    {
      id: 'origin-principles',
      moduleType: 'culture',
      order: 1,
      title: '2008 起源与四个宗旨',
      subtitle: '从醉清风商城淘宝店理解健康、实惠、品位、私密',
      estimatedMinutes: 12,
      status: 'completed',
      passScore: 80,
      source: SOURCES.cultureHandbook,
      materials: [
        {
          id: 'origin-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '醉清风源于 2008 年 4 月创立的“醉清风商城”淘宝店。新人需要理解公司不是泛化零售组织，而是长期聚焦两性健康用品的品牌运营组织。',
        },
        {
          id: 'origin-principle-list',
          type: 'keypoints',
          title: '早期四个经营宗旨',
          points: [
            '健康：成人用品属于健康行业，不能损害用户健康。',
            '实惠：不牟暴利，只赚合理利润。',
            '品位：两性健康用品应是更高生活品质的一部分。',
            '私密：保护用户隐私是行业基本承诺。',
          ],
        },
        {
          id: 'origin-note',
          type: 'note',
          title: '为什么先学起源',
          body:
            '“健康、实惠、品位、私密”不是包装词，它解释了醉清风为什么从一开始就要避开低俗、暴利和伤害用户信任的做法。',
        },
        sourceBlock('origin-source', SOURCES.cultureHandbook),
      ],
      quiz: {
        questions: [
          {
            id: 'q1',
            type: 'single',
            prompt: '醉清风最早起源于什么？',
            options: [
              { id: 'a', label: '2008 年 4 月创立的“醉清风商城”淘宝店' },
              { id: 'b', label: '线下加盟连锁门店' },
              { id: 'c', label: '泛消费品代运营公司' },
            ],
            answer: ['a'],
            explanation: '企业文化手册写明，公司最早从 2008 年 4 月的“醉清风商城”淘宝店起步。',
          },
          {
            id: 'q2',
            type: 'multiple',
            prompt: '早期四个经营宗旨包括哪些？',
            options: [
              { id: 'a', label: '健康' },
              { id: 'b', label: '实惠' },
              { id: 'c', label: '品位' },
              { id: 'd', label: '私密' },
            ],
            answer: ['a', 'b', 'c', 'd'],
            explanation: '健康、实惠、品位、私密是醉清风早期就写下的经营宗旨。',
          },
          {
            id: 'q3',
            type: 'single',
            prompt: '“私密”在两性健康行业中主要意味着什么？',
            options: [
              { id: 'a', label: '保护用户隐私是基本承诺' },
              { id: 'b', label: '尽量少记录用户问题' },
              { id: 'c', label: '只关注包装是否好看' },
            ],
            answer: ['a'],
            explanation: '企业文化手册把保护用户隐私列为行业基本承诺。',
          },
        ],
      },
    },
    {
      id: 'mission-vision-values',
      moduleType: 'culture',
      order: 2,
      title: '使命愿景价值观',
      subtitle: '理解为什么存在、要去哪里、怎样判断对错',
      estimatedMinutes: 18,
      status: 'current',
      passScore: 80,
      source: SOURCES.cultureStandard,
      materials: [
        {
          id: 'mvv-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '企业文化由使命、愿景、价值观构成。醉清风的核心竞争力，是全体醉清风人对使命、愿景、价值观的认同、确信和践行。',
        },
        {
          id: 'mission-vision-points',
          type: 'keypoints',
          title: '标准答案',
          points: [
            '使命：让性更健康、更愉悦、更和谐。',
            '愿景：成为世界第一的两性健康用品公司。',
            '价值观：本分、用户第一。',
          ],
        },
        {
          id: 'world-first-note',
          type: 'note',
          title: '世界第一不是单纯销售额第一',
          body:
            '“世界第一”要同时理解为好、强、大：标准第一、用户喜爱、员工幸福、对社会有贡献，经营更健康、更长久，企业规模全球领先。',
        },
        {
          id: 'benfen-points',
          type: 'keypoints',
          title: '本分与用户第一',
          points: [
            '本分：平常心，想长远，看本质。',
            '本分：做正确的事，不做不该做的事。',
            '本分：不占便宜，反求诸己。',
            '用户第一：永远站在用户角度，以用户需求为导向，持续创造用户价值。',
          ],
        },
        sourceBlock('mvv-source', SOURCES.cultureStandard),
      ],
      quiz: {
        questions: [
          {
            id: 'q1',
            type: 'single',
            prompt: '醉清风的使命是什么？',
            options: [
              { id: 'a', label: '让性更健康、更愉悦、更和谐' },
              { id: 'b', label: '成为销售额最高的综合零售公司' },
              { id: 'c', label: '用更低价格覆盖所有消费品类' },
            ],
            answer: ['a'],
            explanation: '《醉清风企业文化标准解析2511》明确使命是“让性更健康、更愉悦、更和谐”。',
          },
          {
            id: 'q2',
            type: 'single',
            prompt: '如何理解“成为世界第一的两性健康用品公司”？',
            options: [
              { id: 'a', label: '不是单纯销售额第一，而是好、强、大' },
              { id: 'b', label: '只要规模最大就可以忽略经营质量' },
              { id: 'c', label: '短期排名比用户价值更重要' },
            ],
            answer: ['a'],
            explanation: '愿景解释强调“世界第一”不是单纯销售额第一，而是好、强、大。',
          },
          {
            id: 'q3',
            type: 'multiple',
            prompt: '“本分”的标准包括哪些？',
            options: [
              { id: 'a', label: '平常心，想长远，看本质' },
              { id: 'b', label: '优先追逐短期利润和风口' },
              { id: 'c', label: '做正确的事，不做不该做的事' },
              { id: 'd', label: '不占便宜，反求诸己' },
            ],
            answer: ['a', 'c', 'd'],
            explanation:
              '标准解析把价值观概括为“本分、用户第一”；其中本分要求平常心、想长远、看本质，做正确的事，不占便宜并反求诸己。',
          },
        ],
      },
    },
    {
      id: 'learning-ecosystem',
      moduleType: 'learning_ecosystem',
      order: 3,
      title: '学习生态与通关规则',
      subtitle: '掌握资料入口、导师机制、学习地图节奏、复盘动作和达标规则',
      estimatedMinutes: 14,
      status: 'locked',
      passScore: 80,
      source: SOURCES.projectSummary,
      materials: [
        {
          id: 'ecosystem-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '项目基线要求新人从钉钉工作台入口进入 H5 微应用，看到统一学习地图，按关卡完成学习、测验和通关。学习内容来自系统自己的内容库，不在新人端实时读取钉钉知识库。',
        },
        {
          id: 'ecosystem-entry-points',
          type: 'keypoints',
          title: '资料入口',
          points: [
            '钉钉工作台入口：用于进入新人学习系统并识别身份。',
            '统一学习地图：用于查看当前关卡、已通关关卡和后续锁定关卡。',
            '系统自己的内容库：用于稳定展示整理后的学习材料、题目和来源。',
            '资料来源块：保留本地资料标题、路径或钉钉来源字段，便于追溯。',
          ],
        },
        {
          id: 'ecosystem-cadence',
          type: 'steps',
          title: '学习地图节奏',
          steps: [
            '第 1 天：确认钉钉入口、学习地图、导师和当前关卡。',
            '第 2-3 天：完成企业文化主线学习和第一次测验。',
            '第 4-5 天：完成学习生态、通关规则和失败复习动作。',
            '每周复盘：同步学习进展、卡点、下一步动作和需要导师确认的问题。',
          ],
        },
        {
          id: 'ecosystem-mentor-review',
          type: 'note',
          title: '导师机制与复盘动作',
          body:
            '导师不是替新人答题的人，而是帮助确认资料入口、理解卡点、校准下一步学习动作的人。周报资料强调复盘和协同，学习复盘也要聚焦进度、问题、责任人和下一步时间。',
        },
        {
          id: 'ecosystem-pass-rules',
          type: 'keypoints',
          title: '通关规则',
          points: [
            '每个关卡包含学习材料。',
            '学习完成后进入测验。',
            '测验达到设定分数后通关。',
            '系统记录每次答题、测验成绩和最终通关状态。',
            '未达标时进入失败复习，先看错题反馈，再重新测验。',
          ],
        },
        sourceBlock('ecosystem-source-project', SOURCES.projectSummary),
        sourceBlock('ecosystem-source-review', SOURCES.weeklyReview),
      ],
      quiz: {
        questions: [
          {
            id: 'q1',
            type: 'single',
            prompt: '新人遇到资料入口不清楚时，第一步应该做什么？',
            options: [
              { id: 'a', label: '先回到统一学习地图确认当前关卡和资料来源，再向导师确认卡点' },
              { id: 'b', label: '跳过材料，直接反复提交测验' },
              { id: 'c', label: '等待管理员线下单独通知' },
            ],
            answer: ['a'],
            explanation:
              '项目基线要求新人从统一学习地图进入关卡学习；导师机制用于确认资料入口、理解卡点和校准下一步动作。',
          },
          {
            id: 'q2',
            type: 'multiple',
            prompt: '一次有效的学习复盘应该包含哪些内容？',
            options: [
              { id: 'a', label: '已完成的关卡和当前进度' },
              { id: 'b', label: '无关流水账和情绪宣泄' },
              { id: 'c', label: '卡点、需要导师确认的问题' },
              { id: 'd', label: '下一步动作和时间' },
            ],
            answer: ['a', 'c', 'd'],
            explanation:
              '周报资料强调复盘和协同。新人复盘应聚焦进度、卡点、需要确认的问题、下一步动作和时间。',
          },
          {
            id: 'q3',
            type: 'single',
            prompt: '第一周版本的通关规则是什么？',
            options: [
              { id: 'a', label: '只要打开页面就自动通关' },
              { id: 'b', label: '学习完成后进入测验，测验达到设定分数后通关' },
              { id: 'c', label: '只看最后一次口头确认，不记录答题' },
            ],
            answer: ['b'],
            explanation:
              '项目总结明确：每个关卡包含学习材料，学习完成后进入测验，测验达到设定分数后通关，并记录每次答题和最终通关状态。',
          },
        ],
      },
    },
    {
      id: 'not-to-do-list',
      moduleType: 'culture',
      order: 4,
      title: '不做清单与底线',
      subtitle: '通过选择不做什么理解本分、长期主义和合规经营',
      estimatedMinutes: 16,
      status: 'locked',
      passScore: 80,
      source: SOURCES.noList,
      materials: [
        {
          id: 'no-list-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '不做清单说明：人们关注我们，往往因为我们做了什么；但我们之所以成为我们，更多因为我们选择不做什么。',
        },
        {
          id: 'no-list-key-items',
          type: 'keypoints',
          title: '新人必须知道的底线',
          points: [
            '不卖口服“壮阳药”，即使当时它占店铺一半利润。',
            '不割加盟韭菜，不以加盟费、保证金等名义收割客户。',
            '不卖假货、水货、A货、来源存疑的货物。',
            '不卖催情水、增大膏等智商税产品。',
            '不用杠杆，从不借钱。',
            '不搞所谓多元化，专注两性健康用品行业。',
          ],
        },
        {
          id: 'no-list-case',
          type: 'note',
          title: '案例理解',
          body:
            '短期利润不是最高标准。合规、用户健康、行业生态、供应链关系，都是醉清风长期经营的一部分。',
        },
        sourceBlock('no-list-source', SOURCES.noList),
      ],
      quiz: {
        questions: [
          {
            id: 'q1',
            type: 'single',
            prompt: '当口服“壮阳药”利润很高时，符合不做清单的选择是什么？',
            options: [
              { id: 'a', label: '换一个更隐蔽的名称继续销售' },
              { id: 'b', label: '不卖口服“壮阳药”，避免法律与健康风险' },
              { id: 'c', label: '只在短期活动中少量销售' },
            ],
            answer: ['b'],
            explanation: '不卖口服“壮阳药”体现了做正确的事、不赚不该赚的钱，也保护用户健康。',
          },
          {
            id: 'q2',
            type: 'multiple',
            prompt: '以下哪些属于不做清单里的底线？',
            options: [
              { id: 'a', label: '不卖假货、水货、A货' },
              { id: 'b', label: '用加盟费和保证金收割客户' },
              { id: 'c', label: '不用杠杆，从不借钱' },
              { id: 'd', label: '不搞所谓多元化' },
            ],
            answer: ['a', 'c', 'd'],
            explanation: '附录明确提到不卖假货、水货、A货，不用杠杆，不搞所谓多元化；收割客户与不做清单相反。',
          },
          {
            id: 'q3',
            type: 'single',
            prompt: '员工发现某个做法可能“不应该做”时，最合适的动作是什么？',
            options: [
              { id: 'a', label: '主动反馈风险，并回到本分、用户第一和合规底线判断' },
              { id: 'b', label: '先等别人指出问题' },
              { id: 'c', label: '只要短期能赚钱就继续推进' },
            ],
            answer: ['a'],
            explanation: '不做清单要求员工能主动识别“不应该做”的事情，并用本分和用户第一校准选择。',
          },
        ],
      },
    },
    {
      id: 'user-first-privacy',
      moduleType: 'culture',
      order: 5,
      title: '用户第一与专业表达',
      subtitle: '把尊重、隐私和去污名化落到服务动作里',
      estimatedMinutes: 15,
      status: 'locked',
      passScore: 80,
      source: SOURCES.userCases,
      materials: [
        {
          id: 'user-first-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '用户第一不是用户说什么就卖什么，而是先理解真实需求，再以专业、尊重、不评判的方式回应。',
        },
        {
          id: 'user-first-points',
          type: 'keypoints',
          title: '两性健康服务要求',
          points: [
            '用户常带着羞耻、担心被发现、怕被评价等情绪。',
            '客服和内容表达要做到不评判、不猎奇、不羞辱。',
            '好的表达能把“难以启齿”转化为“健康自我照顾”。',
            '保护隐私是用户第一在两性健康行业的基础动作。',
          ],
        },
        {
          id: 'user-first-note',
          type: 'note',
          title: '与使命的关系',
          body:
            '让性更健康、更愉悦、更和谐，要求员工用阳光、专业、包容的语言服务用户，而不是制造羞耻或焦虑。',
        },
        sourceBlock('user-first-source', SOURCES.userCases),
      ],
      quiz: {
        questions: [
          {
            id: 'q1',
            type: 'single',
            prompt: '用户第一在咨询场景中首先要求什么？',
            options: [
              { id: 'a', label: '理解真实需求，再做专业回应' },
              { id: 'b', label: '用户问什么就立刻推最贵产品' },
              { id: 'c', label: '用猎奇语言制造焦虑' },
            ],
            answer: ['a'],
            explanation: '用户第一要求站在用户角度，先理解需求，再持续创造用户价值。',
          },
          {
            id: 'q2',
            type: 'multiple',
            prompt: '专业表达应该避免哪些做法？',
            options: [
              { id: 'a', label: '评判用户' },
              { id: 'b', label: '猎奇化描述' },
              { id: 'c', label: '羞辱用户' },
              { id: 'd', label: '尊重隐私' },
            ],
            answer: ['a', 'b', 'c'],
            explanation: '用户说红黑榜强调不评判、不猎奇、不羞辱；尊重隐私是应该做的。',
          },
          {
            id: 'q3',
            type: 'single',
            prompt: '好的两性健康表达应该把产品和服务转化为什么？',
            options: [
              { id: 'a', label: '健康自我照顾' },
              { id: 'b', label: '羞耻和隐瞒' },
              { id: 'c', label: '单纯参数堆砌' },
            ],
            answer: ['a'],
            explanation: '材料指出，好的表达能把产品从“难以启齿”转化为“健康自我照顾”。',
          },
        ],
      },
    },
    {
      id: 'final-gate',
      moduleType: 'final',
      order: 6,
      title: '综合通关与失败复习',
      subtitle: '复核文化主线、学习生态、通关规则和失败复习动作',
      estimatedMinutes: 20,
      status: 'locked',
      passScore: 85,
      source: SOURCES.oldYangQuestions,
      materials: [
        {
          id: 'final-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '结业测验不是背诵口号，而是确认新人能用醉清风的文化标准和学习生态规则做判断：为什么存在、怎样学习、怎样通关，以及未达标时如何复习。',
        },
        {
          id: 'final-review',
          type: 'keypoints',
          title: '复核清单',
          points: [
            '2008 起源和健康、实惠、品位、私密。',
            '使命：让性更健康、更愉悦、更和谐。',
            '愿景：成为世界第一的两性健康用品公司。',
            '价值观：本分、用户第一。',
            '不做清单：用拒绝短期诱惑守住长期价值。',
            '学习生态：统一学习地图、导师确认、每周复盘、达标通关、失败复习。',
          ],
        },
        sourceBlock('final-source', SOURCES.oldYangQuestions),
      ],
      quiz: {
        questions: [
          {
            id: 'q1',
            type: 'single',
            prompt: '醉清风企业文化的核心竞争力来自哪里？',
            options: [
              { id: 'a', label: '全体醉清风人对使命、愿景、价值观的认同、确信和践行' },
              { id: 'b', label: '只依赖当前渠道优势' },
              { id: 'c', label: '只依赖短期促销能力' },
            ],
            answer: ['a'],
            explanation: '企业文化标准解析把核心竞争力定义为全体醉清风人对使命、愿景、价值观的认同、确信和践行。',
          },
          {
            id: 'q2',
            type: 'multiple',
            prompt: '以下哪些判断符合醉清风文化？',
            options: [
              { id: 'a', label: '用户第一是最大的本分' },
              { id: 'b', label: '不做清单体现长期主义和合规经营' },
              { id: 'c', label: '世界第一不是单纯销售额第一' },
              { id: 'd', label: '短期利润可以覆盖所有底线问题' },
            ],
            answer: ['a', 'b', 'c'],
            explanation: '用户第一、本分、不做清单和好强大的愿景解释共同构成文化判断标准。',
          },
          {
            id: 'q3',
            type: 'single',
            prompt: '入职通关后，下一步最应该进入什么状态？',
            options: [
              { id: 'a', label: '在岗位任务中继续用文化标准做选择和复盘' },
              { id: 'b', label: '停止学习记录' },
              { id: 'c', label: '只等月底考试' },
            ],
            answer: ['a'],
            explanation: '文化通关是岗位学习的起点，后续要在真实业务场景中持续践行。',
          },
        ],
      },
    },
  ],
});

export function buildContentAudit(map = learningMap) {
  const checkpoints = map.checkpoints.map((checkpoint) => {
    const checkpointReview =
      checkpoint.review ??
      makeReview({
        title: checkpoint.source?.title ?? checkpoint.sourceUrl ?? checkpoint.title,
        path: checkpoint.source?.path ?? checkpoint.sourceUrl ?? '',
      });
    const reviews = [
      checkpointReview,
      ...checkpoint.materials.map((material) => material.review ?? checkpointReview),
      ...checkpoint.quiz.questions.flatMap((question) => [
        question.review ?? checkpointReview,
        question.answerReview ?? question.review ?? checkpointReview,
        question.explanationReview ?? question.review ?? checkpointReview,
      ]),
    ];
    const hasBlocked = reviews.some((review) => review.publishStatus === 'blocked');
    const hasPending = reviews.some((review) => review.status !== 'reviewed');

    return {
      checkpointId: checkpoint.id,
      title: checkpoint.title,
      moduleType: checkpoint.moduleType,
      sourceTitle: checkpointReview.sourceTitle,
      sourcePath: checkpointReview.sourcePath,
      reviewStatus: checkpointReview.status,
      reviewer: checkpointReview.reviewer ?? null,
      pendingReviewer: checkpointReview.pendingReviewer ?? null,
      version: checkpointReview.version,
      updatedAt: checkpointReview.updatedAt ?? null,
      pendingReason: checkpointReview.pendingReason ?? null,
      publishStatus: checkpointReview.publishStatus,
      materialCount: checkpoint.materials.length,
      questionCount: checkpoint.quiz.questions.length,
      riskLevel: hasBlocked ? 'blocked' : hasPending ? 'pending' : 'clear',
      riskHint: checkpointReview.pendingReason ?? '已完成内容复核，允许试运行展示',
    };
  });

  return {
    summary: {
      totalCheckpoints: checkpoints.length,
      reviewedCount: checkpoints.filter((checkpoint) => checkpoint.reviewStatus === 'reviewed').length,
      pendingCount: checkpoints.filter((checkpoint) => checkpoint.reviewStatus !== 'reviewed').length,
      blockedCount: checkpoints.filter((checkpoint) => checkpoint.publishStatus === 'blocked').length,
    },
    checkpoints,
  };
}

export const currentLearner = {
  id: 'user-chen',
  name: '陈晓雨',
  department: '客户成功部',
  role: '新人学员',
  mentor: '林绮',
  joinedAt: '2026-06-24',
};

const checkpointProgress = [
  {
    checkpointId: 'origin-principles',
    status: 'passed',
    score: 92,
    attempts: 1,
    completedAt: '2026-06-27 10:18',
  },
  {
    checkpointId: 'mission-vision-values',
    status: 'in_progress',
    score: null,
    attempts: 0,
    completedAt: null,
  },
  {
    checkpointId: 'learning-ecosystem',
    status: 'locked',
    score: null,
    attempts: 0,
    completedAt: null,
  },
  {
    checkpointId: 'not-to-do-list',
    status: 'locked',
    score: null,
    attempts: 0,
    completedAt: null,
  },
  {
    checkpointId: 'user-first-privacy',
    status: 'locked',
    score: null,
    attempts: 0,
    completedAt: null,
  },
  {
    checkpointId: 'final-gate',
    status: 'locked',
    score: null,
    attempts: 0,
    completedAt: null,
  },
];

export const savedAttempts = [
  {
    id: 'attempt-mission-pass',
    checkpointId: 'mission-vision-values',
    checkpointTitle: '使命愿景价值观',
    learnerName: currentLearner.name,
    score: 100,
    passScore: 80,
    passed: true,
    submittedAt: '2026-06-29 14:21',
    resultTitle: '已达标，关卡通过',
    resultCopy: '你已经掌握使命、愿景、本分和用户第一的标准表达，可以进入下一关学习。',
    answers: [],
    incorrectAnswers: [],
  },
  {
    id: 'attempt-mission-retry',
    checkpointId: 'mission-vision-values',
    checkpointTitle: '使命愿景价值观',
    learnerName: currentLearner.name,
    score: 34,
    passScore: 80,
    passed: false,
    submittedAt: '2026-06-29 13:56',
    resultTitle: '还差一步，再试一次',
    resultCopy: '建议回到学习材料，重点复习使命原文和“本分”的三条标准。',
    answers: [],
    incorrectAnswers: [
      {
        questionId: 'q1',
        prompt: '醉清风的使命是什么？',
        explanation: '标准解析明确使命是“让性更健康、更愉悦、更和谐”。',
      },
      {
        questionId: 'q3',
        prompt: '“本分”的标准包括哪些？',
        explanation: '本分要求平常心、想长远、看本质，做正确的事，不占便宜并反求诸己。',
      },
    ],
  },
];

function buildCheckpointRows(overridesById) {
  return learningMap.checkpoints.map((checkpoint) => ({
    checkpointId: checkpoint.id,
    title: checkpoint.title,
    moduleType: checkpoint.moduleType,
    status: 'locked',
    score: null,
    attempts: 0,
    ...(overridesById[checkpoint.id] ?? {}),
  }));
}

function summarizeLearnerForAdmin(learner) {
  const failed = learner.checkpoints.find((checkpoint) => checkpoint.status === 'failed');
  const active = learner.checkpoints.find((checkpoint) => checkpoint.status === 'in_progress');
  const notStarted = learner.checkpoints.find((checkpoint) => checkpoint.status === 'not_started');
  const firstLocked = learner.checkpoints.find((checkpoint) => checkpoint.status === 'locked');
  const stuckCheckpoint = failed ?? active ?? notStarted ?? firstLocked ?? null;
  const scored = learner.checkpoints.filter((checkpoint) => typeof checkpoint.score === 'number');
  const completedCount = learner.checkpoints.filter((checkpoint) => checkpoint.status === 'passed').length;
  const averageScore =
    scored.length === 0 ? null : Math.round(scored.reduce((sum, checkpoint) => sum + checkpoint.score, 0) / scored.length);
  const latestScore = scored.length > 0 ? scored.at(-1).score : null;
  const totalAttempts = learner.checkpoints.reduce((sum, checkpoint) => sum + (checkpoint.attempts ?? 0), 0);
  const needsFollowUp = learner.status === 'needs_attention' || learner.checkpoints.some((checkpoint) => checkpoint.status === 'failed');

  return {
    ...learner,
    progressPercent: Math.round((completedCount / learner.checkpoints.length) * 100),
    averageScore,
    stuckCheckpointId: stuckCheckpoint?.checkpointId ?? null,
    stuckCheckpointTitle: stuckCheckpoint?.title ?? '全部通关',
    latestScore,
    totalAttempts,
    needsFollowUp,
  };
}

const adminLearners = [
  {
    id: 'u-001',
    name: '陈晓雨',
    department: '客户成功部',
    mentor: '林绮',
    progressPercent: 20,
    averageScore: 92,
    status: 'in_progress',
    lastActiveAt: '2026-06-29 14:21',
    checkpoints: buildCheckpointRows({
      'origin-principles': { status: 'passed', score: 92, attempts: 1 },
      'mission-vision-values': { status: 'in_progress', score: null, attempts: 0 },
    }),
  },
  {
    id: 'u-002',
    name: '王乐',
    department: '销售部',
    mentor: '周启',
    progressPercent: 100,
    averageScore: 90,
    status: 'completed',
    lastActiveAt: '2026-06-29 11:02',
    checkpoints: buildCheckpointRows({
      'origin-principles': { status: 'passed', score: 86, attempts: 1 },
      'mission-vision-values': { status: 'passed', score: 90, attempts: 1 },
      'learning-ecosystem': { status: 'passed', score: 92, attempts: 1 },
      'not-to-do-list': { status: 'passed', score: 88, attempts: 2 },
      'user-first-privacy': { status: 'passed', score: 91, attempts: 1 },
      'final-gate': { status: 'passed', score: 94, attempts: 1 },
    }),
  },
  {
    id: 'u-003',
    name: '李若晴',
    department: '产品部',
    mentor: '赵敏',
    progressPercent: 40,
    averageScore: 79,
    status: 'needs_attention',
    lastActiveAt: '2026-06-28 17:43',
    checkpoints: buildCheckpointRows({
      'origin-principles': { status: 'passed', score: 85, attempts: 1 },
      'mission-vision-values': { status: 'failed', score: 73, attempts: 2 },
      'learning-ecosystem': { status: 'locked', score: null, attempts: 0 },
    }),
  },
  {
    id: 'u-004',
    name: '张越',
    department: '研发部',
    mentor: '韩冬',
    progressPercent: 0,
    averageScore: null,
    status: 'not_started',
    lastActiveAt: '尚未开始',
    checkpoints: buildCheckpointRows({
      'origin-principles': { status: 'not_started', score: null, attempts: 0 },
    }),
  },
  {
    id: 'u-005',
    name: '何嘉',
    department: '运营部',
    mentor: '徐明',
    progressPercent: 100,
    averageScore: 94,
    status: 'completed',
    lastActiveAt: '2026-06-29 09:35',
    checkpoints: buildCheckpointRows({
      'origin-principles': { status: 'passed', score: 96, attempts: 1 },
      'mission-vision-values': { status: 'passed', score: 100, attempts: 1 },
      'learning-ecosystem': { status: 'passed', score: 96, attempts: 1 },
      'not-to-do-list': { status: 'passed', score: 90, attempts: 1 },
      'user-first-privacy': { status: 'passed', score: 94, attempts: 1 },
      'final-gate': { status: 'passed', score: 91, attempts: 1 },
    }),
  },
];

export function getCheckpointDetail(checkpointId) {
  const checkpoint = learningMap.checkpoints.find((item) => item.id === checkpointId);
  if (!checkpoint) {
    throw new Error(`Unknown checkpoint: ${checkpointId}`);
  }
  return checkpoint;
}

export function getLearningHomeState(userId = currentLearner.id) {
  const completedCount = checkpointProgress.filter((item) => item.status === 'passed').length;
  const totalCount = learningMap.checkpoints.length;
  const nextProgress =
    checkpointProgress.find((item) => item.status === 'in_progress' || item.status === 'not_started') ??
    checkpointProgress.find((item) => item.status !== 'passed');
  const nextCheckpoint = nextProgress ? getCheckpointDetail(nextProgress.checkpointId) : learningMap.checkpoints.at(-1);

  return {
    learner: { ...currentLearner, id: userId },
    map: learningMap,
    progress: {
      completedCount,
      totalCount,
      percent: Math.round((completedCount / totalCount) * 100),
      checkpoints: checkpointProgress.map((progress) => ({
        ...getCheckpointDetail(progress.checkpointId),
        progress,
      })),
    },
    nextCheckpoint,
  };
}

function normalizeAnswer(answer) {
  return [...(answer ?? [])].sort();
}

function answersMatch(selected, expected) {
  const selectedIds = normalizeAnswer(selected);
  const expectedIds = normalizeAnswer(expected);
  return selectedIds.length === expectedIds.length && selectedIds.every((id, index) => id === expectedIds[index]);
}

export function gradeQuiz(checkpointId, selections) {
  const checkpoint = getCheckpointDetail(checkpointId);
  const answers = checkpoint.quiz.questions.map((question) => {
    const selected = normalizeAnswer(selections[question.id]);
    const correct = answersMatch(selected, question.answer);
    return {
      questionId: question.id,
      prompt: question.prompt,
      selected,
      correctAnswer: question.answer,
      correct,
      explanation: question.explanation,
    };
  });
  const correctCount = answers.filter((answer) => answer.correct).length;
  const score = Math.ceil((correctCount / answers.length) * 100);

  return {
    checkpointId,
    checkpointTitle: checkpoint.title,
    score,
    passScore: checkpoint.passScore,
    passed: score >= checkpoint.passScore,
    answers,
  };
}

export function getAdminDashboard() {
  const learners = adminLearners.map(summarizeLearnerForAdmin);
  const completedLearners = learners.filter((learner) => learner.status === 'completed').length;
  const atRiskLearners = learners.filter((learner) => learner.status === 'needs_attention').length;
  const scoredLearners = learners.filter((learner) => typeof learner.averageScore === 'number');
  const averageScore = Math.round(
    scoredLearners.reduce((sum, learner) => sum + learner.averageScore, 0) / scoredLearners.length,
  );

  return {
    summary: {
      totalLearners: adminLearners.length,
      completedLearners,
      atRiskLearners,
      completionRate: Math.round((completedLearners / adminLearners.length) * 100),
      averageScore,
    },
    contentAudit: buildContentAudit(learningMap),
    learners,
  };
}

export function getStatusLabel(status) {
  const labels = {
    completed: '已完成',
    current: '当前关',
    in_progress: '学习中',
    needs_attention: '需跟进',
    not_started: '未开始',
    passed: '已通过',
    failed: '未达标',
    locked: '未解锁',
  };
  return labels[status] ?? status;
}
