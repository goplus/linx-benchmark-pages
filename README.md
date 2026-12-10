# 基准测试报告

最新：`v0.12.6`（2026-12-09） · [Xiaozhi](#xiaozhi) · [Realtime](#realtime) · [版本总览](#版本总览)

## Xiaozhi

`v0.12.6`（较 `v0.12.2`） · [xrobotd#3469](https://github.com/qbox/xrobotd/issues/3469) · [完整报告](https://e-bench.qiniu.io/benchmarks/bc1d635e-a42e-598f-9b03-e8f4121d253c/report)

| 指标 | 灵矽 WS | 小智官方 WS | 小智官方 MQTT |
| --- | ---: | ---: | ---: |
| 场景可用率 | 60% (🔴 -40pp) | 90% | 86.7% |
| 连接延迟 | 137 ms (+17ms) | 198 ms | 291 ms |
| 文本首音 | 713 ms (-56ms) | 1154 ms | 1518 ms |
| 端到端首音 | 1381 ms (-133ms) | 1529 ms | 1404 ms |
| ↳ TTFA | 801 ms (🟢 -108ms) | 938 ms | 708 ms |
| ↳ 接话率 | 100% | 100% | 100% |
| 打断延迟 | 477 ms (+17ms) | 549 ms | 538 ms |
| ↳ 打断成功率 | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% |
| 附和 · 误停止率 | 0% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% |
| ↳ 误回复率 | 50% | 50% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% |

<details>
<summary>历史版本明细（最近 6 版）</summary>

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/80857c5a-e130-5c78-86d1-dd113e6880b1/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/efecba0a-3389-5b15-9869-9909574c8c9d/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/19a738b0-ded9-58a5-9a9f-724517ffaa4c/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/38d8fad7-6ff6-5b42-958a-1d4dbb3a8d32/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/787ab64e-f3be-56e9-a57c-e4e1236c948d/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/bc1d635e-a42e-598f-9b03-e8f4121d253c/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 96.7% | 100% | 100% | 100% | 60% |
| 连接延迟 | 130 ms | 99 ms | 105 ms | 110 ms | 120 ms | 137 ms |
| 文本首音 | 898 ms | 869 ms | 671 ms | 964 ms | 769 ms | 713 ms |
| 端到端首音 | 1296 ms | 1248 ms | 1311 ms | 1479 ms | 1514 ms | 1381 ms |
| ↳ TTFA | 702 ms | 658 ms | 733 ms | 865 ms | 909 ms | 801 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 542 ms | 456 ms | 460 ms | 453 ms | 460 ms | 477 ms |
| ↳ 打断成功率 | 100% | 100% | 66.7% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 0% | 0% | 0% | 0% | 0% | 0% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 50% | 60% | 50% | 50% | 50% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% |

</details>

### 版本趋势

![Xiaozhi · 端到端首音 趋势](charts/xiaozhi-e2e.svg)

## Realtime

`v0.12.6`（较 `v0.12.2`） · [xrobotd#3469](https://github.com/qbox/xrobotd/issues/3469) · [完整报告](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report)

| 指标 | 灵矽 WS | 灵矽 WebRTC | 千问 WS | 千问 WebRTC | 豆包 WS |
| --- | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 243 ms (🔴 +99ms) | 377 ms (+37ms) | 221 ms | 400 ms | 196 ms |
| TTFT | 365 ms (🔴 +133ms) | 332 ms | 284 ms | 320 ms | N/A |
| 端到端首音 | 1635 ms (+114ms) | 1946 ms (-179ms) | 941 ms | 1377 ms | 1451 ms |
| ↳ TTFA | 898 ms (🔴 +82ms) | 1102 ms (🟢 -185ms) | 380 ms | 455 ms | 617 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 177 ms (🔴 +81ms) | 165 ms | 293 ms | 734 ms | 1046 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 0% | 0% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 33.3% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% |

<details>
<summary>历史版本明细（最近 6 版）</summary>

#### 灵矽 WS

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 112 ms | 133 ms | 141 ms | 123 ms | 144 ms | 243 ms |
| TTFT | 289 ms | 360 ms | 589 ms | 292 ms | 232 ms | 365 ms |
| 端到端首音 | 1452 ms | 2529 ms | 1596 ms | 1507 ms | 1521 ms | 1635 ms |
| ↳ TTFA | 745 ms | 1823 ms | 891 ms | 800 ms | 816 ms | 898 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 96 ms | 96 ms | 94 ms | 96 ms | 96 ms | 177 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 100% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% |

#### 灵矽 WebRTC

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 96.7% | 100% | 100% | 100% | 100% |
| 连接延迟 | 338 ms | 337 ms | 338 ms | 342 ms | 340 ms | 377 ms |
| TTFT | 314 ms | 252 ms | 341 ms | 308 ms | 332 ms | 332 ms |
| 端到端首音 | 1972 ms | 2122 ms | 1993 ms | 2098 ms | 2125 ms | 1946 ms |
| ↳ TTFA | 1140 ms | 1287 ms | 1154 ms | 1261 ms | 1287 ms | 1102 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 169 ms | 168 ms | 164 ms | 167 ms | 165 ms | 165 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 100% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 0% | 16.7% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% |

</details>

### 版本趋势

![Realtime · 端到端首音 趋势](charts/realtime-e2e.svg)

## 版本总览

| 版本 | 日期 | Xiaozhi 首音 (WS) | Realtime 首音 (WS / WebRTC) | 报告 |
| --- | --- | ---: | ---: | --- |
| `v0.12.6` ([#3469](https://github.com/qbox/xrobotd/issues/3469)) | 2026-12-09 | 1381 ms | 1635 / 1946 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/bc1d635e-a42e-598f-9b03-e8f4121d253c/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) |
| `v0.12.2` ([#3430](https://github.com/qbox/xrobotd/issues/3430)) | 2026-12-03 | 1514 ms | 1521 / 2125 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/787ab64e-f3be-56e9-a57c-e4e1236c948d/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) |
| `v0.12.1` ([#3422](https://github.com/qbox/xrobotd/issues/3422)) | 2026-12-02 | 1479 ms | 1507 / 2098 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/38d8fad7-6ff6-5b42-958a-1d4dbb3a8d32/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) |
| `v0.12.0` ([#3404](https://github.com/qbox/xrobotd/issues/3404)) | 2026-12-02 | 1311 ms | 1596 / 1993 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/19a738b0-ded9-58a5-9a9f-724517ffaa4c/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) |
| `v0.11.100` ([#3364](https://github.com/qbox/xrobotd/issues/3364)) | 2026-11-30 | 1248 ms | 2529 / 2122 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/efecba0a-3389-5b15-9869-9909574c8c9d/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) |
| `v0.11.99` ([#3334](https://github.com/qbox/xrobotd/issues/3334)) | 2026-11-19 | 1296 ms | 1452 / 1972 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/80857c5a-e130-5c78-86d1-dd113e6880b1/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) |

---

<sub>🟢/🔴 表示较上版显著变化（延迟 ≥10% 且超阈值，可用率 ≥1pp，其余比率 ≥5pp） · 环境：`production` · 共 `6` 个发布版本 · 更新于 `2026-12-10 14:14:59 UTC+8` · Raw JSON：[index](data/index.json) / [xiaozhi](data/xiaozhi.json) / [realtime](data/realtime.json)</sub>
