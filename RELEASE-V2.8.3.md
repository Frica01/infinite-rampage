# V2.8.3 王者启航 · 发布记录

- 默认三轨，大厅可切四轨。无闪现按钮，四轨手机双击同一方向区域、电脑Q/E；单击和滑动仍正常换道。保留冷却提示和原技能能力。
- V2.8.2构建失败：Rolldown原生binding缺失。已添加锁定依赖安装与原生导入预检、一次重试，不删除lock、不跳过验证。本轮完整CI必须重新通过。
- 正式部署参考 RELEASE-V2.8.2.md（将候选镜像标签、版本号替换为2.8.3）。实机验收重点双击手感、误触、边缘与冷却，光幕、首领预警、横竖屏、重开、长期性能及备份还原。当前未合并main、未部署；自动化通过也不代表手机真实体验。

## RELEASE FINAL（不提升版本号）
- 完整CI：本提交依赖预检、npm test（含音频/强化）、build、UI、balance、WebGL、Docker均成功才放行。不可继承旧提交的CI结论。
- 真机：iOS/Android音频解锁、音量保存与零音量、暂停/后台、怪潮和Boss音效辨识；末关失败后强化入口、余额足/不足、主动购买、再战同关、存档恢复；三/四轨、无闪现按钮、横竖屏、长局性能。
- 继续按 RELEASE-V2.8.2.md 进行隔离部署、备份和回滚，使用通过验收的提交SHA。PR30不自动合并，不自动部署或创建发布标签。

## RELEASE CHECK · 代码合并与生产放行
用户补充：默认合并 main；本候选完整 CI 通过后才可合并代码，合并后再次检查 main CI。手机真实音质、发热、触控及隔离部署仍属生产放行条件，不能从自动化推定通过。保持版本2.8.3，不创建新标签、不自动部署。新增 Chromium 专项为受控末关失败和重试，不代表真人打通末关。

### 隔离预发布（固定通过 CI 的提交）
在仓库中执行，替换 VERIFIED_SHA 为最终通过 CI 的完整 SHA；不要把未通过的提交部署到生产。
```sh
git fetch origin
git worktree add --detach ../infinite-rampage-rc VERIFIED_SHA
cd ../infinite-rampage-rc
docker build -t infinite-rampage:2.8.3-rc .
docker run -d --name infinite-rampage-rc -p 127.0.0.1:18088:80 infinite-rampage:2.8.3-rc
curl -fsS http://127.0.0.1:18088/healthz
curl -fsS http://127.0.0.1:18088/ | grep -F 'V2.8.3'
```
手机使用受控 HTTPS 反代；导入存档副本而非覆盖生产进度。真实设备确认通过后，清理隔离容器：docker rm -f infinite-rampage-rc。

### 生产升级与回滚（仅标准8088:80无挂载部署）
先导出游戏存档，记录现有容器配置、旧镜像ID，确认镜像标签不会覆盖已有回滚标签；在已通过main CI的固定SHA工作树中执行。
```sh
docker inspect infinite-rampage > /tmp/infinite-rampage-pre-release.json
docker tag "$(docker inspect -f '{{.Image}}' infinite-rampage)" infinite-rampage:pre-2.8.3
sh deploy.sh
curl -fsS http://127.0.0.1:8088/healthz
```
升级脚本先构建并在失败时尝试自动恢复旧容器。若升级成功后发现回归，确认回滚镜像存在再按标准配置恢复：
```sh
docker image inspect infinite-rampage:pre-2.8.3 >/dev/null && docker rm -f infinite-rampage && docker run -d --name infinite-rampage -p 8088:80 --restart unless-stopped infinite-rampage:pre-2.8.3
curl -fsS http://127.0.0.1:8088/healthz
```
自定义网络、端口、挂载需按原配置恢复。保持原访问域名/协议/端口；代码回滚不会回滚浏览器本地存档，不要清站点数据或删除旧镜像。以上是操作手册，未执行生产变更。
