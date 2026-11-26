# 译笺参赛版：从零配置说明

赛事署名已加入登录页和“关于 / 使用说明”；双语作品说明见 README.md，AI 协作日志见 AI_COLLABORATION_LOG.md。提交前仍需补上实际部署网址、可用演示账号，以及两位真实用户反馈与对应改进。

这是基于当前新版页面制作的完整部署包，已移除浏览器文字转语音功能，包括单词朗读按钮、调用代码和相关说明；没有接入云端语音合成。仍保留 ECDICT 音标/释义、语料整理、复习、周/月/年热力图，以及用户上传的练习音频播放和分段。

本包包含完整源码、公开词典、测试和部署工作流，不包含你的私人语料、登录密码或实际项目密钥。该版本尚未发布到新网址。

## 配置思路

新建 GitHub 仓库 `inklex-contest`，用于存放和发布参赛程序；新建 Supabase 项目 `inklex-contest`，用于参赛账号和演示数据。两者是不同平台上的项目，名字可以相同，数据库连接由后面两个配置项决定。原自用网站继续使用原仓库和原项目。

## 第1步：下载与解压

下载完整 ZIP，右键选择“全部解压”。进入解压后的文件夹，里面应直接有 `src`、`public`、`supabase`、`package.json` 等项目。暂时不要把文件放进原来的 `inklex` 仓库。

## 第2步：创建新的 Supabase 项目

1. 打开 https://supabase.com/dashboard ，使用原来的 Supabase 平台账号登录即可，不需要另注册平台账号。
2. 点击 New project。项目名可填 `inklex-contest`，设置并自行保存数据库密码，按平台提示完成创建。
3. 确认进入的是刚创建的新项目，左侧点 SQL Editor，点加号并选择 Create a new snippet。
4. 在本包里打开 `supabase` 文件夹，用记事本打开 `contest-setup.sql`，按 Ctrl+A、Ctrl+C 复制全部内容。
5. 粘贴到 SQL Editor 右侧编辑区，点击 Run。确认执行成功。这个文件已合并三部分初始化脚本，无需再分别运行另三个 SQL 文件。
6. 打开 Connect 或项目 Settings 中的 API 配置，找到并暂存 Project URL 和 Publishable key。只使用 `sb_publishable_` 开头的公开密钥，旧格式的 anon key 也可。不要使用 `sb_secret_`、service_role 或数据库密码作为网页配置。

## 第3步：创建参赛网站的登录账号

Supabase 管理后台的登录账号，和你进入译笺网页时使用的账号，是两回事。

1. 在刚创建的新 Supabase 项目中，点 Authentication → Users。
2. 点 Add user，选择 Create new user，填写用于参赛演示的邮箱和密码。创建时如有 Auto Confirm User，选中它。
3. 可以使用与原网站相同的邮箱，但需要在新项目中重新创建；新项目不会自动带入原网站的账号和数据。
4. 网页没有开放注册入口。评委需要自行体验时，可按相同步骤为其建立单独账号，在比赛允许的提交渠道提供登录方式。每个账号默认拥有自己的空语料库，互相不可见。

## 第4步：新建 GitHub 仓库并复制程序

1. 打开 GitHub，点右上角加号 → New repository。
2. Repository name 填 `inklex-contest`。使用 GitHub Free 的 Pages 时，将仓库设为 Public。可以勾选 Add a README file，再点 Create repository。
3. 打开 GitHub Desktop，菜单 File → Clone repository，在 GitHub.com 列表选择刚建的 `Mira-Xin/inklex-contest`，选择电脑上的保存位置并点 Clone。
4. 确认 GitHub Desktop 左上角 Current repository 显示 `inklex-contest`，Current branch 为 `main`。
5. 点 Repository → Show in Explorer，打开新仓库所在文件夹。
6. 将解压包内所有项目复制进去，包含 `.github`、`.env.example`、`.gitignore`，同名 README 选择替换。不要复制 ZIP 文件本身，也不要额外套一层文件夹。
7. 特别确认新仓库中有 `.github/workflows/deploy.yml`，这是自动部署必需的文件。完整词典有512个分片，建议用 GitHub Desktop 上传。
8. 回到 GitHub Desktop，左下角 Summary 填“参赛版初始部署”，点 Commit to main，再点 Push origin。

新仓库根目录应直接出现：

- `.github/workflows/deploy.yml`
- `.env.example`、`.gitignore`
- `index.html`、`package.json`、`package-lock.json`、`tsconfig.json`、`vite.config.ts`
- `src`、`public`、`scripts`、`supabase`、`tests`
- `README.md`、`START_HERE.md`

## 第5步：给新仓库填两个配置项

在 GitHub 网页打开新仓库 `inklex-contest`，点 Settings → Secrets and variables → Actions → Variables → New repository variable，分别添加下面两项。这里用的是 Variables 标签，不是 Secrets 标签。

| Name（照抄） | Value（使用第2步的新项目值） |
| --- | --- |
| VITE_SUPABASE_URL | 新项目的 Project URL |
| VITE_SUPABASE_PUBLISHABLE_KEY | 新项目的 Publishable key / anon key |

## 第6步：开启网页发布

1. 仍在新仓库 Settings 中，点左侧 Pages。
2. 在 Build and deployment → Source 选择 GitHub Actions。
3. 点仓库上方 Actions → Deploy Inklex，点 Run workflow，分支选 main，再点 Run workflow。
4. 等最新一次部署显示绿色对勾。第一次推送发生在配置前，出现红叉可以在补齐配置后重新运行。
5. 在 Settings → Pages 中查看实际发布的网址。仓库和用户名如上，通常是 https://mira-xin.github.io/inklex-contest/ ，以 GitHub 显示的实际地址为准。

## 第7步：填写登录邮件的返回地址

回到新的 Supabase 项目，打开 Authentication → URL Configuration。

- Site URL：填刚发布的新网站完整网址，含仓库名和末尾 `/`。
- Redirect URLs：添加同一个完整网址。

这样邮箱确认和找回密码可以返回参赛网站。密码找回仍需要项目邮件发送正常；首次演示可以直接使用第3步建立且已确认的邮箱密码登录。

## 第8步：放入演示内容并验收

1. 打开新的参赛网址，用第3步建立的账号登录。
2. 手动添加少量有代表性的单词、词组、句子、汉语表达和练习材料。为需要演示的每个账号准备对应内容。
3. 打开单词详情，确认没有朗读按钮，音标和释义仍可查看。
4. 新增练习音频，等待上传结束，再点保存材料；刷新后检查音频、切割点和关联仍在。单文件上限50 MB。
5. 检查周/月/年热力图切换、素材区展开收起、复习和导入导出。
6. 用另一浏览器打开相同新网址，登录相同参赛账号，确认数据与已上传的音频可读取。

原网站的完整 JSON 备份虽然可以迁移文字，但其中云端附件仍指向原项目、原账号，不会自动复制到新数据库。此方案不导入私人旧库；如需迁移特定材料，请在新项目重新上传附件。

## 常见情况

- 提示“项目未配置”：检查新 GitHub 仓库中两项 Variables 的名字和值，补齐后重新运行部署。
- 登录失败：确认账号是在新的 Supabase 项目中创建，邮箱已确认，并使用对应密码。
- 没有词典辅助：确认 `public/ecdict` 的完整目录已提交，新部署为绿色对勾。
- 数据保存失败：确认在新项目执行了完整的 `contest-setup.sql`，不是只执行了基础 setup.sql。
- 附件上传失败：检查完整初始化脚本是否成功、文件是否超过50 MB，以及当前是否已登录。

## 本地开发（可选）

安装符合 `package.json` 的 Node.js 版本，在项目目录执行 `npm ci`。复制 `.env.example` 为 `.env.local`，填入新项目的两个公开配置，再执行 `npm run dev`。`npm test` 运行测试，`npm run build` 检查 TypeScript 并构建到 dist。不要将 `.env.local`、node_modules、dist 或私人备份提交到仓库。

## 开源资料与配置参考

- 静态词典：[ECDICT](https://github.com/skywind3000/ECDICT)，MIT License；版本、来源和许可证保留于 `public/ecdict/ab22ad36302c/metadata.json` 与 `LICENSE.txt`。词典提供音标和释义，不提供朗读。
- [GitHub Pages 发布来源设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Supabase 公开与私有密钥](https://supabase.com/docs/guides/api/api-keys)
- [Supabase 登录返回网址](https://supabase.com/docs/guides/auth/redirect-urls)
