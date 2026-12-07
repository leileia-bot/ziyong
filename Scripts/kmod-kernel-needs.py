#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kmod-kernel-needs.py — 扩充模式的内核开关补全器。

问题：扩充模式下候选 kmod 申请了 =m，但很多包带 `@KERNEL_xxx` 内核开关条件，
开关没开时 defconfig 会把它**静默丢弃**（既不报错也不出现在 .config 里），
于是 1175 个候选只有 626 个落地。

做法：候选集（mk 全集 − Config/kmod-cut-extra.txt）里凡是没有落地的包，
从它的 `define KernelPackage/<name>` 块里收集正向 `@KERNEL_xxx` 条件，
合并后写成 `CONFIG_KERNEL_xxx=y` 追加进 .config；下一轮 defconfig 会真的打开
对应内核子系统，这些 kmod 就能编出来。工作流里迭代几轮直到收敛。

口径：
  - 只看正向条件；`@!KERNEL_xxx` 是排除条件，不参与补全（不能反着开）。
  - 只处理 KERNEL_ 前缀符号；`@TARGET_*` / `@!LINUX_*` 这类结构性条件不动。
  - 不判断"板上有没有硬件"——那件事由 Config/kmod-cut-extra.txt 负责。
  - 一律写 `=m`：三态符号编成独立 .ko，不进 12M 内核槽；bool 型符号由内核
    oldconfig 自行抬成 y（内核 Kconfig 只接受 y/n，会静默纠正）。

用法：
  python3 kmod-kernel-needs.py [--apply]   # --apply 直接写进 .config
输出：待补符号清单 + 追加条数；--apply 时打印写了哪些新符号。
"""
import glob
import os
import re
import sys

CFG = os.environ.get('KMOD_CFG', '.config')
MK_GLOBS = os.environ.get(
    'KMOD_MK_GLOB',
    ':'.join([
        'package/kernel/linux/modules/*.mk',
        'package/kernel/mac80211/*.mk',
        'package/kernel/mac80211/Makefile',
        'package/kernel/*/Makefile',
    ]),
)
CUT = os.environ.get('KMOD_CUT', '../Config/kmod-cut-extra.txt')

APPLY = '--apply' in sys.argv

# ---------- 1. 解析 mk：包名 → 正向 KERNEL_ 条件 ----------
needs = {}
defined = set()
for g in MK_GLOBS.split(':'):
    for f in glob.glob(g):
        txt = open(f, errors='ignore').read()
        # 每个 KernelPackage 块：从 define 到下一个 define
        for blk in re.split(r'\n(?=define )', txt):
            m = re.match(r'define KernelPackage/([A-Za-z0-9_.+-]+)', blk)
            if not m:
                continue
            pkg = 'kmod-' + m.group(1)
            defined.add(pkg)
            # DEPENDS 可能跨行（行尾反斜杠）
            dep = ' '.join(re.findall(r'DEPENDS:?=\s*((?:.*\\\n)*.*)', blk))
            dep = dep.replace('\\\n', ' ')
            pos = set()
            for sign, sym in re.findall(r'@(!?)(KERNEL_[A-Za-z0-9_]+)', dep):
                if sign == '!':
                    continue          # 排除条件不开
                pos.add(sym)
            if pos:
                needs.setdefault(pkg, set()).update(pos)

# ---------- 2. 候选集与已落地集 ----------
cut = set()
if os.path.exists(CUT):
    for ln in open(CUT, errors='ignore'):
        ln = ln.strip()
        if ln and not ln.startswith('#'):
            cut.add(ln)
cand = defined - cut

selected = set()
if os.path.exists(CFG):
    for ln in open(CFG, errors='ignore'):
        m = re.match(r'^CONFIG_PACKAGE_([A-Za-z0-9_.+-]+)=([ym])$', ln.strip())
        if m:
            selected.add(m.group(1))

missing = sorted(cand - selected)

# ---------- 3. 合并待补内核符号 ----------
want = set()
for pkg in missing:
    want |= needs.get(pkg, set())

have = {}
if os.path.exists(CFG):
    for ln in open(CFG, errors='ignore'):
        m = re.match(r'^CONFIG_(KERNEL_[A-Za-z0-9_]+)=([ym])$', ln.strip())
        if m:
            have[m.group(1)] = m.group(2)

# Rust 内核符号一律不自动开：要 rustc + 内核 rust 支持，工具链成本与收益不成比例
SKIP = re.compile(r'^KERNEL_RUST')
todo = sorted(s for s in want
              if have.get(s) not in ('y', 'm') and not SKIP.match(s))

print(f'候选 {len(cand)} 个，已落地 {len(cand & selected)} 个，未落地 {len(missing)} 个')
print(f'未落地包里带 KERNEL_ 正向条件的：{sum(1 for p in missing if p in needs)} 个')
print(f'待补内核符号 {len(todo)} 个：{" ".join(todo[:20])}{" ..." if len(todo) > 20 else ""}')

if not APPLY:
    for s in todo:
        print(f'CONFIG_{s}=m')
    sys.exit(0)

if not todo:
    print('无需补全，已收敛。')
    sys.exit(0)

lines = open(CFG, errors='ignore').read().splitlines() if os.path.exists(CFG) else []
idx = {ln.split('=')[0]: i for i, ln in enumerate(lines) if ln.startswith('CONFIG_')}
added = 0
for s in todo:
    key = f'CONFIG_{s}'
    if key in idx:
        lines[idx[key]] = f'{key}=m'
    else:
        lines.append(f'{key}=m')
    added += 1
open(CFG, 'w').write('\n'.join(lines) + '\n')
print(f'已写入 {added} 个内核开关（=m），交给下一轮 defconfig 生效。')
