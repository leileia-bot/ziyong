#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kmod-missing-reason.py — 扩充模式诊断：候选 kmod 为什么没落地。

输出未落地包的原因分类，用来判断该动哪里（内核开关 / 剔除名单 / 依赖链）：

  1. dep-not-selected   DEPENDS 里 `+kmod-xxx` 的依赖自己没被选中（链断）
  2. kernel-conflict    DEPENDS 里 `@!KERNEL_xxx`，但本 .config 恰好开了该内核项
  3. pkg-conflict       `@!PACKAGE_xxx` 与已选包互斥
  4. missing-symbol     需要的 `@KERNEL_xxx` 在 .config 里没开
  5. structural         `@TARGET_*` / `@ARCH_*` / `@LINUX_*` 等结构性条件（不属本机）
  6. no-kernel-decl     源码块里没有任何可判定的显式条件（多半是 feeds 未定义或 @BROKEN）

用法：python3 kmod-missing-reason.py [--top 20]
"""
import glob
import os
import re
import sys
from collections import Counter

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
TOPN = 20
if '--top' in sys.argv:
    TOPN = int(sys.argv[sys.argv.index('--top') + 1])

sel, kcfg = set(), {}
for ln in open(CFG, errors='ignore'):
    m = re.match(r'^CONFIG_PACKAGE_([A-Za-z0-9_.+-]+)=[ym]$', ln.strip())
    if m:
        sel.add(m.group(1))
    m = re.match(r'^CONFIG_(KERNEL_[A-Za-z0-9_]+)=([ym])$', ln.strip())
    if m:
        kcfg[m.group(1)] = m.group(2)

cut = set()
if os.path.exists(CUT):
    for ln in open(CUT, errors='ignore'):
        ln = ln.strip()
        if ln and not ln.startswith('#'):
            cut.add(ln)

defined, deps = set(), {}
for g in MK_GLOBS.split(':'):
    for f in glob.glob(g):
        txt = open(f, errors='ignore').read()
        for blk in re.split(r'\n(?=define )', txt):
            m = re.match(r'define KernelPackage/([A-Za-z0-9_.+-]+)', blk)
            if not m:
                continue
            pkg = 'kmod-' + m.group(1)
            defined.add(pkg)
            d = ' '.join(re.findall(r'DEPENDS:?=\s*((?:.*\\\n)*.*)', blk))
            deps[pkg] = d.replace('\\\n', ' ')

cand = defined - cut
missing = sorted(cand - sel)

buckets = Counter()
dep_hits = Counter()
samples = {}

for pkg in missing:
    d = deps.get(pkg, '')
    plus = [t[1:].split(':')[0].split('@')[0] for t in re.findall(r'\+([A-Za-z0-9_.+:@+-]+)', d)]
    chain = [p for p in plus if p.startswith('kmod-') and p not in sel]
    neg_k = re.findall(r'@!(KERNEL_[A-Za-z0-9_]+)', d)
    pos_k = re.findall(r'@(KERNEL_[A-Za-z0-9_]+)', d)
    neg_p = re.findall(r'@!(PACKAGE_[A-Za-z0-9_.+-]+)', d)
    struct = re.findall(r'@!?(TARGET_|ARCH_|LINUX_|USE_|BROKEN|EXPERIMENTAL|SMALL_FLASH)', d)

    if chain:
        buckets['dep-not-selected'] += 1
        for p in chain:
            dep_hits[p] += 1
        samples.setdefault('dep-not-selected', pkg)
    elif [k for k in neg_k if kcfg.get(k) in ('y', 'm')]:
        buckets['kernel-conflict'] += 1
        samples.setdefault('kernel-conflict', f'{pkg} @!{neg_k[0]}')
    elif [p for p in neg_p if 'PACKAGE_' + p in sel]:
        buckets['pkg-conflict'] += 1
        samples.setdefault('pkg-conflict', pkg)
    elif [k for k in pos_k if kcfg.get(k) not in ('y', 'm')]:
        buckets['missing-symbol'] += 1
        samples.setdefault('missing-symbol', f'{pkg} @{pos_k[0]}')
    elif struct:
        buckets['structural'] += 1
        samples.setdefault('structural', pkg)
    else:
        buckets['no-kernel-decl'] += 1
        samples.setdefault('no-kernel-decl', pkg)

print(f'候选 {len(cand)}，已落地 {len(cand & sel)}，未落地 {len(missing)}')
for k, v in buckets.most_common():
    print(f'  {k:<18} {v:>4}   例: {samples.get(k, "")}')
if '--dump' in sys.argv:
    print('MISS-BEGIN')
    for pkg in missing:
        print(f'MISS|{pkg}|{deps.get(pkg, "")}')
    print('MISS-END')

print('\n阻断最多依赖包 TOP:')
for name, n in dep_hits.most_common(TOPN):
    flag = '（已被 cut/blacklist 剔除）' if name in cut else ''
    print(f'  {name:<34} {n:>4}{flag}')
