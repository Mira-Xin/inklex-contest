# 译笺 · 个人语料手记
# Inklex · The Language Notebook

把遇见的好表达，写进自己的语言里。  
Turn expressions you discover into language you can use.

**在线访问 / Live site:** [https://mira-xin.github.io/inklex-contest/](https://mira-xin.github.io/inklex-contest/)

[中文说明](#中文说明) · [English](#english)

**2026 AI Vibe Coding 大赛**  
主办单位｜香港中文大学（深圳）人文社科学院跨文化交流学部

**2026 AI Vibe Coding Competition**  
Presented by the Division of Intercultural Communication  
School of Humanities and Social Science  
The Chinese University of Hong Kong, Shenzhen

---

## 中文说明

### 1. 项目简介与目标用户

译笺是一个面向英汉双语学习与口笔译训练的个人语料网站，将表达积累、分类检索、回忆复习与口译材料练习放在同一处。用户可以保存单词、词组、句子和汉语表达，并通过账号在不同设备上继续整理和使用自己的语料。

主要服务于：

- **口笔译学习者**：积累多种译法、主题表达和例句，结合原文、参考译文及音频开展练习与复盘。
- **有专业英语需求的学生**：按主题整理学习中遇到的词汇与表达。
- **持续学习英语的用户**：建立个人表达库，减少资料散落和重复整理的负担。

### 2. 解决什么实际问题

| 学习中的实际问题 | 译笺提供的支持 |
| --- | --- |
| 词汇、译法和例句分散在文档、表格与笔记中，需要时难以找到 | 统一保存四类语料，通过搜索和主题、类别、熟悉度筛选查找 |
| 同一个表达有多种译法，单一的中英对应难以保留语境 | 记录多个译法、例句与简析，支持从汉语表达积累对应英文说法 |
| 无法随身携带电脑，换设备后不便继续积累 | 使用账号登录，通过 Supabase 保存数据，支持跨设备访问 |
| 录入单词时反复查词、复制信息，整理过程繁琐 | 接入 ECDICT 开源词典，提供可选择的候选词条及词典信息，辅助录入 |
| 收藏的表达与口译音频、练习记录彼此分离，原有练习材料无自动分割点，不方便练习 | 在“资料库”管理文本与音频，分段听译，保存原文、参考译文和复盘记录，并关联语料 |

### 3. 使用方法

#### 登录与跨设备使用

1. 打开[译笺网站](https://mira-xin.github.io/inklex-contest/)，使用已有的邮箱、密码账号登录（可使用演示测试账密，账号：test@example.com，密码：2026vibecoding ）。
2. 在电脑或手机上使用同一账号，访问该账号保存的语料与资料。
3. 网站需要登录才能使用，需要联网。不同账号分别保存各自的数据；使用另一个账号不会自动获得原账号的语料。单个附件上限为 50 MB。
>迁移至另一个 Supabase 项目时，JSON 中的旧附件引用不会自动复制音频文件，需要另行迁移或重新上传。

#### 积累与整理语料

1. 根据内容选择“单词”“词组”“句子”或“汉语表达”。
2. 输入表达及译法，按需补充例句、简析或对应英文表达。录入单词时，可选择词典候选词条辅助填写，或者按需自行记录添加。
3. 添加主题与类别，逐步整理自己的表达库。
4. 使用统一搜索框查找内容，结合主题、类别和熟悉度按钮缩小范围；已有词表可通过 Excel 批量导入。

#### 回忆复习

选择需要复习的语料范围，遮挡中文/英文进行回忆，按顺序或随机查看，并根据掌握情况标记熟悉度。

#### 使用“资料库”进行口译练习

1. 添加练习材料，上传音频；单个附件大小上限为 **50 MB**，音频可保存至云端。
2. 按固定时长自动切分音频，或手动设置、调整切割点。
3. 逐段播放并进行听译，添加原文与参考译文，便于练后对照。
4. 保存练习耗时、复盘记录，并将材料与相关语料关联，继续积累需要掌握的表达。

#### 查看记录与备份

通过周、月、年活动热力图查看积累与练习情况；使用 Excel 导入导出语料，或导出 JSON 完整备份。JSON 保存文字、记录和云端附件引用，**不包含音频文件本体**。

### 4. AI 工具与开发方式

本项目通过“提出需求—生成实现—实际试用—反馈修改”的方式迭代。开发者负责确定目标用户、学习场景、内容结构及交互取舍，并根据真实用户意见调整功能；AI 协助将需求转化为代码、排查问题和整理文档。

| 工具 | 在项目中的用途 |
| --- | --- |
| **ChatGPT** | 辅助梳理需求与交互方案、生成和修改页面代码、排查问题、整理部署说明与项目文档 |
| **Supabase** | 提供邮箱密码登录、云端数据库与附件存储，支持按账号保存数据和跨设备访问 |
| **GitHub Desktop 与 GitHub 网页版** | 管理代码版本、提交修改及维护仓库，配合 GitHub Pages 发布网站 |

当前版本不在运行时调用生成式 AI API。词典候选、音标和释义来自[GitHub开源静态词典资料](https://github.com/skywind3000/ECDICT)；音频练习使用用户上传的材料，原文与参考译文由用户添加。

### 5. 真实用户反馈与对应改进

以下内容根据项目开发者提供的三位真实试用者反馈整理，均以匿名方式呈现。反馈为内容概述，不是逐字引语。

|真实用户|试用范围|用户反馈|对应改进与当前状态|
| --- | --- | --- | --- |
| **匿名用户 1：法学专业学生，有英语学习需求。** | 试用了初期语料积累功能。 | 无法随身携带电脑，希望换设备后仍能访问、继续积累自己的语料。 | 增加 Supabase 云端数据库及账号数据保存，支持跨设备同步与访问。**已上线。** |
| **匿名用户 2：国际法专业学生。** |试用了语料积累、整理及云端同步功能。 | 希望录入时自动列出可以直接选择的词条，减少手动查询和填写。 | 接入 GitHub 上的 ECDICT 开源词典，增加候选词条选择与词典信息辅助录入。**已上线。** |
| **匿名用户 3：翻译专业学生。** |试用了各类语料积累功能。 | 希望补充口译练习和记录功能，将表达积累与练习过程联系起来。 | 增加“资料库”板块，支持上传并在云端保存不超过 50 MB 的音频、按时长自动或手动分段听译、添加原文与参考译文，以及保存练习记录。**已添加。** |

这三轮反馈推动产品从个人语料积累，逐步扩展到跨设备使用、词典辅助录入，以及结合材料的口译练习。现有记录说明了反馈与功能改进的对应关系，尚未提供改进后的用户复测结果或学习效果量化数据。


>### 资料来源与致谢
>词典数据来自 [skywind3000 / ECDICT](https://github.com/skywind3000/ECDICT)，采用 MIT License。项目保留词典版本信息与许可证，路径为 `public/ecdict/ab22ad36302c/metadata.json` 和同目录下的 `LICENSE.txt`。词典许可适用于对应词典资料。
感谢三位匿名试用者提供具体的学习场景和改进建议。

---

## English

### 1. Overview and target users

This is a personal English/Chinese language notebook for language learning, translation and interpreting practice. It brings expression collection, organization, search, recall practice and interpreting materials into one workspace. Users can save words, phrases, sentences and Chinese expressions, then continue working with their notebook across devices through the same account.

It is designed for:

- **Translation and interpreting students** collecting alternative translations, topic-specific expressions and examples, and practising with source texts, reference translations and audio.
- **Students with subject-specific English needs** organizing vocabulary and expressions by topic.
- **Ongoing English learners** who want a personal expression bank with less scattered information and repetitive organization.

### 2. The practical problems it addresses

| Learning problem | How Inklex helps |
| --- | --- |
| Vocabulary, translations and examples are scattered across documents, spreadsheets and notes | Four entry types in one notebook, with search and topic, category and familiarity filters |
| A single translation pair cannot capture alternative wording and context | Multiple translations, examples and notes, including English equivalents for Chinese expressions |
| A laptop is not always available when users want to study or save an expression | Account-based cloud persistence through Supabase, with access across devices |
| Looking up words and copying information makes entry creation repetitive | Selectable dictionary candidates and supporting information from ECDICT |
| Saved expressions are disconnected from interpreting audio and practice notes | A materials library for text, audio, segmented practice, source texts, reference translations and reflections, with links to notebook entries |

### 3. How to use

#### Sign in and use your notebook across devices

1. Open the [website](https://mira-xin.github.io/inklex-contest/) and sign in with an existing email/password account (You may use the demo account for testing—Username: test@example.com, Password: 2026vibecoding).
2. Use the same account on a computer or phone to access its saved entries and materials.
3. The website requires an internet connection and user login. Data is stored separately for each account; switching to a different account will not automatically grant access to the corpus data from the previous one. The maximum file size for an individual attachment is 50 MB.
> When migrating to a different Supabase project, existing attachment references within the JSON data will not automatically include the associated audio files; these must be migrated separately or re-uploaded.

#### Collect and organize expressions

1. Choose an entry type: word, phrase, sentence or Chinese expression.
2. Add the expression and its translations. Include examples, notes or English equivalents as needed. For word entries, select a dictionary candidate to help fill in information.
3. Assign topics and categories to organize your notebook.
4. Use the search box and topic, category and familiarity buttons to find entries. Existing vocabulary lists can also be imported from Excel.

#### Practise recall

Choose the entries you want to review, hide one language and try to recall it. Work through entries sequentially or randomly, and update their familiarity marks as you go.

#### Practise interpreting in the materials library

1. Add a practice material and upload audio. Each attachment can be up to **50 MB**, and audio can be saved to the cloud.
2. Automatically split audio at fixed intervals, or set and adjust cut points manually.
3. Play and interpret each segment. Add the source text and a reference translation for comparison afterwards.
4. Save practice time and reflections, and link the material to relevant notebook entries for further expression collection.


#### Track activity and back up data

View weekly, monthly or yearly activity heatmaps. Import and export entries with Excel, or export a full JSON backup. JSON backups contain text, records and cloud attachment references; **they do not include the audio files themselves**.

### 4. AI tools and development process

Development followed a cycle of defining needs, generating an implementation, trying it and revising it. The developer determined the target users, learning scenarios, content structure and interaction choices, and used real-user feedback to guide changes. AI helped turn requirements into code, troubleshoot problems and prepare documentation.

| Tool | Role in the project |
| --- | --- |
| **ChatGPT** | Helped develop requirements and interaction ideas, generate and revise interface code, troubleshoot issues, and prepare deployment instructions and project documentation |
| **Supabase** | Provides email/password authentication, a cloud database and attachment storage for account-based persistence and access across devices |
| **GitHub Desktop and the GitHub web interface** | Used for version control, commits and repository maintenance, with GitHub Pages hosting the website |

The current version does not call generative AI APIs during runtime. Dictionary candidates, phonetic transcriptions, and definitions are sourced from an open-source static dictionary dataset on GitHub ([ECDICT](https://github.com/skywind3000/ECDICT)). Audio-based exercises utilize materials uploaded by users, with the original text and reference translations also provided by users.

### 5. Real-user feedback and resulting improvements

The following summaries are based on feedback from three real testers, as reported by the project developer. All testers are anonymized. These are paraphrases rather than verbatim quotations.

| Tester | Features tried | Feedback | Resulting improvement and status |
| --- | --- | --- | --- |
| **Anonymous user 1: a law student with English-learning needs** |Tried the early expression-collection features. | Could not always carry a laptop and wanted to access and continue building the notebook on other devices. | Added a Supabase cloud database and account-based persistence to support synchronization and access across devices. **Live.** |
| **Anonymous user 2: an international law student** |Tried expression collection, organization and cloud synchronization. | Wanted word candidates to appear automatically for direct selection, reducing manual lookup and entry work. | Integrated the ECDICT open-source dictionary hosted on GitHub, adding selectable candidates and dictionary-assisted entry creation. **Live.** |
| **Anonymous user 3: a translation student** |Tried all expression-collection features. | Wanted interpreting practice and practice records to connect expression collection with actual exercises. | Added a materials library with cloud audio uploads of up to 50 MB per attachment, automatic fixed-duration or manual segmentation, source texts, reference translations and practice records. **Implemented.** |

These rounds of feedback expanded the product from a personal expression notebook to include access across devices, dictionary-assisted entry creation and material-based interpreting practice. The records document how feedback informed the changes; post-change user retesting results and quantified learning outcomes have not yet been provided.


>### Sources and Acknowledgments
>The dictionary data is sourced from [skywind3000 / ECDICT](https://github.com/skywind3000/ECDICT) and is licensed under the MIT License. The project includes the dictionary's version information and license, which can be found at `public/ecdict/ab22ad36302c/metadata.json` and `LICENSE.txt` in the same directory. The dictionary's license applies to the corresponding dictionary data.
>Special thanks to three anonymous beta testers for providing specific learning scenarios and suggestions for improvement.
