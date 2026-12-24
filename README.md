# 番茄todo · 极简专注计时

一个只保留“专注计时 + 每次专注历史”的本地优先网页应用。

## 功能

- 只保留专注计时模式。
- 开始、暂停、继续、结束、重置和跳过。
- 专注时长可自由调整，支持快捷时长和输入校验。
- 使用真实结束时间计算倒计时，刷新或休眠后可以恢复。
- 正常完成与中途结束都会保存实际有效专注时间。
- 历史按本地日期分组，显示今日与近 7 天合计。
- 提示音、浏览器通知和默认专注时长设置。
- 两次确认后清空专注历史，保留当前计时和设置。
- 桌面 Chrome / Edge 支持 Document Picture-in-Picture 置顶专注浮窗。

## 专注浮窗

在支持 `documentPictureInPicture.requestWindow()` 的最新版桌面 Chrome 或 Edge 中，计时页会显示“打开浮窗”。浮窗使用系统提供的置顶窗口，并与主页面共享同一份计时状态；它依赖主网页所在标签页，关闭主标签页或浏览器后浮窗也会关闭。

浮窗需要 HTTPS 或 `localhost` 安全环境。手机端和不支持该 API 的浏览器不会显示入口。

## 本地运行

```bash
npm install
npm run dev
```

打开终端显示的本地地址，默认通常为 `http://localhost:5173/`。根入口会自动跳转到 `tomato.html`。

也可以直接访问：

```text
http://localhost:5173/tomato.html
```

## 构建与检查

```bash
npm run build
npm run preview
```

自动化验证需要先启动本地开发服务，再运行：

```bash
npm run verify
```

## 本地数据

数据只保存在当前浏览器的 `localStorage` 中，键名为：

```text
liubai-tomato-standalone:v1
```

旧版其他数据不会进入新界面；已有专注记录、计时设置与当前计时会迁移到新结构。应用不上传个人数据。

多个标签页会通过浏览器的 `storage` 事件同步计时、设置和记录；保存前会合并其他标签页的新记录，避免旧标签页覆盖历史。

如果检测到无法解析的本地数据，应用会把原始内容备份到 `liubai-tomato-standalone:v1:recovery`，保留原键内容并暂停自动覆盖，避免损坏数据被默认状态替换。
