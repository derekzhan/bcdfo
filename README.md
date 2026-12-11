# BC 钓鱼地图

一个面向手机和桌面浏览器的双语淡水钓鱼地图。三文鱼河把 Fisheries and
Oceans Canada（DFO）BC 省 8 个淡水区的表格规定整理成可以搜索、筛选和导航的
界面。第 2 区（低陆平原）另外标出 GoFishBC 放流的鳟鱼湖，以及常见鲈鱼湖。
钓到的鱼可以记在账号里，愿意分享的长度可以上排行榜。

在线版本：[bcdfo-swkp.vercel.app](https://bcdfo-swkp.vercel.app/)

官方数据源（页面顶部下拉列表可切换）：

| 区域 | 水域条目 | 官方表格 |
| --- | --- | --- |
| Region 1 温哥华岛 | 57 | [region1](https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/fresh-douce/region1-eng.html) |
| Region 2 低陆平原 | 26 | [region2](https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/fresh-douce/region2-eng.html) |
| Region 3 汤普森-尼科拉 | 7 | [region3](https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/fresh-douce/region3-eng.html) |
| Region 4 库特尼 | 1 | [region4](https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/fresh-douce/region4-eng.html) |
| Region 5 卡里布 | 0（官方无表格，只有全区文字规定） | [region5](https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/fresh-douce/region5-eng.html) |
| Region 6 斯基纳 | 136 | [region6](https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/fresh-douce/region6-eng.html) |
| Region 7 奥米内卡-皮斯河 | 1 | [region7](https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/fresh-douce/region7-eng.html) |
| Region 8 奥卡纳根 | 5 | [region8](https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/fresh-douce/region8-eng.html) |

表里的水域条目是 DFO 河流表格的行数。放鱼湖和鲈鱼湖不在这张表里，目前只覆盖第 2 区。

## 功能

- 中英文界面切换
- 支持手机和桌面浏览器的响应式布局
- 顶部下拉列表切换 DFO 区域，列表、筛选器和地图一起切换
- 第 2 区可以在全部、三文鱼河、虹鳟放鱼湖、鲈鱼湖之间切换。放鱼湖来自
  GoFishBC，每条写明放流日期、鱼种、阶段（成鱼、一龄、鱼苗）和条数，页面
  标出这份记录同步的日期。鲈鱼湖（本拿比鹿湖、Hatzic、Cultus 等）是手工整理的
  常驻水域，没有放流记录就不会写成放了鱼。中文湖名、岸钓说明写在
  [`app/lake-data.ts`](app/lake-data.ts)，刷新放流数据不会覆盖它们
- 按水域、边界、鱼种（帝王鲑／银鲑／红鲑／粉鲑／狗鲑，仅显示该区实际出现的
  鱼种）、在表列日期内及禁钓区域筛选
- 水域目录的状态逐个鱼种判定后取最宽松的结果：只禁钓帝王鲑、银鲑仍可保留的
  水域显示为「允许按限额保留」，不会被当成禁钓排到最后
- 水域目录优先列出当前可以钓的位置（可保留、钓获即放、渔具限制），禁钓和
  不在表列日期内的条目排在后面
- 在地图上显示 DFO 表格中的水域位置和明确规定河段
- 底图默认使用高清卫星影像，便于查看真实河道和进入路线，可随时切回街道图
- 地图右上角可一键铺满整个浏览器窗口，按 Esc 或再点一次退出
- 展示季节、保留限额、不得保留、渔具限制和禁钓规定
- 全区通用规定（每日与持有上限、年度限额、体长、成年帝王鲑定义等）留在数据里，
  供识鱼助手使用，地图页不再单独印出那一条横栏
- 获取当前位置，并可调用地图应用导航到边界或参考位置
- 直接跳转 DFO 官方来源，方便出发前复核最新公告
- 「钓到鱼了」识鱼助手（顶栏和每个河段卡片里各有一个入口）：选好河段，对照
  示意图和辨认要点认出鱼种，再确认脂鳍和体长，页面按当天有效的规定给出
  「可以带走（附每日上限）／必须放生／此处今天禁钓」。可以拍照在本机对照，
  照片不上传。结论只来自规定数据，不做 AI 识别：
  - 日期范围更窄的规定优先于全年规定（Fulton River 红鲑全年禁钓但 8 月
    1–14 日可留），同样范围时点名鱼种的规定优先于「所有鲑鱼」；
  - 只限有孵化场标记的规定下，「看不清脂鳍」按野生鱼处理；
  - 最小体长只用各区通用说明里写明的数值，不借用别区的；
  - 解析不了的写法（例如「05:00–22:00 才可保留」）不代为判断，只显示原文。
- 拍照量鱼：在识鱼助手里点「在照片上量」，先点照片里银行卡（8.56 cm）或尺子
  的两端定比例，再点鼻尖和尾叉，得到约略体长。离最小体长或限额界线不到 2 cm
  时提示用尺子复核。照片同样不上传。
- 出发前看一眼（第 2 区河段卡片里）：
  - 晨昏时段：按日出日落取最近的两个黎明／黄昏窗口，并标出可能下雨、风大
    或雷暴。第 2 区只准白天钓三文鱼，所以窗口不越过日出和日落；
  - 河流水位：该河段所在或上游的 ECCC 实时水文站读数、流量、24 小时涨落和
    曲线，24 小时涨超 0.3 米时提醒；
  - 潮汐：受潮水影响的河段（Alouette 下段、De Boville Slough、Kanaka Creek、
    Little Campbell 禁钓段）显示最近的高低潮；
  - 未来 12 小时天气、日出日落、月相与距满月／新月天数。
  水文站只用 ECCC 官方站点、且与河段的关系（站在河段内还是上游）写明在代码
  里；找不到合适站点的河段不显示水位，不拿邻近河流凑数。
  同一块里还有一条未来 24 小时的「较好／一般／较差」色条（晨昏为较好，
  其余白天为一般，天黑或天气差为较差；这台设备自己的渔获够多时，常上鱼的
  钟点会上调一档），以及未来 7 天每天的月相、出门窗口、气温、雨量和风。
  受潮水影响的河段会标出下一次涨落还有多久。
- 附近鱼情和排行榜：记渔获时可以勾选分享。分享只发送昵称、鱼种、长度、河段
  和日期，照片不上传。近两周里不到 3 位不同钓友分享的鱼种不显示。排行榜按
  分享出来的长度排序。数据存在 Supabase，密钥只在服务端使用。
- 我的渔获（`/log`）：识鱼助手看完结论后点「带走了」或「放生了」，连同压缩后
  的照片先记在本机。用邮箱和密码登录后，记录和照片跟着账号走，另一台设备
  登录同一个账号就能看到。排行榜和附近鱼情不含这些照片。三文鱼、虹鳟、鲈鱼
  都能记；鲑鱼图鉴按钓到的鱼种点亮，今年留了多少、放了多少按太平洋时区的
  日历年汇总。每条记录可生成 1080×1350 的渔获卡。没有照片时，五种鲑鱼显示
  对应的默认图。
- 可「添加到主屏幕」：带 Web App Manifest 和图标，打开后像独立 App 一样全屏。

## 地图绘制原则

地图内容由 DFO 表格逐行推导，不用水域名称直接套用 OpenStreetMap 的整条
河流关系或全部支流。

- DFO 写明具体范围（例如「216th Street 大桥以上」）时，红线严格裁剪到表格
  所指的桥梁、水坝、湖泊出水口或汇流处。
- DFO 未写具体范围（Specific area 为空）时，视为整条水域，绘制该水域已测绘
  的全部主河道，并把标记放在可定位的参考点（河口或汇流处），不再假装存在
  规定边界。
- 如果 DFO 明确包含另一条水道，例如 Chilliwack/Vedder 条目中的 Sumas
  River，则额外绘制该条规定河段。
- 表格完全无法定位的条目（Fraser 主河道禁钓段、Khartoum Lake、Lois Lake、
  Little Campbell 禁钓段）只显示文字规定和位置标记。
- 表格用米或公里给出的边界（例如「桥上游 50 米」）按河道实际里程插值到精确
  位置，不取整到最近的测绘点：100 米的规定河段如果取整会画成 230 米。
- 湖泊条目（Kamloops Lake、Mabel Lake、Osoyoos Lake 等）不画红线。湖是面而不是
  河段，把湖岸线画成红线会被读成一条绕圈的河。「All Region 4 waters」这类没有
  指名水域的条目同理。
- 某一行的范围内部另有常年禁钓段时（Shuswap River 中段、Thompson River 上段的
  Deadman / Juniper / Ashcroft），红线仍按该行写明的两端完整绘制，禁钓段只在
  卡片原文中说明。DFO 对这些禁钓段的文字描述与它自己给出的坐标互相矛盾，
  在几何上切口等于把我们的猜测当成规定。**出发前务必读完卡片上的边界原文。**
- 所有标记坐标都来自生成的红线顶点，因此地图标记不可能与所绘河段脱节。
- OpenStreetMap 几何只用于地图可视化，DFO 文字、现场标志及最新公告始终优先。
- 同名水域必须按区消歧。Region 1（温哥华岛）列出的 Seymour River 在
  OpenStreetMap 上只有北温那一条，属于 Region 2；拿它充数会画出一条看起来
  很合理但完全在大陆的河，所以该行只保留文字。回归测试会检查 Region 1 的
  每个红线顶点都落在温哥华岛范围内。
- OpenStreetMap 把 Washlawlis、Waukwaas、Cayeghle、Colonial 这四条北岛水域记作
  Creek 而 DFO 写作 River。坐标一致，因此按 OSM 的写法取几何。
- 一条水域被 OSM 拆成多段时，「河口」会落在拼接后返回的第一段末端，可能是内陆
  的断点。Koksilah、Nanaimo、Big Qualicum、Nahwitti、Cayeghle 的标记因此改用
  实测的入海端坐标，其余仍按河口解析。
- 已完成逐条河段绘制与人工核对的是 Region 1 的 42 条、Region 2 全部 22 条，
  加上 Region 3 的 5 条、Region 7 的 1 条、Region 8 的 3 条。其余区域列出完整规定，但水域尚未定位，
  界面会明确标注「尚未定位 · 仅显示 DFO 表格中的规定」，不会用名称猜测位置。
  切换到这些区域时，地图按该区大致范围取景，避免让读者以为水域在上一个区附近。
- 底图（OpenStreetMap 街道图或 Esri World Imagery 卫星影像）只影响背景显示，
  不改变红线坐标。

## 规定数据来源

- Region 2 的规定与双语文字**手工维护**在
  [`app/fishing-data.ts`](app/fishing-data.ts)，因为它的中文翻译和红线锚点都是
  逐行对照官网表格、并用卫星影像核对过的。DFO 改动第 2 区表格时，每日刷新
  会开 issue 提醒；运行 `npm run region2:diff -- --refresh` 会列出鱼种、日期
  或限额与官网不一致的行，照着改完再跑一次，显示「Every row matches.」即可。
- 其余 7 个区由 [`scripts/build-region-data.mjs`](scripts/build-region-data.mjs)
  从 DFO 页面抓取生成到 [`app/region-data.generated.ts`](app/region-data.generated.ts)，
  请勿手工编辑。解析器按 `rowspan` / `colspan` 还原表格网格，因此续行不会把
  限额挂到错误的水域上。
- 生成的数据里，**水域名称和边界描述保留 DFO 英文原文**，只有鱼种、日期和
  限额措辞做中文化。长段边界描述属于法律文字，译歪的后果是有人按错的范围
  下杆；生成器如果遇到没有对应翻译规则的限额措辞，会原样保留英文并在报告
  里列出。
- 规定里引用的 DFO 渔业通知（如 FN1069）也一并抓取：只收**表格里被某条规定
  引用的**通知，页面其他位置提到的、或第 2 区手写规定尚未引用的通知都不收。
  每份通知保存编号、标题、发布日期和通知正文，正文去掉了每份通知都有的
  「NOTES AND REMINDERS」套话，保留 DFO 英文原文，不做翻译。在规定下方点开
  「DFO 通知」即可阅读；往年发布、DFO 页面却仍在引用的通知会标明「往年通知」。
  通知暂时打不开时只保留链接，不影响规定刷新。

### 常去钓点（第 2 区）

[`app/popular-spots.ts`](app/popular-spots.ts) 手工整理第 2 区各河段钓友常去的
位置，来源是公开论坛、渔具店渔情、博客、视频、官方公园和营地页面以及
OpenStreetMap。Facebook、TikTok、小红书需要登录，无法收录。

- 每个钓点至少有两个来自不同网站的来源，每条都附链接和查阅日期；
- 只挂在一个 DFO 河段上，离该河段红线不超过 150 米（停车场和步道口等下河入口
  放宽到 400 米）；
- 孵化、计数设施 150 米以内、全年禁钓的段落、私人土地和原住民保留地上的位置
  一律不收；
- 来源里关于限额的说法一律不用，弹窗里「这段今天」的状态来自所属河段的
  DFO 规定。

```bash
# 打印各区条目数量，并列出没有匹配到翻译规则的限额措辞，不写文件
npm run regions:report

# 重新生成 app/region-data.generated.ts
npm run regions

# 重新下载 DFO 页面后再生成（DFO 更新规定后使用）
npm run regions:refresh
```

DFO 页面缓存在 `scripts/.cache/dfo/`，不加 `--refresh` 就只读缓存、不联网。
渔业通知缓存在 `scripts/.cache/dfo/notices/`，发布后不会修改，所以只下载新出现的编号。

### 自动跟随 DFO 更新

[`.github/workflows/refresh-dfo.yml`](.github/workflows/refresh-dfo.yml) 每天
重新下载 8 个区的页面并重新生成数据，**只有 `npm test` 全部通过才会提交推送**，
推送后由 Vercel 自动部署。测试里带绝对下限断言（水域数 150+、规定数 250+、
八个区齐全、Region 2 恰好 26 个），所以 DFO 改版导致解析退化时会让流程失败，
而不是把空表推上线。也可在 Actions 页面手动触发。

Region 2 是唯一手工维护的区（见下），生成器不会碰它。为此生成器会把 Region 2
**已解析规定行的哈希**写进数据文件：DFO 一旦改动那张表，哈希变化会让流程自动
开一个 issue 提醒人工转录。哈希只覆盖规定内容，页脚或导航改动不会误报。

界面上「本区 DFO 页面更新于 …」取自各区页面自带的 `dateModified`，按当前所选
区域显示。各区差异很大——Region 6 会在季中更新，Region 5 自 2016 年未变——
所以全站共用一个日期会谎报新鲜度。

需要注意：这些表格之外，DFO 还会通过季中 Fishery Notices 临时开关河，那部分
不在本项目覆盖范围内，页面免责声明已提示读者核对公告。

### 第 2 区湖泊放流

[`scripts/build-lake-data.mjs`](scripts/build-lake-data.mjs) 从 GoFishBC 的放流
接口抓取第 2 区、从上一年 1 月 1 日到运行当天的记录，湖心坐标来自 BC OpenMaps
的 WDIC 多边形。名字里带 River 的放流会跳过，那些河归 DFO 的河流目录。生成文件
是 [`app/stocked-lakes.generated.ts`](app/stocked-lakes.generated.ts)，请勿手工
编辑。接口如果少返回了记录，脚本会直接失败，不写一个缺了一半的文件。

```bash
npm run lakes:refresh
```

[`.github/workflows/refresh-lakes.yml`](.github/workflows/refresh-lakes.yml)
每天在 DFO 刷新之后重新抓取。只有放流记录变了，并且 `npm test` 全部通过，
才会提交推送。仅仅同步日期变了不会产生一次提交，所以页面上的「放鱼同步于」
是记录最后一次变化的日期。测试要求第 2 区至少 40 个湖，并且 Lafarge、Rice、
Como、Green Timbers、Mill 都还在。也可在 Actions 页面手动触发。

## 红线几何

红线几何位于
[`app/waterway-paths.ts`](app/waterway-paths.ts)，由
[`scripts/build-waterway-paths.mjs`](scripts/build-waterway-paths.mjs) 依据
[`scripts/waterway-specs.mjs`](scripts/waterway-specs.mjs) 中的边界定义，从
OpenStreetMap Overpass API 生成，请勿手工修改坐标。

几何按水域 id 挂载：Region 2 用 `app/fishing-data.ts` 里手写的 id，其他区域用
`scripts/build-region-data.mjs` 中 `DRAWN_IDS` 指定的固定 id。之所以不用生成器
默认的、由 DFO 措辞派生的 id，是因为 DFO 改一个字就会让红线静默失联；
`npm test` 会检查每条几何都能对应到一行 DFO 规定，失联时直接报错。

重新生成方式：

```bash
# 打印每条河段的裁剪结果与端点来源，不写文件
npm run waterways:report

# 重新生成 app/waterway-paths.ts
npm run waterways
```

Overpass 响应缓存在 `scripts/.cache/`，重复运行不会重复请求。

人工核对红线位置：

```bash
# 叠加在 OpenStreetMap 瓦片上
python3 scripts/preview-map.py 11 scripts/preview.png <spot-id…>

# 叠加在卫星影像上，最适合确认红线是否压在真实河道上
python3 scripts/preview-map.py 14 scripts/preview.png <spot-id…> --satellite
```

## 重要免责声明

本项目是便于查询的非官方工具，不构成法律或钓鱼许可建议。红线和位置标记
可能存在 OpenStreetMap 精度、河道变化或边界标志位置变化造成的误差。

出发前请务必核对：

1. 对应区域的 DFO 官方表格和季中 Fishery Notices；
2. B.C. Freshwater Fishing Regulations Synopsis（湖的配额和特别限制以这份为准）；
3. GoFishBC 放流表（湖上的日期和条数以这份为准）；
4. 有效钓鱼执照及适用附加许可；
5. 现场边界标志、禁钓标志和政府设施周围的限制。

## 技术栈

- React 19
- Next.js 16 App Router（Turbopack）
- Leaflet
- OpenStreetMap tiles and waterway geometry
- TypeScript
- Vercel hosting

## 本地运行

环境要求：

- Node.js `>=22.13.0`
- npm

安装并启动：

```bash
npm install
npm run dev
```

开发服务器启动后，请使用终端输出的本地地址访问。

## 常用命令

```bash
# 启动开发环境
npm run dev

# 创建生产构建
npm run build

# 构建并运行回归测试
npm test

# 运行 ESLint
npm run lint

# 对照 DFO 官网检查手写的第 2 区规定
npm run region2:diff -- --refresh

# 重新抓取第 2 区 GoFishBC 放流并写回生成文件
npm run lakes:refresh

# 启动已生成的生产构建
npm run start
```

## 部署

标准 Next.js 项目，Vercel 的构建命令是 `npm run build`，输出目录 `.next`。
根布局通过 `headers()` 推导 Open Graph 图片的绝对地址，因此首页按需服务端
渲染，而不是导出为静态文件。

地图和规定不需要环境变量。登录、私人渔获、附近鱼情和排行榜需要 Supabase：

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`（只放在服务端，不要进浏览器）
- `NEXT_PUBLIC_SUPABASE_URL`（与 `SUPABASE_URL` 相同）
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`（与 `SUPABASE_PUBLISHABLE_KEY` 相同）

Supabase 的邮箱确认和重设密码，要把本站的 `/auth/callback` 加进允许跳转的地址。

地图回归测试会检查：

- 页面能够正确服务端渲染；
- DFO 官方来源、双语内容和全区通用规定仍然存在；
- 8 个区都出现在下拉列表里，且水域数量与官方表格一致；
- 生成数据的水域 id 带区号、互不冲突，每条规定都有鱼种和有效的规定分类；
- 尚未定位的条目不会给出导航按钮，也不会退化成 [0, 0] 坐标；
- DFO 表格的 rowspan／colspan 还原正确（含无「具体范围」列的分节、
  跨列提示行）；
- 水域目录把可钓水域排在禁钓和不在表列日期内的条目之前；
- Region 2 表格的每一行要么有红线，要么在白名单里明确只用文字；
- 每条红线几何都能对应到一行 DFO 规定（防止 DFO 改措辞后红线静默失联）；
- Region 3／7／8 已绘制的河段都在，两条 Thompson 规定在 Goldpan 处端点重合、
  既不留缝也不重叠，按米给出的 100 米河段实测在 90–110 米之间；
- Region 1 的 42 条河段都在，每个顶点都落在温哥华岛范围内（防止同名的大陆
  水域被画进来），Puntledge 上 Morrison Creek 两侧各 100 米的禁钓段实测在
  180–220 米之间，Cowichan 的两行在 Sandy Pool 标志处、Campbell 的两行在
  Quinsam 汇流处端点重合；Seymour River、Comox Lake 与几处只凭孵化场围栏或
  水潭名定位的条目保持只用文字；
- 湖泊和「All Region 4 waters」等无法画成河段的条目不会被赋予几何；
- 未写具体范围的条目不会声明规定端点，标记为参考点；
- 写明范围的条目每段红线都带有起止端点标签；
- 所有标记（含参考点和端点）坐标都落在红线顶点上；
- 「今天」按 BC 本地时区（`America/Vancouver`）判断，与 DFO 表格的日期口径
  一致。服务端在 UTC 运行，若按运行机器时区计算，BC 下午 5 点之后会提前跳到
  第二天的规定。
- 识鱼助手能读懂 DFO 现有的每一种保留限额写法，读不懂的一律退回原文而不是
  猜测；新出现的写法只在测试日志里列出，不会让每日数据刷新失败；
- 识鱼助手用来对照的照片，以及私人渔获记录，只在登录后经 `/api/log` 存进该
  账号；公开的 `/api/catches` 不接收照片。拍照量鱼和渔获卡在本机完成，「带走了」
  只在结论为可以带走时出现。
- 照片量鱼按参照物换算，量鱼浮层压在识鱼助手之上；
- 晨昏窗口不越过日出日落，月相、距满月／新月天数与实际天象一致；
- 水文、潮汐、天气三个接口的解析（24 小时涨落、高低潮判定、缺值跳过）以及
  `/api/conditions` 对未知河段返回 404；
- `/log` 页面、Web App Manifest 与 PNG 图标、`apple-touch-icon` 和主题色都在；
- 第 2 区放鱼湖至少 40 个，坐标落在区内，Lafarge、Rice、Como、Green Timbers、
  Mill 都有成鱼放流，鲈鱼湖至少 5 个。
- 规定引用的每个 FN 编号都有对应的通知记录，数据里也没有任何不被规定引用的
  通知；通知正文不含 DFO 的通用套话。

## 项目结构

```text
app/
  FishingExplorer.tsx        互动地图、区域和河／湖切换、筛选器和详情界面
  LakeCard.tsx               湖泊卡片：放流记录、岸钓说明、省法规入口
  lake-data.ts               湖的中文名、鲈鱼和岸钓说明（手工），以及生成数据的读取
  stocked-lakes.generated.ts GoFishBC 放流与坐标（勿手工编辑）
  BrandLogo.tsx              站点标记
  CatchChecker.tsx           「钓到鱼了」识鱼助手面板与鲑鱼示意图
  catch-check.ts             限额解析与「能否带走」判定（纯函数）
  PhotoMeasure.tsx           拍照量鱼浮层
  measure.ts                 参照物换算体长、临界提示（纯函数）
  ConditionsPanel.tsx        「出发前看一眼」：晨昏、水位、潮汐、天气、日月
  conditions.ts              水文站／潮位站对照表、接口地址与响应解析（纯函数）
  sky.ts                     日出日落、月相（suncalc），按 BC 时区计算
  api/conditions/route.ts    汇总三个公开接口并缓存，供面板调用
  CatchLog.tsx               「我的渔获」页面：图鉴、记录、渔获卡、账号
  catch-log.ts               本机 IndexedDB 渔获记录与照片压缩
  account.ts                 登录后本机记录该上传还是该清空（纯函数）
  log-sync.ts                两边记录的对齐（纯函数）
  sync-log.ts                浏览器侧的私人记录同步
  api/log/route.ts           按登录用户读写私人记录和照片
  share-card.ts              用 canvas 绘制渔获卡
  log/page.tsx               /log 路由
  manifest.ts                Web App Manifest（添加到主屏幕）
  use-language.ts            三个页面共用的中英文切换（存 localStorage）
  NoticeDetails.tsx          规定下方可展开的 DFO 渔业通知（FN 编号）
  popular-spots.ts           第 2 区常去钓点数据（手工整理，附来源）
  PopularSpots.tsx           河段卡片里的钓点列表与地图弹窗
  fishing-data.ts            Region 2 手工维护的双语规定、类型与区域清单
  region-data.generated.ts   其余 7 个区的生成规定（勿手工编辑）
  waterway-paths.ts          生成的 OSM 河段几何（勿手工编辑）
  globals.css                全局及响应式样式
scripts/
  dfo-regions.mjs            DFO 页面抓取与 rowspan/colspan 表格解析
  build-region-data.mjs      由 DFO 表格生成 region-data.generated.ts
  build-lake-data.mjs        由 GoFishBC 与 WDIC 生成 stocked-lakes.generated.ts
  diff-region2.mjs           列出手写的第 2 区规定与 DFO 官网不一致的行
  waterway-specs.mjs         每行 DFO 条目对应的水域与边界定义
  build-waterway-paths.mjs   由 Overpass 生成 waterway-paths.ts
  overpass.mjs               带缓存和限速处理的 Overpass 客户端
  inspect-channel.mjs        列出某条水域的 OSM way 及其连接情况
  inspect-crossings.mjs      列出某条水域与道路、电力线等的交叉点
  inspect-order.mjs          按拼接后的河道里程排出各候选边界，判断谁在上游
  inspect-mouths.mjs         列出河道自由端及各自到海岸线的距离，用于定位河口
  find-places.mjs            用 Nominatim 校验地名坐标
  preview-map.py             把生成的红线叠加到 OSM 瓦片上预览
tests/
  dfo-table.test.mjs         DFO 表格解析回归测试
  rendered-html.test.mjs     页面、区域数据和地图数据回归测试
  rule-dates.test.mjs        BC 本地时区的日期判断
  catch-check.test.mjs       识鱼助手的限额解析与判定
  sky.test.mjs               日出日落与月相
  conditions.test.mjs        水文／潮汐／天气解析与晨昏窗口
  measure.test.mjs           照片量鱼换算
  catch-log.test.mjs         图鉴统计
  lakes.test.mjs             第 2 区放鱼湖与鲈鱼湖
  ts-resolve.mjs             让 node 直接加载 app/ 下的 TypeScript 模块
```

## 数据与署名

- 渔业规定来源：Fisheries and Oceans Canada
- 湖泊放流：Freshwater Fisheries Society of BC（[GoFishBC](https://www.gofishbc.com/stocked-fish/)）
- 湖心坐标：BC OpenMaps，WDIC waterbody polygons
- 地图底图及河道几何：© OpenStreetMap contributors，数据遵循 ODbL
- 河流水位：Environment and Climate Change Canada 实时水文数据（临时数据，
  未经审核）
- 潮汐预报：Canadian Hydrographic Service（IWLS API）
- 天气预报：[Open-Meteo](https://open-meteo.com/)（CC BY 4.0）
- 日月计算：[suncalc](https://github.com/mourner/suncalc)

DFO 规定可能随季节和 Fishery Notice 更新。更新河流数据时，先跑
`npm run regions:refresh` 重新抓取表格，再更新测试；地图边界必须重新核对，
不能仅依靠水域名称自动生成整条红线。更新第 2 区放流时跑
`npm run lakes:refresh`。两条都有每天的 GitHub Action，平时不用手跑。
