/* ============================================================
 * 数据：北京建筑大学大兴校区 · 全景漫游（4 个全景视角）
 * 画面基于公开校园实景资料进行 360° 艺术化重建，仅用于教学仿真
 * 讲解员：大黑塔（克隆音色）
 * ============================================================ */
YZ.data = YZ.data || {};

YZ.data.panoramas = [
  {
    id: 'south_gate',
    title: '南门广场',
    subtitle: '中轴线起点 · 校名石碑与图书馆',
    image: 'assets/panorama/pano_south_gate.jpg',
    desc: '大兴校区南门位于清源西路北侧，是校园南北中轴线的起点。校名石碑、圆形石台与两侧锈色门廊构成了开放式的校园门户，向北正对图书馆。',
    narration: '欢迎来到北京建筑大学大兴校区南门广场！这里是校园南北中轴线的起点，向北望去，白色菱形网格的图书馆就在中轴线上。',
    audio: 'assets/audio/pano/spot1_main.mp3',
    hotspots: [
      { id: 'sg_stone', title: '校名石碑', yaw: 2, pitch: -26, text: '白色校名石碑上题写着“北京建筑大学”六个红色大字，圆形石台与石碑构成南门标志性景观。', audio: 'assets/audio/pano/spot1_h1.mp3', narration: '这块白色石碑上题写着校名。新生报到第一天，很多人都会在这里拍下第一张合影。' },
      { id: 'sg_library', title: '图书馆（远景）', yaw: -8, pitch: 12, text: '远处白色方形建筑即图书馆：高 32 米、长宽约 70 米，外立面以菱形 GRC 网格包覆，造型取自传统建筑“漏窗”。', audio: 'assets/audio/pano/spot1_h2.mp3', narration: '顺着中轴线向北看，那座白色菱形网格的方形建筑就是图书馆。它高约三十二米，是校园的视觉中心。' },
      { id: 'sg_gate', title: '南门门廊', yaw: 75, pitch: -8, text: '两侧锈色钢架门廊向外舒展，与伸缩门一起组成开放式校园门户，夜间配以灯光景观。', audio: 'assets/audio/pano/spot1_h3.mp3', narration: '两侧的锈色钢架门廊像展开的双臂，围合出开放式的校门广场。' }
    ]
  },
  {
    id: 'minghu',
    title: '明湖 · 图书馆',
    subtitle: '湖光倒影 · 校园核心景观',
    image: 'assets/panorama/pano_minghu.jpg',
    desc: '明湖位于图书馆北侧，由南北两个大小不一的湖面组成，湖心岛与栈桥将湖面分隔，从高处俯视形似“明”字。湖畔垂柳依依，是校园最受欢迎的景观之一。',
    narration: '第二站，明湖。明湖位于图书馆北侧，由南北两个湖面组成，湖心岛和栈桥把水面分成一个“明”字。',
    audio: 'assets/audio/pano/spot2_main.mp3',
    hotspots: [
      { id: 'mh_library', title: '图书馆', yaw: -10, pitch: 14, text: '图书馆总建筑面积约 3.5 万平方米，地上 7 层、地下 1 层，2014 年 10 月底正式启用。立面菱形网格在阳光下光影变幻，与水面倒影相映成趣。', audio: 'assets/audio/pano/spot2_h1.mp3', narration: '图书馆外立面的菱形网格，抽象地诠释了传统建筑的漏窗，既通透又能遮挡强光，倒映在湖面上特别出片。' },
      { id: 'mh_lake', title: '明湖', yaw: -25, pitch: -32, text: '明湖由南北两片湖面组成，湖心岛与栈桥将其分隔，俯瞰如“明”字。湖边设置亲水步道，是师生休闲与测绘实习的好去处。', audio: 'assets/audio/pano/spot2_h2.mp3', narration: '明湖的湖心岛和栈桥把湖面分成像“明”字的两部分，湖边步道也是我们测绘外业练习的常去之处。' },
      { id: 'mh_pavilion', title: '湖心亭', yaw: -140, pitch: -2, text: '湖心岛上的中式小亭与栈桥相连，飞檐翘角与远处的现代图书馆形成“古今对话”。', audio: 'assets/audio/pano/spot2_h3.mp3', narration: '湖心岛上的中式小亭和栈桥相连，和远处现代风格的图书馆同框，是不是很有建筑大学的味道？' },
      { id: 'mh_willow', title: '滨湖步道', yaw: 115, pitch: -10, text: '沿湖布置垂柳与亲水栈道，是校园里散步、晨读和拍摄全景的好位置。', audio: 'assets/audio/pano/spot2_h4.mp3', narration: '沿着湖边的步道走一圈，垂柳、栈道、湖风，这就是北建大的日常。' }
    ]
  },
  {
    id: 'jichulou',
    title: '基础楼 · 日月同辉广场',
    subtitle: '小鸟巢报告厅 · 教学核心区',
    image: 'assets/panorama/pano_jichulou.jpg',
    desc: '基础楼位于校园西侧教学区，米黄色立面配以整齐的竖向窗列，前广场草坪开阔、绿树成荫。由校友设计的“小鸟巢”报告厅是学校标志性公共教学建筑之一。',
    narration: '第三站，基础楼和广场。这里是我们测绘学院同学最熟悉的教学区之一，草坪、雕塑和米黄色的教学楼，构成了校园的日常风景。',
    audio: 'assets/audio/pano/spot3_main.mp3',
    hotspots: [
      { id: 'jc_building', title: '基础楼', yaw: 0, pitch: 12, text: '基础楼是学校数量最多的公共教学楼群，分为 A、B、C、D 等座。其中 A 座报告厅因仿鸟巢造型被称为“小鸟巢”，东西长达 120 余米。', audio: 'assets/audio/pano/spot3_h1.mp3', narration: '眼前这座米黄色的建筑就是基础楼。它前面的草坪和铺装广场，是大家课间休息和社团活动的好地方。' },
      { id: 'jc_sculpture', title: '广场雕塑', yaw: -8, pitch: -22, text: '广场中央的金属几何雕塑以交错棱面构成，象征建筑与空间的凝练之美，是校园公共艺术小品之一。', audio: 'assets/audio/pano/spot3_h2.mp3', narration: '草坪中央的金属雕塑由交错的几何面组成，寓意空间与结构的交织。' },
      { id: 'jc_square', title: '教学区连廊', yaw: 105, pitch: -6, text: '基础楼与周边学院楼之间由校园道路和连廊串联，步行即可到达测绘与城市空间信息学院所在的学院楼 F 座。', audio: 'assets/audio/pano/spot3_h3.mp3', narration: '沿着这条路往东走，就能到学院楼片区，我们测绘与城市空间信息学院就在学院楼 F 座。' }
    ]
  },
  {
    id: 'gym',
    title: '体育馆 · 操场',
    subtitle: '流线型场馆 · 运动生活区',
    image: 'assets/panorama/pano_gym.jpg',
    desc: '大兴校区综合体育馆位于校园北部，白色流线型外壳如同云朵舒展；馆内地上为篮球馆，地下设有标准泳池。体育馆南侧是红色塑胶跑道与绿茵操场。',
    narration: '第四站，体育馆和操场。白色流线型的体育馆在阳光下像一片云，红色的跑道和绿色草坪，是北建大学子挥洒汗水的地方。',
    audio: 'assets/audio/pano/spot4_main.mp3',
    hotspots: [
      { id: 'gym_building', title: '综合体育馆', yaw: -12, pitch: 8, text: '体育馆主体地上一层、局部三层，地下两层；地上为可容纳约 3000 名观众的篮球馆，地下二层设有 8 道 50 米标准泳池和健身房。', audio: 'assets/audio/pano/spot4_h1.mp3', narration: '这座流线型外壳的建筑就是综合体育馆，里面能打篮球、游泳、健身，是校园里的人气场馆。' },
      { id: 'gym_track', title: '标准跑道', yaw: -35, pitch: -32, text: '体育馆南侧为标准塑胶跑道与足球场，也常作为校园活动和测绘外业训练的场地。', audio: 'assets/audio/pano/spot4_h2.mp3', narration: '脚下的红色塑胶跑道环绕着足球场，体育课和运动会都在这里举行。' },
      { id: 'gym_dorm', title: '学生公寓', yaw: 135, pitch: 8, text: '操场东侧是红砖色调的学生公寓楼群，生活区与运动区紧邻，步行可达食堂与教学区。', audio: 'assets/audio/pano/spot4_h3.mp3', narration: '操场旁边的红砖建筑就是学生公寓，运动完回宿舍洗个澡，大学生活就是这么简单。' }
    ]
  }
];

YZ.data.tips = [
  { id: 't01', text: '哟，测绘新手？这里是校园实训场。先选一个测站点，再选后视点，就能开始动态测量啦。', audio: 'assets/audio/tips/t01.mp3' },
  { id: 't02', text: '后视点离测站越远，定向越稳。别老盯着旁边那一个点选。', audio: 'assets/audio/tips/t02.mp3' },
  { id: 't03', text: '想测哪个点，直接点它的棱镜标记，镜头会自动转过去，再按测量就行。', audio: 'assets/audio/tips/t03.mp3' },
  { id: 't04', text: '读数带了模拟误差，和真实仪器一样。测完记得跟真值对一对，别急着交卷。', audio: 'assets/audio/tips/t04.mp3' },
  { id: 't05', text: '坐标换算用的是极坐标法：先算方位角，再用平距正算坐标，这公式考试要考的。', audio: 'assets/audio/tips/t05.mp3' },
  { id: 't06', text: '测完可以导出 CSV 观测手簿。收工前检查一下误差，都在限差内就算通关。', audio: 'assets/audio/tips/t06.mp3' }
];