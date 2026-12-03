# ATS 的候选人、简历与应聘记录

HireCue 在工作区内分别管理候选人、简历和应聘记录。同一个人可以提交多份简历，也可以参与多个岗位的招聘流程。三者分别记录当前人物档案、提交时的材料和某次应聘的进度，方便更正归属，同时保留招聘历史。

## 上传与解析

用户可以批量上传简历，每个上传条目接收一份 PDF 并独立处理。上传后先建立或复用简历记录（`Resume`），解析完成后再识别候选人（`Candidate`）。PDF 文本适配器返回 `{ text }`，简历处理层提取姓名、手机号、邮箱和履历。Markdown 和结构化字段都属于简历的解析结果，可以先随简历记录保存。候选人档案保存当前采用的联系方式，后续换号时，历史简历仍保留当时提取到的原始值。

第一版字段范围见[简历字段提取](../architecture/resume-extraction.md)。批量上传、队列及岗位评价的调度边界见[可移植的简历处理流程](./0005-portable-resume-processing.md)。

## 候选人查重

- 在当前工作区内，用 PDF 的 SHA-256 或归一化的候选人手机号匹配已有候选人。同一份 PDF 可以复用已有解析结果。手机号可以从 PDF 提取，前提是号码明确属于候选人本人。
- 手机号与 PDF 命中不同候选人时，本次应聘归手机号命中的人。招聘人员确认后，冲突的 PDF 才能用于本次面试。该确认只作用于本次应聘，后续上传仍按原有的 PDF 查重归属匹配。
- PDF 命中已有候选人、手机号未匹配到任何候选人时，先沿用已有候选人，经人工确认后再更新号码。确认换号后，新号参与自动匹配，旧号保留在历史记录里。
- 仅邮箱相同或履历语义相似时，系统照常接收投递并允许查看简历。向量在当前工作区内召回和排序疑似候选人。发面试邀请前，招聘人员须确认关联已有候选人或新建候选人。

## 更正简历归属

简历详情提供「更正归属」。招聘人员可以将选中的简历拆出为新候选人，或转移到已有候选人。整体合并候选人档案是独立操作。新档案可以用简历提取的字段预填。转移时可按姓名或手机号搜索目标，用掩码手机号和最近任职公司区分同名候选人。确认界面显示当前归属、目标归属、匹配依据和受影响的应聘记录。更正操作沿用简历 ID 和解析结果，记录操作人、原归属和新归属。

| 移出简历后的原档案                   | 处理方式                             |
| ------------------------------------ | ------------------------------------ |
| 还有其他简历                         | 保留原档案及其他简历。               |
| 没有简历，但还有应聘、面试或人工备注 | 保留原档案，显示「暂无简历」。       |
| 只剩本次导入自动生成的信息           | 归档原档案，保留操作记录并允许恢复。 |

明确更正归属后，后续上传同一份 PDF 会使用新的查重归属。如果误关联来自 PDF 提取的手机号，招聘人员可以停用这份 PDF 上的该条手机号匹配线索。原始提取值仍保存在简历里，其他简历继续按各自的手机号匹配。

## 应聘与面试

应聘记录（`Application`）对应一个候选人对一个岗位的一次招聘流程。候选人再次投递同一岗位时，进行中的应聘沿用原记录和面试进度。上一次应聘已结束时可以新建记录，历史结果继续保留。不同岗位各自维护应聘记录。

简历独立于岗位保存。岗位由应聘记录确定，简历进入该次招聘流程后成为应聘材料。只有关联了应聘、候选人已确定且简历解析完成，才会触发 AI 岗位评价。

加入招聘流程时，解析状态为「已完成」的简历可以作为应聘材料选择。选择材料时只选择简历，候选人信息可通过简历归属查询。同一份简历可以用于不同岗位的应聘，各条应聘可以并行推进并分别评分。

招聘人员在「招聘流程」页新建招聘记录时选择简历和岗位。也可以从「简历」页的操作列或原件预览选择「加入招聘」，此时只需选择岗位。两种入口都使用简历已有的候选人归属。归属待确认时，招聘人员先在简历页确认候选人，再建立应聘记录。招聘流程绑定加入时选中的上传记录。同一候选人和岗位已有进行中的应聘，重复选择已绑定的上传会沿用已有记录和评分，选择另一条上传记录会提示当前流程已有绑定。

将一条应聘转到其他岗位时，结束原应聘，在新岗位新建或复用进行中的应聘。原应聘保留面试、反馈和评价。每次结束应聘记录一条操作日志，记录时间、实际发起人、动作和业务结果。招聘人员触发的自动结束归于该招聘人员，系统独立发起时归于系统。日志记录已生效的业务操作。

面试轮次、反馈和评估归属相应的应聘记录。评估引用当时使用的简历版本和岗位要求，方便回看结论依据。更正简历归属时，招聘人员单独确认相关应聘是否也需要纠正。误关联的简历从当前面试材料中移除，已发生的面试和反馈保留在原应聘记录中。如果两个候选人在同一岗位都已有面试进度，由招聘人员分别处理两条记录。

## 面试阶段与轮次

以下为 2026-11-07 产品讨论中已确认的设计，尚不表示功能已实现。

面试是一个大阶段，在应聘详情中使用一个 Tab 承载，可包含多个轮次。每轮仅按「第几轮」标识，初面、复面、终面等称呼通过自由填写的标签表达，不设为固定轮次类别。

首轮面试由招聘人员手动创建，不因进入面试阶段而自动创建。后续轮次同样手动创建：AI 面试须完成一次正式确认且结论为通过；真人面试须由全部指定面试官提交正式评价，且整体结论为通过或待定。新建时重新选择面试官和标签，真人面试另设参加时间，轮次编号自动递增。

Rounds are created manually. A subsequent AI round requires one confirmed passing evaluation; a human round requires all assigned interviewers to submit, with an overall pass or pending verdict. Each new round selects its own interviewers and label, human rounds also select their schedule, and sequence numbers increase automatically.

创建面试时指定面试官。选择系统中的用户对应真人面试，可继续添加其他真人面试官；选择面试官 Agent 对应 AI 面试，只能选择一个 Agent。同一轮不能混选用户和 Agent。面试类型、标签及 Agent ID 使用轮次表普通字段；真人面试官与 AI 评价确认人保存到带职责的人员关联表，按工作区与用户建立索引，支持概览查询当前用户负责的面试。题套选择单独保存为版本化 JSON，不重复存储人员关系。

Interview type, label, and agent ID are ordinary round columns. Human interviewers and AI evaluation reviewers are stored as role-based assignments indexed by workspace and user, supporting the overview of the current user's interviews. Question set selections remain versioned JSON without duplicated assignments.

同一面试阶段内用面试官的选择表达面试方式，不要求按固定的 AI 初面、真人复面顺序推进。

真人面试和 AI 面试均在 HireCue 内通过 LiveKit 进行，支持麦克风与可选摄像头。真人面试的双方可以音视频交流，AI 面试由 Agent 通过语音提问和回应。两种面试均保存录音及带说话人标记的逐字转录，用于回放和评价，开始前向参与者说明录音与转录。第一版不保存视频录像，摄像头画面仅用于实时交流。

安排真人面试或 AI 面试时，轮次沿用本次招聘流程绑定的简历。实际开始时保存本轮材料快照，AI 面试同时保存所选面试官 Agent 的配置快照。后续修改岗位要求、简历绑定或 Agent 配置，不改变历史面试及其评价所依据的内容。新建面试时可以设置面试官，真人面试还需设置参加时间，尚未开始时可以修改；开始后及结束后不再修改这些设置。面试类型创建后固定，真人面试与 AI 面试不能互相转换。未开始面试由创建者或工作区管理员（包括所有者）编辑；更新人员选择时同步替换人员关联，移除的用户不再负责本轮。

The interview type is fixed after creation; human and AI interviews cannot be converted into each other. Before an interview starts, its creator or a workspace administrator (including the owner) may edit it. Updating selected people replaces the assignments; removed users are no longer responsible for the round.

每轮生成候选人专属邀请链接，候选人无需登录即可访问。面试官通过面试官链接访问，必须登录、具有对应工作区的访问权限，并且是本轮指定面试官；仅拥有工作区访问权限不足以进入房间。

创建真人面试必须填写预约开始时间和入场截止时间，默认当前分钟至一小时后。AI 面试不设置时间范围，候选人完成准备后可随时开始，不受预约开放时间或入场截止时间限制。以下入场时间规则仅适用于真人面试：预约开始时间前 10 分钟才允许进入房间；入场到期后不能进入房间。到期时已在进行的面试不被强制关闭，入场截止时间不代表强制结束时间。

真人面试中，候选人或任一指定面试官首次进入房间即视为实际开始，无需另点开始按钮，也不要求双方到齐。因此即使仅面试官提前入房，面试也已开始，时间和面试官设置随即锁定。AI 面试由候选人在完成介绍、表单题及设备准备后点击开始，启动 Agent 并标记为进行中；介绍、表单填写和设备准备不算实际开始。预约时间到达本身不触发开始。

真人面试由任一指定面试官点击结束，候选人只能暂时离开。AI 面试允许候选人主动点击「结束面试」，也允许 Agent 完成访谈后执行结束；「暂时离开」只断开连接，不结束本轮。AI 面试结束后可根据本轮材料与访谈记录生成评价草稿，再由有确认权限的成员审阅；没有可用采集报告时也可直接手动填写，确认人无需在线等待整场面试。

After an AI interview ends, available materials and interview records can generate an evaluation draft for an eligible reviewer. Missing collection reports do not block manual evaluation, and reviewers need not attend the interview live.

面试官 Agent 是具有名称、说明和提示词的可复用配置，可供不同面试选择。它与某次面试会话分别存在。

系统可控制的接口路径、字段、响应、错误信息与用户文案统一使用业务名称，不暴露底层音视频或模型服务的技术选型。供应商专属配置和协议保留在内部集成边界。

AI 面试的正式结论只有「通过／不通过」。确认人可选：创建表单预选创建者，但可以清空；未传入确认人时不自动指定创建者。指定确认人时仅该成员可确认；未指定时，任一具有本工作区访问权限的成员都可填写草稿并确认，首个正式确认即完成本轮评价并锁定，其他成员不能再次提交或覆盖。系统记录实际确认人。真人面试仍由每位指定面试官提交本人评价，其他成员的普通留言不计入正式评价。

AI final verdicts are pass or fail. The creation form preselects its creator but allows clearing that choice; omitting the reviewer does not implicitly assign the creator. An assigned reviewer has exclusive confirmation authority. Otherwise, any member with access to the workspace may draft and confirm; the first formal confirmation completes and locks the round evaluation for everyone, recording the actual reviewer. Human interviews still require each assigned interviewer to submit, and ordinary comments do not count.

真人面试评价仅保留必填的结论与整体评价。结论为「通过／待定／不通过」，判断理由写在整体评价中；不再单列评级、专业技能、角色定位和薪资建议。

Human evaluations contain only a required verdict and overall evaluation. Verdicts remain pass, pending, or fail, with reasoning in the overall text; separate grade, skills, role, and salary fields are removed.

AI 面试同样仅保留结论与整体评价，正式提交时二者必填。模型只建议通过或不通过；证据不足时草稿不预选结论，并在整体评价中说明缺失证据，由确认人最终选择通过或不通过。不存在正式的待定选项，也不因报告缺失而自动判为不通过。保留原始 AI 草稿与人工确认内容，已有 AI 草稿不是人工填写或确认的前提。

AI evaluations also contain only a verdict and overall text, both required on submission. The model can suggest pass or fail; insufficient evidence leaves the draft verdict unset and explains the gaps for human judgment. There is no final pending option, and a missing report does not imply failure. Original AI drafts and human-confirmed content are retained separately; an AI draft is optional for manual evaluation.

只有一位真人面试官时，该面试官的评价作为整体评价；有多位面试官时，按正式提交时间取首个非待定评价作为整体评价。先提交通过、后提交不通过时，整体仍为通过；先提交待定、后提交不通过时，整体为不通过。所有面试官均已提交且全部待定时，整体也为待定。

正式评价要求满足后才能推进下一轮：AI 面试需要一人完成有权限的确认，且结论为通过；真人面试需要所有指定面试官均提交，且整体结论为通过或待定。草稿和未确认的模型建议不能推进。整体结论为不通过时直接结束招聘流程；真人面试后续某一人的不通过不会覆盖此前已确定的整体通过结论。AI 面试以人工确认后的结论作为整体评价。

Progression requires one authorized passing confirmation for AI interviews, or all assigned human evaluations with an overall pass or pending verdict. Drafts and unconfirmed model suggestions never unlock progression. An overall fail closes the application; a later human failure does not overwrite an already established overall pass. AI rounds use the human-confirmed verdict.

两类面试均可保存和修改本人草稿。真人评价正式提交后锁定本人评价；AI 面试完成一次正式确认后锁定本轮评价，包括未指定确认人的情况。AI 原始草稿与人工确认内容分别保存。

Both kinds allow personal drafts. A human submission locks that interviewer’s evaluation; one authorized AI confirmation locks the round evaluation, including unassigned rounds. Original AI drafts and confirmed human content are stored separately.

面试后的大阶段命名为「入职」，暂不实现。本轮不采用此前讨论中建议的独立 Offer 阶段。

## 表单题与沟通题

工作区新增「题目」菜单，分「表单题」「沟通题」两个 Tab，以题套为管理单位，每行是一套题，进入编辑器管理内部题目。AI 面试的候选人流程分为「介绍 → 表单题 → 沟通」三个阶段：先查看介绍，再在页面填写表单题，最后在面试沟通中口头回答沟通题。题目管理和候选人作答 UI 参考旧项目 `ai-interview`。

题套包含名称、说明和可多选的默认绑定岗位。表单题支持单选、多选、填写，配置题干、辅助说明、选项和排序。候选人页面出现的所有表单题均必填，编辑器不提供必填或选填开关。沟通题配置题干、难度、考核点、追问方向、评价标准和排序。评价标准说明如何判断回答质量，不直接执行招聘流程的去留决定。

题目配置与面试官 Agent 分开，Agent 提示词定义主持行为，每轮面试选择本轮使用的内容。表单题套、沟通题套均可设置多个默认绑定岗位，同一岗位也可以被多套题绑定。

新建面试选择 AI 面试后，展示面试官 Agent、沟通题、表单题选择项。后两项均以题套为单位多选，按本次招聘流程的岗位默认勾选绑定题套，允许取消默认勾选或另行选择；最终合并本轮选中的内容。默认岗位绑定提供选题初始值，不是强制使用要求。

创建 AI 面试时可以不选表单题套，但必须选择至少一套包含题目的沟通题套。没有表单题时，候选人从介绍直接进入沟通准备。

创建面试时记录所选题套，不复制具体题目。候选人首次进入 AI 面试页面时，采用所选题套的最新内容展开并绑定到本轮，固定题目内容和顺序。刷新或再次访问复用本轮已绑定的题目，不因题库后续修改而改变。招聘材料和面试官 Agent 配置仍按前述规则在实际开始面试时保存快照。

题目绑定后，招聘端的题套选择及顺序同时锁定，避免所选题套与本轮已固定题目不一致。时间、面试官和评价确认人仍按原规则在实际开始前可编辑。

Once questions are bound, recruiting-side question set selections and their order are locked to keep them consistent with the round's fixed questions. Times, interviewers, and the evaluation reviewer remain editable before the actual start under the existing rules.

AI 面试候选人可随时打开链接查看介绍、填写表单，并在完成准备后开始沟通，无需等待预约时间。

介绍与准备界面完整参考旧项目 `ai-interview` 的准备界面 UI。第一版采用统一介绍文案，展示岗位、面试流程及录音和转录说明，岗位自动带入；仅真人面试展示预约时间。候选人点击「下一步」进入表单；没有表单题时进入沟通准备。

旧项目 UI 参考位于 `apps/web/src/components/features/interview/`：`interview-entry-view.tsx` 承载介绍和设备准备，`interview-pre-session-flow.tsx` 编排准备流程，`pre-interview-forms-view.tsx` 承载表单，`interview-flow-stepper.tsx` 展示进度。背景视觉参考旧项目 `docs/design/interview-preparation-artwork.md`。

表单自动保存填写进度，再次打开可以继续填写。全部题目填写完成后才能提交，提交成功后进入沟通准备，完成设备准备即可随时开始。沟通正式开始前可以返回修改已提交的答案，开始后答案锁定。

表单题套和沟通题套分别按本轮所选题套的排列顺序依次合并，保留每套内部的题目顺序。不同题套中题干文字相同的题目也保留，不自动按题干去重。

沟通开始时，将候选人已提交并锁定的表单答案提供给面试官 Agent。Agent 可以据此追问，避免重复询问表单中已明确填写的信息。

Agent 按合并后的顺序覆盖全部沟通题，并根据候选人的回答及配置的追问方向按需追加追问。候选人明确表示「不知道」或「没有相关经历」时，记录该回答并继续下一题。

面试生命周期的操作记录与刷新重连规则见 [ADR-0006](0006-interview-lifecycle-and-reconnection.md)。
Interview lifecycle activity and refresh recovery are specified in [ADR-0006](0006-interview-lifecycle-and-reconnection.md).
