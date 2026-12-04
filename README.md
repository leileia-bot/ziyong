# ziyong1

京东云亚瑟 AX1800 Pro（qualcommax / ipq60xx / `jdcloud_re-ss-01`，IPQ6000，1GB RAM / eMMC / 1×USB3）的固件仓库，以 kmod 仓骨架复刻，源码基线为 **OpenWrt 官方 master**。

预装：中文语言包、官方 `luci-theme-bootstrap`（LuCI 元依赖保留）、软件包管理插件 `luci-app-package-manager`，以及 **2合1 双主题** Argon 3.2.0（默认·雪山深色）+ Pocket2 1.201，配 `luci-app-themeswitch` 侧栏「主题」分组一键切换。

## 两套配置

| 变体 | 配置名 | 说明 |
|---|---|---|
| WiFi-YES | `ax1800pro-wifi-yes` | 无线栈完整，固件用上游默认 `ath11k-firmware-ipq6018` |
| WiFi-NO | `ax1800pro-wifi-no` | 窄裁只去 WiFi 模块（ath11k 驱动族 / 无线固件 / 板级校准），有线、USB、存储、代理链一律不动 |

## 已定栈（只留一条路线）

| 项 | 选择 |
|---|---|
| 源码 | openwrt/openwrt `master`（非 NSS），内核随源码浮动，不钉 commit |
| 加速 | 纯软件，`qca-nss-*` 全关 |
| 防火墙 | nftables / fw4（不用 iptables-legacy） |
| DNS | dnsmasq-full（独占 53） |
| 主题 | Argon 3.2.0（默认）+ Pocket2 1.201（可切换），`luci-app-themeswitch` 总览页切换；`luci-theme-bootstrap` 作为 LuCI 元依赖保留 |
| U盘 | ext4 + vfat + exfat + ntfs3 |
| 分区 | 内核槽 12M、根分区 2048M |
| ZRAM | zram-swap（内存一半，1GB RAM → 512MiB，不写死小值） |
| BTF | 保留（完整调试信息 + .BTF 段） |
| 无线固件 | 上游默认 `ath11k-firmware-ipq6018`，不固定第三方固件 |
| Feeds | 精选 packages / luci / routing；不拉 telephony / video / pon |
| iproute2 | `ip-full` 替换上游默认 `ip-tiny`（二者互斥，同 PROVIDES=ip）；openclash 等代理面板要求 ip-full；tc 变体保持默认不动 |

## 工作流（公用核心 + 两个入口）

编译逻辑全在公用核心，入口只做选配置 / 矩阵。

- **`WRT-TEST`**：单选入口，下拉选 YES 或 NO，单独编一个。
- **`QCA-ALL`**：并行入口，matrix 同时跑 YES + NO 两个 job，一次出两套。
- **`WRT-CORE`**：`workflow_call` 公用核心，不在 Actions 页面直接运行，被上面两个入口调用。

入口参数：

- `CONFIG`：变体配置（仅 `WRT-TEST` 下拉；`QCA-ALL` 内置在 matrix）
- `SOURCE` / `BRANCH`：源码 owner/repo 与分支，默认 `openwrt/openwrt` / `master`
- `PACKAGE`：手动追加包，换行或逗号分隔；逐行写成 `CONFIG_PACKAGE_<pkg>=y` 进 `.config`，留空不追加
- `TEST`：只生成 `.config` 并打印冲突检查，不编译

## 结构

```
.github/workflows/WRT-CORE.yml       公用编译核心（workflow_call）
.github/workflows/WRT-TEST.yml       单选入口（下拉 YES/NO）
.github/workflows/QCA-ALL.yml        并行入口（matrix 两套变体）
Config/ax1800pro-base.txt            共用基线（平台/设备/分区/U盘/ZRAM/SQM…）
Config/ax1800pro-wifi-yes.txt         WiFi 变体碎片
Config/ax1800pro-wifi-no.txt          NoWiFi 窄裁碎片（只剔无线族）
Config/kmod-cut-extra.txt             无硬件驱动精确剔除名单
Config/target_*.txt                    包名 / 内建 / 独立模块基准表（首轮编译复核）
Config/kmod-audit-guide.md             kmod 隐式依赖与 .ko 对账体系说明（两层依赖 / 四表 / 六脚本 / 回填清单）
Scripts/                               闭环对账 / 三路对账 / 筛查 / 双表校验 / 符号对账
Docs/reference-WRT_autocompile.md      外部参考库调研（模板结构 / 流程 / 可借鉴点与不可照搬项）
Tools/pack-repo.sh                     旧分层打包参考（核心 Collect 实际平铺单层 packages/，本脚本未被 workflow 调用）
usb-repo/check-repo.sh                 旁路离线源体检脚本（只读诊断，不进固件主链路）
files/etc/rc.local                     无线后置兜底（S95done 后 sleep 15 写 CN/ch36/HE80 ｜ CN/ch1/HE20，仅 yes 变体）
files/usr/sbin/usb-repo-scan           U 盘自动化核心：挂载 /dev/sdX 分区 + 扫描写离线源（开机 / 拔插复用）
files/etc/hotplug.d/block/20-usb-repo   运行中拔插触发（add 挂载写源 / remove 卸载清源）
files/etc/init.d/usb-repo + rc.d/S96usb-repo  开机兜底入口（两版通用，NO 变体删 rc.local 后仍生效）
```

## 离线源

- 预置链路：`usb-repo-scan` 核心脚本被开机 init（S96）与 hotplug 钩子复用；插盘/开机自动挂载 `/dev/sdX` 并写 `/etc/apk/repositories.d/local-usb.list`（apk 新体系，不覆盖线上源）。
- 识别单层 `packages/`（`.apk` + `packages.adb` 同目录），兼容分层 `repo/{base,libs,luci,packages,kmods/<ver>}`。
- **源 URL 必须直接指向索引文件** `file://<挂载点>/packages/packages.adb`；只写到目录会被 apk 按老规则探测 `APKINDEX.tar.gz`，认不到 `packages.adb`。
- kmod 与固件同批产出，换固件后需重下；跨固件版本 vermagic 不匹配会 `invalid module format`。

## 脚本接入说明

- **编译核心自动调用**：`kmod-allmods.py`（候选 kmod 展开 `=m` 入离线包）、`kmod-closure.py`（包级闭环，救回保护链 / 剔孤儿，按 `KMOD_WIFI` 跳过 NoWiFi 无线命根断言）、`kmod-exports.py`（从 .ko 反提外置模块导出符号并入 symvers，补齐无线/qmi/michael 边）、`kmod-audit.py`（三路 .ko 清单对账）。
- **离线复核，不挂自动流程**：`kmod-screen.py`（包级正反向依赖图筛查，只读报表）、`kmod-verify.py`（包名 / 内建 / 独立三表强校验）、`kmod-symbol-audit.py`（符号级隐式边对账）。
- 两层依赖口径、四张基准表、数据流与离线复跑命令见 `Config/kmod-audit-guide.md`。

## 待办与已知项

**首轮待回收核对**

- TEST 模式先出 `.config`：确认 `luci-i18n-base-zh-cn`、`LUCI_LANG_zh_Hans`、`luci-theme-bootstrap`、`luci-app-package-manager`、`luci-theme-argon`、`luci-theme-pocket2`、`luci-app-themeswitch` 均选中，无缺依赖 / 不可用 / 冲突警告。
- 正式编译回收 manifest：Argon 版本应为 `3.2.0-8`、Pocket2 `1.201`，双主题、切换器与包管理插件在位；rootfs 内 Argon 皮肤指纹 `argon-skin.css` / `argon-login.css` 在位，`admin/themes`、`admin/themes/argon`、`admin/themes/argon-config`、`admin/themes/pocket2` 菜单与视图齐全。

**已知风险**

- Argon 为本地裸 `package.mk` 包（非 luci.mk），历史上在并行主日志下出现过编译失败、根因待定位；若复现需单包 `V=s -j1` 留存子 make 日志排查。
- openwrt 官方主干与 immortalwrt 的无线 / NSS 适配口径不同，NoWiFi 残留空栈与板级数据需首轮 manifest 复核。

**真机遗留**

- 首启 / 恢复出厂后默认主题落 Argon、Pocket2 可切换；无线首启预置（`wifi-default`）落参不掉。
