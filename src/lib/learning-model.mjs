export const brandUi = {
  slogan: '始于2008 · 让性更美好',
  primaryColor: '#FE4A72',
  accentColors: ['#FD7175', '#FFC3EB', '#A8AEEE'],
  fonts: ['MiSans', 'Alimama ShuHeiTi', 'Microsoft YaHei', 'system-ui'],
};

const COVERAGE_AREAS = {
  culture: '文化',
  brandBusiness: '品牌业务',
  userService: '用户服务',
  sexualHealth: '性健康基础',
  learningCollaboration: '学习协同',
  finalGate: '综合通关',
};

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
  benfenStories: {
    type: 'local-obsidian',
    title: '大家说本分251214',
    path: 'obsidian-export/钉钉文档导入/04 大家说本分251214.md',
    dingtalkSource: '钉钉文档阅读整理',
  },
  oldYangQuestions: {
    type: 'local-obsidian',
    title: '问老杨-关于醉清风的52个问题',
    path: 'obsidian-export/钉钉文档导入/05 问老杨-关于醉清风的52个问题.md',
    dingtalkSource: '钉钉文档阅读整理',
  },
  executives: {
    type: 'local-obsidian',
    title: '高管说-我们与醉清风',
    path: 'obsidian-export/钉钉文档导入/06 高管说-我们与醉清风.md',
    dingtalkSource: '钉钉文档核心段落整理',
  },
  experts: {
    type: 'local-obsidian',
    title: '专家说-关于性的16个问题',
    path: 'obsidian-export/钉钉文档导入/07 专家说-关于性的16个问题.md',
    dingtalkSource: '钉钉文档核心段落整理',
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
  founderJourney: {
    type: 'local-obsidian',
    title: '老杨的创业心路历程',
    path: 'obsidian-export/钉钉文档导入/10 老杨的创业心路历程.md',
    dingtalkSource: '钉钉文档核心段落整理',
  },
  weeklyReview: {
    type: 'local-obsidian',
    title: '老杨的周报分享',
    path: 'obsidian-export/钉钉文档导入/11 老杨的周报分享.md',
    dingtalkSource: '钉钉附件文档目录与核心段落整理',
  },
  sexualHealthTerms: {
    type: 'local-obsidian',
    title: '两性健康常见词语解释',
    path: 'obsidian-export/钉钉文档导入/12 两性健康常见词语解释.md',
    dingtalkSource: '钉钉文档阅读整理',
  },
  projectSummary: {
    type: 'local-project-doc',
    title: '内部学习通关系统项目讨论总结',
    path: 'docs/内部学习通关系统项目讨论总结.md',
    dingtalkSource: '项目基线文档',
  },
  brandPdf: {
    type: 'brand-pdf-fact',
    title: '醉清风品牌体系 PDF 摘要',
    path: 'brand-pdf:醉清风品牌体系事实摘录',
    dingtalkSource: '本地品牌 PDF 事实：Slogan、定位、品牌理念、业务体系、VI 颜色与字体',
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
    evidenceScope: 'structured-summary',
    ...overrides,
  };
}

function reviewForCheckpoint(checkpoint) {
  if (checkpoint.id === 'learn-collaborate') {
    return makeReview(checkpoint.source, {
      status: 'pending_source_confirmation',
      reviewer: undefined,
      pendingReviewer: '业务负责人 / 培训负责人',
      updatedAt: undefined,
      pendingReason: '学习生态与学习地图缺正式原文；当前仅按项目总结、52问和周报核心段落整理，待业务确认。',
      publishStatus: 'blocked',
      version: 'draft-2026-06-30',
      evidenceScope: '核心段落已整理',
    });
  }

  if (checkpoint.id === 'how-we-work') {
    return makeReview(checkpoint.source, {
      status: 'pending_content_review',
      reviewer: undefined,
      pendingReviewer: '业务负责人 / 培训负责人',
      updatedAt: undefined,
      pendingReason: '高管说、创业心路和大家说本分为核心段落已整理，仍待正式签核。',
      publishStatus: 'blocked',
      version: 'draft-2026-06-30',
      evidenceScope: '核心段落已整理',
    });
  }

  if (checkpoint.id === 'scenario-final-gate') {
    return makeReview(checkpoint.source, {
      status: 'pending_content_review',
      reviewer: undefined,
      pendingReviewer: '业务负责人 / 培训负责人',
      updatedAt: undefined,
      pendingReason: '综合场景通关依赖学习协同关卡正式签核，需业务复核后上线。',
      publishStatus: 'blocked',
      version: 'draft-2026-06-30',
      evidenceScope: 'highlights整理',
    });
  }

  if (checkpoint.id === 'serve-users') {
    return makeReview(checkpoint.source, {
      evidenceScope: 'structured-summary-with-expert-highlights',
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

function sourceBlock(id, source, title = '资料来源') {
  return {
    id,
    type: 'source',
    title,
    body: source.title,
    sourceTitle: source.title,
    sourcePath: source.path,
    dingtalkSource: source.dingtalkSource,
  };
}

function q(id, type, prompt, options, answer, explanation, scenario = false) {
  return { id, type, prompt, options, answer, explanation, scenario };
}

export const learningMap = withReviewMetadata({
  id: 'zuiqingfeng-onboarding-2026',
  title: '醉清风新人文化通关',
  description: '围绕新人文化判断力、品牌业务理解和专业表达能力，完成 7 关通关学习。',
  brand: brandUi,
  checkpoints: [
    {
      id: 'who-is-zqf',
      moduleType: 'brand_business',
      coverageAreas: [COVERAGE_AREAS.culture, COVERAGE_AREAS.brandBusiness],
      order: 1,
      title: '醉清风是谁',
      subtitle: '理解 2008 起源、品牌定位、品牌矩阵与全渠道能力',
      estimatedMinutes: 14,
      passScore: 80,
      source: SOURCES.brandIntro,
      materials: [
        {
          id: 'who-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '醉清风始于 2008 年，品牌 Slogan 是“始于2008 · 让性更美好”。新人要先理解公司不是泛化零售组织，而是中国领先的综合性情趣用品零售品牌。',
        },
        {
          id: 'who-position',
          type: 'keypoints',
          title: '品牌定位与品牌理念',
          points: [
            '品牌定位：中国领先的综合性情趣用品零售品牌。',
            '品牌理念：阳光、专业、包容。',
            '品牌表达：让性从羞耻和误解中回到健康、正常、可沟通的生活场景。',
          ],
        },
        {
          id: 'who-channels',
          type: 'keypoints',
          title: '品牌矩阵与全渠道能力',
          points: [
            '线上渠道包含天猫旗舰店等主阵地。',
            '即时零售用于满足更快、更私密的履约需求。',
            '醉清风 APP/小程序沉淀会员、内容和服务触点。',
            '自研产品让品牌不只卖货，也能定义体验和标准。',
          ],
        },
        {
          id: 'who-scenario-note',
          type: 'note',
          title: '业务判断提醒',
          body:
            '当新人介绍公司时，不应只说“卖情趣用品”，而要说清楚品牌定位、渠道能力和阳光专业包容的行业姿态。',
        },
        sourceBlock('who-source-brand', SOURCES.brandIntro),
        sourceBlock('who-source-pdf', SOURCES.brandPdf, '品牌 PDF 来源'),
      ],
      quiz: {
        questions: [
          q(
            'q1',
            'single',
            '向新人介绍醉清风时，最准确的第一句话是什么？',
            [
              { id: 'a', label: '始于 2008，是中国领先的综合性情趣用品零售品牌' },
              { id: 'b', label: '主要靠低价清库存的普通零售店' },
              { id: 'c', label: '只做单一线上渠道的成人用品店' },
            ],
            ['a'],
            '品牌标准简介和品牌 PDF 摘要共同指向 2008 起源、综合性零售品牌和“让性更美好”的品牌表达。',
          ),
          q(
            'q2',
            'multiple',
            '哪些属于当前要让新人理解的品牌业务能力？',
            [
              { id: 'a', label: '天猫旗舰店' },
              { id: 'b', label: '即时零售' },
              { id: 'c', label: '醉清风 APP/小程序' },
              { id: 'd', label: '自研产品' },
            ],
            ['a', 'b', 'c', 'd'],
            '品牌业务体系包含线上旗舰店、即时零售、自有 APP/小程序和自研产品能力。',
          ),
          q(
            'q3',
            'single',
            '业务场景：客户说“你们是不是只卖低俗噱头？”新人怎样回应更符合品牌定位？',
            [
              { id: 'a', label: '说明醉清风强调阳光、专业、包容，服务两性健康和更美好体验' },
              { id: 'b', label: '回避品牌定位，只强调便宜和刺激' },
              { id: 'c', label: '用玩笑化、暗示化语言迎合客户误解' },
            ],
            ['a'],
            '品牌理念要求用阳光、专业、包容的方式表达行业价值，而不是强化低俗误解。',
            true,
          ),
        ],
      },
    },
    {
      id: 'why-exist',
      moduleType: 'culture',
      coverageAreas: [COVERAGE_AREAS.culture, COVERAGE_AREAS.sexualHealth],
      order: 2,
      title: '为什么存在',
      subtitle: '理解使命、愿景、价值观，以及世界第一的好、强、大',
      estimatedMinutes: 18,
      passScore: 80,
      source: SOURCES.cultureStandard,
      materials: [
        {
          id: 'why-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '企业文化由使命、愿景、价值观构成。醉清风的核心竞争力，是全体醉清风人对使命、愿景、价值观的认同、确信和践行。',
        },
        {
          id: 'why-standard',
          type: 'keypoints',
          title: '标准答案',
          points: [
            '使命：让性更健康、更愉悦、更和谐。',
            '愿景：成为世界第一的两性健康用品公司。',
            '价值观：本分、用户第一。',
          ],
        },
        {
          id: 'why-good-strong-big',
          type: 'note',
          title: '世界第一的好、强、大',
          body:
            '世界第一不是单纯销售额第一，而是“好、强、大”：产品和服务好，经营能力强，规模和影响力大。',
        },
        sourceBlock('why-source-standard', SOURCES.cultureStandard),
      ],
      quiz: {
        questions: [
          q(
            'q1',
            'single',
            '醉清风的使命是什么？',
            [
              { id: 'a', label: '让性更健康、更愉悦、更和谐' },
              { id: 'b', label: '成为销售额最高的普通零售公司' },
              { id: 'c', label: '用低价覆盖所有消费品类' },
            ],
            ['a'],
            '企业文化标准解析明确使命是“让性更健康、更愉悦、更和谐”。',
          ),
          q(
            'q2',
            'single',
            '怎样理解“成为世界第一的两性健康用品公司”？',
            [
              { id: 'a', label: '不是单纯销售额第一，而是好、强、大' },
              { id: 'b', label: '规模最大就可以忽略经营质量' },
              { id: 'c', label: '短期排名比用户价值更重要' },
            ],
            ['a'],
            '愿景解释强调世界第一要同时理解为好、强、大。',
          ),
          q(
            'q3',
            'single',
            '业务场景：为了冲短期榜单，活动文案可能制造焦虑和羞耻感。更符合使命的判断是什么？',
            [
              { id: 'a', label: '拒绝用羞耻感换转化，回到健康、愉悦、和谐的表达' },
              { id: 'b', label: '只要能冲榜就可以先用，后面再修正' },
              { id: 'c', label: '把“世界第一”理解成任何手段都要赢' },
            ],
            ['a'],
            '使命要求让性更健康、更愉悦、更和谐，不能用羞耻和焦虑破坏用户认知。',
            true,
          ),
        ],
      },
    },
    {
      id: 'how-we-work',
      moduleType: 'operating_principles',
      coverageAreas: [COVERAGE_AREAS.culture, COVERAGE_AREAS.brandBusiness],
      order: 3,
      title: '怎样做事',
      subtitle: '用本分、长期主义、常识、利润观和竞争观判断业务动作',
      estimatedMinutes: 18,
      passScore: 80,
      source: SOURCES.benfenStories,
      materials: [
        {
          id: 'work-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '本分不是保守，而是在复杂业务中用常识、长期主义和用户价值做判断。利润观、竞争观也要服务于长期价值。',
        },
        {
          id: 'work-benfen',
          type: 'keypoints',
          title: '本分做事',
          points: [
            '平常心，想长远，看本质。',
            '做正确的事，不做不该做的事。',
            '不占便宜，反求诸己。',
            '利润是把用户价值和组织能力做扎实后的结果，不是唯一目的。',
          ],
        },
        {
          id: 'work-competition',
          type: 'note',
          title: '阳光竞争',
          body:
            '52 问明确反对私下举报投诉、给差评等方式搞死对手。即使对方存在问题，也不鼓励介入别人的因果，而是向内求，打直球，在阳光下竞争。',
        },
        sourceBlock('work-source-benfen', SOURCES.benfenStories),
        sourceBlock('work-source-executives', SOURCES.executives, '高管说来源'),
        sourceBlock('work-source-founder', SOURCES.founderJourney, '创业心路来源'),
      ],
      quiz: {
        questions: [
          q(
            'q1',
            'multiple',
            '“本分”的做事标准包括哪些？',
            [
              { id: 'a', label: '平常心，想长远，看本质' },
              { id: 'b', label: '只看短期利润和风口' },
              { id: 'c', label: '做正确的事，不做不该做的事' },
              { id: 'd', label: '不占便宜，反求诸己' },
            ],
            ['a', 'c', 'd'],
            '本分要求平常心、想长远、看本质，做正确的事，不占便宜并反求诸己。',
          ),
          q(
            'q2',
            'single',
            '业务场景：竞品有明显问题，团队想组织差评把对方搞下去。符合醉清风竞争观的选择是？',
            [
              { id: 'a', label: '不搞阴招，向内求，打直球，在阳光下竞争' },
              { id: 'b', label: '先用差评压制对方，再谈长期主义' },
              { id: 'c', label: '只要竞品有错，任何手段都可以' },
            ],
            ['a'],
            '52 问强调阳光竞争，反对私下举报投诉、给差评等方式搞死对手。',
            true,
          ),
          q(
            'q3',
            'single',
            '业务场景：一个高利润项目会损害用户信任。符合利润观的判断是？',
            [
              { id: 'a', label: '利润不能覆盖底线，先判断是否创造长期用户价值' },
              { id: 'b', label: '利润高就先做，用户信任后面再补' },
              { id: 'c', label: '只要短期能增长，就不需要复盘风险' },
            ],
            ['a'],
            '本分和长期主义要求先看本质与长期用户价值，不能用利润覆盖底线。',
            true,
          ),
        ],
      },
    },
    {
      id: 'what-not-to-do',
      moduleType: 'culture',
      coverageAreas: [COVERAGE_AREAS.culture, COVERAGE_AREAS.brandBusiness],
      order: 4,
      title: '选择不做什么',
      subtitle: '理解不做清单、合规底线和短期利润诱惑判断',
      estimatedMinutes: 16,
      passScore: 80,
      source: SOURCES.noList,
      materials: [
        {
          id: 'not-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '不做清单是新人判断底线的工具。它帮助员工识别不该赚的钱、不该走的捷径和不该牺牲的长期信任。',
        },
        {
          id: 'not-list',
          type: 'keypoints',
          title: '新人必须知道的底线',
          points: [
            '不卖口服“壮阳药”。',
            '不卖假货、水货、A货。',
            '不用杠杆，从不借钱。',
            '不搞所谓多元化。',
            '不收割客户，不用短期诱惑破坏长期信任。',
          ],
        },
        {
          id: 'not-declaration',
          type: 'note',
          title: '宣言里的正向目标',
          body:
            '宣言强调性是美好的、健康的、快乐的、和谐的。公司要创造改善人类性体验的产品，让阳光、专业、包容的产品走进更多家庭。',
        },
        sourceBlock('not-source', SOURCES.noList),
      ],
      quiz: {
        questions: [
          q(
            'q1',
            'single',
            '业务场景：口服“壮阳药”利润很高，符合不做清单的选择是什么？',
            [
              { id: 'a', label: '不卖口服“壮阳药”，避免法律与健康风险' },
              { id: 'b', label: '只要利润高就小范围试卖' },
              { id: 'c', label: '换个名称规避风险继续销售' },
            ],
            ['a'],
            '不卖口服“壮阳药”体现做正确的事、不赚不该赚的钱，也保护用户健康。',
            true,
          ),
          q(
            'q2',
            'multiple',
            '以下哪些属于不做清单里的底线？',
            [
              { id: 'a', label: '不卖假货、水货、A货' },
              { id: 'b', label: '收割客户' },
              { id: 'c', label: '不用杠杆，从不借钱' },
              { id: 'd', label: '不搞所谓多元化' },
            ],
            ['a', 'c', 'd'],
            '附录明确提到不卖假货、水货、A货，不用杠杆，不搞所谓多元化。',
          ),
          q(
            'q3',
            'single',
            '业务场景：某个合作能快速增长，但需要夸大功效。员工最合适的动作是什么？',
            [
              { id: 'a', label: '主动反馈风险，回到本分、用户第一和合规底线判断' },
              { id: 'b', label: '先上线，等投诉出现再处理' },
              { id: 'c', label: '让客服用模糊话术规避责任' },
            ],
            ['a'],
            '不做清单要求员工主动识别“不应该做”的事情，并用本分、用户第一和合规底线校准选择。',
            true,
          ),
        ],
      },
    },
    {
      id: 'serve-users',
      moduleType: 'user_service',
      coverageAreas: [COVERAGE_AREAS.userService, COVERAGE_AREAS.sexualHealth, COVERAGE_AREAS.culture],
      order: 5,
      title: '怎样服务用户',
      subtitle: '把用户第一、隐私保护、羞耻感处理和专业表达落到咨询场景',
      estimatedMinutes: 17,
      passScore: 80,
      source: SOURCES.userCases,
      materials: [
        {
          id: 'serve-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '两性健康行业的专业表达，首先要尊重用户、保护隐私、降低羞耻感，再用科学和克制的语言回应真实需求。',
        },
        {
          id: 'serve-rules',
          type: 'keypoints',
          title: '专业服务要求',
          points: [
            '用户第一不是用户说什么就卖什么，而是先理解真实需求。',
            '隐私保护是服务底线，不能制造二次尴尬。',
            '处理羞耻感时要去评判、去猎奇、去羞辱。',
            '涉及健康风险时，引导科学认知、筛查、疫苗或专业医疗建议。',
          ],
        },
        {
          id: 'serve-expert-note',
          type: 'note',
          title: '专家说的提醒',
          body:
            '专业导购和客服可以帮助用户重新理解需求，减少羞耻感和误解；当问题涉及心理或关系深层问题时，应建议专业咨询。',
        },
        sourceBlock('serve-source-user', SOURCES.userCases),
        {
          ...sourceBlock('serve-source-expert', SOURCES.experts, '专家说来源'),
          review: makeReview(SOURCES.experts, {
            status: 'pending_content_review',
            reviewer: undefined,
            pendingReviewer: '业务负责人 / 培训负责人',
            pendingReason: '专家说为核心段落已整理，非逐字全文签核；作为用户服务补充来源待业务确认。',
            publishStatus: 'pilot_ready',
            evidenceScope: '核心段落已整理',
          }),
        },
        sourceBlock('serve-source-terms', SOURCES.sexualHealthTerms, '性健康词语来源'),
      ],
      quiz: {
        questions: [
          q(
            'q1',
            'single',
            '用户第一在咨询场景中首先要求什么？',
            [
              { id: 'a', label: '理解真实需求，再做专业回应' },
              { id: 'b', label: '用户问什么就立刻推最贵产品' },
              { id: 'c', label: '用猎奇语言制造焦虑' },
            ],
            ['a'],
            '用户第一要求站在用户角度，先理解需求，再持续创造用户价值。',
          ),
          q(
            'q2',
            'multiple',
            '专业表达应该避免哪些做法？',
            [
              { id: 'a', label: '评判用户' },
              { id: 'b', label: '猎奇化描述' },
              { id: 'c', label: '羞辱用户' },
              { id: 'd', label: '尊重隐私' },
            ],
            ['a', 'b', 'c'],
            '用户说红黑榜强调不评判、不猎奇、不羞辱；尊重隐私是应该做的。',
          ),
          q(
            'q3',
            'single',
            '业务场景：用户含糊表达需求且明显尴尬，客服怎样处理更专业？',
            [
              { id: 'a', label: '先保护隐私和情绪，用中性语言确认需求，再给出科学建议' },
              { id: 'b', label: '调侃用户，快速带到高客单产品' },
              { id: 'c', label: '要求用户公开更多隐私细节才服务' },
            ],
            ['a'],
            '好的表达能把产品从“难以启齿”转化为“健康自我照顾”，并减少羞耻感和误解。',
            true,
          ),
        ],
      },
    },
    {
      id: 'learn-collaborate',
      moduleType: 'learning_ecosystem',
      coverageAreas: [COVERAGE_AREAS.learningCollaboration],
      order: 6,
      title: '怎样学习协同',
      subtitle: '掌握 721 法则、培训考试作业奖惩、会议与周报复盘',
      estimatedMinutes: 15,
      passScore: 80,
      source: SOURCES.oldYangQuestions,
      materials: [
        {
          id: 'learn-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '学习不是只看材料。52 问写到学习遵循 721 法则：70% 来自实践，20% 来自他人，10% 来自系统培训。',
        },
        {
          id: 'learn-rules',
          type: 'keypoints',
          title: '培训与考试要求',
          points: [
            '凡培训必有考试。',
            '凡培训必有作业。',
            '凡培训必有奖惩。',
            '考试和作业不是形式，而是推动学习进入真实业务动作。',
          ],
        },
        {
          id: 'learn-review',
          type: 'steps',
          title: '会议与周报复盘',
          steps: [
            '同步本周进展和结果。',
            '说清楚卡点、责任人和下一步动作。',
            '把学习问题带回业务场景复盘。',
            '导师不替新人答题，而是校准资料入口、理解卡点和下一步行动。',
          ],
        },
        sourceBlock('learn-source-52', SOURCES.oldYangQuestions),
        sourceBlock('learn-source-weekly', SOURCES.weeklyReview, '周报来源'),
        sourceBlock('learn-source-project', SOURCES.projectSummary, '项目学习地图来源'),
      ],
      quiz: {
        questions: [
          q(
            'q1',
            'single',
            '721 法则中，学习最大的来源是什么？',
            [
              { id: 'a', label: '实践中的任务和复盘' },
              { id: 'b', label: '只靠课堂培训' },
              { id: 'c', label: '只靠月底考试' },
            ],
            ['a'],
            '721 法则强调 70% 来自实践，20% 来自他人，10% 来自系统培训。',
          ),
          q(
            'q2',
            'multiple',
            '系统培训的要求包括哪些？',
            [
              { id: 'a', label: '凡培训必有考试' },
              { id: 'b', label: '凡培训必有作业' },
              { id: 'c', label: '凡培训必有奖惩' },
              { id: 'd', label: '只要签到就算完成' },
            ],
            ['a', 'b', 'c'],
            '52 问明确系统培训要求：凡培训必有考试、作业、奖惩。',
          ),
          q(
            'q3',
            'single',
            '业务场景：新人考试未达标，导师最合适的协同方式是什么？',
            [
              { id: 'a', label: '一起复盘卡点、资料入口和下一步动作，但不替新人答题' },
              { id: 'b', label: '直接告诉新人标准答案，快速通过' },
              { id: 'c', label: '不看错题反馈，只催再次提交' },
            ],
            ['a'],
            '会议与周报复盘强调进展、卡点、责任人和下一步；导师是校准学习动作的人，不是替答题的人。',
            true,
          ),
        ],
      },
    },
    {
      id: 'scenario-final-gate',
      moduleType: 'final',
      coverageAreas: [
        COVERAGE_AREAS.culture,
        COVERAGE_AREAS.brandBusiness,
        COVERAGE_AREAS.userService,
        COVERAGE_AREAS.sexualHealth,
        COVERAGE_AREAS.learningCollaboration,
        COVERAGE_AREAS.finalGate,
      ],
      order: 7,
      title: '综合场景通关',
      subtitle: '用本分、用户第一和不做清单判断真实业务场景',
      estimatedMinutes: 22,
      passScore: 85,
      source: SOURCES.oldYangQuestions,
      materials: [
        {
          id: 'final-summary',
          type: 'summary',
          title: '本关目标',
          body:
            '综合通关不考口号背诵，而是确认新人能在业务场景里判断：是否符合本分、用户第一、不做清单、品牌专业表达和学习复盘要求。',
        },
        {
          id: 'final-review',
          type: 'keypoints',
          title: '复核清单',
          points: [
            '品牌：始于2008 · 让性更美好，中国领先的综合性情趣用品零售品牌。',
            '文化：使命、愿景、价值观和好强大的世界第一。',
            '做事：本分、长期主义、常识、利润观、竞争观。',
            '底线：不做清单和合规判断。',
            '用户：隐私保护、羞耻感处理、专业表达。',
            '学习：721 法则、培训考试/作业/奖惩、会议与周报复盘。',
          ],
        },
        sourceBlock('final-source-52', SOURCES.oldYangQuestions),
        sourceBlock('final-source-brand', SOURCES.brandIntro, '品牌来源'),
        sourceBlock('final-source-user', SOURCES.userCases, '用户服务来源'),
      ],
      quiz: {
        questions: [
          q(
            'q1',
            'single',
            '综合场景：短期增长方案要求夸大功效并弱化风险。最符合醉清风文化的选择是？',
            [
              { id: 'a', label: '停止该方案，回到用户第一、合规底线和长期信任判断' },
              { id: 'b', label: '先上线测试，只要数据好就继续' },
              { id: 'c', label: '把风险藏到很深的位置，避免影响转化' },
            ],
            ['a'],
            '本分、用户第一和不做清单共同要求拒绝牺牲用户健康和长期信任的短期方案。',
            true,
          ),
          q(
            'q2',
            'multiple',
            '综合场景：新人要复盘一次未达标测验，应该覆盖哪些内容？',
            [
              { id: 'a', label: '错题对应的文化或业务判断标准' },
              { id: 'b', label: '下一步学习动作和时间' },
              { id: 'c', label: '需要导师确认的问题' },
              { id: 'd', label: '跳过材料，反复提交直到运气好' },
            ],
            ['a', 'b', 'c'],
            '学习协同要求复盘进度、卡点、问题、责任人和下一步动作。',
            true,
          ),
          q(
            'q3',
            'single',
            '综合场景：用户对性健康问题感到羞耻，又担心隐私。最合适的服务表达是？',
            [
              { id: 'a', label: '用阳光、专业、包容的语言保护隐私，先理解需求再建议' },
              { id: 'b', label: '用玩笑降低压力，同时追问更多隐私细节' },
              { id: 'c', label: '直接推荐最贵产品，不讨论真实需求' },
            ],
            ['a'],
            '品牌理念和用户第一要求用阳光、专业、包容的语言服务用户，处理羞耻感并保护隐私。',
            true,
          ),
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
    const effectiveReview = reviews.find((review) => review.publishStatus === 'blocked') ?? reviews.find((review) => review.status !== 'reviewed') ?? checkpointReview;

    return {
      checkpointId: checkpoint.id,
      title: checkpoint.title,
      moduleType: checkpoint.moduleType,
      coverageAreas: checkpoint.coverageAreas ?? [],
      sourceTitle: effectiveReview.sourceTitle,
      sourcePath: effectiveReview.sourcePath,
      reviewStatus: effectiveReview.status,
      reviewer: effectiveReview.reviewer ?? null,
      pendingReviewer: effectiveReview.pendingReviewer ?? null,
      version: effectiveReview.version,
      updatedAt: effectiveReview.updatedAt ?? null,
      pendingReason: effectiveReview.pendingReason ?? null,
      publishStatus: hasBlocked ? 'blocked' : checkpointReview.publishStatus,
      materialCount: checkpoint.materials.length,
      questionCount: checkpoint.quiz.questions.length,
      riskLevel: hasBlocked ? 'blocked' : hasPending ? 'pending' : 'clear',
      riskHint: effectiveReview.pendingReason ?? '已完成内容复核，允许试运行展示',
    };
  });
  const coverageAreas = [...new Set(checkpoints.flatMap((checkpoint) => checkpoint.coverageAreas))];

  return {
    summary: {
      totalCheckpoints: checkpoints.length,
      reviewedCount: checkpoints.filter((checkpoint) => checkpoint.reviewStatus === 'reviewed').length,
      pendingCount: checkpoints.filter((checkpoint) => checkpoint.reviewStatus !== 'reviewed').length,
      blockedCount: checkpoints.filter((checkpoint) => checkpoint.publishStatus === 'blocked').length,
      coverageAreas,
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
  { checkpointId: 'who-is-zqf', status: 'passed', score: 92, attempts: 1, completedAt: '2026-06-27 10:18' },
  { checkpointId: 'why-exist', status: 'in_progress', score: null, attempts: 0, completedAt: null },
  { checkpointId: 'how-we-work', status: 'locked', score: null, attempts: 0, completedAt: null },
  { checkpointId: 'what-not-to-do', status: 'locked', score: null, attempts: 0, completedAt: null },
  { checkpointId: 'serve-users', status: 'locked', score: null, attempts: 0, completedAt: null },
  { checkpointId: 'learn-collaborate', status: 'locked', score: null, attempts: 0, completedAt: null },
  { checkpointId: 'scenario-final-gate', status: 'locked', score: null, attempts: 0, completedAt: null },
];

export const savedAttempts = [
  {
    id: 'attempt-why-pass',
    checkpointId: 'why-exist',
    checkpointTitle: '为什么存在',
    learnerName: currentLearner.name,
    score: 100,
    passScore: 80,
    passed: true,
    submittedAt: '2026-06-29 14:21',
    resultTitle: '已达标，关卡通过',
    resultCopy: '你已经掌握使命、愿景、价值观和“好、强、大”的判断标准，可以进入下一关学习。',
    answers: [],
    incorrectAnswers: [],
  },
  {
    id: 'attempt-why-retry',
    checkpointId: 'why-exist',
    checkpointTitle: '为什么存在',
    learnerName: currentLearner.name,
    score: 34,
    passScore: 80,
    passed: false,
    submittedAt: '2026-06-29 13:56',
    resultTitle: '还差一步，再试一次',
    resultCopy: '建议回到学习材料，重点复习使命原文和“世界第一”的好、强、大解释。',
    answers: [],
    incorrectAnswers: [
      {
        questionId: 'q1',
        prompt: '醉清风的使命是什么？',
        explanation: '标准解析明确使命是“让性更健康、更愉悦、更和谐”。',
      },
      {
        questionId: 'q3',
        prompt: '业务场景：为了冲短期榜单，活动文案可能制造焦虑和羞耻感。更符合使命的判断是什么？',
        explanation: '使命要求让性更健康、更愉悦、更和谐，不能用羞耻和焦虑破坏用户认知。',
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
    status: 'in_progress',
    lastActiveAt: '2026-06-29 14:21',
    checkpoints: buildCheckpointRows({
      'who-is-zqf': { status: 'passed', score: 92, attempts: 1 },
      'why-exist': { status: 'in_progress', score: null, attempts: 0 },
    }),
  },
  {
    id: 'u-002',
    name: '王乐',
    department: '销售部',
    mentor: '周启',
    status: 'completed',
    lastActiveAt: '2026-06-29 11:02',
    checkpoints: buildCheckpointRows({
      'who-is-zqf': { status: 'passed', score: 86, attempts: 1 },
      'why-exist': { status: 'passed', score: 90, attempts: 1 },
      'how-we-work': { status: 'passed', score: 88, attempts: 2 },
      'what-not-to-do': { status: 'passed', score: 91, attempts: 1 },
      'serve-users': { status: 'passed', score: 92, attempts: 1 },
      'learn-collaborate': { status: 'passed', score: 90, attempts: 1 },
      'scenario-final-gate': { status: 'passed', score: 94, attempts: 1 },
    }),
  },
  {
    id: 'u-003',
    name: '李若晴',
    department: '产品部',
    mentor: '赵敏',
    status: 'needs_attention',
    lastActiveAt: '2026-06-28 17:43',
    checkpoints: buildCheckpointRows({
      'who-is-zqf': { status: 'passed', score: 85, attempts: 1 },
      'why-exist': { status: 'failed', score: 73, attempts: 2 },
    }),
  },
  {
    id: 'u-004',
    name: '张越',
    department: '研发部',
    mentor: '韩冬',
    status: 'not_started',
    lastActiveAt: '尚未开始',
    checkpoints: buildCheckpointRows({
      'who-is-zqf': { status: 'not_started', score: null, attempts: 0 },
    }),
  },
  {
    id: 'u-005',
    name: '何嘉',
    department: '运营部',
    mentor: '徐明',
    status: 'completed',
    lastActiveAt: '2026-06-29 09:35',
    checkpoints: buildCheckpointRows({
      'who-is-zqf': { status: 'passed', score: 96, attempts: 1 },
      'why-exist': { status: 'passed', score: 100, attempts: 1 },
      'how-we-work': { status: 'passed', score: 90, attempts: 1 },
      'what-not-to-do': { status: 'passed', score: 92, attempts: 1 },
      'serve-users': { status: 'passed', score: 94, attempts: 1 },
      'learn-collaborate': { status: 'passed', score: 90, attempts: 1 },
      'scenario-final-gate': { status: 'passed', score: 91, attempts: 1 },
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
  const averageScore =
    scoredLearners.length === 0
      ? null
      : Math.round(scoredLearners.reduce((sum, learner) => sum + learner.averageScore, 0) / scoredLearners.length);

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
