# -*- coding: utf-8 -*-
"""
BUCEA-经纬 · 路演 PPT 生成脚本（16:9，深空蓝图主题）
用法: python tools/build_ppt.py
输入: docs/screenshots/*.png、web/assets/panorama/*.jpg、references/*.jpg
输出: ppt/BUCEA-经纬_路演PPT.pptx
"""
import os
from PIL import Image, ImageDraw, ImageFilter
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.path.join(ROOT, 'docs', 'screenshots')
PANO = os.path.join(ROOT, 'web', 'assets', 'panorama')
REFS = os.path.join(ROOT, 'references')
TMP = os.path.join(ROOT, 'ppt', 'assets')
OUT = os.path.join(ROOT, 'ppt', 'BUCEA-经纬_路演PPT.pptx')
os.makedirs(TMP, exist_ok=True)

W, H = 13.333, 7.5
BG = '#07101E'; BG2 = '#0B182B'; CARD = '#0E1E35'; CARD2 = '#122642'
LINE = '#21406A'; CYAN = '#38BDF8'; TEAL = '#2DD4BF'; AMBER = '#FBBF24'; PINK = '#F472B6'
TEXT = '#EEF5FF'; TEXT2 = '#C6D5EC'; MUTED = '#8DA3C6'; DARK = '#04121F'
FONT = 'Microsoft YaHei'
MONO = 'Consolas'


def rgb(h):
    h = h.lstrip('#')
    return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


# ---------------------------------------------------------------- 图片预处理
def cover_crop(src, dst, ratio, size=None):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    cur = w / h
    if cur > ratio:
        nw = int(h * ratio); x0 = (w - nw) // 2; im = im.crop((x0, 0, x0 + nw, h))
    else:
        nh = int(w / ratio); y0 = (h - nh) // 2; im = im.crop((0, y0, w, y0 + nh))
    if size:
        im = im.resize(size, Image.LANCZOS)
    im.save(dst, quality=92)
    return dst


def rounded(src, dst, radius=26, border=None):
    """为截图加圆角与细边框，铺底到卡片深色后存为紧凑 JPEG，控制 PPT 体积"""
    im = Image.open(src).convert('RGB')
    if im.width > 1400:
        im = im.resize((1400, int(im.height * 1400 / im.width)), Image.LANCZOS)
    w, h = im.size
    r = max(6, int(radius * w / 1680))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=r, fill=255)
    bg = Image.new('RGB', (w, h), rgb('#0A1729'))
    out = Image.composite(im, bg, mask)
    if border:
        ImageDraw.Draw(out).rounded_rectangle((1, 1, w - 2, h - 2), radius=r, outline=border, width=3)
    dst = os.path.splitext(dst)[0] + '.jpg'
    out.save(dst, quality=83, optimize=True, progressive=True)
    return dst


def make_cover_bg():
    """封面：明湖全景 + 左暗右亮的渐变遮罩 + 底部暗角"""
    im = Image.open(os.path.join(PANO, 'pano_minghu.jpg')).convert('RGB')
    w, h = im.size
    ratio = W / H
    nh = int(w / ratio); y0 = int((h - nh) * 0.42)
    im = im.crop((0, y0, w, y0 + nh)).resize((1800, 1013), Image.LANCZOS)
    dark = Image.new('RGB', im.size, rgb(BG))
    mask = Image.new('L', im.size, 0)
    px = mask.load()
    Wd, Hd = im.size
    for x in range(Wd):
        t = x / Wd
        if t < 0.52:
            a = 248
        elif t < 0.78:
            a = int(248 - (t - 0.52) / 0.26 * 150)
        else:
            a = int(98 - (t - 0.78) / 0.22 * 70)
        for y in range(Hd):
            ty = y / Hd
            b = int(a * min(1, max(0, (ty - 0.62) / 0.38)) * 0.75)
            px[x, y] = max(a, b) if ty > 0.62 else a
    out = Image.composite(dark, im, mask.filter(ImageFilter.GaussianBlur(14)))
    p = os.path.join(TMP, 'cover_bg.jpg'); out.save(p, quality=82); return p


def make_end_bg():
    im = Image.open(os.path.join(REFS, 'campus_aerial.jpg')).convert('RGB')
    im = cover_crop(os.path.join(REFS, 'campus_aerial.jpg'), os.path.join(TMP, 'end_crop.jpg'), W / H, (1800, 1013))
    im = Image.open(os.path.join(TMP, 'end_crop.jpg')).convert('RGB')
    ov = Image.new('RGB', im.size, rgb(BG))
    blend = Image.blend(im, ov, 0.72)
    # 底部渐暗
    grad = Image.new('L', (1, im.size[1]), 0)
    for y in range(im.size[1]):
        grad.putpixel((0, y), int(210 * max(0, (y / im.size[1] - 0.35)) / 0.65))
    grad = grad.resize(im.size)
    out = Image.composite(ov, blend, grad)
    p = os.path.join(TMP, 'end_bg.jpg'); out.save(p, quality=82); return p


# ---------------------------------------------------------------- pptx 基础
prs = Presentation()
prs.slide_width = Inches(W)
prs.slide_height = Inches(H)
BLANK = prs.slide_layouts[6]


def new_slide(bg=BG, grid=True, page=None, total=14):
    s = prs.slides.add_slide(BLANK)
    add_rect(s, 0, 0, W, H, fill=bg)
    if grid:
        step = 0.72
        x = step
        while x < W:
            ln = s.shapes.add_connector(1, Inches(x), Inches(0), Inches(x), Inches(H))
            ln.line.color.rgb = rgb('#0F2138'); ln.line.width = Pt(0.5); x += step
        y = step
        while y < H:
            ln = s.shapes.add_connector(1, Inches(0), Inches(y), Inches(W), Inches(y))
            ln.line.color.rgb = rgb('#0F2138'); ln.line.width = Pt(0.5); y += step
    if page is not None:
        add_text(s, 0.7, 7.03, 6.0, 0.28, 'BUCEA-经纬 · 测绘仪器虚拟仿真实训平台', 9, MUTED)
        add_text(s, 10.9, 7.03, 1.73, 0.28, '%02d / %02d' % (page, total), 9.5, MUTED, align=PP_ALIGN.RIGHT, font=MONO)
    return s


def add_rect(slide, x, y, w, h, fill=None, line=None, radius=None, shape=MSO_SHAPE.RECTANGLE, line_w=0.75):
    sp = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill:
        sp.fill.solid(); sp.fill.fore_color.rgb = rgb(fill)
    else:
        sp.fill.background()
    if line:
        sp.line.color.rgb = rgb(line); sp.line.width = Pt(line_w)
    else:
        sp.line.fill.background()
    if radius is not None:
        try:
            sp.adjustments[0] = radius
        except Exception:
            pass
    sp.shadow.inherit = False
    sp.text_frame.text = ''
    return sp


def _apply_font(run, font):
    run.font.name = font
    rPr = run._r.get_or_add_rPr()
    ea = rPr.find(qn('a:ea'))
    if ea is None:
        ea = rPr.makeelement(qn('a:ea'), {})
        rPr.append(ea)
    ea.set('typeface', font)


def add_text(slide, x, y, w, h, content, size=14, color=TEXT, bold=False, align=PP_ALIGN.LEFT,
             anchor=MSO_ANCHOR.TOP, font=FONT, line_spacing=1.28, space_after=0, italic=False, char_spacing=None):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = 0; tf.margin_right = 0; tf.margin_top = 0; tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    paras = content if isinstance(content, list) else [content]
    for i, p in enumerate(paras):
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = align
        para.line_spacing = line_spacing
        para.space_after = Pt(space_after)
        runs = p if isinstance(p, list) else [(p, {})]
        for txt, st in runs:
            r = para.add_run(); r.text = txt
            r.font.size = Pt(st.get('size', size)); r.font.bold = st.get('bold', bold); r.font.italic = st.get('italic', italic)
            r.font.color.rgb = rgb(st.get('color', color))
            _apply_font(r, st.get('font', font))
        para.space_before = Pt(0)
    return tb


def add_pic(slide, path, x, y, w, h=None):
    if h is None:
        im = Image.open(path); h = w * im.size[1] / im.size[0]
    return slide.shapes.add_picture(path, Inches(x), Inches(y), Inches(w), Inches(h))


def add_chip(slide, x, y, w, h, text, fill='#0F2540', line=CYAN, color='#BAE6FD', size=10.5, bold=True, radius=0.5, font=FONT):
    add_rect(slide, x, y, w, h, fill=fill, line=line, radius=radius, shape=MSO_SHAPE.ROUNDED_RECTANGLE, line_w=0.75)
    add_text(slide, x, y + 0.01, w, h - 0.02, text, size, color, bold=bold, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, font=font)


def slide_title(s, kicker, title, sub=None):
    add_text(s, 0.7, 0.46, 11.9, 0.3, kicker, 12, CYAN, bold=True)
    add_text(s, 0.7, 0.76, 11.9, 0.62, title, 28, TEXT, bold=True)
    add_rect(s, 0.72, 1.42, 0.85, 0.045, fill=CYAN)
    add_rect(s, 1.57, 1.42, 0.35, 0.045, fill=TEAL)
    if sub:
        add_text(s, 0.7, 1.56, 11.9, 0.42, sub, 13.5, TEXT2)


def add_notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


def card(s, x, y, w, h, fill=CARD, line=LINE, radius=0.055, line_w=1.0):
    return add_rect(s, x, y, w, h, fill=fill, line=line, radius=radius, shape=MSO_SHAPE.ROUNDED_RECTANGLE, line_w=line_w)


def num_badge(s, x, y, d, text, fill=CYAN, color=DARK, size=12):
    add_rect(s, x, y, d, d, fill=fill, radius=0.28, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
    add_text(s, x, y + 0.005, d, d - 0.01, text, size, color, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, font=MONO)


def shot(s, name, x, y, w, ratio=1.6, border='#2A4D78'):
    src = os.path.join(SHOT, name)
    dst = rounded(src, os.path.join(TMP, 'r_' + name), radius=26, border=border)
    h = w / ratio
    # 背后微光
    add_rect(s, x - 0.08, y - 0.08, w + 0.16, h + 0.16, fill='#0A1729', line=None, radius=0.03, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
    add_pic(s, dst, x, y, w, h)
    return h


TOTAL = 14

# =========================================================== S1 封面
s = new_slide(bg=BG, grid=False)
bgp = make_cover_bg()
add_pic(s, bgp, 0, 0, W, H)
add_rect(s, 0.8, 1.05, 5.2, 0.36, fill='#1A2233', line='#C99A2E', radius=0.5, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
add_text(s, 0.8, 1.075, 5.2, 0.32, '第十四届“鲁班杯” · 主体赛 · 科技发明制作 · 数理组', 10.5, '#FCD34D', bold=True, align=PP_ALIGN.CENTER)
add_text(s, 0.78, 1.68, 7.4, 1.25, 'BUCEA-经纬', 68, '#FFFFFF', bold=True)
add_text(s, 0.82, 2.95, 7.4, 0.7, '测绘仪器虚拟仿真实训平台', 33, '#7DD3FC', bold=True)
add_rect(s, 0.84, 3.86, 1.5, 0.05, fill=CYAN)
add_rect(s, 2.34, 3.86, 0.5, 0.05, fill=TEAL)
add_text(s, 0.82, 4.06, 6.8, 0.5, '足不出户，练会全站仪', 21, TEXT2, bold=True)
add_text(s, 0.82, 4.62, 6.9, 0.5, [[('把北京建筑大学大兴校区搬进浏览器，让阴雨雾霾天也能照常开展测绘外业实训。', {})]], 13, MUTED)
add_text(s, 0.82, 6.35, 7.5, 0.7, [[('北京建筑大学 · 测绘与城市空间信息学院', {'color': TEXT2, 'bold': True}), ('     |     2026 年 12 月', {'color': MUTED})]], 13)
# 右下角数据条
stats = [('10', '校园测试点'), ('22', '可交互部件'), ('10', '标准实操步骤'), ('4', '360° 全景'), ('56', '条克隆语音')]
bx = 7.35
for i, (n, t) in enumerate(stats):
    x = 0.82 + i * 2.42
    card(s, x, 6.42 - 1.55 + 1.55, 0.01, 0.01)  # 占位无效果
for i, (n, t) in enumerate(stats):
    x = 0.82 + i * 2.42
    add_rect(s, x, 5.45, 2.24, 0.78, fill='#0A1526', line='#27476F', radius=0.12, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
    add_text(s, x + 0.14, 5.5, 0.9, 0.68, n, 25, '#7DD3FC', bold=True, font=MONO, anchor=MSO_ANCHOR.MIDDLE)
    add_text(s, x + 0.86, 5.5, 1.32, 0.68, t, 10.5, TEXT2, anchor=MSO_ANCHOR.MIDDLE)
add_notes(s, '各位评委老师好。我们的项目叫「BUCEA-经纬——测绘仪器虚拟仿真实训平台」。一句话概括：把北京建筑大学大兴校区和一台标准全站仪装进浏览器，让测绘外业实习不再看天吃饭。接下来用五分钟介绍痛点、方案、演示和前景。')

# =========================================================== S2 痛点
s = new_slide(page=2, total=TOTAL)
slide_title(s, '01 · 项目背景', '天气一差，测绘外业实习就被迫按下暂停键', '测绘工程、导航工程等专业的《测量学》离不开外业：对中、整平、瞄准、定向、测量，每一样都要亲手练。')
pains = [
    ('01', '天气窗口太窄', '北京秋季多雨、冬季寒冷，光学仪器怕雨怕尘，外业实习常因天气或场地原因中断。'),
    ('02', '仪器“僧多粥少”', '全站仪价格高、台套数有限，分组轮换导致每位学生的有效上手时间被大幅压缩。'),
    ('03', '错误不可回放', '对中偏了、气泡没居中、后视定向错了，现场难以量化检核，课后也无法复盘。'),
    ('04', '安全与组织成本', '搬运贵重仪器、校外场地协调、恶劣天气出行，都带来额外的安全与管理成本。'),
]
for i, (no, t, d) in enumerate(pains):
    col = i % 2; row = i // 2
    x = 0.7 + col * 6.08; y = 2.22 + row * 2.3
    card(s, x, y, 5.86, 2.08)
    num_badge(s, x + 0.26, y + 0.26, 0.52, no, fill=['#38BDF8', '#2DD4BF', '#FBBF24', '#F472B6'][i])
    add_text(s, x + 0.96, y + 0.28, 4.7, 0.45, t, 17, TEXT, bold=True)
    add_text(s, x + 0.96, y + 0.82, 4.68, 1.1, d, 13, TEXT2, line_spacing=1.4)
add_text(s, 0.7, 6.78, 12.0, 0.3, '面对真实痛点，我们的回答是：用纯软件仿真，把“场景 + 仪器 + 流程 + 检核”完整搬进电脑。', 13, '#FDE68A', bold=True)
add_notes(s, '先说痛点。第一，天气窗口窄，北京秋冬雨雪多，光学仪器又怕雨怕尘；第二，仪器数量有限，学生排队上手；第三，操作错误无法回放和量化；第四，搬运与场地成本高。这就引出了我们的纯软件仿真方案。')

# =========================================================== S3 方案总览
s = new_slide(page=3, total=TOTAL)
slide_title(s, '02 · 解决方案', 'BUCEA-经纬：把大兴校区和标准全站仪装进浏览器', '一套“场景 → 仪器 → 操作 → 自测”的完整实训链路，在线网页与离线桌面端双端可用。')
mods = [
    ('01', '校园测绘 · 三维全景', '大兴校区三维仿真场景 + 4 处 360° 全景；10 个测试点架站、照准、测量与坐标检核。', '#38BDF8', '校园 · 测量'),
    ('02', '全站仪认知 · 部件讲解', '标准全站仪三维模型近距离查看，22 个部件点击即讲：文字 + 克隆音色语音同步。', '#B48CF2', '仪器 · 认知'),
    ('03', '实操训练 · 对中整平', '10 步标准流程逐条讲解，内置“激光对中”“脚螺旋整平”两个互动小游戏。', '#2DD4BF', '流程 · 练习'),
    ('04', '知识自测 · 巩固检验', '7 道实训要点单选题，即时判分、解析与错题回顾，记录学习进度与最佳成绩。', '#FBBF24', '检验 · 反馈'),
]
for i, (no, t, d, c, tag) in enumerate(mods):
    x = 0.7 + i * 3.03
    card(s, x, 2.12, 2.84, 3.55, fill=CARD, line='#24456F')
    add_rect(s, x, 2.12, 2.84, 0.07, fill=c, radius=None)
    add_text(s, x + 0.24, 2.38, 1.3, 0.62, no, 34, c, bold=True, font=MONO)
    add_text(s, x + 0.24, 3.1, 2.4, 0.72, t, 15.5, TEXT, bold=True, line_spacing=1.2)
    add_text(s, x + 0.24, 3.92, 2.42, 1.5, d, 12.5, TEXT2, line_spacing=1.42)
    add_chip(s, x + 0.24, 5.12, 1.42, 0.34, tag, fill='#0A1729', line=c, color=c, size=10)
add_rect(s, 0.7, 5.94, 11.93, 0.82, fill='#0A1729', line='#27476F', radius=0.12, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
feats = [('在线网页', 'GitHub Pages 一键访问'), ('离线桌面端', 'Electron 双击即用'), ('零依赖部署', '纯静态 · 无需服务器'), ('本地语音', '4 种克隆音色 · 56 条音频')]
for i, (a, b) in enumerate(feats):
    x = 0.95 + i * 2.98
    add_text(s, x, 6.02, 2.8, 0.3, a, 13, '#7DD3FC', bold=True)
    add_text(s, x, 6.32, 2.8, 0.3, b, 11, MUTED)
add_notes(s, '我们的方案包含四大模块：校园三维全景与测量、全站仪认知、实操训练、知识自测。每个模块既独立成页，又串成从认仪器到做测量的完整学习路径。')

# =========================================================== S4 模块一 三维校园
s = new_slide(page=4, total=TOTAL)
slide_title(s, '03 · 产品演示 ①', '三维校园：还原北建大大兴校区的“测绘现场”')
h = shot(s, 'campus_3d.jpg', 5.75, 1.72, 6.9)
pts = [
    ('真实校园底图', '依据公开校园地图与实景资料，艺术化重建大兴校区三维场景：南门中轴线、图书馆、明湖、鲁班广场、东西操场、小鸟巢、体育馆、学院楼 F 座（测绘学院）等 21 栋建筑与道路水系。'),
    ('三维 + 全景双视角', 'Three.js 实时渲染可自由旋转、俯视、自动环绕；另设 4 处 360° 全景视角（南门、明湖·图书馆、基础楼、体育馆），热点可点击讲解。'),
    ('10 个测试点', 'K1 南门广场 ~ K10 基础楼，均带 N / E / H 坐标与场景说明，作为后续测量仿真的已知控制点。'),
]
yy = 1.78
for i, (t, d) in enumerate(pts):
    num_badge(s, 0.7, yy + 0.02, 0.42, str(i + 1), fill=['#38BDF8', '#2DD4BF', '#FBBF24'][i], size=13)
    add_text(s, 1.26, yy, 4.3, 0.36, t, 15.5, TEXT, bold=True)
    add_text(s, 1.26, yy + 0.4, 4.25, 1.25, d, 12.5, TEXT2, line_spacing=1.42)
    yy += 1.66
add_text(s, 5.75, 1.72 + h + 0.1, 6.9, 0.3, '▲ 三维校园全景视图：教学楼、明湖、操场、体育馆与 10 个控制点标签', 10.5, MUTED)
add_notes(s, '这是网站的三维校园页。场景包含图书馆、明湖、小鸟巢、体育馆和学院楼F座等，点一下即可切换三维校园与360度全景。左侧是10个测试点。')

# =========================================================== S5 动态测量
s = new_slide(page=5, total=TOTAL)
slide_title(s, '03 · 产品演示 ②', '动态测量：10 个测试点，架站—照准—读数—检核')
h = shot(s, 'campus_measure.jpg', 5.6, 1.72, 7.05)
steps5 = [
    ('选择测站与后视', '在下拉框或三维场景中任选测站点与后视点，系统自动给出后视方位。'),
    ('进入测站视角', '相机升到仪器高 1.5 m，拖动环视校园，屏幕出现全站仪十字丝。'),
    ('点击棱镜自动照准', '点击任意目标棱镜标记，镜头平滑转向并锁定。'),
    ('一键“测量”', '输出水平角、竖直角、斜距、平距、高差与坐标，并与真值比对给出毫米级较差。'),
    ('记录与导出', '观测手簿自动汇总平均/最大较差，支持导出 CSV 用于作业与报告。'),
]
yy = 1.72
for i, (t, d) in enumerate(steps5):
    num_badge(s, 0.7, yy + 0.02, 0.42, str(i + 1), fill='#38BDF8' if i % 2 == 0 else '#2DD4BF', size=13)
    add_text(s, 1.26, yy, 4.1, 0.36, t, 15, TEXT, bold=True)
    add_text(s, 1.26, yy + 0.38, 4.05, 0.8, d, 12.3, TEXT2, line_spacing=1.38)
    yy += 1.0
add_text(s, 5.6, 1.72 + h + 0.08, 7.05, 0.3, '▲ 测站视角：模拟 K5 测站、K1 后视，观测 K2 校训石（平面较差 0.5 mm）', 10.5, MUTED)
add_notes(s, '动态测量是核心亮点。选择测站和后视后，进入测站视角，点击棱镜就自动照准，按测量即可得到带随机误差的观测值，并自动反算坐标与真值比较，最后可以导出CSV观测手簿。')

# =========================================================== S6 全站仪认知
s = new_slide(page=6, total=TOTAL)
slide_title(s, '03 · 产品演示 ③', '全站仪认知：22 个部件，点哪儿讲哪儿')
h = shot(s, 'instrument.jpg', 0.7, 1.72, 7.1)
pts = [
    ('程序化三维模型', '三脚架、基座与脚螺旋、照准部、望远镜、显示面板、电池与接口全部由 Three.js 代码建模，可 360° 旋转、缩放、切换 5 个预设视角。'),
    ('22 个部件热点', '覆盖望远镜系统、照准部与度盘、显示与操作、安平基座、电源与附件五大系统，点击热点或目录即定位高亮。'),
    ('文字 + 语音讲解', '每个部件含功能作用、正确用法与易错点，并配真理医生克隆音色语音，支持“已认知 22/22”进度记录。'),
]
yy = 1.78
for i, (t, d) in enumerate(pts):
    num_badge(s, 8.1, yy + 0.02, 0.42, str(i + 1), fill=['#B48CF2', '#38BDF8', '#2DD4BF'][i], size=13)
    add_text(s, 8.66, yy, 4.0, 0.36, t, 15.5, TEXT, bold=True)
    add_text(s, 8.66, yy + 0.4, 3.96, 1.2, d, 12.4, TEXT2, line_spacing=1.4)
    yy += 1.62
add_text(s, 0.7, 1.72 + h + 0.1, 7.1, 0.3, '▲ 全站仪认知页：选中“望远镜”，模型对应部件高亮，右侧展示讲解卡与语音按钮', 10.5, MUTED)
add_notes(s, '这是全站仪认知页。我们不是贴一张图片，而是用代码搭了一台三维全站仪，22个部件都有热点，点一下高亮并弹出功能、用法和语音讲解。')

# =========================================================== S7 实操训练
s = new_slide(page=7, total=TOTAL)
slide_title(s, '03 · 产品演示 ④', '实操训练：10 步标准流程 + 2 个互动小游戏')
h1 = shot(s, 'steps_tripod.jpg', 0.7, 1.72, 6.0)
h2 = shot(s, 'steps_level.jpg', 6.98, 1.72, 5.65)
add_text(s, 0.7, 1.72 + h1 + 0.08, 6.0, 0.3, '▲ 10 步流程：安置三脚架 → … → 测量与记录，逐步配有 SVG 原理示意图', 10.5, MUTED)
add_text(s, 6.98, 1.72 + h1 + 0.08, 5.65, 0.3, '▲ 整平小游戏：左手拇指法则，双脚螺旋联调 → 转 90° 调第三脚螺旋', 10.5, MUTED)
add_rect(s, 0.7, 5.86, 11.93, 0.92, fill='#0A1729', line='#27476F', radius=0.12, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
g = [('对中游戏', '拖动红色激光点落入 2 mm 限差圈，实时显示偏差（mm）'), ('整平游戏', '分两阶段模拟管水准器气泡，|偏差| ≤ 0.15 格判定居中'), ('阮·梅语音', '10 步逐条讲解，20 秒听懂一步')]
for i, (a, b) in enumerate(g):
    x = 0.98 + i * 3.93
    add_text(s, x, 5.98, 3.7, 0.3, a, 13.5, '#7DD3FC', bold=True)
    add_text(s, x, 6.3, 3.78, 0.4, b, 11, MUTED, line_spacing=1.25)
add_notes(s, '实操训练把标准操作拆成10步，每一步有示意图、要点、易错点和语音。第3步对中和第5步精平做成了小游戏：拖动激光点落到2毫米限差圈内，用左手拇指法则把气泡调居中。')

# =========================================================== S8 知识自测
s = new_slide(page=8, total=TOTAL)
slide_title(s, '03 · 产品演示 ⑤', '知识自测与学习进度闭环')
h = shot(s, 'quiz.jpg', 0.7, 1.72, 6.9)
pts = [
    ('7 道核心选择题', '覆盖调焦顺序、左手拇指法则、对中部件、粗平精平、后视定向等实训高频考点。'),
    ('即时判分与解析', '作答后立刻标出正误并给出知识点解析；结束后展示得分、评语与错题回顾。'),
    ('学习进度留存', '部件认知 22、实操步骤 10、全景浏览 4、自测最佳成绩全部记录在本地，首页进度条实时汇总。'),
]
yy = 1.8
for i, (t, d) in enumerate(pts):
    num_badge(s, 7.95, yy + 0.02, 0.42, str(i + 1), fill=['#FBBF24', '#38BDF8', '#2DD4BF'][i], size=13)
    add_text(s, 8.51, yy, 4.1, 0.36, t, 15.5, TEXT, bold=True)
    add_text(s, 8.51, yy + 0.4, 4.05, 1.1, d, 12.4, TEXT2, line_spacing=1.4)
    yy += 1.6
add_text(s, 0.7, 1.72 + h + 0.1, 6.9, 0.3, '▲ 知识自测页：答对即时反馈，错误选项高亮并显示解析', 10.5, MUTED)
add_notes(s, '最后是知识自测，7道题紧扣前面讲过的部件和步骤，答完即时给解析，并把进度保存下来，形成学、练、测的闭环。')

# =========================================================== S9 测量原理
s = new_slide(page=9, total=TOTAL)
slide_title(s, '04 · 原理与实现', '测量原理：让每一次读数“可算、可验”')
card(s, 0.7, 1.72, 6.85, 4.98)
add_text(s, 0.98, 1.9, 6.3, 0.35, '极坐标法 + 三角高程（YZ.geo.simulate）', 15, '#7DD3FC', bold=True)
formulas = [
    ('后视方位角', 'α_BS = atan2(ΔE_BS , ΔN_BS)'),
    ('水平角读数', 'β = (α_T − α_BS) + ε_β ，  ε_β ~ N(0, 2″)'),
    ('斜距读数', 'D = √(S² + Δh²) + N(0, 2 mm) + 1 ppm · D'),
    ('平距与坐标', 'S = D · cos V ；  E = E₀ + S · sin α ， N = N₀ + S · cos α'),
    ('三角高程', 'Δh = D · sin V + i − v ；  H_T = H_站 + Δh'),
    ('较差检核', 'δ = √(ΔE² + ΔN²) ， ΔH = H_实测 − H_真值'),
]
yy = 2.36
for name, f in formulas:
    add_rect(s, 0.98, yy, 6.3, 0.62, fill='#0A1729', line='#1E3A5C', radius=0.14, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
    add_text(s, 1.12, yy + 0.04, 1.35, 0.54, name, 11.5, '#FCD34D', bold=True, anchor=MSO_ANCHOR.MIDDLE)
    add_text(s, 2.48, yy + 0.04, 4.7, 0.54, f, 11.5, TEXT, font=MONO, anchor=MSO_ANCHOR.MIDDLE)
    yy += 0.7
# 右侧流程
flow = [('① 真值几何', '测站 / 后视 / 目标坐标与仪器高、棱镜高', '#38BDF8'),
        ('② 误差模拟', '角度 2″、固定 2 mm + 比例 1 ppm 高斯噪声', '#2DD4BF'),
        ('③ 观测读数', '水平角、竖直角、斜距（按度分秒 / 毫米显示）', '#FBBF24'),
        ('④ 坐标反算', '极坐标法求平面坐标，三角高程求 H', '#B48CF2'),
        ('⑤ 检核输出', '与真值比对、手簿汇总、CSV 导出', '#F472B6')]
fy = 1.72
for i, (a, b, c) in enumerate(flow):
    card(s, 7.85, fy, 4.78, 0.82, fill='#0D1D34', line='#26466F')
    add_rect(s, 7.85, fy + 0.14, 0.07, 0.54, fill=c)
    add_text(s, 8.1, fy + 0.08, 4.4, 0.3, a, 13.5, c, bold=True)
    add_text(s, 8.1, fy + 0.38, 4.45, 0.32, b, 10.5, TEXT2)
    if i < 4:
        add_text(s, 10.05, fy + 0.8, 0.4, 0.2, '▼', 9, '#3B6A9A', align=PP_ALIGN.CENTER)
    fy += 1.02
add_notes(s, '原理上，我们严格按极坐标法和三角高程实现：给定测站、后视、目标，先算真值，再叠加2秒、2毫米加1ppm的高斯噪声，然后用带噪声的读数反算坐标，并与真值比较，所以每一个读数都是可计算、可检核的。')

# =========================================================== S10 架构
s = new_slide(page=10, total=TOTAL)
slide_title(s, '04 · 工程实现', '技术架构：三层解耦的纯静态工程，小功能分块易维护')
layers = [
    ('数据层  js/data', ['appData  音色与配置', 'instrumentData  22 部件文案', 'stepsData  10 步流程', 'panoramaData  4 处全景热点', 'campusData  校园模型/控制点/题库'], '#38BDF8'),
    ('核心层  js/core', ['utils   DOM/弹窗/CSV 工具', 'geo     测量几何与误差仿真', 'store   localStorage 进度存储', 'audio   全局语音讲解条'], '#2DD4BF'),
    ('视图层  js/modules', ['home  首页', 'panorama  360° 全景', 'campus3d  三维校园+测量', 'instrument  全站仪认知', 'steps  十步+小游戏 / quiz / about'], '#B48CF2'),
    ('资源与外壳', ['assets/panorama  4 张 2:1 全景', 'assets/audio  56 条 MP3 讲解', 'js/vendor  Three.js r147 本地化', 'desktop/  Electron 离线入口', 'tools/  音频批量生成 · 截图探针'], '#FBBF24'),
]
for i, (t, items, c) in enumerate(layers):
    x = 0.7 + i * 3.03
    card(s, x, 1.78, 2.84, 3.42, fill='#0D1D34', line='#26466F')
    add_rect(s, x, 1.78, 2.84, 0.06, fill=c)
    add_text(s, x + 0.2, 1.96, 2.5, 0.34, t, 13.5, c, bold=True)
    add_text(s, x + 0.2, 2.42, 2.5, 2.6, [[('· ' + it, {})] for it in items], 10.8, TEXT2, line_spacing=1.45, space_after=3)
tags = ['HTML5', 'CSS3', '原生 JavaScript', 'Three.js r147', 'Canvas 2D', 'Web Audio', 'Electron', 'GitHub Pages', 'OmniVoice 语音克隆']
tx = 0.7
for t in tags:
    w = 0.24 + len(t) * 0.082 + (0.1 if any('\u4e00' <= ch <= '\u9fff' for ch in t) else 0)
    add_chip(s, tx, 5.42, w, 0.38, t, fill='#0A1729', line='#2C5482', color='#BAE6FD', size=10.5, font=MONO if t.isascii() else FONT)
    tx += w + 0.14
add_rect(s, 0.7, 5.98, 11.93, 0.84, fill='#0A1729', line='#27476F', radius=0.12, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
add_text(s, 0.95, 6.08, 11.5, 0.64, [[('一次编写、双端复用：', {'bold': True, 'color': '#7DD3FC'}), ('同一份 web/ 静态工程，在线由 GitHub Pages 直接托管；离线由 Electron 加载 ../web/index.html，无需服务器、断网可用；全部语音为本地生成的 MP3 静态文件，运行时零外部请求。', {})]], 12, TEXT2, line_spacing=1.4, anchor=MSO_ANCHOR.MIDDLE)
add_notes(s, '工程上我们刻意选择了不用框架、不用打包工具的原生多文件结构，数据、核心、视图三层分开，每个小功能一个文件，方便维护和二次开发；同一套网页既能在线访问，也能被Electron直接加载成离线软件。')

# =========================================================== S11 创新点
s = new_slide(page=11, total=TOTAL)
slide_title(s, '05 · 创新亮点', '四个“不一样”：真实校园、克隆讲解、可验闭环、双端开源')
inno = [
    ('真实校园 × 双视角', '以本校大兴校区为蓝本，三维场景与 360° 全景互补；测试点、建筑、道路与水系一一对应，学生练的就是自己每天路过的校园。'),
    ('克隆音色 × 多角色讲解', '基于本地 VoiceStudio（OmniVoice）克隆 4 种音色，分别担任导览员、仪器讲师、实操教练和测量助手，56 条语音全部本地生成、离线播放。'),
    ('测量闭环 × 可检核', '不是播放动画，而是真正模拟观测误差并反算坐标，每次测量都给出 ΔN / ΔE / ΔH 与平面较差，支持多次观测统计和 CSV 手簿。'),
    ('游戏化实操 × 即时反馈', '把“对中 2 mm”“左手拇指法则”抽象成可视化小游戏，错误即时反馈，把抽象规范变成可以反复试错的手感训练。'),
]
for i, (t, d) in enumerate(inno):
    col = i % 2; row = i // 2
    x = 0.7 + col * 6.08; y = 1.78 + row * 2.54
    card(s, x, y, 5.86, 2.32, fill='#0D1D34', line='#26466F')
    c = ['#38BDF8', '#B48CF2', '#2DD4BF', '#FBBF24'][i]
    add_text(s, x + 0.3, y + 0.24, 1.0, 0.6, '0%d' % (i + 1), 30, c, bold=True, font=MONO)
    add_text(s, x + 1.2, y + 0.3, 4.4, 0.45, t, 17, TEXT, bold=True)
    add_text(s, x + 0.3, y + 0.95, 5.28, 1.25, d, 12.6, TEXT2, line_spacing=1.48)
add_notes(s, '总结四个创新点：第一，真实校园和双视角；第二，克隆音色的多角色讲解；第三，可检核的测量闭环；第四，游戏化实操和即时反馈。')

# =========================================================== S12 应用前景
s = new_slide(page=12, total=TOTAL)
slide_title(s, '06 · 应用前景', '从一堂实训课，到可复制的测绘实训底座')
cols = [
    ('校内教学', '#38BDF8', ['测量学、工程测量等课程的外业前置训练', '雨雪雾霾天气的室内备用实训方案', '分组预约、课前预习、课后复盘']),
    ('院校与职教', '#2DD4BF', ['开源仓库免费取用，院校可本地化部署', '适配测绘、土木、交通、地理信息等专业', '面向高职、中职的仪器认知与安全操作训练']),
    ('科普与扩展', '#FBBF24', ['中学生地理/测绘科普与职业体验', '按同一数据接口扩展水准仪、GNSS、无人机模块', '测量结果可作为课堂数据统计素材']),
]
for i, (t, c, items) in enumerate(cols):
    x = 0.7 + i * 4.08
    card(s, x, 1.78, 3.86, 3.42, fill='#0D1D34', line='#26466F')
    add_rect(s, x + 0.28, 2.02, 0.5, 0.06, fill=c)
    add_text(s, x + 0.28, 2.18, 3.3, 0.42, t, 18, c, bold=True)
    add_text(s, x + 0.28, 2.82, 3.35, 2.2, [[('· ' + it, {})] for it in items], 12.3, TEXT2, line_spacing=1.42, space_after=8)
add_rect(s, 0.7, 5.44, 11.93, 1.3, fill='#0A1729', line='#27476F', radius=0.1, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
add_text(s, 0.98, 5.6, 2.4, 0.4, '推广路径', 14, '#7DD3FC', bold=True)
path = ['开源发布 GitHub', '本班 / 本专业试点', '学院实训中心共享', '兄弟院校复制', '定制开发与培训']
px = 0.98
for i, p in enumerate(path):
    w = 1.95
    add_rect(s, px, 6.08, w, 0.44, fill='#102A49' if i % 2 == 0 else '#0E2238', line='#2C5482', radius=0.25, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
    add_text(s, px, 6.09, w, 0.42, p, 11, TEXT, bold=(i == 0), align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    if i < len(path) - 1:
        add_text(s, px + w, 6.09, 0.26, 0.42, '▸', 12, '#3B6A9A', align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    px += w + 0.26
add_notes(s, '应用上，短期内服务本校测量类课程的前置训练和恶劣天气备用；中期开源共享给兄弟院校；长期可以扩展成多仪器实训底座，并用于中学生测绘科普。')

# =========================================================== S13 团队与计划
s = new_slide(page=13, total=TOTAL)
slide_title(s, '07 · 团队与计划', '进展与下一步：可演示、可交付、可持续迭代')
card(s, 0.7, 1.78, 3.9, 4.98, fill='#0D1D34', line='#26466F')
add_text(s, 0.98, 1.98, 3.4, 0.4, '团队', 17, '#7DD3FC', bold=True)
add_text(s, 0.98, 2.52, 3.4, 1.3, [[('北京建筑大学', {'bold': True, 'color': TEXT})], [('测绘与城市空间信息学院', {'bold': True, 'color': TEXT})], [('第十四届“鲁班杯” 主体赛 · 数理组', {'color': MUTED, 'size': 11})]], 13.5, TEXT2, line_spacing=1.5, space_after=4)
add_rect(s, 0.98, 3.72, 3.3, 0.02, fill='#26466F')
add_text(s, 0.98, 3.88, 3.4, 0.35, '项目定位', 13, '#FCD34D', bold=True)
add_text(s, 0.98, 4.28, 3.4, 1.9, '面向测绘、导航、土木等专业外业实习的纯软件仿真平台，以数理模型（极坐标法、三角高程、误差传播）驱动可检核的测量交互。', 12.2, TEXT2, line_spacing=1.5)
add_text(s, 0.98, 6.1, 3.4, 0.5, '可演示模型：在线网页 + 离线桌面端', 11, MUTED)

card(s, 4.82, 1.78, 4.0, 4.98, fill='#0D1D34', line='#26466F')
add_text(s, 5.1, 1.98, 3.5, 0.4, '已完成 · v1.0', 17, '#6EE7B7', bold=True)
done = ['三维校园（21 栋建筑 + 10 控制点）', '360° 全景 4 处 + 热点讲解', '标准全站仪模型 + 22 部件热点', '10 步实操 + 对中/整平小游戏', '7 题自测 + 学习进度本地存储', '56 条克隆语音（4 种音色）', 'Electron 离线封装 + 网页在线发布', '路演 PPT 与研究报告']
add_text(s, 5.1, 2.5, 3.5, 4.0, [[('✓  ' + d, {})] for d in done], 12.3, TEXT2, line_spacing=1.5, space_after=6)

card(s, 9.02, 1.78, 3.61, 4.98, fill='#0D1D34', line='#26466F')
add_text(s, 9.3, 1.98, 3.1, 0.4, '下一步迭代', 17, '#FCD34D', bold=True)
todo = ['教师端：组卷、成绩看板与班级画像', '场景校准：用实测照片与坐标进一步校准', '仪器扩展：水准仪、GNSS 接收机模块', '移动端 / 平板触控适配', '在线共享：模板课件与实训任务包']
add_text(s, 9.3, 2.5, 3.12, 3.6, [[('→  ' + d, {})] for d in todo], 12.3, TEXT2, line_spacing=1.5, space_after=12)
add_notes(s, '目前v1.0已经完成三维校园、全景、全站仪、十步流程、两个小游戏、自测和56条语音，并做了离线封装；下一步重点是教师端、实测校准和更多仪器模块。')

# =========================================================== S14 结尾
s = new_slide(bg=BG, grid=False)
add_pic(s, make_end_bg(), 0, 0, W, H)
add_text(s, 0.85, 2.15, 11.6, 0.5, 'BUCEA-经纬 · 测绘仪器虚拟仿真实训平台', 16, '#7DD3FC', bold=True)
add_text(s, 0.82, 2.72, 11.6, 1.2, '让测绘实训不再看天吃饭', 50, '#FFFFFF', bold=True)
add_rect(s, 0.86, 4.12, 1.6, 0.06, fill=CYAN)
add_rect(s, 2.46, 4.12, 0.5, 0.06, fill=TEAL)
add_text(s, 0.85, 4.38, 11.0, 0.5, '谢谢聆听  敬请各位评委老师批评指正', 20, TEXT2)
add_text(s, 0.85, 6.25, 11.6, 0.4, [[('开源地址  ', {'color': MUTED}), ('github.com/gloglogaga/bucea-jingwei', {'color': '#7DD3FC', 'font': MONO, 'bold': True}), ('      |     北京建筑大学 测绘与城市空间信息学院', {'color': MUTED})]], 12)
add_notes(s, '我们的汇报到这里，谢谢各位老师。BUCEA-经纬，让测绘实训不再看天吃饭。')

prs.save(OUT)
print('SAVED', OUT, 'slides=', len(prs.slides))