# V2.8.2 蓄势待发 — 发布候选操作手册

## 放行标准

默认三轨，四轨通过大厅链接或 ?lanes=4 启用，两模式共享同源本地存档；不默认切换四轨。保持原战斗数值、存档schema、模型资源。当前仍为独立候选分支，不能将自动化绿灯等同真实手机验收。

- CI：npm ci / npm test / build / test:ui / test:balance / test:webgl / Docker smoke；下载对应 commit 的 dist 与验收证据。
- 真机：iPhone Safari、Android Chrome、桌面浏览器。远中近完整光幕、全负面净化、四轨闪现、暂停/继续、旋转、重开、首领预警；同起始进度三四轨各3局。10–15分钟性能记录及实际发热、后台恢复。软件浏览器结果不是硬件指标。
- 存档：大厅备份JSON；在独立预发布域名/端口导入副本验证，生产不覆盖。浏览器 origin（协议/域名/端口）改变会隔离 localStorage；生产应维持原地址。回滚代码不自动回滚浏览器进度。

## 腾讯云 Linux 隔离验收（不影响现有8088）

使用独立 checkout，确认当前为 feature/v2.7.0-four-lanes 的 V2.8.2 目标提交。

```sh
git fetch origin
git switch feature/v2.7.0-four-lanes
git pull --ff-only origin feature/v2.7.0-four-lanes
git rev-parse HEAD
docker build -t infinite-rampage:2.8.2-rc .
docker run -d --name infinite-rampage-rc -p 127.0.0.1:18088:80 infinite-rampage:2.8.2-rc
curl -fsS http://127.0.0.1:18088/healthz
curl -fsS 'http://127.0.0.1:18088/?lanes=4' | grep -F 'V2.8.2'
```

本机通过 SSH 端口转发访问：ssh -L 18088:127.0.0.1:18088 用户@服务器；浏览器打开 http://localhost:18088/ 或 /?lanes=4。手机验收应使用临时受控 HTTPS 预发布域名/反代，不直接开放测试端口。验收后 docker rm -f infinite-rampage-rc（仅该候选容器）。

## 正式升级（仅在用户确认放行后）

先备份游戏存档并记录旧镜像ID，给旧镜像打固定回滚标签。以下命令仅为操作方案，当前未执行。

```sh
docker inspect -f '{{.Image}}' infinite-rampage
docker tag "$(docker inspect -f '{{.Image}}' infinite-rampage)" infinite-rampage:pre-2.8.2
sh deploy.sh
curl -fsS http://127.0.0.1:8088/healthz
```

现有脚本先构建、保留旧容器、启动和探活后再删除旧容器；失败自动尝试恢复。不要执行 image prune 清理回滚镜像。Windows 可双击 deploy.bat，脚本输出旧镜像ID；真实 Windows Docker 执行仍需用户验证。若需手工回滚且原部署为标准脚本配置（8088:80、无挂载），确认旧镜像标签存在后：

```sh
docker rm -f infinite-rampage
docker run -d --name infinite-rampage -p 8088:80 --restart unless-stopped infinite-rampage:pre-2.8.2
curl -fsS http://127.0.0.1:8088/healthz
```

自定义网络、挂载、反代、端口应按原部署配置恢复；不要照抄覆盖。正式上线需最新 CI 全绿与实机确认。暂不合并 main、不执行生产操作。
