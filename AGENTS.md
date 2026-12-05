# YimsWaveVJ — 项目上下文(迁移/接手必读)

音频反应式流体 VJ 系统。单文件 WebGL 应用,现场演出用途。
线上地址:https://takenyim.github.io/yimswavevj/(GitHub Pages,仓库 `takenyim/yimswavevj`,master 分支)。

## 文件结构

```
YimsWaveVJsystem/
├── index.html          # 全部应用代码(HTML+CSS+JS 单文件,~4700 行),唯一部署产物
├── serve.js            # 本地静态服务器,无依赖:node serve.js → 端口 8899(含局域网地址)
├── AGENTS.md           # 本文件
├── dist/               # 旧构建残留(已 gitignore,可删)
└── tests/              # 测试与工具(全部无需 npm 依赖)
    ├── test-mix.html       # 混音回归驱动页(iframe 加载 test-mix-app.html,输出 PASS/FAIL)
    ├── test-mix-stub.js    # 音频桩:合成旋律+伴奏,注入 app 替代真实音频输入
    ├── test-mix-app.html   # 生成物 = index.html + 桩(由 rebuild-test.js 重新生成)
    ├── rebuild-test.js     # 重建上面的生成物:node tests/rebuild-test.js
    ├── tune-vocal.js       # 离线 DSP 复刻,网格搜索人声检测参数用
    ├── test-i18n.html      # 汉化检查页:切中文后列出未翻译键与无键英文文本
    └── i18n-audit.js       # 静态审计:node tests/i18n-audit.js(扫 data-i18n 键 vs I18N_ZH)
```

## index.html 内部板块(Grep 锚点,行号会漂移)

- `const DEFAULTS = {` — 全部可调参数;`config` 由此克隆。新增 config 键必须加这里,否则预设/输出窗口同步时 typeof 校验丢弃
- `const BANDS = [` — 7 个频段定义(名称/频率边界/色相)
- `const VOCAL_EFFECTS = {` — 人声特效注册表(Ribbon/Smoke/Nebula/Rainbow/Pulse),接口 `create(get) → {update(dt,env,y,level,t), trigger(strength,y,env)}`
- `const EFFECTS = {` — 频段特效注册表(接口类似,按频段能量驱动)
- `function splat(` — 第 8 参 `layer`:默认进主染料层,`'vocal'` 进人声顶层染料层(共享速度场)
- `vocalDye` — 人声专属双缓冲染料 FBO,initFramebuffers 里与 dye 同参数创建;render/renderAscii 里 attach 到独立纹理单元
- `displayShader` / `asciiShader` — 合成顺序:主染料×BANDS_DENSITY → 背景 → 漫反射 → +人声层×VOCAL_DENSITY
- `vocalSinging()` = `voiced && quietT<0.1 && VOCAL_ON` — 人声显示/绘制/双窗口同步的唯一门
- 人声检测链:带限分析(2×HP 220Hz / 2×LP 1100Hz,4096 窗)→ 经典首 dip YIN + 八度上探 + 连续性 → 证据迟滞状态机 → 乐句开门(颤音摆动/响度跳变/≥B2)→ 响度塌缩关门 → 大跳 snap 多帧确认
- `function buildVocalSection` / `buildBandsSection` / `buildBandDetail` — 面板动态区块
- `function currentState` / `applyState` / `recallPreset` — 预设与状态;`vocalFx`(特效名+参数)在 state 里
- `const I18N_ZH = {` — 中译表;`applyLanguage()` 翻译所有 `[data-i18n]`
- 双窗口:BroadcastChannel `yimswavevj-link-v1`,控制窗广播 state+audio('a' 消息含 `vo:[note,voiced,level,onset]`),输出窗 `?out` + `IS_OUT`(IS_OUT 下 saveSettings 短路)
- Boot 顺序在文件尾部:loadSettings → buildBandsSection → buildVocalSection → … → applyLanguage

## 关键约定(踩过的坑)

1. **makeSlider/makeToggle 的第一个参数就是 i18n 键**,必须与 I18N_ZH 里的键逐字一致
2. **动态重建 UI 后必须调用 applyLanguage()**,否则新区块回退英文(recallPreset 已做;reset-settings 目前漏了,待修)
3. **boot 时 rebuildVocalVoice() 应先于 buildVocalSection()**,否则 vocalFx.params 为空、参数滑杆显示 NaN(目前靠 vocalDraw 里懒初始化,面板先于首次绘制构建时会中招,待修)
4. 无头测试**严禁 `--virtual-time-budget`**:rAF 不驱动 → 电平全 0 → 假失败。必须真实时间 `--timeout=25000`
5. falsepos≤5% 阈值附近(5.2-5.6%)抖动是已知现象,用户明确说数字验收暂缓,不视为阻塞
6. 测试副本必须在 index.html 改动后重新生成(`node tests/rebuild-test.js`),否则测的是旧代码

## 本地测试

```bash
node serve.js                      # 终端 1:端口 8899
node tests/rebuild-test.js         # index.html 改动后重建测试副本
# 终端 2:无头回归(Windows Git Bash)
timeout 70 "/c/Program Files/Google/Chrome/Application/chrome.exe" \
  --headless=new --no-first-run --autoplay-policy=no-user-gesture-required \
  --user-data-dir="$TEMP/chrome-x" --timeout=25000 \
  --dump-dom http://localhost:8899/tests/test-mix.html | sed -n '/id="result"/,/<\/pre>/p'
# 汉化检查
node tests/i18n-audit.js
#   以及 http://localhost:8899/tests/test-i18n.html 用同样无头方式跑
```

语法快速检查:提取 `<script>` 块 `new Function(code)` 逐个试(此前会话用的内联 node 脚本)。

## 部署

```bash
git add index.html && git commit -m "..." && git push github master
```

- remote `github` 内嵌 token(本机已配;**新机器需重新配凭据,token 不要写进任何文件**)。`origin` 是 gitee,不用
- github.com:443 间歇性被重置;api.github.com 始终可用。push 失败时走 API:
  1. GET `https://api.github.com/repos/takenyim/yimswavevj/contents/index.html?ref=master` 取 `sha`
  2. PUT 同 URL,body `{message, content: base64(index.html), sha}`
  3. 网络恢复后 `git fetch github && git reset --hard github/master` 对齐本地
- 部署验证:轮询 `curl -s https://takenyim.github.io/yimswavevj/?cb=$RANDOM | wc -c` 直到等于 `stat -c %s index.html`

## 迁移到新机器

1. `git clone https://github.com/takenyim/yimswavevj.git`(或直接整目录拷贝,含 .git)
2. 需要:Node(仅跑 serve.js 和 tests 脚本,零 npm 依赖)、Chrome(无头测试)
3. 配 git 凭据(push 用;只看不改不用配)
4. **用户设置和预存在浏览器 localStorage,不随文件走**;预设可在面板里"导出全部"成文件带走,新机器"导入文件"恢复
5. dist/ 是旧残留,不用带

## 用户偏好

- 中文交流;现场演出用途(iPhone/iPad/投影多设备)
- 喜欢"一步全做完",不要逐步确认;但**大改动前要先给计划等明确确认**
- 演出相关网址要能在所有设备直接用(局域网 serve.js 已支持)
