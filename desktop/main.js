/* ============================================================
 * BUCEA-经纬 · 离线桌面端入口（Electron）
 * 直接加载 ../web 目录下的静态网页，无需网络、无需安装服务器
 * ============================================================ */
const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// 单实例锁：重复打开时激活已有窗口
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

let win = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#070d18',
    title: 'BUCEA-经纬 · 测绘仪器虚拟仿真实训平台',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  // 开发态：desktop/../web；打包后：resources/web（由 packager --extra-resource 带入）
  const webDir = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '..', 'web');
  const indexHtml = path.join(webDir, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    dialog.showErrorBox('找不到网页资源', '未找到 web/index.html，请确认 desktop 与 web 文件夹在同一目录下。');
    app.quit();
    return;
  }
  win.loadFile(indexHtml);

  win.once('ready-to-show', function () { win.show(); });

  // 禁止页面内弹出广告类新窗口；外部链接用系统浏览器打开
  win.webContents.setWindowOpenHandler(function (details) {
    if (/^https?:\/\//i.test(details.url)) shell.openExternal(details.url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', function (e, url) {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });
  // 快捷键：F12 开发者工具 / F11 全屏 / Ctrl+R 刷新
  win.webContents.on('before-input-event', function (event, input) {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F12') { win.webContents.toggleDevTools(); event.preventDefault(); }
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); }
    if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) { win.webContents.reload(); event.preventDefault(); }
  });

  win.on('closed', function () { win = null; });
}

Menu.setApplicationMenu(null);

app.on('second-instance', function () {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});