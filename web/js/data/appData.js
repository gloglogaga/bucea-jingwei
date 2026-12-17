/* ============================================================
 * BUCEA-经纬 · 测绘仪器虚拟仿真实训平台
 * 数据：讲解员音色 & 通用配置
 * 音色均由本地 VoiceStudio（OmniVoice 引擎）基于参考音频克隆生成
 * ============================================================ */
window.YZ = window.YZ || {};
YZ.data = YZ.data || {};

YZ.data.app = {
  name: 'BUCEA-经纬',
  subtitle: '测绘仪器虚拟仿真实训平台',
  version: 'v1.0.0',
  school: '北京建筑大学 · 测绘与城市空间信息学院',
  slogan: '足不出户，练会全站仪'
};

YZ.data.voices = {
  herta:   { id: '4779a53e', name: '大黑塔',   role: '校园导览员',   color: '#b48cf2', desc: '负责校园全景讲解与平台欢迎词' },
  ratio:   { id: '23c097bb', name: '真理医生', role: '仪器讲师',     color: '#4fa8e8', desc: '负责全站仪部件认知讲解' },
  ruanmei: { id: 'a57d557d', name: '阮·梅',   role: '实操教练',     color: '#5fd0b0', desc: '负责仪器使用步骤讲解' },
  silver:  { id: 'd6f4944d', name: '银狼',     role: '测量助手',     color: '#9aa7ff', desc: '负责测量任务提示与小贴士' }
};

YZ.data.audioRoot = 'assets/audio/';