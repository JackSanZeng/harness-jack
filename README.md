# Harness-Jack

中文 | [English](README.en.md)

Jack 的 **Harness 工具箱**，用于记录、整理和沉淀日常接触与使用过的 **Harness** 架构设计、核心组件、工程实践及相关代码实现。

## 仓库定位

- **架构记录**：梳理不同场景下的 Harness 架构方案、设计思路与演进脉络
- **实践沉淀**：保存验证过的工具脚本、模板配置与可复用模块
- **经验总结**：记录使用过程中的踩坑、调优与最佳实践

## 目录规划

```text
harness-jack/
├── index.html       # Agent Harness 七种范式 3D 控制舱入口
├── src/
│   ├── data/        # 七种范式定义与智能体工具图谱数据（含命令行 / 版本 / 开源链接）
│   ├── scene/       # Three.js 三维装置建模、PBR 材质与多主题光影
│   ├── main.js      # 应用主逻辑、栏目切换与主题控制
│   ├── tools.js     # 工具图谱检索、分类筛选与详情抽屉
│   └── style.css    # 暗 / 中 / 浅三套独立视觉主题样式
├── README.md        # 项目介绍与索引（中文）
└── README.en.md     # Project overview & index (English)
```

```bash
npm install
npm run dev
```