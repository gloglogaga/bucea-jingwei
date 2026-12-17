/* ============================================================
 * 数据：标准全站仪部件认知（22 个部件 / 5 大系统）
 * 讲解员：真理医生（克隆音色）
 * ============================================================ */
YZ.data = YZ.data || {};

YZ.data.instrumentGroups = [
  { id: 'telescope', name: '望远镜系统', color: '#4fa8e8' },
  { id: 'alidade',   name: '照准部与度盘', color: '#f2a33c' },
  { id: 'panel',     name: '显示与操作', color: '#b48cf2' },
  { id: 'level',     name: '安平与基座', color: '#5fd0b0' },
  { id: 'power',     name: '电源、接口与附件', color: '#ef6f8e' }
];

YZ.data.instrumentParts = [
  {
    id: 'objective', no: 1, group: 'telescope', name: '物镜', en: 'Objective Lens',
    summary: '望远镜前端的“眼睛”，负责收集目标光线。',
    func: '物镜由透镜组构成，把远处目标成像在十字丝平面上；全站仪的测距红外光也由物镜发射和接收。',
    usage: '严禁用手触摸镜面；灰尘先用吹气球吹掉，污渍用专用镜头纸由内向外轻擦。',
    narration: '这是物镜，位于望远镜最前端。它负责收集目标光线，并完成测距红外光的发射与接收。请记住，千万不要用手直接触摸镜面。',
    audio: 'assets/audio/parts/p01.mp3'
  },
  {
    id: 'eyepiece', no: 2, group: 'telescope', name: '目镜与屈光度环', en: 'Eyepiece & Diopter Ring',
    summary: '观测窗口，带屈光度调节环。',
    func: '将十字丝和目标像放大供人眼观察；旋转目镜环可以调节十字丝的清晰度。',
    usage: '先旋转目镜使十字丝清晰，再调焦目标；更换观测者后需要重新调节。',
    narration: '目镜前端的屈光度环用来调清十字丝。正确顺序是：先调目镜看清十字丝，再调焦看清目标，这样才能避免视差。',
    audio: 'assets/audio/parts/p02.mp3'
  },
  {
    id: 'focus', no: 3, group: 'telescope', name: '调焦手轮', en: 'Focus Knob',
    summary: '让不同距离的目标清晰成像的调节手轮。',
    func: '转动时改变物镜组的位置，使不同距离的目标都清晰成像在十字丝平面上。',
    usage: '缓慢转动，避免过度旋转；与目镜配合消除视差：眼睛上下移动时，目标像与十字丝不应发生相对位移。',
    narration: '这是望远镜调焦手轮，用来让不同距离的目标清晰成像。如果目标清晰了十字丝却发虚，说明存在视差，需要重新配合目镜调节。',
    audio: 'assets/audio/parts/p03.mp3'
  },
  {
    id: 'sight', no: 4, group: 'telescope', name: '粗瞄准器', en: 'Peep Sight',
    summary: '望远镜上方的简易准星，用于快速粗瞄。',
    func: '位于望远镜上方，形似小准星的简易瞄准装置，帮助观测者把目标粗略引入望远镜视场。',
    usage: '先用粗瞄准器粗瞄目标，锁紧制动螺旋后，再用微动螺旋精确照准。',
    narration: '粗瞄准器就像步枪的机械准星，帮你快速找到目标方向。先用它粗瞄，再用微动螺旋精瞄，效率会高很多。',
    audio: 'assets/audio/parts/p04.mp3'
  },
  {
    id: 'telescope', no: 5, group: 'telescope', name: '望远镜', en: 'Telescope',
    summary: '全站仪的核心瞄准部件。',
    func: '望远镜可绕横轴俯仰，并随照准部水平旋转；内部集成测距发射与接收单元，是测角、测距的共同基准。',
    usage: '观测时不要用手直接推拉望远镜，应使用制动与微动螺旋；搬站前锁紧制动。',
    narration: '望远镜是全站仪的核心瞄准部件，可以上下俯仰、左右旋转，内部集成了测距模块。操作时不要直接用手扳动它，要配合制动和微动螺旋。',
    audio: 'assets/audio/parts/p05.mp3'
  },
  {
    id: 'vclamp', no: 6, group: 'alidade', name: '竖直制动螺旋', en: 'Vertical Clamp',
    summary: '锁定望远镜的上下俯仰。',
    func: '拧紧后望远镜不能在竖直面内转动，便于通过微动螺旋进行精确俯仰。',
    usage: '粗瞄到位后拧紧；严禁在制动锁紧状态下强行扳动望远镜，以免损坏仪器。',
    narration: '这是竖直制动螺旋，用来锁定望远镜的上下俯仰。粗瞄后拧紧它，再配合竖直微动螺旋精确照准。切记：制动锁住时不要强行扳动望远镜。',
    audio: 'assets/audio/parts/p06.mp3'
  },
  {
    id: 'vtangent', no: 7, group: 'alidade', name: '竖直微动螺旋', en: 'Vertical Tangent Screw',
    summary: '制动锁紧后微调望远镜俯仰。',
    func: '在竖直制动锁紧后，微调望远镜的俯仰角度，使十字丝横丝精确切准目标。',
    usage: '缓慢旋转，动作要轻；在制动未锁紧时旋转微动螺旋没有效果。',
    narration: '竖直微动螺旋要在竖直制动锁紧后才能发挥作用，它让望远镜在小范围内精细俯仰，方便十字丝精确对准目标。',
    audio: 'assets/audio/parts/p07.mp3'
  },
  {
    id: 'hclamp', no: 8, group: 'alidade', name: '水平制动螺旋', en: 'Horizontal Clamp',
    summary: '锁定照准部的水平旋转。',
    func: '拧紧后照准部不能水平转动，保证观测过程中仪器稳定。',
    usage: '粗瞄到位后拧紧；搬站或装箱前应锁紧，转动照准部前先松开。',
    narration: '水平制动螺旋负责锁定照准部的水平转动。粗瞄到位后把它拧紧，照准部就不会随意转动了。',
    audio: 'assets/audio/parts/p08.mp3'
  },
  {
    id: 'htangent', no: 9, group: 'alidade', name: '水平微动螺旋', en: 'Horizontal Tangent Screw',
    summary: '制动锁紧后微调照准部水平方向。',
    func: '在水平制动锁紧后，微调照准部的水平方位，使十字丝竖丝精确照准目标。',
    usage: '精瞄时缓慢旋转；转动前确认水平制动已锁紧。',
    narration: '水平微动螺旋在水平制动锁紧后使用，可以小范围微调水平方向。精瞄时动作要轻、要慢，避免仪器晃动。',
    audio: 'assets/audio/parts/p09.mp3'
  },
  {
    id: 'alidade', no: 10, group: 'alidade', name: '照准部', en: 'Alidade',
    summary: '可绕竖轴旋转的仪器主体。',
    func: '照准部可绕竖轴水平旋转，集成了望远镜、显示屏、键盘、水准器与测角系统，是仪器的核心工作部件。',
    usage: '转动前先松开水平制动；避免碰撞、暴晒和雨淋，搬站时握住提柄和基座。',
    narration: '整个可以水平旋转的部分就是照准部，它集成了望远镜、显示屏、键盘和水准器，是仪器的核心工作部件。',
    audio: 'assets/audio/parts/p10.mp3'
  },
  {
    id: 'display', no: 11, group: 'panel', name: '显示屏', en: 'Display Panel',
    summary: '实时显示测量数据与操作提示。',
    func: '显示水平角、竖直角、斜距、平距、高差、坐标以及当前测量模式与系统提示。',
    usage: '避免强光暴晒和硬物刮擦屏幕；亮度与对比度可在设置中调节。',
    narration: '显示屏会实时显示水平角、竖直角、距离和坐标等成果。野外使用时注意避免强光直射和硬物刮擦屏幕。',
    audio: 'assets/audio/parts/p11.mp3'
  },
  {
    id: 'keypad', no: 12, group: 'panel', name: '键盘与按键', en: 'Keypad',
    summary: '功能键、数字键与方向键组成的人机操作区。',
    func: '包含电源键、测量键、切换键、功能键（F1—F4）、数字键、方向键、确认键和返回键，用于输入参数和下达测量指令。',
    usage: '先熟悉测量键、确认键和返回键即可完成大部分操作；雨天可加装键盘保护膜。',
    narration: '键盘区集成了电源、测量、功能、数字和方向按键。初学者先熟悉测量键、确认键和返回键，就能完成大部分操作。',
    audio: 'assets/audio/parts/p12.mp3'
  },
  {
    id: 'handle', no: 13, group: 'panel', name: '提柄', en: 'Carrying Handle',
    summary: '搬运仪器的把手，也用于固定仪器。',
    func: '位于仪器顶部，便于提携和架设时扶持；部分机型在提柄内集成测距棱镜或天线。',
    usage: '搬运前锁紧各制动螺旋，双手托住基座与提柄，轻拿轻放。',
    narration: '提柄既是搬运时的把手，也用于固定仪器。搬站前记得锁紧制动螺旋，最好双手托住基座，避免震动影响仪器精度。',
    audio: 'assets/audio/parts/p13.mp3'
  },
  {
    id: 'circular', no: 14, group: 'level', name: '圆水准器', en: 'Circular Level',
    summary: '用于粗略整平仪器的圆形水准器。',
    func: '气泡位于分划圈中心时，表示仪器竖轴大致铅垂。',
    usage: '伸缩三脚架架腿，使气泡进入分划圈内，再使用脚螺旋精平。',
    narration: '圆水准器用于粗平。伸缩三脚架的两条腿，让气泡进入小圆圈内，就完成了整平的第一步。',
    audio: 'assets/audio/parts/p14.mp3'
  },
  {
    id: 'plate', no: 15, group: 'level', name: '管水准器', en: 'Plate Level',
    summary: '用于精平的高精度水准器。',
    func: '精度高于圆水准器，用于精确整平；现代全站仪多采用电子水准器，在屏幕上显示气泡位置。',
    usage: '配合脚螺旋使用：气泡偏向哪边，就升高那边的脚螺旋；旋转照准部反复检核。',
    narration: '管水准器精度更高，用于精平。传统口诀是气泡偏向哪边，就升高哪边的脚螺旋；现代全站仪多在屏幕上显示电子气泡。',
    audio: 'assets/audio/parts/p15.mp3'
  },
  {
    id: 'tribrach', no: 16, group: 'level', name: '基座', en: 'Tribrach',
    summary: '连接仪器与三脚架的底座。',
    func: '承载照准部，内装三个脚螺旋和对点器，通过中心连接螺旋与三脚架相连。',
    usage: '安装时确保基座与三脚架连接牢固，中心螺旋拧紧；换站时连同基座一起搬动。',
    narration: '基座是仪器与三脚架之间的桥梁，脚螺旋、对点器和锁紧钮都安装在它上面。安装时一定要把中心连接螺旋拧紧。',
    audio: 'assets/audio/parts/p16.mp3'
  },
  {
    id: 'footscrew', no: 17, group: 'level', name: '脚螺旋', en: 'Leveling Screws',
    summary: '三个脚螺旋用于精确整平仪器。',
    func: '旋转脚螺旋可升降基座，改变仪器水平状态；三个脚螺旋联动即可把水准气泡调到中心。',
    usage: '精平时两两配合旋转，遵循“左手拇指法则”：左手拇指往哪转，气泡往哪走；整平后三个脚螺旋应大致等高。',
    narration: '三个脚螺旋用来精确整平仪器。转动时记住左手拇指法则：左手拇指往哪个方向转，气泡就往哪个方向移动。整平后三个脚螺旋应大致等高。',
    audio: 'assets/audio/parts/p17.mp3'
  },
  {
    id: 'lock', no: 18, group: 'level', name: '基座锁紧钮', en: 'Tribrach Lock',
    summary: '将照准部与基座锁紧或分离。',
    func: '用于把仪器主体锁定在基座上；松开后可以取下仪器或更换基座。',
    usage: '安置和搬站时保持锁紧；取下仪器前再松开。',
    narration: '基座锁紧钮把仪器牢牢固定在基座上。搬站前检查它是否锁紧，取下仪器时再松开。',
    audio: 'assets/audio/parts/p18.mp3'
  },
  {
    id: 'plummet', no: 19, group: 'power', name: '激光对点器', en: 'Laser Plummet',
    summary: '向下发射激光，指示仪器竖轴的地面投影。',
    func: '向下发射可见激光束，光点位置即仪器竖轴在地面的投影，用于把仪器对中到测站点上。部分机型同时配有光学对点器。',
    usage: '开启后调节三脚架或平移仪器，使光点对准测站点标志中心；对中完成后及时关闭以省电。',
    narration: '激光对点器向下发射一束红色激光，光点的位置就是仪器竖轴的投影。对中时让光点落在测站点标志中心，对中完成后记得关闭开关。',
    audio: 'assets/audio/parts/p19.mp3'
  },
  {
    id: 'battery', no: 20, group: 'power', name: '电池', en: 'Battery',
    summary: '可拆卸可充电锂电池。',
    func: '为整机提供工作电源；电量不足时仪器会提示并可能无法测距。',
    usage: '出发前检查电量并携带备用电池；长时间不用应取出单独存放；低温环境注意保温。',
    narration: '这是可拆卸锂电池。出发前检查电量并带好备用电池，长时间不用时最好把电池取出单独存放。',
    audio: 'assets/audio/parts/p20.mp3'
  },
  {
    id: 'ports', no: 21, group: 'power', name: '数据接口与存储卡槽', en: 'Ports & SD Slot',
    summary: '数据导出、固件升级与外接电源接口。',
    func: '包括 USB、串口（RS232）和 SD 卡槽，用于导出测量数据、升级固件、连接外部电源或外接设备。',
    usage: '插拔数据线或存储卡前先关机；避免在潮湿环境中打开接口保护盖。',
    narration: '这里是数据接口和存储卡槽，用于导出测量数据、升级固件和连接外部电源。插拔存储卡前请先关机，避免数据损坏。',
    audio: 'assets/audio/parts/p21.mp3'
  },
  {
    id: 'tripod', no: 22, group: 'power', name: '三脚架', en: 'Tripod',
    summary: '支撑和固定全站仪的支架。',
    func: '由架腿、架头和中心连接螺旋组成，用于把仪器稳定架设在测站点上方。',
    usage: '架腿张开成等边三角形，架头大致水平，脚尖踩实，高度与胸口齐平；中心大致对准测站点。',
    narration: '最后是它的搭档三脚架。架腿张开成等边三角形，架头大致水平，脚尖踩实，高度大约到胸口，这样架设又稳又省力。',
    audio: 'assets/audio/parts/p22.mp3'
  }
];